import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, PartyPopper, FileImage, Maximize2, Minimize2, BookOpen } from 'lucide-react';
import { DoaSchedule, MbgSchedule, PiketSchedule, PeriodItem, IceBreakingSchedule, TaskAttachment } from '../types';
import { getWIBDateParts } from '../utils/dateUtils';
import { isTaskTimePassed } from '../utils/taskUtils';
import { FormattedText } from './FormattedText';

interface ScheduleBlocksProps {
  mbg?: MbgSchedule;
  piket?: PiketSchedule;
  doa?: DoaSchedule;
  pelajaran?: PeriodItem[];
  dowName: string;
  iceBreaking?: IceBreakingSchedule;
  compact?: boolean;
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
  isoDate?: string;
  isToday?: boolean;
  scrollableLayout?: boolean;
  onSwipePrevDay?: () => void;
  onSwipeNextDay?: () => void;
}

export const ScheduleBlocks: React.FC<ScheduleBlocksProps> = ({
  mbg,
  piket,
  doa,
  pelajaran = [],
  dowName,
  iceBreaking,
  compact = false,
  onOpenAttachment,
  isoDate,
  isToday,
  scrollableLayout = true
}) => {
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});
  const [isScheduleExpanded, setIsScheduleExpanded] = useState<boolean>(false);

  // Live timer for real-time active lesson progress
  const [nowWIB, setNowWIB] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowWIB(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isScheduleExpanded) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsScheduleExpanded(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isScheduleExpanded]);

  const wibInfo = getWIBDateParts(nowWIB);
  const [nowH, nowM, nowS] = wibInfo.timeStr.split(':').map(Number);
  const nowTotalMinutes = nowH * 60 + nowM + (nowS || 0) / 60;

  const effectiveIsToday = isToday !== undefined
    ? isToday
    : (isoDate ? isoDate === wibInfo.iso : dowName.toLowerCase() === wibInfo.dowName.toLowerCase());

  interface PeriodTimeInfo {
    startMinutes: number;
    endMinutes: number;
    durationMinutes: number;
    startStr: string;
    endStr: string;
  }

  const parsePeriodTime = (timeStr?: string): PeriodTimeInfo | null => {
    if (!timeStr) return null;
    const rangeMatch = timeStr.match(/(\d{1,2})[:.](\d{2})\s*(?:[-–—]|s\/d|\bto\b)\s*(\d{1,2})[:.](\d{2})/i);
    if (rangeMatch) {
      const h1 = parseInt(rangeMatch[1], 10);
      const m1 = parseInt(rangeMatch[2], 10);
      const h2 = parseInt(rangeMatch[3], 10);
      const m2 = parseInt(rangeMatch[4], 10);
      const startMinutes = h1 * 60 + m1;
      let endMinutes = h2 * 60 + m2;
      if (endMinutes < startMinutes) endMinutes += 24 * 60;
      const durationMinutes = Math.max(1, endMinutes - startMinutes);
      return {
        startMinutes,
        endMinutes,
        durationMinutes,
        startStr: `${String(h1).padStart(2, '0')}:${String(m1).padStart(2, '0')}`,
        endStr: `${String(h2).padStart(2, '0')}:${String(m2).padStart(2, '0')}`
      };
    }
    const singleMatch = timeStr.match(/(\d{1,2})[:.](\d{2})/);
    if (singleMatch) {
      const h1 = parseInt(singleMatch[1], 10);
      const m1 = parseInt(singleMatch[2], 10);
      const startMinutes = h1 * 60 + m1;
      const durationMinutes = 40;
      const endMinutes = startMinutes + durationMinutes;
      const h2 = Math.floor(endMinutes / 60) % 24;
      const m2 = endMinutes % 60;
      return {
        startMinutes,
        endMinutes,
        durationMinutes,
        startStr: `${String(h1).padStart(2, '0')}:${String(m1).padStart(2, '0')}`,
        endStr: `${String(h2).padStart(2, '0')}:${String(m2).padStart(2, '0')}`
      };
    }
    return null;
  };

  const toggleTaskExpand = (key: string) => {
    setExpandedTasks(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const bacaanText = doa
    ? [doa.bacaanInjil, doa.bab && doa.ayat ? `${doa.bab}:${doa.ayat}` : ''].filter(Boolean).join(' ')
    : '';

  const isFriday = dowName.toLowerCase() === 'jumat' || dowName.toLowerCase() === 'jum\'at';

  const isLiterasiOrSenam = (p: PeriodItem) => {
    const textToCheck = `${p.cleanName} ${p.rawSummary || ''} ${p.summary || ''}`.toLowerCase();
    return textToCheck.includes('literasi') || textToCheck.includes('senam');
  };

  const totalJamPelajaran = isFriday
    ? pelajaran.filter(p => !isLiterasiOrSenam(p)).length
    : pelajaran.length;

  let academicCounter = 0;
  const sessionNumbers = pelajaran.map((p, idx) => {
    const isNonAcademicFriday = isFriday && isLiterasiOrSenam(p);
    if (!isFriday) return idx + 1;
    if (isNonAcademicFriday) return 0;
    academicCounter += 1;
    return academicCounter;
  });

  const hasMbg = Boolean(mbg && mbg.petugas && mbg.petugas.length > 0);
  const hasIceBreaking = Boolean(iceBreaking && iceBreaking.petugas && iceBreaking.petugas.length > 0);
  const hasDoa = Boolean(doa && (doa.bacaanInjil || doa.doaPagi || doa.renungan || doa.malaikatTuhan || doa.doaPenutup));
  const hasAnyDuty = hasMbg || Boolean(piket) || hasIceBreaking || hasDoa;

  // Slot 1 priority when MBG is absent: Ice Breaking, then Doa & Liturgi
  const slot1Type: 'mbg' | 'iceBreaking' | 'doa' | null = hasMbg
    ? 'mbg'
    : hasIceBreaking
    ? 'iceBreaking'
    : hasDoa
    ? 'doa'
    : null;

  const cellPadding = compact ? 'p-3' : 'p-3.5 sm:p-4';

  const renderMbgSection = () => {
    if (!mbg || !mbg.petugas || mbg.petugas.length === 0) return null;
    return (
      <div id="card-mbg" className={`${cellPadding} flex flex-col justify-start`}>
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h3
            className={
              compact
                ? 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-xs sm:text-sm tracking-tight'
                : 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-sm sm:text-base tracking-tight'
            }
          >
            Makan Bergizi Gratis (MBG)
          </h3>
          <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap">
            Petugas harian
          </span>
        </div>

        <div className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
          {mbg.petugas.map((name, i) => (
            <span
              key={i}
              className={
                compact
                  ? 'px-2.5 py-1 rounded-md bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-xs sm:text-sm border border-[#CBD3E4] dark:border-[#2E374E]'
                  : 'px-3.5 py-1.5 rounded-lg bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-sm sm:text-base md:text-lg border border-[#CBD3E4] dark:border-[#2E374E]'
              }
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderIceBreakingSection = () => {
    if (!iceBreaking || !iceBreaking.petugas || iceBreaking.petugas.length === 0) return null;
    return (
      <div
        id="card-ice-breaking"
        className={`${cellPadding} bg-[#F1F7F4] dark:bg-[#11231B] flex flex-col justify-start`}
      >
        <div className="flex items-baseline justify-between gap-2 mb-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <PartyPopper className={`${compact ? 'w-4 h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} text-[#1E4335] dark:text-[#6EE7B7] flex-shrink-0`} />
            <h3
              className={
                compact
                  ? 'font-editorial text-[#10291F] dark:text-[#D1FAE5] font-bold text-xs sm:text-sm tracking-tight'
                  : 'font-editorial text-[#10291F] dark:text-[#D1FAE5] font-bold text-sm sm:text-base tracking-tight'
              }
            >
              Petugas Ice Breaking
            </h3>
          </div>
          {iceBreaking.pelajaranPertama && (
            <span className="text-xs font-semibold text-[#1E4335] dark:text-[#6EE7B7]">
              Jam pertama: {iceBreaking.pelajaranPertama}
            </span>
          )}
        </div>

        <div className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
          {iceBreaking.petugas.map((name, i) => (
            <span
              key={i}
              className={
                compact
                  ? 'px-2.5 py-1 rounded-md bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-xs sm:text-sm border border-[#1E4335]/35 dark:border-[#6EE7B7]/35'
                  : 'px-3.5 py-1.5 rounded-lg bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-sm sm:text-base md:text-lg border border-[#1E4335]/35 dark:border-[#6EE7B7]/35'
              }
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderPiketSection = () => {
    if (!piket) return null;
    return (
      <div id="card-piket" className={`${cellPadding} flex flex-col justify-start`}>
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h3
            className={
              compact
                ? 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-xs sm:text-sm tracking-tight'
                : 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-sm sm:text-base tracking-tight'
            }
          >
            Piket Kebersihan
          </h3>
          <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap">
            Hari {dowName}
          </span>
        </div>

        {piket.petugas && piket.petugas.length > 0 ? (
          <div className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
            {piket.petugas.map((name, i) => (
              <span
                key={i}
                className={
                  compact
                    ? 'px-2.5 py-1 rounded-md bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-xs sm:text-sm border border-[#CBD3E4] dark:border-[#2E374E]'
                    : 'px-3.5 py-1.5 rounded-lg bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#FFFFFF] font-bold text-sm sm:text-base md:text-lg border border-[#CBD3E4] dark:border-[#2E374E]'
                }
              >
                {name}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[#3B4459] dark:text-[#C3CCDF] text-xs sm:text-sm py-1 font-medium">
            Tidak ada jadwal piket kebersihan pada hari {dowName}.
          </p>
        )}
      </div>
    );
  };

  const renderDoaSection = (isSlot1 = false) => {
    if (!doa) return null;
    return (
      <div id="card-doa" className={`${cellPadding} flex flex-col justify-start gap-3`}>
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <h3
            className={
              compact
                ? 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-xs sm:text-sm tracking-tight'
                : 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-sm sm:text-base tracking-tight'
            }
          >
            Doa &amp; Petugas Liturgi
          </h3>
        </div>

        {/* Dedicated Dim-Screen High-Contrast Focal Spotlight for Bacaan Injil */}
        {bacaanText && (
          <div
            id="bacaan-injil-spotlight"
            className={`rounded-xl bg-[#46558F] dark:bg-[#232F5C] border-[1.5px] border-[#38467A] dark:border-[#8FA2E6] text-white ${
              compact ? 'px-3 py-2' : 'px-4 py-3 sm:px-5 sm:py-3.5'
            } flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4`}
          >
            <div className="flex items-center gap-2 text-[#E2E8FA] dark:text-[#C9D6FF] flex-shrink-0">
              <BookOpen className={compact ? 'w-4 h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} />
              <span className={compact ? 'text-xs font-bold' : 'text-xs sm:text-sm font-bold'}>
                Bacaan Injil
              </span>
            </div>
            <p
              className={`font-editorial font-bold text-white tracking-tight leading-snug ${
                compact
                  ? 'text-base sm:text-lg'
                  : 'text-xl sm:text-2xl lg:text-[26px]'
              }`}
            >
              {bacaanText}
            </p>
          </div>
        )}

        {/* Liturgical Duty Columns — High Contrast & Large Names for Distance Reading */}
        <div
          className={`grid ${isSlot1 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'} ${
            compact ? 'gap-2' : 'gap-2.5'
          }`}
        >
          {[
            { label: 'Doa Pagi', name: doa.doaPagi },
            { label: 'Renungan', name: doa.renungan },
            { label: 'Malaikat Tuhan', name: doa.malaikatTuhan },
            { label: 'Doa Penutup', name: doa.doaPenutup }
          ].map((role, idx) => {
            const isMalaikatWithTugas = role.label === 'Malaikat Tuhan' && Boolean(doa.tugasMalaikatTuhan);
            return (
              <div
                key={idx}
                className={`${compact ? 'rounded-lg px-2.5 py-2' : 'rounded-lg px-3 py-2.5'} flex flex-col justify-between ${
                  isMalaikatWithTugas
                    ? 'bg-[#E6F2EC] dark:bg-[#132B21] border-2 border-[#1E4335] dark:border-[#6EE7B7]'
                    : 'bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span
                    className={`${compact ? 'text-[11px]' : 'text-xs'} font-semibold ${
                      isMalaikatWithTugas
                        ? 'text-[#143328] dark:text-[#A7F3D0]'
                        : 'text-[#3B4459] dark:text-[#C3CCDF]'
                    }`}
                  >
                    {role.label}
                  </span>
                  {isMalaikatWithTugas && (
                    <span
                      className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#1E4335] dark:bg-[#6EE7B7] text-white dark:text-[#0B1F17] leading-none"
                      title="Tugas Malaikat Tuhan Aktif"
                    >
                      Tugas aktif
                    </span>
                  )}
                </div>
                <span
                  className={`${
                    compact
                      ? 'font-bold text-xs sm:text-sm truncate mt-1'
                      : isSlot1
                      ? 'font-bold text-sm sm:text-base truncate mt-1.5'
                      : 'font-bold text-sm sm:text-base md:text-lg truncate mt-1.5'
                  } ${
                    isMalaikatWithTugas
                      ? 'text-[#0D231B] dark:text-[#FFFFFF]'
                      : 'text-[#0F1420] dark:text-[#FFFFFF]'
                  }`}
                >
                  {role.name || '-'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      id="schedule-blocks-grid"
      className={`relative flex flex-col ${compact ? 'gap-2.5' : 'gap-3'} ${
        scrollableLayout ? '' : 'flex-1 min-h-0'
      }`}
    >
      {/* TIER 2: UNIFIED DAILY DUTY & LITURGY LEDGER SHEET (Zero cards-within-cards stacking) */}
      {hasAnyDuty && (
        <section
          aria-label="Petugas Harian dan Doa Liturgi"
          className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl overflow-hidden flex-shrink-0 transition-colors"
        >
          {/* Row 1: Slot 1 (MBG / Ice Breaking / Doa) + Piket Kebersihan */}
          {(slot1Type !== null || piket) && (
            <div
              className={`grid ${
                slot1Type !== null && piket
                  ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#CBD3E4] dark:divide-[#2E374E]'
                  : 'grid-cols-1'
              }`}
            >
              {slot1Type === 'mbg' && renderMbgSection()}
              {slot1Type === 'iceBreaking' && renderIceBreakingSection()}
              {slot1Type === 'doa' && renderDoaSection(true)}
              {renderPiketSection()}
            </div>
          )}

          {/* Optional Row: Ice Breaking if not already in Slot 1 */}
          {hasIceBreaking && slot1Type !== 'iceBreaking' && (
            <div className="border-t border-[#CBD3E4] dark:border-[#2E374E]">
              {renderIceBreakingSection()}
            </div>
          )}

          {/* Row 2: Doa & Petugas Liturgi + Bacaan Injil Spotlight if not already in Slot 1 */}
          {hasDoa && slot1Type !== 'doa' && (
            <div className="border-t border-[#CBD3E4] dark:border-[#2E374E]">
              {renderDoaSection(false)}
            </div>
          )}
        </section>
      )}

      {/* TIER 1 (FOCAL ANCHOR): JADWAL PELAJARAN BOARD */}
      <section
        id="card-pelajaran"
        aria-label="Jadwal Pelajaran"
        className={`bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl ${
          compact ? 'p-3' : 'p-3.5 sm:p-4'
        } ${
          scrollableLayout
            ? 'flex flex-col transition-colors'
            : 'flex-1 min-h-0 flex flex-col transition-colors overflow-hidden'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#DCE2EF] dark:border-[#252D40] flex-shrink-0 flex-wrap">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h3
              className={
                compact
                  ? 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-sm sm:text-base tracking-tight'
                  : 'font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-base sm:text-lg tracking-tight'
              }
            >
              Jadwal Pelajaran
            </h3>
            <span className="text-xs sm:text-sm font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
              {totalJamPelajaran} sesi pelajaran
            </span>
          </div>

          {!compact && (
            <button
              type="button"
              onClick={() => setIsScheduleExpanded(true)}
              aria-label="Perluas tampilan jadwal pelajaran"
              title="Perluas tampilan jadwal pelajaran"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] hover:border-[#5969A4] dark:hover:border-[#8FA2E6] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
              <span>Perluas</span>
            </button>
          )}
        </div>

        {(() => {
          const renderPelajaranItems = (inExpandedModal: boolean) => (
            <div
              className={
                inExpandedModal
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5'
                  : compact
                  ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 overflow-y-auto flex-1 pr-1'
                  : scrollableLayout
                  ? 'grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3'
                  : 'grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 overflow-y-auto flex-1 pr-1'
              }
            >
              {pelajaran.map((p, idx) => {
                const isNonAcademicFriday = isFriday && isLiterasiOrSenam(p);
                const sessionNumber = sessionNumbers[idx] ?? idx + 1;

                const timeInfo = parsePeriodTime(p.time);
                let status: 'active' | 'upcoming' | 'completed' | 'not-today' = 'not-today';
                let progressPercent = 0;

                if (timeInfo) {
                  if (!effectiveIsToday) {
                    status = 'not-today';
                  } else if (nowTotalMinutes >= timeInfo.startMinutes && nowTotalMinutes < timeInfo.endMinutes) {
                    status = 'active';
                    const elapsedMin = nowTotalMinutes - timeInfo.startMinutes;
                    progressPercent = Math.min(100, Math.max(0, (elapsedMin / timeInfo.durationMinutes) * 100));
                  } else if (nowTotalMinutes < timeInfo.startMinutes) {
                    status = 'upcoming';
                    progressPercent = 0;
                  } else {
                    status = 'completed';
                    progressPercent = 100;
                  }
                }

                const isTaskExpired = effectiveIsToday && isTaskTimePassed(
                  { time: p.time, taskText: p.taskText, taskTitle: p.taskTitle, taskDetails: p.taskDetails },
                  isoDate || wibInfo.iso,
                  wibInfo.iso,
                  wibInfo.timeStr.slice(0, 5)
                );
                const hasActiveTask = p.hasTask && !isTaskExpired;

                const containerClasses =
                  status === 'active'
                    ? 'border-2 border-[#46558F] dark:border-[#8FA2E6] bg-[#E8EDF9] dark:bg-[#1E2746]'
                    : hasActiveTask
                    ? p.taskType === 'sumatif'
                      ? 'border-[1.5px] border-[#BE123C]/60 dark:border-[#FB7185]/60 bg-[#FFF5F6] dark:bg-[#241218]'
                      : p.taskType === 'pr'
                      ? 'border-[1.5px] border-[#B45309]/55 dark:border-[#FBBF24]/50 bg-[#FFFBF0] dark:bg-[#221A0B]'
                      : 'border-[1.5px] border-[#0369A1]/45 dark:border-[#38BDF8]/45 bg-[#F2F9FD] dark:bg-[#10202E]'
                    : isNonAcademicFriday
                    ? 'border border-[#1E4335]/35 dark:border-[#6EE7B7]/35 bg-[#F1F7F4] dark:bg-[#11231B]'
                    : 'border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F8FAFD] dark:bg-[#1B2130]';

                return (
                  <div
                    key={`${p.cleanName}-${p.time}-${idx}`}
                    className={`rounded-xl flex flex-col justify-between transition-colors duration-150 ${
                      compact ? 'p-2.5' : 'p-3.5'
                    } ${containerClasses}`}
                  >
                    <div>
                      {/* Header: Session Index, Time & Semantic State */}
                      <div className="flex items-center justify-between gap-1.5 mb-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`${
                              compact
                                ? 'w-5 h-5 rounded text-xs font-bold'
                                : 'w-6 h-6 sm:w-7 sm:h-7 rounded-md text-xs sm:text-sm font-bold'
                            } flex items-center justify-center flex-shrink-0 tabular-nums ${
                              status === 'active'
                                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                                : isNonAcademicFriday
                                ? 'bg-[#1E4335] dark:bg-[#1E4D3B] text-white dark:text-[#A7F3D0]'
                                : 'bg-[#DFE5F2] dark:bg-[#283148] text-[#0F1420] dark:text-[#FFFFFF]'
                            }`}
                            title={isNonAcademicFriday ? 'Kegiatan Pembiasaan (Jam ke-0)' : `Jam Pelajaran ke-${sessionNumber}`}
                          >
                            {sessionNumber}
                          </span>
                          <span
                            className={`${
                              compact
                                ? 'text-xs font-bold tabular-nums'
                                : 'text-xs sm:text-sm md:text-base font-bold tabular-nums'
                            } ${
                              status === 'active'
                                ? 'text-[#1A2552] dark:text-[#FFFFFF]'
                                : 'text-[#263159] dark:text-[#DCE3F9]'
                            }`}
                          >
                            {p.time}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {status === 'active' && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#46558F] dark:bg-[#5969A4] text-white whitespace-nowrap">
                              Sedang berlangsung
                            </span>
                          )}

                          {hasActiveTask && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${
                                p.taskType === 'sumatif'
                                  ? 'bg-[#FFE4E6] dark:bg-[#3B1520] text-[#9F1239] dark:text-[#FDA4AF] border border-[#FDA4AF]/70 dark:border-[#9F1239]'
                                  : p.taskType === 'pr'
                                  ? 'bg-[#FEF3C7] dark:bg-[#36270B] text-[#92400E] dark:text-[#FDE68A] border border-[#F59E0B]/50 dark:border-[#92400E]'
                                  : 'bg-[#E0F2FE] dark:bg-[#0F2A3F] text-[#075985] dark:text-[#BAE6FD] border border-[#38BDF8]/50 dark:border-[#075985]'
                              }`}
                            >
                              {p.taskType === 'sumatif' ? 'Sumatif' : p.taskType === 'pr' ? 'PR' : 'Agenda'}
                            </span>
                          )}

                          {isNonAcademicFriday && !hasActiveTask && (
                            <span className="text-[11px] font-bold text-[#1E4335] dark:text-[#6EE7B7] whitespace-nowrap">
                              Pembiasaan
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Subject Title — High Contrast & Large for Distance Reading */}
                      <div
                        className={
                          compact
                            ? 'font-bold text-sm leading-snug line-clamp-2 my-0.5'
                            : 'font-bold text-base sm:text-lg md:text-xl leading-snug line-clamp-2 my-1'
                        }
                        title={p.summary || p.cleanName}
                      >
                        <span
                          className={
                            status === 'active'
                              ? 'text-[#0E1638] dark:text-[#FFFFFF]'
                              : 'text-[#0F1420] dark:text-[#FFFFFF]'
                          }
                        >
                          {p.cleanName}
                        </span>
                      </div>

                      {/* Task Notice if present and active */}
                      {hasActiveTask && (p.taskTitle || p.taskText) ? (() => {
                        const taskKey = `${p.cleanName}_${p.time}_${idx}`;
                        const isExpanded = !!expandedTasks[taskKey];
                        const title = p.taskTitle || (p.taskText ? p.taskText.split('\n')[0] : '');
                        const details = p.taskDetails || (p.taskText && p.taskText.includes('\n')
                          ? p.taskText.split('\n').slice(1).join('\n').trim()
                          : '');
                        const hasDetails = p.hasDetails !== undefined ? p.hasDetails : !!details;
                        const isSumatif = p.taskType === 'sumatif';
                        const isPr = p.taskType === 'pr';

                        const boxBg = isSumatif
                          ? 'bg-white dark:bg-[#190D11] border-[#FDA4AF]/80 dark:border-[#881337]'
                          : isPr
                          ? 'bg-white dark:bg-[#1B1408] border-[#F59E0B]/55 dark:border-[#78350F]'
                          : 'bg-white dark:bg-[#0D1A26] border-[#7DD3FC]/70 dark:border-[#075985]';

                        const labelColor = isSumatif
                          ? 'text-[#9F1239] dark:text-[#FDA4AF]'
                          : isPr
                          ? 'text-[#92400E] dark:text-[#FDE68A]'
                          : 'text-[#075985] dark:text-[#BAE6FD]';

                        const labelText = isSumatif ? 'Sumatif:' : isPr ? 'PR:' : 'Agenda:';

                        return (
                          <div className={`mt-2.5 p-2.5 rounded-lg border text-xs sm:text-[13px] ${boxBg}`}>
                            <div className="flex items-start justify-between gap-2">
                              <div
                                onClick={hasDetails ? () => toggleTaskExpand(taskKey) : undefined}
                                className={`font-medium leading-snug break-words flex-1 ${
                                  hasDetails ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
                                }`}
                              >
                                <strong className={`font-bold mr-1 ${labelColor}`}>{labelText}</strong>
                                <span className={isSumatif ? 'font-bold text-[#0F1420] dark:text-[#FFFFFF]' : 'text-[#0F1420] dark:text-[#F8FAFC]'}>
                                  <FormattedText content={title} inline />
                                </span>
                              </div>
                              {hasDetails && (
                                <button
                                  type="button"
                                  onClick={() => toggleTaskExpand(taskKey)}
                                  aria-expanded={isExpanded}
                                  aria-label={isExpanded ? 'Tutup detail penugasan' : 'Lihat detail penugasan'}
                                  className="flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#5969A4] text-[#0F1420] dark:text-[#F8FAFC] transition-colors duration-150 cursor-pointer flex-shrink-0"
                                >
                                  <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
                                  <ChevronDown
                                    className={`w-3 h-3 transition-transform duration-150 ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {hasDetails && isExpanded && (
                              <div className="mt-2 pt-2 border-t border-[#DCE2EF] dark:border-[#252D40] text-xs sm:text-[13px] text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed animate-fade-in font-normal">
                                <FormattedText content={details} />
                              </div>
                            )}

                            {p.attachment && (
                              <div className="mt-2 pt-2 border-t border-[#DCE2EF] dark:border-[#252D40]">
                                <button
                                  type="button"
                                  onClick={() => onOpenAttachment?.(p.attachment!, p.cleanName)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] hover:bg-[#DCE4F7] dark:hover:bg-[#2B375E] text-[#1C2754] dark:text-[#E8EEFF] border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 text-xs font-semibold transition-colors duration-150 cursor-pointer"
                                >
                                  <FileImage className="w-3.5 h-3.5" />
                                  <span>Lampiran: {p.attachment.filename || 'Lihat Gambar'}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })() : null}
                    </div>

                    {/* Thick High-Contrast Linear Progress Bar for Active Lesson */}
                    {status === 'active' && (
                      <div className="mt-3 pt-2 border-t border-[#5969A4]/30 dark:border-[#8FA2E6]/30">
                        <div className="flex items-center justify-between text-xs font-bold text-[#1C2754] dark:text-[#E8EEFF] mb-1 tabular-nums">
                          <span>Progres sesi</span>
                          <span>{Math.round(progressPercent)}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#CBD5EE] dark:bg-[#2E3B66] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#46558F] dark:bg-[#9FB0EC] transition-[width] duration-500 ease-out"
                            style={{ width: `${Math.max(4, progressPercent)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );

          return (
            <>
              {pelajaran && pelajaran.length > 0 ? (
                renderPelajaranItems(false)
              ) : (
                <p className="text-[#3B4459] dark:text-[#C3CCDF] text-xs sm:text-sm py-2 font-medium">
                  Tidak ada jadwal mata pelajaran untuk hari ini.
                </p>
              )}

              {!compact && isScheduleExpanded && typeof document !== 'undefined' && createPortal(
                <div
                  className="fixed inset-0 z-[45] modal-backdrop-tint flex items-center justify-center p-3 sm:p-5 lg:p-8 animate-fade-in"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Tampilan Diperluas Jadwal Pelajaran Hari ${dowName}`}
                  onClick={() => setIsScheduleExpanded(false)}
                >
                  <div
                    className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0 flex-wrap">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h3 className="font-editorial text-[#0F1420] dark:text-[#F8FAFC] font-bold text-lg sm:text-xl tracking-tight">
                          Jadwal Pelajaran, Hari {dowName}
                        </h3>
                        <span className="text-xs sm:text-sm font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                          {totalJamPelajaran} sesi pelajaran
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsScheduleExpanded(false)}
                        aria-label="Perkecil tampilan jadwal pelajaran"
                        title="Perkecil tampilan (Esc)"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] hover:border-[#5969A4] text-[#0F1420] dark:text-[#F8FAFC] text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer"
                      >
                        <Minimize2 className="w-4 h-4" />
                        <span>Perkecil</span>
                      </button>
                    </div>

                    <div className="p-4 sm:p-5 overflow-y-auto flex-1">
                      {pelajaran && pelajaran.length > 0 ? (
                        renderPelajaranItems(true)
                      ) : (
                        <p className="text-[#3B4459] dark:text-[#C3CCDF] text-sm py-4 text-center font-medium">
                          Tidak ada jadwal mata pelajaran untuk hari ini.
                        </p>
                      )}
                    </div>
                  </div>
                </div>,
                document.body
              )}
            </>
          );
        })()}
      </section>
    </div>
  );
};
