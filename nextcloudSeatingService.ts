import fs from 'fs';
import path from 'path';

export interface SeatingRecordPayload {
  assignments: Record<string, number>;
  lockedSeatIds: string[];
  nameMode: 'panggilan' | 'lengkap';
  updatedAt: string;
}

export interface SeatingSaveResult {
  ok: true;
  local: boolean;
  nextcloud: boolean;
  configured: boolean;
  nextcloudError?: string;
  savedAt: string;
  archiveFolder: string;
  files: string[];
  data: SeatingRecordPayload;
}

export interface SeatingLoadResult {
  ok: true;
  source: 'nextcloud' | 'local' | 'none';
  configured: boolean;
  nextcloudError?: string;
  data: SeatingRecordPayload | null;
}

const VALID_SEAT_IDS = (() => {
  const ids: string[] = [];
  for (let row = 1; row <= 5; row++) {
    for (let col = 1; col <= 6; col++) {
      ids.push(`R${row}C${col}`);
    }
  }
  for (let col = 1; col <= 3; col++) {
    ids.push(`R6C${col}`);
  }
  return ids;
})();

const VALID_SEAT_ID_SET = new Set<string>(VALID_SEAT_IDS);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PNG_BYTES = 6 * 1024 * 1024;
const WEBDAV_TIMEOUT_MS = 15000;

function normalizeEnvValue(raw?: string): string {
  return (raw || '').replace(/\r/g, '').trim().replace(/^["']|["']$/g, '').trim();
}

function sanitizeSegment(segment: string): string {
  const cleaned = segment
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"/\\|?*]/g, '_')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error(`Invalid path segment: "${segment}"`);
  }
  return cleaned;
}

function splitAndSanitizeSegments(rawPath: string): string[] {
  return rawPath
    .split(/[\\/]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(sanitizeSegment);
}

/**
 * Menggabungkan folder root Nextcloud dengan relative path
 * tanpa menduplikasi segmen batas (mis. base ".../TempatDuduk" + rel "TempatDuduk/latest/...").
 */
function joinUploadSegments(baseFolder: string, relativePath: string): string[] {
  const baseSegments = baseFolder ? splitAndSanitizeSegments(baseFolder) : [];
  const relSegments = splitAndSanitizeSegments(relativePath);
  if (
    baseSegments.length > 0 &&
    relSegments.length > 0 &&
    baseSegments[baseSegments.length - 1].toLowerCase() === relSegments[0].toLowerCase()
  ) {
    return [...baseSegments, ...relSegments.slice(1)];
  }
  return [...baseSegments, ...relSegments];
}

function encodeWebDavPath(segments: string[]): string {
  return segments.map(seg => encodeURIComponent(seg)).join('/');
}

function getWIBArchiveParts(date: Date = new Date()): { dateFolder: string; fileStamp: string } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(date);
  let y = '2026';
  let m = '01';
  let d = '01';
  let hh = '00';
  let mm = '00';
  let ss = '00';
  for (const p of parts) {
    if (p.type === 'year') y = p.value;
    else if (p.type === 'month') m = p.value;
    else if (p.type === 'day') d = p.value;
    else if (p.type === 'hour') hh = p.value === '24' ? '00' : p.value;
    else if (p.type === 'minute') mm = p.value;
    else if (p.type === 'second') ss = p.value;
  }
  const dateFolder = `${y}-${m}-${d}`;
  const fileStamp = `${dateFolder}_${hh}-${mm}-${ss}-WIB`;
  return { dateFolder, fileStamp };
}

export function validateSeatingPayload(body: unknown): {
  record: SeatingRecordPayload;
  pngBuffer: Buffer | null;
} {
  if (!body || typeof body !== 'object') {
    throw new Error('Payload denah tempat duduk tidak valid.');
  }
  const input = body as Record<string, unknown>;
  const rawAssignments = input.assignments;
  if (!rawAssignments || typeof rawAssignments !== 'object') {
    throw new Error('Data susunan kursi (assignments) wajib diisi.');
  }

  const assignmentRecord = rawAssignments as Record<string, unknown>;
  const assignments: Record<string, number> = {};
  const usedAbsens = new Set<number>();

  for (const seatId of VALID_SEAT_IDS) {
    const val = Number(assignmentRecord[seatId]);
    if (!Number.isInteger(val) || val < 1 || val > 33) {
      throw new Error(`Nomor absen pada kursi ${seatId} tidak valid.`);
    }
    if (usedAbsens.has(val)) {
      throw new Error(`Nomor absen ${val} terduplikasi pada denah kursi.`);
    }
    assignments[seatId] = val;
    usedAbsens.add(val);
  }

  const lockedSeatIds: string[] = [];
  if (Array.isArray(input.lockedSeatIds)) {
    const seenLocks = new Set<string>();
    for (const rawId of input.lockedSeatIds) {
      if (typeof rawId === 'string' && VALID_SEAT_ID_SET.has(rawId) && !seenLocks.has(rawId)) {
        seenLocks.add(rawId);
        lockedSeatIds.push(rawId);
      }
    }
  }

  const nameMode: 'panggilan' | 'lengkap' = input.nameMode === 'lengkap' ? 'lengkap' : 'panggilan';
  const updatedAt = new Date().toISOString();

  let pngBuffer: Buffer | null = null;
  if (typeof input.pngBase64 === 'string' && input.pngBase64.trim().length > 0) {
    const cleanBase64 = input.pngBase64.trim().replace(/^data:image\/png;base64,/i, '');
    if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
      throw new Error('Format gambar PNG tidak valid.');
    }
    const decoded = Buffer.from(cleanBase64, 'base64');
    if (decoded.length === 0 || decoded.length > MAX_PNG_BYTES) {
      throw new Error('Ukuran gambar PNG melebihi batas maksimum 6 MB.');
    }
    if (decoded.length < 8 || !decoded.subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new Error('Berkas gambar harus berformat PNG yang valid.');
    }
    pngBuffer = decoded;
  }

  return {
    record: {
      assignments,
      lockedSeatIds,
      nameMode,
      updatedAt
    },
    pngBuffer
  };
}

