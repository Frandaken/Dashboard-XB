import React, { useState } from 'react';
import { Globe, Clock, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { WebsiteAgendaItem } from '../types';
import { FormattedText } from './FormattedText';

const STORAGE_KEY = 'website_agenda_collapsed';

interface WebsiteAgendaBannerProps {
  items: WebsiteAgendaItem[];
  todayISO?: string;
}

export const WebsiteAgendaBanner: React.FC<WebsiteAgendaBannerProps> = ({ items, todayISO }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (!items || items.length === 0) return null;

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
      aria-label="Agenda Kegiatan Website SMA Putra Nirmala"
      className="w-full rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0 overflow-hidden animate-fade-in"
    >
      {/* Collapsible bulletin header strip in Putra Nirmala Slate Blue */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        aria-controls="website-agenda-content"
        onClick={toggleCollapsed}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCollapsed();
          }
        }}
        className={`px-3.5 py-2.5 ${
          isCollapsed ? '' : 'border-b border-[#DCE2EF] dark:border-[#252D40]'
        } bg-[#E8EDF9] dark:bg-[#1D2542] hover:bg-[#DCE4F7] dark:hover:bg-[#242F52] transition-colors flex items-center justify-between gap-2 cursor-pointer select-none`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-[#1C2754] dark:text-[#F8FAFC] truncate">
            Agenda website
          </span>
          {isCollapsed && (
            <span className="text-xs font-bold text-[#46558F] dark:text-[#9FB0EC] tabular-nums whitespace-nowrap">
              ({items.length})
            </span>
          )}
          <span className="hidden sm:inline text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap">
            SMA Putra Nirmala
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <a
            href="https://sma.putranirmala.sch.id/index.php/agenda"
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1C2754] dark:text-[#C9D6FF] hover:underline whitespace-nowrap shrink-0 px-2 py-0.5 rounded"
          >
            <span>Buka situs</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#1C2754] dark:text-[#C9D6FF]"
            title={isCollapsed ? 'Tampilkan Agenda Website' : 'Sembunyikan Agenda Website'}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
            />
          </span>
        </div>
      </div>

      {/* Collapsible hairline-divided Website agenda entries */}
      <div
        id="website-agenda-content"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden">
          <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
            {items.map(item => {
              const isExpanded = expandedId === item.id;
              const endIso = item.endDate || item.isoDate;
              const isPast = Boolean(todayISO && endIso && endIso < todayISO);
              const hasDesc = Boolean(item.description && item.description.trim().length > 0);
              const isLongDesc = Boolean(item.description && item.description.length > 140);

              return (
                <article key={item.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                        <span className="font-bold text-[#46558F] dark:text-[#9FB0EC]">
                          Website sekolah
                        </span>
                        {item.category && (
                          <span className="font-semibold text-[#1C2754] dark:text-[#DCE3F9]">
                            {item.category}
                          </span>
                        )}
                        <span className="tabular-nums font-semibold">
                          {item.range || `${item.day} ${item.month}`}
                        </span>
                        {isPast && (
                          <span className="font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
                            Sudah berlalu
                          </span>
                        )}
                      </div>

                      <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#FFFFFF] leading-snug">
                        {item.title}
                      </h3>

                      {item.timeLabel && (
                        <div className="flex items-center gap-2 text-xs sm:text-[13px] pt-0.5">
                          <span className="inline-flex items-center gap-1 tabular-nums text-[#1C2754] dark:text-[#C9D6FF] font-bold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{item.timeLabel}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isCollapsed ? -1 : 0}
                        title="Lihat agenda ini di Website SMA Putra Nirmala"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>Buka</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {hasDesc && (
                    <div className="mt-1.5 text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed bg-[#F4F6FA] dark:bg-[#1D2333] px-3 py-2 rounded-lg border border-[#DCE2EF] dark:border-[#252D40]">
                      <div className={!isExpanded && isLongDesc ? 'line-clamp-3' : ''}>
                        <FormattedText content={item.description} />
                      </div>
                      {isLongDesc && (
                        <button
                          type="button"
                          tabIndex={isCollapsed ? -1 : 0}
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-[#46558F] dark:text-[#9FB0EC] hover:underline cursor-pointer"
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
