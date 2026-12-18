export type LearningStatus = 'normal' | 'libur' | 'pjj' | 'non-kbm';

export interface DoaSchedule {
  tanggal: string;
  isoDate: string;
  hari: string;
  bacaanInjil: string;
  bab: string;
  ayat: string;
  doaPagi: string;
  renungan: string;
  malaikatTuhan: string;
  doaPenutup: string;
  tugasMalaikatTuhan?: boolean;
  learningStatus?: LearningStatus;
  learningStatusLabel?: string;
}

export interface MbgSchedule {
  tanggal: string;
  isoDate: string;
  hari: string;
  petugas: string[];
}

export interface PiketSchedule {
  hari: string;
  petugas: string[];
}

export interface IceBreakingSchedule {
  tanggal: string;
  isoDate: string;
  hari: string;
  pelajaranPertama: string;
  petugas: string[];
}

export type TaskType = 'sumatif' | 'pr' | 'agenda';

export interface TaskAttachment {
  filename?: string;
  url: string;
  mimeType?: string;
}

export interface PeriodItem {
  time: string;
  cleanName: string;
  summary?: string;
  rawSummary?: string;
  hasTask?: boolean;
  taskType?: TaskType;
  taskText?: string;
  taskTitle?: string;
  taskDetails?: string;
  hasDetails?: boolean;
  location?: string;
  attachment?: TaskAttachment;
}

export interface TaskSubEntry {
  id?: string;
  time?: string;
  taskType?: TaskType;
  taskText: string;
  taskTitle?: string;
  taskDetails?: string;
  hasDetails?: boolean;
  attachment?: TaskAttachment;
}

export interface TaskItem {
  id?: string;
  subject: string;
  taskType?: TaskType;
  taskText: string;
  taskTitle?: string;
  taskDetails?: string;
  hasDetails?: boolean;
  time?: string;
  dueDate?: string;
  attachment?: TaskAttachment;
  entries?: TaskSubEntry[];
}

export interface KasWeekColumn {
  colIndex: number;
  dateStr: string;   // e.g. "24"
  monthName: string; // e.g. "Jul 26"
  label: string;     // e.g. "24 Jul 26"
  isoDate: string;   // e.g. "2026-07-24"
  isElapsed: boolean;// date <= today
}

export interface KasStudentEntry {
  absen: number;
  nama: string;
  payments: Record<number, number>; // colIndex -> amount in Rupiah (e.g. 3000)
  totalBayar: number;               // in Rupiah
  targetWajib: number;              // in Rupiah (activeWeeksCount * 3000)
  tunggakan: number;                // in Rupiah (Math.max(0, targetWajib - totalBayar))
  lebihBayar: number;               // in Rupiah (Math.max(0, totalBayar - targetWajib))
  status: 'lunas' | 'nunggak' | 'lebih';
  rekapSheet: number;               // in Rupiah from sheet column 31
}

export interface KasPengeluaranItem {
  id: string;
  tanggal: string;
  barang: string;
  kuantitas: number;
  hargaSatuan: number;
  hargaTotal: number;
  saldo: string;
  bukti: string;
}

export interface KasPendapatanLainItem {
  id: string;
  tanggal: string;
  keterangan: string;
  jumlah: number;
  bukti: string;
}

export interface KasRekapBulan {
  bulan: string;
  nominal: number;
}

export interface KasRekapSummary {
  saldoTotal: number;
  totalPendapatan: number;
  totalPengeluaran: number;
  kasSemesterGanjil: number;
  kasSemesterGenap: number;
  pendapatanLain: number;
  pengeluaranPerBulan: KasRekapBulan[];
}

export interface KasDataStore {
  weeks: KasWeekColumn[];
  students: KasStudentEntry[];
  activeWeeksCount: number;
  targetWajibPerStudent: number;
  totalKasTerkumpul: number;
  totalTunggakan: number;
  ratePerWeek: number;
  valuePerUnit: number;
  pengeluaranList: KasPengeluaranItem[];
  pendapatanLainList: KasPendapatanLainItem[];
  rekapSummary: KasRekapSummary;
  lastUpdated?: string;
}

export type KasPaymentVerificationMode = 'manual_spreadsheet';

export interface KasPaymentConfig {
  enabled: boolean;
  providerType: 'qris';
  bankName: string;
  merchantName: string;
  accountHolder?: string;
  nmid?: string;
  weeklyRate: number;
  qrisImageUrl: string | null;
  hasQrisImage: boolean;
  imageSource?: 'env' | 'file' | 'none';
  treasurerWhatsapp?: string;
  customNote?: string;
  verificationMode: KasPaymentVerificationMode;
  verificationNotice: string;
}

export interface CalendarEventNotice {
  id: string;
  title: string;
  description?: string;
  location?: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // inclusive last ISO date YYYY-MM-DD
  isAllDay: boolean;
  isMultiDay: boolean;
  totalDays: number;
  dayIndex: number; // 1-based index (e.g. 1 for Hari ke-1 dari 3)
  attachment?: TaskAttachment;
}

export interface SitatibAttachment {
  id: string;
  label: string;
  kind: 'pdf' | 'image' | 'file' | 'link';
  url: string;
  sourceUrl?: string;
}

export interface SitatibAnnouncement {
  id: string;
  title: string;
  content: string;
  publishedAt?: string;
  category?: string;
  isPinned?: boolean;
  sourceUrl?: string;
  attachments?: SitatibAttachment[];
}

export interface SitatibRuleItem {
  id: string;
  codeOrNumber: string;
  category: string;
  title: string;
  description: string;
  points?: number;
  pointType?: 'pelanggaran' | 'penghargaan' | 'info';
}

export interface SitatibDiscoveredSection {
  label: string;
  path: string;
}

export interface SitatibClassActivity {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD (inclusive)
  dateLabel: string;
  timeLabel?: string;
  className?: string;
  organizer?: string;
  description?: string;
  isPast?: boolean;
  sourceUrl?: string;
}

export interface SitatibOverviewData {
  configured: boolean;
  authenticated: boolean;
  syncedAt: string;
  academicYearLabel?: string;
  announcements: SitatibAnnouncement[];
  rules: SitatibRuleItem[];
  activities?: SitatibClassActivity[];
  discoveredSections?: SitatibDiscoveredSection[];
  error?: string;
}

export interface WebsiteAgendaItem {
  id: string;
  isoDate: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD (inclusive)
  day: string;
  month: string;
  range: string;
  title: string;
  category: string;
  timeLabel?: string;
  description: string;
  sourceUrl: string;
}

export interface ClassDataStore {
  doaByDate: Record<string, DoaSchedule>;
  mbgByDate: Record<string, MbgSchedule>;
  piketByDow: Record<string, PiketSchedule>;
  iceBreakingByDate: Record<string, IceBreakingSchedule>;
  pelajaranByDate: Record<string, PeriodItem[]>;
  tasksByDate: Record<string, TaskItem[]>;
  eventNoticesByDate: Record<string, CalendarEventNotice[]>;
  sitatibActivitiesByDate?: Record<string, SitatibClassActivity[]>;
  websiteAgendaByDate?: Record<string, WebsiteAgendaItem[]>;
  birthdayByMonthDay: Record<string, string[]>;
  kasData?: KasDataStore;
  sitatibData?: SitatibOverviewData;
}

