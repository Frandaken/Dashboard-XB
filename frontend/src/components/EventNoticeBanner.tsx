import React, { useState } from 'react';
import { CalendarEventNotice, TaskAttachment } from '../types';
import {
  Megaphone,
  Tent,
  Laptop,
  Building2,
  Sun,
  MapPin,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  ExternalLink
} from 'lucide-react';
import { MONTH_ID } from '../constants/demoData';
import { getWIBDateParts } from '../utils/dateUtils';
import { FormattedText } from './FormattedText';

interface EventNoticeBannerProps {
  notices: CalendarEventNotice[];
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
  compact?: boolean;
  todayISO?: string;
}

function formatNoticeDateSpan(startDateStr: string, endDateStr: string): string {
  if (!startDateStr) return '';
  if (startDateStr === endDateStr) {
    const [y, m, d] = startDateStr.split('-').map(Number);
    return `${d} ${MONTH_ID[m - 1]} ${y}`;
  }
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);

  if (sy === ey && sm === em) {
    return `${sd}–${ed} ${MONTH_ID[sm - 1]} ${sy}`;
  }
  if (sy === ey) {
    return `${sd} ${MONTH_ID[sm - 1]} – ${ed} ${MONTH_ID[em - 1]} ${sy}`;
  }
  return `${sd} ${MONTH_ID[sm - 1]} ${sy} – ${ed} ${MONTH_ID[em - 1]} ${ey}`;
}

function getEventIcon(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('camp') || lower.includes('kemah') || lower.includes('ppta') || lower.includes('pramuka')) {
    return Tent;
  }
  if (lower.includes('pjj') || lower.includes('daring') || lower.includes('online') || lower.includes('zoom')) {
    return Laptop;
  }
  if (lower.includes('masuk sekolah') || lower.includes('tatap muka') || lower.includes('sekolah') || lower.includes('ptm')) {
    return Building2;
  }
  if (lower.includes('libur') || lower.includes('cuti') || lower.includes('weekend')) {
    return Sun;
  }
  return Megaphone;
}

function getEventTheme(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('camp') || lower.includes('kemah') || lower.includes('ppta') || lower.includes('pramuka')) {
    return {
      bg: 'bg-[#EEF6F2] dark:bg-[#11241B]',
      border: 'border-[#1E4335]/40 dark:border-[#6EE7B7]/40',
      iconBox: 'bg-[#1E4335] text-white dark:bg-[#1B4A37] dark:text-[#A7F3D0]',
      accentText: 'text-[#1E4335] dark:text-[#6EE7B7]'
    };
  }
  if (lower.includes('pjj') || lower.includes('daring') || lower.includes('online')) {
    return {
      bg: 'bg-[#E8EDF9] dark:bg-[#1D2542]',
      border: 'border-[#5969A4]/45 dark:border-[#8FA2E6]/45',
      iconBox: 'bg-[#46558F] text-white dark:bg-[#5969A4] dark:text-white',
      accentText: 'text-[#1C2754] dark:text-[#C9D6FF]'
    };
  }
  if (lower.includes('libur') || lower.includes('cuti')) {
    return {
      bg: 'bg-[#FFF9E6] dark:bg-[#241B09]',
      border: 'border-[#B45309]/45 dark:border-[#FBBF24]/45',
      iconBox: 'bg-[#92400E] text-white dark:bg-[#B45309] dark:text-white',
      accentText: 'text-[#92400E] dark:text-[#FDE68A]'
    };
  }
  return {
    bg: 'bg-[#EEF7FC] dark:bg-[#10202E]',
    border: 'border-[#0369A1]/40 dark:border-[#38BDF8]/40',
    iconBox: 'bg-[#075985] text-white dark:bg-[#0369A1] dark:text-white',
    accentText: 'text-[#075985] dark:text-[#BAE6FD]'
  };
}

export const EventNoticeBanner: React.FC<EventNoticeBannerProps> = ({
  notices,
  onOpenAttachment,
  compact = false,
  todayISO
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const currentToday = todayISO || getWIBDateParts().iso;
  const activeNotices = (notices || []).filter(n => {
    if (n.endDate && n.endDate < currentToday) {
      return false;
    }
    return true;
  });

  if (!activeNotices || activeNotices.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 w-full flex-shrink-0 animate-fade-in" id="event-notice-banner-container">
      {activeNotices.map(notice => {
        const IconComponent = getEventIcon(notice.title);
        const theme = getEventTheme(notice.title);
        const isExpanded = expandedId === notice.id;
        const dateSpanStr = formatNoticeDateSpan(notice.startDate, notice.endDate);

        return (
          <div
            key={notice.id}
            className={`rounded-xl border p-3.5 transition-colors ${theme.bg} ${theme.border}`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${theme.iconBox}`}
              >
                <IconComponent className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap text-xs font-semibold">
                  <span className={theme.accentText}>
                    Kegiatan kalender
                  </span>
                  <span className="text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                    {notice.isMultiDay
                      ? `Hari ke-${notice.dayIndex} dari ${notice.totalDays}`
                      : 'Sepanjang hari'}
                  </span>
                </div>

                <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#FFFFFF] tracking-tight leading-snug mt-0.5">
                  {notice.title}
                </h3>

                <div className="flex items-center gap-3 flex-wrap mt-1 text-xs sm:text-[13px] font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                  {dateSpanStr && (
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{dateSpanStr}</span>
                    </div>
                  )}

                  {notice.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate max-w-[220px] sm:max-w-[340px]">{notice.location}</span>
                    </div>
                  )}
                </div>

                {notice.description && (
                  <div className="mt-2 text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] leading-relaxed bg-white/85 dark:bg-[#161B27]/85 p-2.5 rounded-lg border border-[#CBD3E4]/80 dark:border-[#2E374E]">
                    <div className={!isExpanded && !compact ? 'line-clamp-2' : ''}>
                      <FormattedText content={notice.description} />
                    </div>
                    {notice.description.length > 120 && !compact && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : notice.id)}
                        className="mt-1 text-xs font-bold text-[#46558F] dark:text-[#9FB0EC] hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <span>Sembunyikan</span>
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

                {notice.attachment && (
                  <div className="mt-2">
                    {onOpenAttachment ? (
                      <button
                        type="button"
                        onClick={() => onOpenAttachment(notice.attachment!, notice.title)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] hover:border-[#5969A4] text-[#0F1420] dark:text-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                        <span>{notice.attachment.filename || 'Buka lampiran'}</span>
                      </button>
                    ) : (
                      <a
                        href={notice.attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                        <span>{notice.attachment.filename || 'Buka lampiran'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
