import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowLeft,
  Wallet,
  ClipboardCheck,
  Copy,
  Check,
  Cake,
  HeartHandshake,
  Utensils,
  BookMarked,
  ChevronRight
} from 'lucide-react';
import { ClassDataStore } from '../types';
import { Student, STUDENTS_DATA, PIKET_SCHEDULE_MAP } from '../constants/studentsData';
import { MONTH_ID } from '../constants/demoData';
import { parseISODateParts } from '../utils/dateUtils';
import { copyTextToClipboard } from '../utils/summaryFormatter';

export interface StudentSummaryData {
  student: Student;
  kas?: {
    totalBayar: number;
    targetWajib: number;
    tunggakan: number;
    lebihBayar: number;
    status: 'lunas' | 'nunggak' | 'lebih';
    payments?: Record<number, number>;
  };
  piket: {
    day: string;
    partners: Student[];
  };
  iceBreaking: Array<{
    isoDate: string;
    formattedDate: string;
    hari: string;
    pelajaranPertama: string;
    petugas: string[];
    isPast: boolean;
  }>;
  mbg: Array<{
    isoDate: string;
    formattedDate: string;
    hari: string;
    petugas: string[];
    isPast: boolean;
  }>;
  doa: Array<{
    isoDate: string;
    formattedDate: string;
    hari: string;
    roles: string[];
    isPast: boolean;
  }>;
  birthday?: string;
}

export function isStudentNameMatch(text: string, student: Student): boolean {
  if (!text) return false;
  const t = text.toLowerCase().trim();
  const nama = student.nama.toLowerCase();
  const panggilan = student.panggilan.toLowerCase();

  if (t === nama || t === panggilan) return true;
  if (t.includes(panggilan)) return true;
  if (nama.includes(t)) return true;

  const studentWords = nama.split(/\s+/);
  const textWords = t.split(/[\s,;&/]+/);
  return textWords.some(tw => studentWords.includes(tw) || tw === panggilan);
}

export function buildStudentSummary(
  student: Student,
  dataStore: ClassDataStore,
  activeTodayISO: string
): StudentSummaryData {
  const kasStudent = dataStore.kasData?.students.find(
    s => s.absen === student.absen || isStudentNameMatch(s.nama, student)
  );

  const piketDay = PIKET_SCHEDULE_MAP[student.absen] || 'Belum Dijadwalkan';
  const piketPartners = STUDENTS_DATA.filter(
    s => s.absen !== student.absen && PIKET_SCHEDULE_MAP[s.absen] === piketDay
  );

  const iceBreakingMatches: StudentSummaryData['iceBreaking'] = [];
  if (dataStore.iceBreakingByDate) {
    Object.keys(dataStore.iceBreakingByDate)
      .sort()
      .forEach(iso => {
        const entry = dataStore.iceBreakingByDate[iso];
        if (!entry || !entry.petugas) return;
        const isMatch = entry.petugas.some(p => isStudentNameMatch(p, student));
        if (isMatch) {
          const dateInfo = parseISODateParts(iso);
          iceBreakingMatches.push({
            isoDate: iso,
            formattedDate: dateInfo.formattedDate,
            hari: entry.hari,
            pelajaranPertama: entry.pelajaranPertama,
            petugas: entry.petugas,
            isPast: iso < activeTodayISO
          });
        }
      });
  }

  const mbgMatches: StudentSummaryData['mbg'] = [];
  if (dataStore.mbgByDate) {
    Object.keys(dataStore.mbgByDate)
      .sort()
      .forEach(iso => {
        const entry = dataStore.mbgByDate[iso];
        if (!entry || !entry.petugas) return;
        const isMatch = entry.petugas.some(p => isStudentNameMatch(p, student));
        if (isMatch) {
          const dateInfo = parseISODateParts(iso);
          mbgMatches.push({
            isoDate: iso,
            formattedDate: dateInfo.formattedDate,
            hari: entry.hari,
            petugas: entry.petugas,
            isPast: iso < activeTodayISO
          });
        }
      });
  }

  const doaMatches: StudentSummaryData['doa'] = [];
  if (dataStore.doaByDate) {
    Object.keys(dataStore.doaByDate)
      .sort()
      .forEach(iso => {
        const entry = dataStore.doaByDate[iso];
        if (!entry) return;
        const roles: string[] = [];
        if (entry.doaPagi && isStudentNameMatch(entry.doaPagi, student)) roles.push('Doa Pagi');
        if (entry.renungan && isStudentNameMatch(entry.renungan, student)) roles.push('Renungan');
        if (entry.malaikatTuhan && isStudentNameMatch(entry.malaikatTuhan, student)) {
          roles.push('Malaikat Tuhan');
        }
        if (entry.doaPenutup && isStudentNameMatch(entry.doaPenutup, student)) {
          roles.push('Doa Penutup');
        }
        if (entry.bacaanInjil && isStudentNameMatch(entry.bacaanInjil, student)) {
          roles.push('Bacaan Injil');
        }

        if (roles.length > 0) {
          const dateInfo = parseISODateParts(iso);
          doaMatches.push({
            isoDate: iso,
            formattedDate: dateInfo.formattedDate,
            hari: entry.hari,
            roles,
            isPast: iso < activeTodayISO
          });
        }
      });
  }

  let birthdayStr: string | undefined;
  if (dataStore.birthdayByMonthDay) {
    for (const mdKey of Object.keys(dataStore.birthdayByMonthDay)) {
      const names = dataStore.birthdayByMonthDay[mdKey] || [];
      if (names.some(n => isStudentNameMatch(n, student))) {
        const [mStr, dStr] = mdKey.split('-');
        const m = parseInt(mStr, 10);
        const d = parseInt(dStr, 10);
        birthdayStr = `${d} ${MONTH_ID[m - 1]}`;
        break;
      }
    }
  }

  return {
    student,
    kas: kasStudent
      ? {
          totalBayar: kasStudent.totalBayar,
          targetWajib: kasStudent.targetWajib,
          tunggakan: kasStudent.tunggakan,
          lebihBayar: kasStudent.lebihBayar,
          status: kasStudent.status,
          payments: kasStudent.payments
        }
      : undefined,
    piket: {
      day: piketDay,
      partners: piketPartners
    },
    iceBreaking: iceBreakingMatches,
    mbg: mbgMatches,
    doa: doaMatches,
    birthday: birthdayStr
  };
}

