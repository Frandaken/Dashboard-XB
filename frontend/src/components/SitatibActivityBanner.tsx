import React, { useState } from 'react';
import { CalendarDays, Clock, User, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { SitatibClassActivity } from '../types';
import { FormattedText } from './FormattedText';

const STORAGE_KEY = 'sitatib_activity_collapsed';

interface SitatibActivityBannerProps {
  activities: SitatibClassActivity[];
  todayISO?: string;
  onOpenSitatibActivities?: () => void;
}

export const SitatibActivityBanner: React.FC<SitatibActivityBannerProps> = ({
  activities,
  todayISO,
  onOpenSitatibActivities
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (!activities || activities.length === 0) return null;

  const toggleCollapsed = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  return (
    <section
      aria-label="Jadwal Kegiatan Kelas SITATIB"
      className="w-full rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0 overflow-hidden animate-fade-in"
    >
      {/* Collapsible bulletin header strip (Sentence case, no middle-dots) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        aria-controls="sitatib-activity-content"
        onClick={toggleCollapsed}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCollapsed();
          }
        }}
        className={`px-3.5 py-2.5 ${
          isCollapsed ? '' : 'border-b border-[#DCE2EF] dark:border-[#252D40]'
        } bg-[#F3EFFC] dark:bg-[#1E1930] hover:bg-[#EAE3FA] dark:hover:bg-[#26203C] transition-colors flex items-center justify-between gap-2 cursor-pointer select-none`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-4 h-4 text-[#5B21B6] dark:text-[#DDD6FE] flex-shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-[#2E1065] dark:text-[#F5F3FF] truncate">
            Kegiatan kelas SITATIB
          </span>
          {isCollapsed && (
            <span className="text-xs font-bold text-[#5B21B6] dark:text-[#DDD6FE] tabular-nums whitespace-nowrap">
              ({activities.length})
            </span>
          )}
          <span className="hidden sm:inline text-xs font-medium text-[#5B21B6] dark:text-[#C4B5FD] whitespace-nowrap">
            Terpisah dari iCal
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {onOpenSitatibActivities && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onOpenSitatibActivities();
              }}
              className="text-xs font-bold text-[#4C1D95] dark:text-[#DDD6FE] hover:underline whitespace-nowrap shrink-0 cursor-pointer px-2 py-0.5 rounded"
            >
              Semua kegiatan
            </button>
          )}
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#4C1D95] dark:text-[#DDD6FE]"
            title={isCollapsed ? 'Tampilkan Kegiatan SITATIB' : 'Sembunyikan Kegiatan SITATIB'}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
            />
          </span>
        </div>
      </div>

      {/* Collapsible hairline-divided activity entries */}
      <div
        id="sitatib-activity-content"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden">
          <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
            {activities.map(act => {
              const isExpanded = expandedId === act.id;
              const isPast = Boolean(act.isPast || (todayISO && act.endDate < todayISO));
              const hasDesc = Boolean(act.description && act.description.trim().length > 0);
              const isLongDesc = Boolean(act.description && act.description.length > 140);

              return (
                <article key={act.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                        <span className="font-bold text-[#5B21B6] dark:text-[#DDD6FE]">
                          SITATIB
                        </span>
                        {act.className && <span>{act.className}</span>}
                        <span className="tabular-nums font-semibold">{act.dateLabel}</span>
                        {isPast && (
                          <span className="font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
                            Sudah berlalu
                          </span>
                        )}
                      </div>

                      <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#FFFFFF] leading-snug">
                        {act.title}
                      </h3>

                      {(act.timeLabel || act.organizer) && (
                        <div className="flex items-center gap-3 flex-wrap text-xs sm:text-[13px] text-[#3B4459] dark:text-[#C3CCDF] pt-0.5">
                          {act.timeLabel && (
                            <span className="inline-flex items-center gap-1 tabular-nums text-[#4C1D95] dark:text-[#DDD6FE] font-bold">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{act.timeLabel}</span>
                            </span>
                          )}
                          {act.organizer && (
                            <span className="inline-flex items-center gap-1 font-medium">
                              <User className="w-3.5 h-3.5" />
                              <span>{act.organizer}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {act.sourceUrl && (
                      <a
                        href={act.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isCollapsed ? -1 : 0}
                        title="Buka entri di Portal SITATIB"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>SITATIB</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {hasDesc && (
                    <div className="mt-1.5 text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed bg-[#F4F6FA] dark:bg-[#1D2333] px-3 py-2 rounded-lg border border-[#DCE2EF] dark:border-[#252D40]">
                      <div className={!isExpanded && isLongDesc ? 'line-clamp-3' : ''}>
                        <FormattedText content={act.description!} />
                      </div>
                      {isLongDesc && (
                        <button
                          type="button"
                          tabIndex={isCollapsed ? -1 : 0}
                          onClick={() => setExpandedId(isExpanded ? null : act.id)}
                          className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-[#5B21B6] dark:text-[#DDD6FE] hover:underline cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <span>Ringkas</span>
                              <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <span>Selengkapnya</span>
                              <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
