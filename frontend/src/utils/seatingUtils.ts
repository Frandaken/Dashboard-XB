import { STUDENTS_DATA, Student } from '../constants/studentsData';
import {
  SEAT_LAYOUT,
  SEAT_BY_ID,
  SEATING_TOTAL_ROWS,
  FRONT_ROW_PRIORITY_ABSEN
} from '../constants/seatingConfig';
import { cryptoShuffle } from './cryptoRandom';
import { getWIBDateParts } from './dateUtils';

export type SeatNameMode = 'panggilan' | 'lengkap';

/** Mapping seatId (mis. "R1C1") -> nomor absen siswa (1..33) */
export type SeatAssignments = Record<string, number>;

export interface SeatingSnapshot {
  assignments: SeatAssignments;
  lockedSeatIds: string[];
  nameMode: SeatNameMode;
  updatedAt: string;
}

export const STUDENT_BY_ABSEN: Record<number, Student> = Object.fromEntries(
  STUDENTS_DATA.map(student => [student.absen, student])
);

export function createDefaultSeatingAssignments(): SeatAssignments {
  const assignments: SeatAssignments = {};
  SEAT_LAYOUT.forEach((slot, idx) => {
    const student = STUDENTS_DATA[idx];
    if (student) {
      assignments[slot.seatId] = student.absen;
    }
  });
  return assignments;
}

/**
 * Memastikan seluruh 33 kursi terisi tepat oleh 33 siswa unik (absen 1..33).
 * Jika data tersimpan rusak atau tidak lengkap, kursi yang kosong otomatis dilengkapi.
 */
export function normalizeSeatingAssignments(raw: unknown): SeatAssignments {
  const result: SeatAssignments = {};
  const usedAbsens = new Set<number>();

  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    for (const slot of SEAT_LAYOUT) {
      const candidate = Number(record[slot.seatId]);
      if (
        Number.isInteger(candidate) &&
        STUDENT_BY_ABSEN[candidate] &&
        !usedAbsens.has(candidate)
      ) {
        result[slot.seatId] = candidate;
        usedAbsens.add(candidate);
      }
    }
  }

  const missingAbsens = STUDENTS_DATA.map(s => s.absen).filter(a => !usedAbsens.has(a));
  let missingIdx = 0;
  for (const slot of SEAT_LAYOUT) {
    if (!result[slot.seatId] && missingIdx < missingAbsens.length) {
      result[slot.seatId] = missingAbsens[missingIdx++];
    }
  }

  return result;
}

export function normalizeLockedSeatIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const id of raw) {
    if (typeof id === 'string' && SEAT_BY_ID[id]) {
      unique.add(id);
    }
  }
  return Array.from(unique);
}

/**
 * Mengacak tempat duduk secara kriptografis:
 * 1. Kursi terkunci dipertahankan tepat di posisinya.
 * 2. Siswa dalam daftar prioritas penglihatan (yang kursinya tidak terkunci)
 *    ditempatkan lebih dulu di kursi kosong Baris 1-3 (depan).
 *    Jika slot Baris 1-3 penuh, kelebihannya menempati baris terdekat berikutnya.
 * 3. Siswa lainnya mengisi sisa kursi kosong di seluruh baris secara acak.
 */
