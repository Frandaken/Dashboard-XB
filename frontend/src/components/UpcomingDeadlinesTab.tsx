import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  FileImage,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { TaskItem, TaskAttachment } from '../types';
import { getUpcomingDeadlines, UpcomingDeadlineItem } from '../utils/taskUtils';
import { getCurrentWIBTimeHHMM } from '../utils/iceBreakingUtils';
import { FormattedText } from './FormattedText';

export type { UpcomingDeadlineItem };

interface UpcomingDeadlinesTabProps {
  tasksByDate: Record<string, TaskItem[]>;
  todayISO: string;
  currentTimeWIB?: string;
  onSelectDate: (iso: string) => void;
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
  onSwitchToSchedule: () => void;
  darkMode?: boolean;
}

export const UpcomingDeadlinesTab: React.FC<UpcomingDeadlinesTabProps> = ({
  tasksByDate,
  todayISO,
  currentTimeWIB,
  onSelectDate,
  onOpenAttachment,
  onSwitchToSchedule,
  darkMode: _darkMode
}) => {
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});

  const toggleTask = (key: string) => {
    setExpandedTasks(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const curTime = currentTimeWIB || getCurrentWIBTimeHHMM();

  const { displayedUpcoming: upcomingDeadlines, totalCount: totalUpcomingCount } = useMemo(() => {
    return getUpcomingDeadlines(tasksByDate, todayISO, curTime, 3);
  }, [tasksByDate, todayISO, curTime]);

  const getRelativeDueLabel = (daysUntil: number) => {
    if (daysUntil === 0) {
      return {
        label: 'Hari Ini',
        color: 'bg-[#FFE4E6] dark:bg-[#3B1520] text-[#9F1239] dark:text-[#FDA4AF] border-[#FDA4AF]/70 dark:border-[#9F1239]'
      };
    }
    if (daysUntil === 1) {
      return {
        label: 'Besok',
        color: 'bg-[#FEF3C7] dark:bg-[#36270B] text-[#92400E] dark:text-[#FDE68A] border-[#F59E0B]/50 dark:border-[#92400E]'
      };
    }
    if (daysUntil === 2) {
      return {
        label: 'Lusa (2 hari lagi)',
        color: 'bg-[#FEF3C7] dark:bg-[#2A1F08] text-[#92400E] dark:text-[#FDE68A] border-[#F59E0B]/40 dark:border-[#92400E]/70'
      };
    }
    return {
      label: `${daysUntil} hari lagi`,
      color: 'bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
    };
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.2,
        ease: [0.16, 1, 0.3, 1]
      }
    }
  };

  if (upcomingDeadlines.length === 0) {
    return (
      <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-colors">
        <div className="w-12 h-12 rounded-xl bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/30 dark:border-[#6EE7B7]/30 flex items-center justify-center mb-3.5">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-editorial font-bold text-lg text-[#0F1420] dark:text-[#FFFFFF]">
          Tidak ada tenggat mendatang
        </h3>
        <p className="text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF] max-w-md mt-1 mb-4 leading-relaxed">
          Semua tugas dan sumatif telah selesai atau belum ada penugasan baru di jadwal kelas.
        </p>
        <button
          type="button"
          onClick={onSwitchToSchedule}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#46558F] dark:bg-[#5969A4] text-white hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] transition-colors cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          <span>Kembali ke agenda harian</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Header Banner */}
      <div className="bg-[#FFF9E6] dark:bg-[#231A0A] rounded-xl p-3.5 border border-[#B45309]/45 dark:border-[#FBBF24]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] dark:bg-[#36270B] border border-[#F59E0B]/45 dark:border-[#92400E] flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-[#92400E] dark:text-[#FDE68A]" />
          </div>
          <div>
            <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#FFFFFF] tracking-tight tabular-nums">
              {totalUpcomingCount > 3
                ? `3 dari ${totalUpcomingCount} tenggat terdekat`
                : totalUpcomingCount === 1
                ? '1 tenggat penugasan terdekat'
                : `${totalUpcomingCount} tenggat penugasan terdekat`}
            </h3>
            <p className="text-xs sm:text-[13px] text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
              {totalUpcomingCount > 3
                ? `Menampilkan 3 tugas terdekat dari total ${totalUpcomingCount} tenggat mendatang`
                : totalUpcomingCount === 1
                ? 'Terdapat 1 penugasan terdekat di masa mendatang'
                : `Daftar ${totalUpcomingCount} penugasan dan penilaian terdekat`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSwitchToSchedule}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C2754] dark:text-[#E8EEFF] bg-white dark:bg-[#161B27] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Lihat agenda harian</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Deadline Sheet */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] divide-y divide-[#CBD3E4] dark:divide-[#2E374E] overflow-hidden"
      >
        {upcomingDeadlines.map((item, index) => {
          const itemKey = item.id || `deadline_${item.isoDate}_${index}_${item.subject}`;
          const isExpanded = !!expandedTasks[itemKey];
          const isSumatif = item.taskType === 'sumatif';
          const relativeDue = getRelativeDueLabel(item.daysUntil);

          const title = item.taskTitle || (item.taskText ? item.taskText.split('\n')[0] : '');
          const details = item.taskDetails || (item.taskText && item.taskText.includes('\n')
            ? item.taskText.split('\n').slice(1).join('\n').trim()
            : '');
          const hasDetails = item.hasDetails !== undefined ? item.hasDetails : !!details;

          const isNextImmediate = index === 0;

          return (
            <motion.div
              key={itemKey}
              variants={itemVariants}
              className={`p-3.5 sm:p-4 flex flex-col justify-between transition-colors ${
                isNextImmediate && isSumatif
                  ? 'bg-[#FFF7F8] dark:bg-[#1F1116]'
                  : isNextImmediate
                  ? 'bg-[#FFFDF5] dark:bg-[#1D180C]'
                  : ''
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[#DCE2EF] dark:border-[#252D40]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold tabular-nums bg-[#46558F] dark:bg-[#5969A4] text-white">
                      {index + 1}
                    </span>

                    <span className="text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#FFFFFF]">
                      {item.subject}
                    </span>

                    {isSumatif ? (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#FFE4E6] dark:bg-[#3B1520] text-[#9F1239] dark:text-[#FDA4AF] border border-[#FDA4AF]/70 dark:border-[#9F1239] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Sumatif</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#FEF3C7] dark:bg-[#36270B] text-[#92400E] dark:text-[#FDE68A] border border-[#F59E0B]/50 dark:border-[#92400E]">
                        PR / Tugas
                      </span>
                    )}

                    {isNextImmediate && (
                      <span className="text-xs font-bold text-[#46558F] dark:text-[#9FB0EC]">
                        Paling dekat
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border tabular-nums ${relativeDue.color}`}>
                      {relativeDue.label}
                    </span>
                    {item.time && (
                      <span className="flex items-center gap-1 text-xs font-bold text-[#263159] dark:text-[#DCE3F9] tabular-nums">
                        <Clock className="w-3 h-3" />
                        {item.time}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-[13px] text-[#3B4459] dark:text-[#C3CCDF] mb-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    Jatuh tempo:{' '}
                    <strong className="text-[#0F1420] dark:text-[#FFFFFF] font-bold">
                      {item.formattedDate}
                    </strong>
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2 mt-1">
                  <div
                    onClick={hasDetails ? () => toggleTask(itemKey) : undefined}
                    className={`text-sm sm:text-base leading-snug flex-1 ${
                      isSumatif
                        ? 'font-bold text-[#0F1420] dark:text-[#FFFFFF]'
                        : 'font-semibold text-[#0F1420] dark:text-[#F8FAFC]'
                    } ${
                      hasDetails ? 'cursor-pointer hover:text-[#46558F] dark:hover:text-[#9FB0EC] transition-colors' : ''
                    }`}
                  >
                    <FormattedText content={title} inline />
                  </div>

                  {hasDetails && (
                    <button
                      type="button"
                      onClick={() => toggleTask(itemKey)}
                      aria-expanded={isExpanded}
                      aria-label={isExpanded ? 'Tutup rincian tugas' : 'Buka rincian tugas'}
                      className="flex items-center gap-1 text-xs font-bold text-[#92400E] dark:text-[#FDE68A] bg-[#FEF3C7] dark:bg-[#36270B] hover:bg-[#FDE68A] dark:hover:bg-[#47330E] px-2 py-0.5 rounded-md border border-[#F59E0B]/50 dark:border-[#92400E] transition-colors cursor-pointer select-none flex-shrink-0"
                    >
                      <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>

                {hasDetails && isExpanded && (
                  <div className="mt-2.5 text-xs sm:text-[13px] text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed bg-[#F4F6FA] dark:bg-[#1D2333] p-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] animate-fade-in font-normal">
                    <FormattedText content={details} />
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40] flex items-center justify-between gap-2 flex-wrap">
                <div>
                  {item.attachment ? (
                    <button
                      type="button"
                      onClick={() => onOpenAttachment?.(item.attachment!, item.subject)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8EDF9] text-[#1C2754] dark:bg-[#222B4A] dark:text-[#E8EEFF] border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 hover:bg-[#DCE4F7] dark:hover:bg-[#2B375E] transition-colors cursor-pointer"
                    >
                      <FileImage className="w-3.5 h-3.5" />
                      <span>Lampiran: {item.attachment.filename || 'Lihat berkas'}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                      Urutan {index + 1}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectDate(item.isoDate);
                    onSwitchToSchedule();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] border border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#5969A4] transition-colors cursor-pointer"
                  title={`Buka agenda hari ${item.dowName}, ${item.formattedDate}`}
                >
                  <span>Buka di jadwal</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};
