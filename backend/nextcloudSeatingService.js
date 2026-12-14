import fs from 'fs';
import path from 'path';

const VALID_SEAT_IDS = (() => {
  const ids = [];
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

const VALID_SEAT_ID_SET = new Set(VALID_SEAT_IDS);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PNG_BYTES = 6 * 1024 * 1024;
const WEBDAV_TIMEOUT_MS = 15000;

function normalizeEnvValue(raw) {
  return (raw || '').replace(/\r/g, '').trim().replace(/^["']|["']$/g, '').trim();
}

function sanitizeSegment(segment) {
  const cleaned = String(segment)
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"/\\|?*]/g, '_')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error(`Invalid path segment: "${segment}"`);
  }
  return cleaned;
}

function splitAndSanitizeSegments(rawPath) {
  return String(rawPath)
    .split(/[\\/]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(sanitizeSegment);
}

/**
 * Menggabungkan folder root Nextcloud dengan relative path
 * tanpa menduplikasi segmen batas.
 */
function joinUploadSegments(baseFolder, relativePath) {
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

function encodeWebDavPath(segments) {
  return segments.map(seg => encodeURIComponent(seg)).join('/');
}

function getWIBArchiveParts(date = new Date()) {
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

export function validateSeatingPayload(body) {
  if (!body || typeof body !== 'object') {
    throw new Error('Payload denah tempat duduk tidak valid.');
  }
  const rawAssignments = body.assignments;
  if (!rawAssignments || typeof rawAssignments !== 'object') {
    throw new Error('Data susunan kursi (assignments) wajib diisi.');
  }

  const assignments = {};
  const usedAbsens = new Set();

  for (const seatId of VALID_SEAT_IDS) {
    const val = Number(rawAssignments[seatId]);
    if (!Number.isInteger(val) || val < 1 || val > 33) {
      throw new Error(`Nomor absen pada kursi ${seatId} tidak valid.`);
    }
    if (usedAbsens.has(val)) {
      throw new Error(`Nomor absen ${val} terduplikasi pada denah kursi.`);
    }
    assignments[seatId] = val;
    usedAbsens.add(val);
  }

  const lockedSeatIds = [];
  if (Array.isArray(body.lockedSeatIds)) {
    const seenLocks = new Set();
    for (const rawId of body.lockedSeatIds) {
      if (typeof rawId === 'string' && VALID_SEAT_ID_SET.has(rawId) && !seenLocks.has(rawId)) {
        seenLocks.add(rawId);
        lockedSeatIds.push(rawId);
      }
    }
  }

  const nameMode = body.nameMode === 'lengkap' ? 'lengkap' : 'panggilan';
  const updatedAt = new Date().toISOString();

  let pngBuffer = null;
  if (typeof body.pngBase64 === 'string' && body.pngBase64.trim().length > 0) {
    const cleanBase64 = body.pngBase64.trim().replace(/^data:image\/png;base64,/i, '');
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

export class NextcloudSeatingStorage {
  constructor(dataDir) {
    this.localRootDir = path.resolve(dataDir, 'seating');
    this.createdDirsCache = new Set();
    if (!fs.existsSync(this.localRootDir)) {
      fs.mkdirSync(this.localRootDir, { recursive: true });
    }
  }

  getNextcloudConfig() {
    const rawUrl = normalizeEnvValue(process.env.NEXTCLOUD_URL);
    const username = normalizeEnvValue(process.env.NEXTCLOUD_USERNAME);
    const appPassword = normalizeEnvValue(process.env.NEXTCLOUD_APP_PASSWORD);
    const uploadFolder = normalizeEnvValue(process.env.NEXTCLOUD_UPLOAD_FOLDER);

    if (!rawUrl || !username || !appPassword) {
      return null;
    }

    let parsed;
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

  isNextcloudConfigured() {
    return this.getNextcloudConfig() !== null;
  }

  resolveConfinedLocalPath(relativePath) {
    const segments = splitAndSanitizeSegments(relativePath);
    const resolved = path.resolve(this.localRootDir, ...segments);
    if (!resolved.startsWith(this.localRootDir + path.sep)) {
      throw new Error('Path traversal blocked on local DATA_DIR.');
    }
    return resolved;
  }

  writeLocalFile(relativePath, content) {
    const fullPath = this.resolveConfinedLocalPath(relativePath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, content);
  }

  readLocalJson(relativePath) {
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

  buildDavUrl(cfg, segments) {
    const encodedUser = encodeURIComponent(cfg.username);
    const encodedPath = encodeWebDavPath(segments);
    return `${cfg.baseUrl}/remote.php/dav/files/${encodedUser}/${encodedPath}`;
  }

  async davFetch(url, init) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WEBDAV_TIMEOUT_MS);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async ensureWebDavDirectory(cfg, dirSegments) {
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

  async uploadWebDavFile(relativePath, body, contentType) {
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

  async deleteWebDavFile(relativePath) {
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

  async readNextcloudJson(relativePath) {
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

  async loadCurrent() {
    const configured = this.isNextcloudConfigured();
    const latestJsonRelPath = 'latest/seating-chart.json';
    let nextcloudError;

    if (configured) {
      try {
        const remoteRecord = await this.readNextcloudJson(latestJsonRelPath);
        if (remoteRecord) {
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
      } catch (err) {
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

  async save(body) {
    const { record, pngBuffer } = validateSeatingPayload(body);
    const now = new Date();
    const { dateFolder, fileStamp } = getWIBArchiveParts(now);

    const jsonText = JSON.stringify(record, null, 2);
    const latestJsonPath = 'latest/seating-chart.json';
    const archiveJsonPath = `arsip/${dateFolder}/denah-${fileStamp}.json`;
    const latestPngPath = 'latest/denah-tempat-duduk.png';
    const archivePngPath = `arsip/${dateFolder}/denah-${fileStamp}.png`;

    const savedFiles = [latestJsonPath, archiveJsonPath];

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
    let nextcloudError;

    if (configured) {
      try {
        await this.uploadWebDavFile(latestJsonPath, jsonText, 'application/json; charset=utf-8');
        await this.uploadWebDavFile(archiveJsonPath, jsonText, 'application/json; charset=utf-8');
        if (pngBuffer) {
          await this.uploadWebDavFile(latestPngPath, pngBuffer, 'image/png');
          await this.uploadWebDavFile(archivePngPath, pngBuffer, 'image/png');
        }
        nextcloudSaved = true;
      } catch (err) {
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