export function shuffleSeatingAssignments(
  currentAssignments: SeatAssignments,
  lockedSeatIds: string[],
  priorityAbsens: number[] = FRONT_ROW_PRIORITY_ABSEN
): SeatAssignments {
  const normalized = normalizeSeatingAssignments(currentAssignments);
  const lockedSet = new Set(normalizeLockedSeatIds(lockedSeatIds));
  const prioritySet = new Set(
    priorityAbsens.filter(absen => Number.isInteger(absen) && Boolean(STUDENT_BY_ABSEN[absen]))
  );

  const nextAssignments: SeatAssignments = {};
  const placedAbsens = new Set<number>();

  // 1. Pertahankan kursi yang dikunci
  for (const slot of SEAT_LAYOUT) {
    if (lockedSet.has(slot.seatId)) {
      const absen = normalized[slot.seatId];
      if (absen && !placedAbsens.has(absen)) {
        nextAssignments[slot.seatId] = absen;
        placedAbsens.add(absen);
      }
    }
  }

  const unlockedSlots = SEAT_LAYOUT.filter(slot => !nextAssignments[slot.seatId]);
  const remainingAbsens = STUDENTS_DATA.map(s => s.absen).filter(a => !placedAbsens.has(a));

  const priorityStudents = cryptoShuffle(remainingAbsens.filter(a => prioritySet.has(a)));
  const regularStudents = cryptoShuffle(remainingAbsens.filter(a => !prioritySet.has(a)));

  // 2. Tempatkan siswa prioritas di Baris 1-3 (acak di dalam zona depan)
  const frontUnlockedSlots = cryptoShuffle(unlockedSlots.filter(slot => slot.isFrontPriorityZone));
  const assignedSeatIds = new Set<string>(Object.keys(nextAssignments));

  let priorityCursor = 0;
  for (const slot of frontUnlockedSlots) {
    if (priorityCursor >= priorityStudents.length) break;
    const absen = priorityStudents[priorityCursor++];
    nextAssignments[slot.seatId] = absen;
    assignedSeatIds.add(slot.seatId);
    placedAbsens.add(absen);
  }

  // Jika masih ada siswa prioritas (karena seluruh Baris 1-3 sudah penuh/terkunci),
  // tempatkan di baris terdekat berikutnya (Baris 4 -> Baris 5 -> Baris 6)
  if (priorityCursor < priorityStudents.length) {
    for (let row = 4; row <= SEATING_TOTAL_ROWS && priorityCursor < priorityStudents.length; row++) {
      const rowSlots = cryptoShuffle(
        unlockedSlots.filter(slot => slot.row === row && !assignedSeatIds.has(slot.seatId))
      );
      for (const slot of rowSlots) {
        if (priorityCursor >= priorityStudents.length) break;
        const absen = priorityStudents[priorityCursor++];
        nextAssignments[slot.seatId] = absen;
        assignedSeatIds.add(slot.seatId);
        placedAbsens.add(absen);
      }
    }
  }

  // 3. Isi sisa kursi kosong dengan siswa lainnya secara acak
  const leftoverSlots = cryptoShuffle(
    unlockedSlots.filter(slot => !assignedSeatIds.has(slot.seatId))
  );
  leftoverSlots.forEach((slot, idx) => {
    const absen = regularStudents[idx];
    if (absen) {
      nextAssignments[slot.seatId] = absen;
      placedAbsens.add(absen);
    }
  });

  return normalizeSeatingAssignments(nextAssignments);
}

export function swapSeatAssignments(
  assignments: SeatAssignments,
  seatIdA: string,
  seatIdB: string
): SeatAssignments {
  if (seatIdA === seatIdB || !SEAT_BY_ID[seatIdA] || !SEAT_BY_ID[seatIdB]) {
    return assignments;
  }
  const absenA = assignments[seatIdA];
  const absenB = assignments[seatIdB];
  if (!absenA || !absenB) return assignments;

  return {
    ...assignments,
    [seatIdA]: absenB,
    [seatIdB]: absenA
  };
}

export function getStudentDisplayName(student: Student | undefined, nameMode: SeatNameMode): string {
  if (!student) return '-';
  return nameMode === 'lengkap' ? student.nama : student.panggilan;
}

export function formatWIBTimestampLabel(isoTimestamp?: string): string {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const parts = getWIBDateParts(safeDate);
  return `${parts.formattedDate}, ${parts.timeStr.slice(0, 5)} WIB`;
}