export function formatStudentSummaryText(summary: StudentSummaryData): string {
  const s = summary.student;
  const lines = [
    `👤 *Ringkasan Siswa: ${s.nama} (${s.panggilan})*`,
    `No. Absen: ${s.absen} | Jenis Kelamin: ${s.gender === 'L' ? 'Laki-laki' : 'Perempuan'}`,
    `Kelas XB SMA Putra Nirmala`,
    '',
    `🧹 *Jadwal Piket Kebersihan:* Hari ${summary.piket.day}`,
    `Rekan Piket: ${summary.piket.partners.map(p => `${p.panggilan} (#${p.absen})`).join(', ') || '-'}`,
    ''
  ];

  if (summary.kas) {
    lines.push(`💰 *Buku Kas Murid:*`);
    lines.push(
      `- Status: ${
        summary.kas.status === 'lunas'
          ? 'Lunas'
          : summary.kas.status === 'lebih'
          ? 'Lebih Bayar'
          : 'Menunggak'
      }`
    );
    lines.push(`- Total Bayar: Rp ${summary.kas.totalBayar.toLocaleString('id-ID')}`);
    lines.push(`- Target Wajib: Rp ${summary.kas.targetWajib.toLocaleString('id-ID')}`);
    if (summary.kas.tunggakan > 0) {
      lines.push(`- Tunggakan: Rp ${summary.kas.tunggakan.toLocaleString('id-ID')}`);
    }
    lines.push('');
  }

  if (summary.iceBreaking.length > 0) {
    lines.push(`🎲 *Jadwal Petugas Ice Breaking:*`);
    summary.iceBreaking.forEach(ib => {
      lines.push(`- ${ib.formattedDate} (${ib.hari}): ${ib.petugas.join(', ')}`);
    });
    lines.push('');
  }

  if (summary.mbg.length > 0) {
    lines.push(`🍱 *Jadwal Petugas MBG:*`);
    summary.mbg.forEach(m => {
      lines.push(`- ${m.formattedDate} (${m.hari}): ${m.petugas.join(', ')}`);
    });
    lines.push('');
  }

  if (summary.doa.length > 0) {
    lines.push(`🙏 *Jadwal Petugas Doa & Renungan:*`);
    summary.doa.forEach(d => {
      lines.push(`- ${d.formattedDate} (${d.hari}): ${d.roles.join(', ')}`);
    });
    lines.push('');
  }

  if (summary.birthday) {
    lines.push(`🎂 *Hari Ulang Tahun:* ${summary.birthday}`);
  }

  return lines.join('\n');
}

interface StudentProfileViewProps {
  summary: StudentSummaryData;
  dataStore: ClassDataStore;
  onBack: () => void;
  onClose: () => void;
  onSelectDate?: (isoDate: string) => void;
  onSelectStudent?: (student: Student) => void;
  backLabel?: string;
  backTitle?: string;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  summary,
  dataStore,
  onBack,
  onClose,
  onSelectDate,
  onSelectStudent,
  backLabel = 'Kembali ke Pencarian',
  backTitle = 'Kembali ke hasil pencarian'
}) => {
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  useEffect(() => {
    setCopiedNotification(null);
  }, [summary.student.absen]);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(formatStudentSummaryText(summary));
    if (ok) {
      setCopiedNotification(`Data ${summary.student.panggilan} tersalin`);
      setTimeout(() => setCopiedNotification(null), 2000);
    }
  };

  const handleJumpDate = (isoDate: string) => {
    if (onSelectDate) {
      onSelectDate(isoDate);
      onClose();
    }
  };

  const absenStr = String(summary.student.absen).padStart(2, '0');

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#F4F6FA] dark:bg-[#0E1118] animate-fade-in">
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 bg-white dark:bg-[#161B27] flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0"
            title={backTitle}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Kembali</span>
          </button>

          <div className="w-10 h-10 rounded-lg bg-[#46558F] dark:bg-[#5969A4] text-white flex items-center justify-center font-bold text-sm tabular-nums flex-shrink-0">
            {absenStr}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-editorial font-bold text-[#0F1420] dark:text-white leading-tight truncate">
                {summary.student.nama}
              </h3>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]">
                {summary.student.panggilan}
              </span>
            </div>
            <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 tabular-nums">
              Absen {summary.student.absen},{' '}
              {summary.student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}, Kelas XB
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            title="Salin Ringkasan Siswa"
            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold transition-micro cursor-pointer inline-flex items-center gap-1.5 ${
              copiedNotification
                ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#BBD8C9] dark:border-[#24523E]'
                : 'bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
            }`}
          >
            {copiedNotification ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salin Data</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil siswa"
            className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Editorial Body */}
      <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
        {/* Sheet 1: Kas Murid + Piket & Profil Ringkas */}
        <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
          {/* Left Pane: Buku Kas Murid */}
          <div className="p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7]" />
                  <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                    Buku Kas Murid
                  </h4>
                </div>
                {summary.kas && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                      summary.kas.status === 'lunas'
                        ? 'bg-[#E6F2EC] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:text-[#6EE7B7] dark:border-[#24523E]'
                        : summary.kas.status === 'lebih'
                        ? 'bg-[#E8EDF9] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:text-[#B4C3F5] dark:border-[#39487A]'
                        : 'bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80'
                    }`}
                  >
                    {summary.kas.status === 'lunas'
                      ? 'Lunas'
                      : summary.kas.status === 'lebih'
                      ? 'Lebih Bayar'
                      : 'Menunggak'}
                  </span>
                )}
              </div>

              {summary.kas ? (
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#3B4459] dark:text-[#C3CCDF]">Total dibayar</span>
                    <span className="font-bold tabular-nums text-[#0F1420] dark:text-white">
                      Rp {summary.kas.totalBayar.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#3B4459] dark:text-[#C3CCDF]">Target wajib</span>
                    <span className="font-semibold tabular-nums text-[#0F1420] dark:text-[#F8FAFC]">
                      Rp {summary.kas.targetWajib.toLocaleString('id-ID')}
                    </span>
                  </div>
                  {summary.kas.tunggakan > 0 && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#DCE2EF] dark:border-[#252D40] font-bold text-rose-700 dark:text-rose-300">
                      <span>Sisa tunggakan</span>
                      <span className="tabular-nums">
                        Rp {summary.kas.tunggakan.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}
                  {summary.kas.lebihBayar > 0 && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#DCE2EF] dark:border-[#252D40] font-bold text-[#46558F] dark:text-[#9FB0EC]">
                      <span>Kelebihan bayar</span>
                      <span className="tabular-nums">
                        Rp {summary.kas.lebihBayar.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}

                  {dataStore.kasData?.weeks &&
                    dataStore.kasData.weeks.length > 0 &&
                    summary.kas.payments && (
                      <div className="pt-2.5 mt-2 border-t border-[#DCE2EF] dark:border-[#252D40]">
                        <div className="flex items-center justify-between text-[11px] text-[#3B4459] dark:text-[#C3CCDF] mb-1.5">
                          <span>Riwayat mingguan</span>
                          <span className="font-semibold tabular-nums text-[#0F1420] dark:text-[#F8FAFC]">
                            {
                              dataStore.kasData.weeks.filter(
                                w => (summary.kas!.payments![w.colIndex] || 0) >= 3000
                              ).length
                            }
                            /{dataStore.kasData.weeks.filter(w => w.isElapsed).length} lunas
                          </span>
                        </div>
                        <div className="flex items-center gap-[2px] overflow-x-auto no-scrollbar py-0.5">
                          {dataStore.kasData.weeks.map((w, i) => {
                            const amt = summary.kas!.payments![w.colIndex] || 0;
                            const isPaid = amt >= 3000;
                            const isPartial = amt > 0 && amt < 3000;
                            const isUnpaidPast = amt === 0 && w.isElapsed;

                            const prevW = dataStore.kasData!.weeks[i - 1];
                            const isNewMonth = prevW && prevW.monthName !== w.monthName;

                            const barClass = isPaid
                              ? 'bg-[#1E4335] dark:bg-[#34D399]'
                              : isPartial
                              ? 'bg-amber-500 dark:bg-amber-400'
                              : isUnpaidPast
                              ? 'bg-rose-600 dark:bg-rose-500'
                              : 'bg-[#DCE2EF] dark:bg-[#2E374E]';

                            return (
                              <span
                                key={w.colIndex}
                                title={`Minggu ${i + 1} (${w.label}): ${
                                  isPaid
                                    ? `Lunas (Rp ${amt.toLocaleString('id-ID')})`
                                    : isPartial
                                    ? `Kurang (Rp ${amt.toLocaleString('id-ID')})`
                                    : isUnpaidPast
                                    ? 'Menunggak (Rp 0)'
                                    : 'Belum Jatuh Tempo'
                                }`}
                                className={`w-1.5 h-3.5 rounded-2xs flex-shrink-0 ${
                                  isNewMonth ? 'ml-0.5' : ''
                                } ${barClass}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}
                </div>
              ) : (
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                  Belum ada catatan kas untuk siswa ini.
                </p>
              )}
            </div>
          </div>

          {/* Right Pane: Piket Kebersihan & Profil Ringkas */}
          <div className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                  <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                    Piket Kebersihan
                  </h4>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E]">
                  Hari {summary.piket.day}
                </span>
              </div>

              <div className="text-xs">
                <p className="text-[#3B4459] dark:text-[#C3CCDF] font-medium mb-1.5">
                  Rekan satu regu piket:
                </p>
                {summary.piket.partners.length === 0 ? (
                  <p className="text-[#4A556E] dark:text-[#A5B1CA]">Tidak ada rekan regu terdata</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {summary.piket.partners.map(p =>
                      onSelectStudent ? (
                        <button
                          key={p.absen}
                          type="button"
                          onClick={() => onSelectStudent(p)}
                          title={`Lihat profil ${p.nama}`}
                          className="px-2 py-1 rounded-md text-xs font-semibold tabular-nums bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#46558F] dark:hover:border-[#9FB0EC] hover:text-[#46558F] dark:hover:text-[#9FB0EC] transition-micro cursor-pointer"
                        >
                          {p.panggilan} ({p.absen})
                        </button>
                      ) : (
                        <span
                          key={p.absen}
                          className="px-2 py-1 rounded-md text-xs font-semibold tabular-nums bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E]"
                        >
                          {p.panggilan} ({p.absen})
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Birthday Row */}
            <div className="pt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#3B4459] dark:text-[#C3CCDF] font-medium">
                <Cake className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                <span>Ulang tahun</span>
              </span>
              <span className="font-bold text-[#0F1420] dark:text-white">
                {summary.birthday || 'Belum tercatat'}
              </span>
            </div>
          </div>
        </div>

        {/* Sheet 2: Penugasan Bergilir (Doa & Renungan, MBG, Ice Breaking) */}
        <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
          {/* Doa & Renungan */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                  Petugas Doa &amp; Renungan
                </h4>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
                {summary.doa.length} jadwal
              </span>
            </div>

            {summary.doa.length === 0 ? (
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                Belum ada jadwal doa atau renungan tercatat.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40] border border-[#DCE2EF] dark:border-[#252D40] rounded-lg overflow-hidden max-h-44 overflow-y-auto">
                {summary.doa.map((d, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!onSelectDate}
                    onClick={() => handleJumpDate(d.isoDate)}
                    className={`w-full text-left px-3 py-2.5 text-xs transition-micro flex items-center justify-between gap-2 ${
                      onSelectDate
                        ? 'cursor-pointer hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333]'
                        : ''
                    } ${
                      d.isPast
                        ? 'bg-[#F8FAFC] dark:bg-[#121622]'
                        : 'bg-[#E8EDF9]/45 dark:bg-[#222B4A]/45'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#0F1420] dark:text-white">
                          {d.hari}, {d.formattedDate}
                        </span>
                        {!d.isPast && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#46558F] dark:bg-[#5969A4] text-white">
                            Akan datang
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {d.roles.map((r, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white dark:bg-[#161B27] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    {onSelectDate && (
                      <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tugas MBG */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7]" />
                <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                  Petugas MBG
                </h4>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
                {summary.mbg.length} jadwal
              </span>
            </div>

            {summary.mbg.length === 0 ? (
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                Belum ada penugasan MBG (Makan Bergizi Gratis).
              </p>
            ) : (
              <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40] border border-[#DCE2EF] dark:border-[#252D40] rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                {summary.mbg.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!onSelectDate}
                    onClick={() => handleJumpDate(m.isoDate)}
                    className={`w-full text-left px-3 py-2.5 text-xs transition-micro flex items-center justify-between gap-2 ${
                      onSelectDate
                        ? 'cursor-pointer hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333]'
                        : ''
                    } ${
                      m.isPast
                        ? 'bg-[#F8FAFC] dark:bg-[#121622]'
                        : 'bg-[#E6F2EC]/55 dark:bg-[#132B21]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#0F1420] dark:text-white">
                          {m.hari}, {m.formattedDate}
                        </span>
                        {!m.isPast && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#1E4335] dark:bg-[#1F5C45] text-white">
                            Akan datang
                          </span>
                        )}
                      </div>
                      <p className="text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                        Petugas: {m.petugas.join(', ')}
                      </p>
                    </div>
                    {onSelectDate && (
                      <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tugas Ice Breaking */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                  Petugas Ice Breaking
                </h4>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
                {summary.iceBreaking.length} jadwal
              </span>
            </div>

            {summary.iceBreaking.length === 0 ? (
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                Belum ada penugasan ice breaking untuk siswa ini.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40] border border-[#DCE2EF] dark:border-[#252D40] rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                {summary.iceBreaking.map((ib, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!onSelectDate}
                    onClick={() => handleJumpDate(ib.isoDate)}
                    className={`w-full text-left px-3 py-2.5 text-xs transition-micro flex items-center justify-between gap-2 ${
                      onSelectDate
                        ? 'cursor-pointer hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333]'
                        : ''
                    } ${
                      ib.isPast
                        ? 'bg-[#F8FAFC] dark:bg-[#121622]'
                        : 'bg-[#E8EDF9]/45 dark:bg-[#222B4A]/45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#0F1420] dark:text-white">
                          {ib.hari}, {ib.formattedDate}
                        </span>
                        {!ib.isPast && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#46558F] dark:bg-[#5969A4] text-white">
                            Akan datang
                          </span>
                        )}
                      </div>
                      <p className="text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                        Petugas: {ib.petugas.join(', ')}
                      </p>
                    </div>
                    {onSelectDate && (
                      <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between text-xs flex-shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="text-[#46558F] dark:text-[#9FB0EC] font-semibold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] font-semibold transition-micro cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  );
};
