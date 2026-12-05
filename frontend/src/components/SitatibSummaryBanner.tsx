import React, { useMemo, useState } from 'react';
import { Bell, CalendarDays, ChevronDown, ChevronRight, Paperclip, Scale } from 'lucide-react';
import { SitatibAttachment, SitatibOverviewData } from '../types';
import { sortSitatibAnnouncementsByNearestDate } from '../utils/sitatibUtils';

const STORAGE_KEY = 'sitatib_announcement_collapsed';

interface SitatibSummaryBannerProps {
  data?: SitatibOverviewData | null;
  onOpenModal: (initialTab?: 'announcements' | 'rules' | 'activities') => void;
  onOpenAttachment?: (attachment: SitatibAttachment, announcementTitle?: string) => void;
}

export const SitatibSummaryBanner: React.FC<SitatibSummaryBannerProps> = ({
  data,
  onOpenModal,
  onOpenAttachment
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const sortedAnnouncements = useMemo(
    () => sortSitatibAnnouncementsByNearestDate(data?.announcements),
    [data?.announcements]
  );

  if (!data || sortedAnnouncements.length === 0) {
    return null;
  }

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

  const topAnnouncements = sortedAnnouncements.slice(0, 2);
  const rulesCount = data.rules?.length ?? 0;
  const activitiesCount = data.activities?.length ?? 0;

  return (
    <section
      aria-label="Pengumuman SITATIB Terbaru"
      className="w-full rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0 overflow-hidden animate-fade-in"
    >
      {/* Collapsible bulletin header strip (Sentence case, no middle-dots) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        aria-controls="sitatib-summary-content"
        onClick={toggleCollapsed}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCollapsed();
          }
        }}
        className={`px-3.5 py-2.5 ${
          isCollapsed ? '' : 'border-b border-[#DCE2EF] dark:border-[#252D40]'
        } flex items-center justify-between gap-3 bg-[#ECEFF6] dark:bg-[#1C2232] hover:bg-[#E4E9F4] dark:hover:bg-[#232B3F] transition-colors cursor-pointer select-none`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate">
            Pengumuman SITATIB
          </span>
          {isCollapsed && (
            <span className="text-xs font-bold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums whitespace-nowrap">
              ({sortedAnnouncements.length})
            </span>
          )}
          {data.academicYearLabel && (
            <span className="hidden sm:inline text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap">
              {data.academicYearLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {activitiesCount > 0 && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onOpenModal('activities');
              }}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#5B21B6] dark:text-[#DDD6FE] hover:bg-white/70 dark:hover:bg-[#2B3349] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span className="tabular-nums">Kegiatan ({activitiesCount})</span>
            </button>
          )}
          {rulesCount > 0 && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onOpenModal('rules');
              }}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] hover:bg-white/70 dark:hover:bg-[#2B3349] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span className="tabular-nums">Tata Tertib ({rulesCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onOpenModal('announcements');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold text-[#1C2754] dark:text-[#C9D6FF] hover:bg-white/80 dark:hover:bg-[#2B3349] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="tabular-nums">Lihat semua ({sortedAnnouncements.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#3B4459] dark:text-[#C3CCDF]"
            title={isCollapsed ? 'Tampilkan Pengumuman SITATIB' : 'Sembunyikan Pengumuman SITATIB'}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
            />
          </span>
        </div>
      </div>

      {/* Collapsible hairline-divided announcement rows */}
      <div
        id="sitatib-summary-content"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden">
          <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
            {topAnnouncements.map(item => {
              const attachments = item.attachments || [];
              const primaryAtt = attachments.find(a => a.kind === 'pdf') || attachments[0];
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={isCollapsed ? -1 : 0}
                  onClick={() => onOpenModal('announcements')}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenModal('announcements');
                    }
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] transition-colors flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-x-2.5 gap-y-0.5 text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium flex-wrap">
                      {item.isPinned && (
                        <span className="font-bold text-[#92400E] dark:text-[#FDE68A]">
                          Disematkan
                        </span>
                      )}
                      <span>{item.category || 'Informasi Sekolah'}</span>
                      {item.publishedAt && (
                        <span className="tabular-nums font-semibold">{item.publishedAt}</span>
                      )}
                      {primaryAtt && onOpenAttachment && (
                        <button
                          type="button"
                          tabIndex={isCollapsed ? -1 : 0}
                          onClick={e => {
                            e.stopPropagation();
                            onOpenAttachment(primaryAtt, item.title);
                          }}
                          className="inline-flex items-center gap-1 text-[#46558F] dark:text-[#9FB0EC] font-bold hover:underline cursor-pointer"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>
                            {attachments.length > 1
                              ? `${attachments.length} lampiran`
                              : primaryAtt.kind === 'pdf'
                              ? 'Lihat PDF'
                              : 'Lihat lampiran'}
                          </span>
                        </button>
                      )}
                    </div>
                    <p className="text-sm sm:text-[15px] font-bold text-[#0F1420] dark:text-[#FFFFFF] leading-snug mt-0.5 line-clamp-1">
                      {item.title}
                    </p>
                    {item.content && (
                      <p className="text-xs sm:text-[13px] text-[#3B4459] dark:text-[#C3CCDF] line-clamp-1 mt-0.5">
                        {item.content}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#3B4459] dark:text-[#C3CCDF] self-center flex-shrink-0" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
