import React, { useState, useMemo } from 'react';
import { Clock, AlertCircle, AlertTriangle, ChevronDown, FileImage } from 'lucide-react';
import { TaskItem, TaskSubEntry, TaskAttachment, TaskType } from '../types';
import { FormattedText } from './FormattedText';

interface TaskBannerProps {
  tasks: TaskItem[];
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
}

const getTypePriority = (t?: TaskType) => (t === 'sumatif' ? 3 : t === 'pr' ? 2 : 1);

export const TaskBanner: React.FC<TaskBannerProps> = ({ tasks, onOpenAttachment }) => {
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});

  const displayTasks = useMemo(() => {
    const filtered = (tasks || []).filter(t => t.taskType !== 'agenda');
    const grouped = new Map<string, TaskItem[]>();
    const order: string[] = [];

    for (const t of filtered) {
      const key = (t.subject || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!grouped.has(key)) {
        grouped.set(key, []);
        order.push(key);
      }
      grouped.get(key)!.push(t);
    }

    return order.map(key => {
      const items = grouped.get(key)!;
      if (items.length === 1) return items[0];

      const subEntries: TaskSubEntry[] = [];
      for (const item of items) {
        if (item.entries && item.entries.length > 0) {
          subEntries.push(...item.entries);
        } else {
          subEntries.push({
            id: item.id,
            time: item.time,
            taskType: item.taskType,
            taskText: item.taskText,
            taskTitle: item.taskTitle,
            taskDetails: item.taskDetails,
            hasDetails: item.hasDetails,
            attachment: item.attachment
          });
        }
      }

      const mergedTimes = Array.from(
        new Set(items.map(i => (i.time || '').trim()).filter(Boolean))
      ).join(', ');
      const highestType = items.reduce<TaskType | undefined>(
        (best, cur) => (getTypePriority(cur.taskType) > getTypePriority(best) ? cur.taskType : best),
        items[0].taskType
      );

      return {
        ...items[0],
        id: items.map(i => i.id).filter(Boolean).join('__') || items[0].id,
        taskType: highestType,
        time: mergedTimes || items[0].time,
        entries: subEntries.length > 1 ? subEntries : undefined
      };
    });
  }, [tasks]);

  if (displayTasks.length === 0) return null;

  const toggleTask = (key: string) => {
    setExpandedTasks(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  return (
    <section
      id="task-banner"
      aria-label="Penugasan dan Penilaian"
      className="bg-[#FFF9E6] dark:bg-[#231A0A] border-[1.5px] border-[#B45309]/50 dark:border-[#FBBF24]/45 rounded-xl overflow-hidden transition-colors flex-shrink-0"
    >
      <div className="px-3.5 py-2.5 border-b border-[#B45309]/25 dark:border-[#FBBF24]/25 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#92400E] dark:text-[#FDE68A] flex-shrink-0" />
          <h3 className="font-editorial font-bold text-sm sm:text-base text-[#78350F] dark:text-[#FEF3C7] tracking-tight tabular-nums">
            Penugasan &amp; Penilaian ({displayTasks.length})
          </h3>
        </div>
        <span className="text-xs font-bold text-[#92400E] dark:text-[#FDE68A]">
          Perlu diperhatikan
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#B45309]/25 dark:divide-[#FBBF24]/20 bg-white dark:bg-[#161B27]">
        {displayTasks.map((task, i) => {
          const taskKey = task.id || `task_${i}_${task.subject}`;
          const isSumatif = task.taskType === 'sumatif';
          const hasMultipleEntries = Boolean(task.entries && task.entries.length > 1);

          const renderEntryBlock = (
            entry: {
              taskType?: TaskType;
              taskText: string;
              taskTitle?: string;
              taskDetails?: string;
              hasDetails?: boolean;
              time?: string;
              attachment?: TaskAttachment;
            },
            entryKey: string,
            showSubHeader: boolean
          ) => {
            const isExpanded = !!expandedTasks[entryKey];
            const entryIsSumatif = (entry.taskType || task.taskType) === 'sumatif';
            const title = entry.taskTitle || (entry.taskText ? entry.taskText.split('\n')[0] : '');
            const details = entry.taskDetails || (entry.taskText && entry.taskText.includes('\n')
              ? entry.taskText.split('\n').slice(1).join('\n').trim()
              : '');
            const hasDetails = entry.hasDetails !== undefined ? entry.hasDetails : !!details;

            return (
              <div
                key={entryKey}
                className={showSubHeader ? 'pt-2.5 mt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40] first:pt-0 first:mt-0 first:border-t-0' : ''}
              >
                {showSubHeader && (entry.time || entry.taskType) && (
                  <div className="flex items-center gap-2 mb-1 flex-wrap text-xs">
                    {entry.time && (
                      <span className="inline-flex items-center gap-1 font-bold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                        <Clock className="w-3 h-3" />
                        {entry.time}
                      </span>
                    )}
                    {entry.taskType && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                          entryIsSumatif
                            ? 'bg-[#FFE4E6] dark:bg-[#3B1520] text-[#9F1239] dark:text-[#FDA4AF]'
                            : 'bg-[#FEF3C7] dark:bg-[#36270B] text-[#92400E] dark:text-[#FDE68A]'
                        }`}
                      >
                        {entryIsSumatif ? 'Sumatif' : 'PR'}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div
                    onClick={hasDetails ? () => toggleTask(entryKey) : undefined}
                    className={`text-sm sm:text-[15px] leading-snug flex-1 ${
                      entryIsSumatif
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
                      onClick={() => toggleTask(entryKey)}
                      aria-expanded={isExpanded}
                      aria-label={isExpanded ? 'Tutup detail penugasan' : 'Lihat detail penugasan'}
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
                  <div className="mt-2 pt-2 text-xs sm:text-[13px] text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed bg-[#F4F6FA] dark:bg-[#1D2333] p-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] animate-fade-in font-normal">
                    <FormattedText content={details} />
                  </div>
                )}

                {entry.attachment && (
                  <div className="mt-2 pt-2 border-t border-[#DCE2EF] dark:border-[#252D40]">
                    <button
                      type="button"
                      onClick={() => onOpenAttachment?.(entry.attachment!, task.subject)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8EDF9] text-[#1C2754] dark:bg-[#222B4A] dark:text-[#E8EEFF] border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 hover:bg-[#DCE4F7] dark:hover:bg-[#2B375E] transition-colors cursor-pointer"
                    >
                      <FileImage className="w-3.5 h-3.5" />
                      <span>Lampiran: {entry.attachment.filename || 'Lihat gambar'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          };

          return (
            <div
              key={taskKey}
              className={`p-3.5 flex flex-col justify-between ${
                isSumatif ? 'bg-[#FFF7F8] dark:bg-[#1E1116]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#0F1420] dark:text-[#FFFFFF]">
                      {task.subject}
                    </span>

                    {isSumatif ? (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#FFE4E6] dark:bg-[#3B1520] text-[#9F1239] dark:text-[#FDA4AF] border border-[#FDA4AF]/70 dark:border-[#9F1239] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Sumatif</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#FEF3C7] dark:bg-[#36270B] text-[#92400E] dark:text-[#FDE68A] border border-[#F59E0B]/50 dark:border-[#92400E]">
                        PR
                      </span>
                    )}

                    {hasMultipleEntries && (
                      <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                        {task.entries!.length} tugas
                      </span>
                    )}
                  </div>

                  {task.time && (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#263159] dark:text-[#DCE3F9] tabular-nums">
                      <Clock className="w-3 h-3" />
                      {task.time}
                    </span>
                  )}
                </div>

                {hasMultipleEntries ? (
                  <div>
                    {task.entries!.map((entry, subIdx) =>
                      renderEntryBlock(entry, `${taskKey}_sub_${subIdx}`, true)
                    )}
                  </div>
                ) : (
                  renderEntryBlock(task, taskKey, false)
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