interface NextcloudConfig {
  baseUrl: string;
  username: string;
  appPassword: string;
  uploadFolder: string;
  authHeader: string;
}

export class NextcloudSeatingStorage {
  private readonly localRootDir: string;
  private readonly createdDirsCache = new Set<string>();

  constructor(dataDir: string) {
    this.localRootDir = path.resolve(dataDir, 'seating');
    if (!fs.existsSync(this.localRootDir)) {
      fs.mkdirSync(this.localRootDir, { recursive: true });
    }
  }

  private getNextcloudConfig(): NextcloudConfig | null {
    const rawUrl = normalizeEnvValue(process.env.NEXTCLOUD_URL);
    const username = normalizeEnvValue(process.env.NEXTCLOUD_USERNAME);
    const appPassword = normalizeEnvValue(process.env.NEXTCLOUD_APP_PASSWORD);
    const uploadFolder = normalizeEnvValue(process.env.NEXTCLOUD_UPLOAD_FOLDER);

    if (!rawUrl || !username || !appPassword) {
      return null;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return null;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    const baseUrl = rawUrl.replace(/\/+$/, '');
    const authHeader = `Basic ${Buffer.from(`${username}:${appPassword}`, 'utf8').toString('base64')}`;

    return {
      baseUrl,
      username,
      appPassword,
      uploadFolder,
      authHeader
    };
  }

  public isNextcloudConfigured(): boolean {
    return this.getNextcloudConfig() !== null;
  }

  private resolveConfinedLocalPath(relativePath: string): string {
    const segments = splitAndSanitizeSegments(relativePath);
    const resolved = path.resolve(this.localRootDir, ...segments);
    if (!resolved.startsWith(this.localRootDir + path.sep)) {
      throw new Error('Path traversal blocked on local DATA_DIR.');
    }
    return resolved;
  }

  private writeLocalFile(relativePath: string, content: Buffer | string) {
    const fullPath = this.resolveConfinedLocalPath(relativePath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, content);
  }

  private readLocalJson(relativePath: string): SeatingRecordPayload | null {
    const fullPath = this.resolveConfinedLocalPath(relativePath);
    if (!fs.existsSync(fullPath)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const { record } = validateSeatingPayload(parsed);
      return {
        ...record,
        updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : record.updatedAt
      };
    } catch {
      return null;
    }
  }

  private buildDavUrl(cfg: NextcloudConfig, segments: string[]): string {
    const encodedUser = encodeURIComponent(cfg.username);
    const encodedPath = encodeWebDavPath(segments);
    return `${cfg.baseUrl}/remote.php/dav/files/${encodedUser}/${encodedPath}`;
  }

  private async davFetch(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WEBDAV_TIMEOUT_MS);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureWebDavDirectory(cfg: NextcloudConfig, dirSegments: string[]): Promise<void> {
    if (dirSegments.length === 0) return;

    for (let i = 1; i <= dirSegments.length; i++) {
      const partial = dirSegments.slice(0, i);
      const cacheKey = `${cfg.baseUrl}|${cfg.username}|${partial.join('/')}`;
      if (this.createdDirsCache.has(cacheKey)) {
        continue;
      }

      const url = this.buildDavUrl(cfg, partial);
      const res = await this.davFetch(url, {
        method: 'MKCOL',
        headers: {
          Authorization: cfg.authHeader
        }
      });

      if (res.status === 200 || res.status === 201 || res.status === 405) {
        this.createdDirsCache.add(cacheKey);
        continue;
      }

      throw new Error(`Nextcloud MKCOL failed (${res.status}) for "${partial.join('/')}"`);
    }
  }

  public async uploadWebDavFile(
    relativePath: string,
    body: Buffer | string,
    contentType: string
  ): Promise<void> {
    const cfg = this.getNextcloudConfig();
    if (!cfg) {
      throw new Error('Nextcloud belum dikonfigurasi.');
    }

    const fullSegments = joinUploadSegments(cfg.uploadFolder, relativePath);
    const parentSegments = fullSegments.slice(0, -1);
    await this.ensureWebDavDirectory(cfg, parentSegments);

    const url = this.buildDavUrl(cfg, fullSegments);
    const payload = typeof body === 'string' ? body : new Uint8Array(body);
    const res = await this.davFetch(url, {
      method: 'PUT',
      headers: {
        Authorization: cfg.authHeader,
        'Content-Type': contentType
      },
      body: payload
    });

    if (res.status !== 200 && res.status !== 201 && res.status !== 204) {
      throw new Error(`Nextcloud PUT failed (${res.status}) for "${relativePath}"`);
    }
  }

  public async deleteWebDavFile(relativePath: string): Promise<void> {
    const cfg = this.getNextcloudConfig();
    if (!cfg) return;

    const fullSegments = joinUploadSegments(cfg.uploadFolder, relativePath);
    const url = this.buildDavUrl(cfg, fullSegments);
    const res = await this.davFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: cfg.authHeader
      }
    });

    if (res.status !== 200 && res.status !== 204 && res.status !== 404) {
      throw new Error(`Nextcloud DELETE failed (${res.status}) for "${relativePath}"`);
    }
  }

  private async readNextcloudJson(relativePath: string): Promise<SeatingRecordPayload | null> {
    const cfg = this.getNextcloudConfig();
    if (!cfg) return null;

    const fullSegments = joinUploadSegments(cfg.uploadFolder, relativePath);
    const url = this.buildDavUrl(cfg, fullSegments);
    const res = await this.davFetch(url, {
      method: 'GET',
      headers: {
        Authorization: cfg.authHeader,
        Accept: 'application/json'
      }
    });

    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`Nextcloud GET failed (${res.status})`);
    }

    const parsed = await res.json();
    const { record } = validateSeatingPayload(parsed);
    return {
      ...record,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : record.updatedAt
    };
  }

  public async loadCurrent(): Promise<SeatingLoadResult> {
    const configured = this.isNextcloudConfigured();
    const latestJsonRelPath = 'latest/seating-chart.json';
    let nextcloudError: string | undefined;

    if (configured) {
      try {
        const remoteRecord = await this.readNextcloudJson(latestJsonRelPath);
        if (remoteRecord) {
          // Segarkan salinan lokal fail-safe agar tetap sinkron
          try {
            this.writeLocalFile(latestJsonRelPath, JSON.stringify(remoteRecord, null, 2));
          } catch {}
          return {
            ok: true,
            source: 'nextcloud',
            configured: true,
            data: remoteRecord
          };
        }
      } catch (err: any) {
        nextcloudError = err?.message || 'Nextcloud tidak dapat dijangkau';
        console.warn('[Seating] Nextcloud load fallback to DATA_DIR:', nextcloudError);
      }
    }

    const localRecord = this.readLocalJson(latestJsonRelPath);
    if (localRecord) {
      return {
        ok: true,
        source: 'local',
        configured,
        ...(nextcloudError ? { nextcloudError } : {}),
        data: localRecord
      };
    }

    return {
      ok: true,
      source: 'none',
      configured,
      ...(nextcloudError ? { nextcloudError } : {}),
      data: null
    };
  }

  public async save(body: unknown): Promise<SeatingSaveResult> {
    const { record, pngBuffer } = validateSeatingPayload(body);
    const now = new Date();
    const { dateFolder, fileStamp } = getWIBArchiveParts(now);

    const jsonText = JSON.stringify(record, null, 2);
    const latestJsonPath = 'latest/seating-chart.json';
    const archiveJsonPath = `arsip/${dateFolder}/denah-${fileStamp}.json`;
    const latestPngPath = 'latest/denah-tempat-duduk.png';
    const archivePngPath = `arsip/${dateFolder}/denah-${fileStamp}.png`;

    const savedFiles: string[] = [latestJsonPath, archiveJsonPath];

    // 1. Fail-safe: simpan ke DATA_DIR lokal terlebih dahulu
    this.writeLocalFile(latestJsonPath, jsonText);
    this.writeLocalFile(archiveJsonPath, jsonText);
    if (pngBuffer) {
      this.writeLocalFile(latestPngPath, pngBuffer);
      this.writeLocalFile(archivePngPath, pngBuffer);
      savedFiles.push(latestPngPath, archivePngPath);
    }

    // 2. Unggah ke Nextcloud WebDAV di dalam try/catch (tidak menggagalkan simpan lokal)
    const configured = this.isNextcloudConfigured();
    let nextcloudSaved = false;
    let nextcloudError: string | undefined;

    if (configured) {
      try {
        await this.uploadWebDavFile(latestJsonPath, jsonText, 'application/json; charset=utf-8');
        await this.uploadWebDavFile(archiveJsonPath, jsonText, 'application/json; charset=utf-8');
        if (pngBuffer) {
          await this.uploadWebDavFile(latestPngPath, pngBuffer, 'image/png');
          await this.uploadWebDavFile(archivePngPath, pngBuffer, 'image/png');
        }
        nextcloudSaved = true;
      } catch (err: any) {
        nextcloudError = err?.message || 'Gagal mengunggah ke Nextcloud';
        console.warn('[Seating] Nextcloud upload failed (local DATA_DIR saved):', nextcloudError);
      }
    }

    return {
      ok: true,
      local: true,
      nextcloud: nextcloudSaved,
      configured,
      ...(nextcloudError ? { nextcloudError } : {}),
      savedAt: record.updatedAt,
      archiveFolder: `arsip/${dateFolder}`,
      files: savedFiles,
      data: record
    };
  }
}
