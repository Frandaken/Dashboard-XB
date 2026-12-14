export interface SeatSlot {
  seatId: string;
  seatNumber: number;
  row: number; // 1 (paling depan) s.d. 6 (paling belakang)
  col: number; // 1..6 untuk baris 1-5, 1..3 untuk baris 6
  /** Kolom awal pada grid 12 kolom (tiap meja memakai 2 kolom agar baris 6 tepat di tengah) */
  gridColStart12: number;
  isFrontPriorityZone: boolean; // Baris 1-3 dari depan
}

export const SEATING_TOTAL_ROWS = 6;
export const SEATING_MAIN_ROW_COUNT = 5;
export const SEATING_MAIN_COL_COUNT = 6;
export const SEATING_BACK_ROW_COUNT = 3;
export const SEATING_PRIORITY_MAX_ROW = 3;

/**
 * Daftar tetap nomor absen siswa dengan prioritas duduk di Baris 1-3 (depan)
 * karena kebutuhan penglihatan.
 *
 * Cara mengisi nanti saat data resmi sudah tersedia:
 * Masukkan nomor absen siswa (1-33, sesuai STUDENTS_DATA di constants/studentsData.ts),
 * contoh: export const FRONT_ROW_PRIORITY_ABSEN: number[] = [2, 9, 15, 24];
 */
export const FRONT_ROW_PRIORITY_ABSEN: number[] = [];

/**
 * Opsional: URL gambar latar bawaan untuk denah tempat duduk (mis. '/img/denah-kelas.jpg').
 * Kosongkan string jika ingin memakai denah editorial Putra Nirmala bawaan.
 */
export const DEFAULT_SEATING_BG_URL = '';

export const SEATING_LOCAL_STORAGE_KEY = 'kelas_xb_seating_chart_v1';

/**
 * Formasi tetap 33 meja tunggal Kelas XB:
 * - Baris 1 s.d. 5: 6 meja tunggal per baris (30 kursi)
 * - Baris 6 (belakang): 3 meja tunggal tambahan sejajar di tengah (3 kursi)
 */
export const SEAT_LAYOUT: SeatSlot[] = (() => {
  const slots: SeatSlot[] = [];
  let seatNumber = 1;

  for (let row = 1; row <= SEATING_MAIN_ROW_COUNT; row++) {
    for (let col = 1; col <= SEATING_MAIN_COL_COUNT; col++) {
      slots.push({
        seatId: `R${row}C${col}`,
        seatNumber,
        row,
        col,
        gridColStart12: (col - 1) * 2 + 1, // 1, 3, 5, 7, 9, 11
        isFrontPriorityZone: row <= SEATING_PRIORITY_MAX_ROW
      });
      seatNumber += 1;
    }
  }

  // Baris 6: 3 meja tunggal di tengah (kolom 4-5, 6-7, 8-9 pada grid 12 kolom)
  for (let col = 1; col <= SEATING_BACK_ROW_COUNT; col++) {
    slots.push({
      seatId: `R6C${col}`,
      seatNumber,
      row: 6,
      col,
      gridColStart12: 4 + (col - 1) * 2, // 4, 6, 8
      isFrontPriorityZone: false
    });
    seatNumber += 1;
  }

  return slots;
})();

export const SEAT_BY_ID: Record<string, SeatSlot> = Object.fromEntries(
  SEAT_LAYOUT.map(slot => [slot.seatId, slot])
);

export const VALID_SEAT_IDS = new Set<string>(SEAT_LAYOUT.map(slot => slot.seatId));