export function formatSeatingWhatsAppText(
  assignments: SeatAssignments,
  nameMode: SeatNameMode,
  updatedAtIso?: string
): string {
  const dateLabel = formatWIBTimestampLabel(updatedAtIso);
  const lines: string[] = [
    '*DENAH TEMPAT DUDUK KELAS XB*',
    'SMA Putra Nirmala',
    `Diperbarui: ${dateLabel}`,
    '',
    '[ Papan Tulis & Meja Guru ]',
    ''
  ];

  for (let row = 1; row <= SEATING_TOTAL_ROWS; row++) {
    const rowSlots = SEAT_LAYOUT.filter(s => s.row === row).sort((a, b) => a.col - b.col);
    const rowLabel =
      row === 1
        ? 'Baris 1 (Depan)'
        : row === SEATING_TOTAL_ROWS
        ? `Baris ${row} (Belakang)`
        : `Baris ${row}`;

    lines.push(`*${rowLabel}*`);
    const names = rowSlots.map(slot => {
      const absen = assignments[slot.seatId];
      const student = STUDENT_BY_ABSEN[absen];
      const display = getStudentDisplayName(student, nameMode);
      return `${slot.col}. ${display} (${absen})`;
    });
    lines.push(names.join('  |  '));
    lines.push('');
  }

  lines.push('Lihat dashboard kelas: https://x-b.abipraya.id');
  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['-'];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = `${current} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Gabungkan sisa kata di baris terakhir dan potong rapi jika kepanjangan
        const remaining = [current, ...words.slice(i + 1)].join(' ');
        let clipped = remaining;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(clipped === remaining ? clipped : `${clipped}…`);
        return lines;
      }
    }
  }

  lines.push(current);
  return lines.slice(0, maxLines);
}

function loadImageForCanvas(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface RenderSeatingPngOptions {
  assignments: SeatAssignments;
  lockedSeatIds: string[];
  nameMode: SeatNameMode;
  darkMode: boolean;
  customBgUrl?: string | null;
  updatedAtIso?: string;
}

/**
 * Merender denah tempat duduk resolusi tinggi (1920x1260) ke PNG Data URL
 * agar siap diunduh sekaligus disimpan ke Nextcloud / DATA_DIR.
 */
export async function renderSeatingChartToPngDataUrl({
  assignments,
  lockedSeatIds,
  nameMode,
  darkMode,
  customBgUrl,
  updatedAtIso
}: RenderSeatingPngOptions): Promise<string> {
  const width = 1920;
  const height = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia di browser ini.');
  }

  const palette = darkMode
    ? {
        canvasBg: '#0E1118',
        surfaceBg: '#161B27',
        surfaceMuted: '#1D2333',
        border: '#2E374E',
        divider: '#252D40',
        ink: '#F8FAFC',
        secondary: '#C3CCDF',
        slate: '#5969A4',
        slateSoft: '#222B4A',
        slateText: '#B4C3F5',
        forestBg: '#132B21',
        forestBorder: '#2D684E',
        forestText: '#6EE7B7',
        scrim: 'rgba(14, 17, 24, 0.78)'
      }
    : {
        canvasBg: '#F4F6FA',
        surfaceBg: '#FFFFFF',
        surfaceMuted: '#ECEFF6',
        border: '#CBD3E4',
        divider: '#DCE2EF',
        ink: '#0F1420',
        secondary: '#3B4459',
        slate: '#46558F',
        slateSoft: '#E8EDF9',
        slateText: '#1C2754',
        forestBg: '#E6F2EC',
        forestBorder: '#8BBFA7',
        forestText: '#1E4335',
        scrim: 'rgba(244, 246, 250, 0.80)'
      };

  // 1. Latar dasar
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Opsional: gambar latar kustom (object-fit: cover + lapisan peredam kontras)
  if (customBgUrl) {
    const bgImg = await loadImageForCanvas(customBgUrl);
    if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
      const scale = Math.max(width / bgImg.naturalWidth, height / bgImg.naturalHeight);
      const drawW = bgImg.naturalWidth * scale;
      const drawH = bgImg.naturalHeight * scale;
      const drawX = (width - drawW) / 2;
      const drawY = (height - drawH) / 2;
      ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
      ctx.fillStyle = palette.scrim;
      ctx.fillRect(0, 0, width, height);
    }
  }

  const padX = 68;
  const headerTop = 44;

  // 2. Header Editorial
  ctx.fillStyle = palette.ink;
  ctx.font = '700 40px "Fraunces", Georgia, serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('Denah Tempat Duduk Kelas XB', padX, headerTop);

  ctx.fillStyle = palette.secondary;
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SMA Putra Nirmala  •  33 Meja Tunggal (6×5 + 3 Belakang)', padX, headerTop + 50);

  const dateLabel = formatWIBTimestampLabel(updatedAtIso);
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.secondary;
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Diperbarui: ${dateLabel}`, width - padX, headerTop + 14);
  ctx.fillStyle = palette.slateText;
  ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('x-b.abipraya.id', width - padX, headerTop + 46);

  // Garis pemisah header
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, 134);
  ctx.lineTo(width - padX, 134);
  ctx.stroke();

  // 3. Papan Tulis & Meja Guru
  const frontY = 158;
  const boardW = 760;
  const boardH = 62;
  const boardX = (width - boardW) / 2;

  drawRoundedRect(ctx, boardX, frontY, boardW, boardH, 12);
  ctx.fillStyle = palette.slate;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PAPAN TULIS  •  DEPAN KELAS', width / 2, frontY + boardH / 2);

  // Meja Guru di kanan depan
  const teacherW = 240;
  const teacherH = 62;
  const teacherX = width - padX - teacherW;
  drawRoundedRect(ctx, teacherX, frontY, teacherW, teacherH, 12);
  ctx.fillStyle = palette.surfaceBg;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Meja Guru', teacherX + teacherW / 2, frontY + teacherH / 2);

  // 4. Grid 6x5 + 3 Meja Tunggal
  const lockedSet = new Set(lockedSeatIds);
  const prioritySet = new Set(FRONT_ROW_PRIORITY_ABSEN);

  const rowLabelColW = 68;
  const gridLeft = padX + rowLabelColW;
  const gridWidth = width - padX - gridLeft;
  const gapX = 20;
  const gapY = 18;
  const priorityDividerSpace = 38;
  const deskW = (gridWidth - gapX * 5) / 6;
  const deskH = 128;
  const gridStartY = 252;

  for (let row = 1; row <= SEATING_TOTAL_ROWS; row++) {
    const extraY = row >= 4 ? priorityDividerSpace : 0;
    const rowY = gridStartY + (row - 1) * (deskH + gapY) + extraY;

    // Garis pemisah halus antara Baris 3 (Prioritas) dan Baris 4
    if (row === 4) {
      const sepY = rowY - priorityDividerSpace / 2 - gapY / 2;
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gridLeft, sepY);
      ctx.lineTo(width - padX, sepY);
      ctx.stroke();
      ctx.restore();

      const tagText = 'Batas Zona Depan (Baris 1–3)';
      ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
      const tagW = ctx.measureText(tagText).width + 28;
      drawRoundedRect(ctx, gridLeft + (gridWidth - tagW) / 2, sepY - 14, tagW, 28, 8);
      ctx.fillStyle = palette.canvasBg;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = palette.secondary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, gridLeft + gridWidth / 2, sepY);
    }

    // Label baris di kiri (B1..B6)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawRoundedRect(ctx, padX, rowY + deskH / 2 - 20, 48, 40, 10);
    ctx.fillStyle = row <= 3 ? palette.slateSoft : palette.surfaceMuted;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = row <= 3 ? palette.slateText : palette.secondary;
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`B${row}`, padX + 24, rowY + deskH / 2);

    const rowSlots = SEAT_LAYOUT.filter(s => s.row === row).sort((a, b) => a.col - b.col);
    const isBackRow = row === 6;
    const backRowOffsetX = isBackRow ? (gridWidth - (deskW * 3 + gapX * 2)) / 2 : 0;

    rowSlots.forEach((slot, idx) => {
      const deskX = isBackRow
        ? gridLeft + backRowOffsetX + idx * (deskW + gapX)
        : gridLeft + idx * (deskW + gapX);

      const absen = assignments[slot.seatId];
      const student = STUDENT_BY_ABSEN[absen];
      const displayName = getStudentDisplayName(student, nameMode);
      const isLocked = lockedSet.has(slot.seatId);
      const isPriority = prioritySet.has(absen);

      // Kartu meja
      drawRoundedRect(ctx, deskX, rowY, deskW, deskH, 14);
      ctx.fillStyle = isLocked ? palette.forestBg : palette.surfaceBg;
      ctx.fill();
      ctx.strokeStyle = isLocked ? palette.forestBorder : palette.border;
      ctx.lineWidth = isLocked ? 2.5 : 2;
      ctx.stroke();

      // Nomor absen di pojok kiri atas
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isLocked ? palette.forestText : palette.secondary;
      ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`#${String(absen).padStart(2, '0')}`, deskX + 16, rowY + 14);

      // Status terkunci / prioritas di kanan atas
      if (isLocked || isPriority) {
        ctx.textAlign = 'right';
        ctx.fillStyle = isLocked ? palette.forestText : palette.slateText;
        ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(isLocked ? 'Terkunci' : 'Prioritas', deskX + deskW - 16, rowY + 15);
      }

      // Nama siswa di tengah meja
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.ink;
      const fontSize = nameMode === 'lengkap' ? 19 : 25;
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

      const lines = wrapCanvasLines(ctx, displayName, deskW - 28, nameMode === 'lengkap' ? 2 : 1);
      const lineHeight = fontSize * 1.25;
      const textCenterY = rowY + 74;
      const startY = textCenterY - ((lines.length - 1) * lineHeight) / 2;

      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, deskX + deskW / 2, startY + lineIdx * lineHeight);
      });
    });
  }

  // 5. Footer catatan ringkas
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = palette.secondary;
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Baris 1–3 merupakan zona prioritas depan • Susunan dapat disesuaikan guru kapan saja', padX, height - 30);

  ctx.textAlign = 'right';
  ctx.fillText('Dashboard Kelas XB — SMA Putra Nirmala', width - padX, height - 30);

  return canvas.toDataURL('image/png');
}
