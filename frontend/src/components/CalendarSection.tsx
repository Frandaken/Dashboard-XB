import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_ID } from '../constants/demoData';
import { getWeekOfMonth, getSongForWeek } from '../constants/songSchedule';
import { triggerHaptic } from '../utils/haptics';

interface CalendarSectionProps {
  viewYear: number;
  viewMonth: number; // 0 - 11
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  previewISO: string; // The active date currently being previewed
  todayISO: string;   // Today's real date in WIB
  selectedISO: string | null;
  onSelectDate: (iso: string) => void;
  hasDataFn: (iso: string) => boolean;
  hasTaskFn: (iso: string) => boolean;
  hasEventNoticeFn?: (iso: string) => boolean;
  hasSitatibActivityFn?: (iso: string) => boolean;
  hasWebsiteAgendaFn?: (iso: string) => boolean;
  hasBirthdayFn: (iso: string) => string[];
  birthdaysToday: string[];
}

export const CalendarSection: React.FC<CalendarSectionProps> = ({
  viewYear,
  viewMonth,
  onPrevMonth,
  onNextMonth,
  onToday,
  previewISO,
  todayISO,
  onSelectDate,
  hasDataFn,
  hasTaskFn,
  hasEventNoticeFn,
  hasSitatibActivityFn,
  hasWebsiteAgendaFn,
  hasBirthdayFn,
  birthdaysToday
}) => {
  // Use UTC noon to safely calculate first day of week and days in month without client timezone offset
  const firstDow = new Date(Date.UTC(viewYear, viewMonth, 1, 12, 0, 0)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0, 12, 0, 0)).getUTCDate();

  const blanks = Array.from({ length: firstDow }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div
      id="calendar-panel"
      className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col justify-between transition-colors"
    >
      <div>
        {/* Calendar Header */}
        <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#DCE2EF] dark:border-[#252D40]">
          <h2 className="hidden sm:block font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] tracking-tight">
            Kalender
          </h2>

          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end">
            <button
              id="cal-btn-prev"
              onClick={onPrevMonth}
              aria-label="Bulan Sebelumnya"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] transition-colors duration-150 flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="font-editorial font-bold text-sm sm:text-base text-[#0F1420] dark:text-[#F8FAFC] px-1 sm:px-2 min-w-[82px] sm:min-w-[122px] text-center select-none tabular-nums">
              <span className="inline sm:hidden">{MONTH_ID[viewMonth].slice(0, 3)} {viewYear}</span>
              <span className="hidden sm:inline">{MONTH_ID[viewMonth]} {viewYear}</span>
            </span>

            <button
              id="cal-btn-next"
              onClick={onNextMonth}
              aria-label="Bulan Berikutnya"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] transition-colors duration-150 flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              id="cal-btn-today"
              onClick={onToday}
              aria-label="Lompat ke tanggal hari ini"
              className="text-xs sm:text-sm font-semibold px-2.5 py-1.5 rounded-lg border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] hover:bg-[#DCE4F7] dark:hover:bg-[#2A365C] transition-colors duration-150 ml-1 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
            >
              Hari Ini
            </button>
          </div>
        </div>

        {/* Days of Week */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5" role="row">
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d, i) => (
            <div
              key={d}
              role="columnheader"
              className={`w-full py-1 text-center text-xs sm:text-sm font-bold flex items-center justify-center ${
                i === 0
                  ? 'text-[#BE123C] dark:text-[#FDA4AF]'
                  : 'text-[#3B4459] dark:text-[#C3CCDF]'
              }`}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1" role="grid">
          {blanks.map(b => (
            <div key={`blank-${b}`} className="w-full h-8 sm:h-9" aria-hidden="true" />
          ))}

          {days.map(day => {
            const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = iso === todayISO;
            const isPreview = iso === previewISO;
            const hasData = hasDataFn(iso);
            const hasTask = hasTaskFn(iso);
            const hasNotice = hasEventNoticeFn ? hasEventNoticeFn(iso) : false;
            const hasSitatib = hasSitatibActivityFn ? hasSitatibActivityFn(iso) : false;
            const hasWebsite = hasWebsiteAgendaFn ? hasWebsiteAgendaFn(iso) : false;
            const birthdays = hasBirthdayFn(iso);
            const hasBday = birthdays.length > 0;

            let cellClass =
              'relative w-full h-8 sm:h-9 rounded-lg flex flex-col items-center justify-center text-xs sm:text-[13px] transition-colors duration-150 cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] ';

            // Condition 1: BOTH Today AND Preview — Solid Deep Slate Blue (AAA contrast >= 7:1)
            if (isToday && isPreview) {
              cellClass += 'bg-[#46558F] dark:bg-[#5969A4] text-white font-bold z-10';
            }
            // Condition 2: TODAY (Real date, user previewing another date)
            else if (isToday) {
              cellClass +=
                'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#FFFFFF] ring-1.5 ring-[#5969A4] dark:ring-[#8FA2E6] font-bold';
            }
            // Condition 3: PREVIEW DATE (Currently displayed in dashboard)
            else if (isPreview) {
              cellClass +=
                'bg-[#DFE5F2] dark:bg-[#283148] text-[#0F1420] dark:text-[#FFFFFF] font-bold ring-1.5 ring-[#46558F] dark:ring-[#9FB0EC] z-10';
            }
            // Condition 4: Has data (school schedule, notice, sitatib activity, website agenda, doa, mbg, piket)
            else if (hasData || hasNotice || hasSitatib || hasWebsite) {
              cellClass +=
                'bg-[#F4F6FA] dark:bg-[#1C2232] text-[#0F1420] dark:text-[#F8FAFC] hover:bg-[#E8EDF9] dark:hover:bg-[#242D47] font-semibold';
            }
            // Condition 5: Normal empty day (kept legible on dimmed displays)
            else {
              cellClass +=
                'text-[#5B6478] dark:text-[#8E99B2] hover:bg-[#ECEFF6] dark:hover:bg-[#1C2232] font-medium';
            }

            const weekOfDate = getWeekOfMonth(viewYear, viewMonth, day);
            const songForDate = getSongForWeek(viewMonth, weekOfDate);

            let statusLabel = '';
            if (isToday && isPreview) statusLabel = ' (Hari Ini dan Sedang Ditampilkan)';
            else if (isToday) statusLabel = ' (Hari Ini)';
            else if (isPreview) statusLabel = ' (Sedang Ditampilkan)';

            return (
              <button
                key={iso}
                id={`cal-day-${iso}`}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onSelectDate(iso);
                }}
                className={cellClass}
                aria-label={`${day} ${MONTH_ID[viewMonth]} ${viewYear}${statusLabel}`}
                title={`${day} ${MONTH_ID[viewMonth]} ${viewYear}${statusLabel}, Lagu: ${songForDate ? songForDate : 'Tidak ada'}${hasNotice ? ', Ada Kegiatan iCal' : ''}${hasSitatib ? ', Ada Kegiatan SITATIB' : ''}${hasWebsite ? ', Ada Agenda Website' : ''}${hasTask ? ', Ada Tugas' : ''}${hasBday ? `, Ulang Tahun: ${birthdays.join(', ')}` : ''}`}
              >
                <span className="leading-none tabular-nums">{day}</span>

                {/* Status indicator dots */}
                <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                  {hasNotice && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isToday && isPreview ? 'bg-sky-200' : 'bg-[#0369A1] dark:bg-sky-400'
                      }`}
                      title="Ada Acara/Kegiatan (iCal)"
                    />
                  )}
                  {hasSitatib && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isToday && isPreview ? 'bg-violet-200' : 'bg-[#6D28D9] dark:bg-violet-400'
                      }`}
                      title="Ada Kegiatan Kelas (SITATIB)"
                    />
                  )}
                  {hasWebsite && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isToday && isPreview ? 'bg-indigo-200' : 'bg-[#4338CA] dark:bg-indigo-300'
                      }`}
                      title="Ada Agenda Website SMA Putra Nirmala"
                    />
                  )}
                  {hasTask && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isToday && isPreview ? 'bg-amber-300' : 'bg-[#B45309] dark:bg-amber-400'
                      }`}
                      title="Ada Tugas"
                    />
                  )}
                  {hasBday && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isToday && isPreview ? 'bg-rose-200' : 'bg-[#BE123C] dark:bg-rose-400'
                      }`}
                      title="Ulang Tahun"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* CALENDAR LEGEND BAR */}
        <div className="mt-3 pt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40] flex items-center justify-between flex-wrap gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#46558F] dark:bg-[#8FA2E6]" />
            <span>Hari Ini</span>
          </div>

          <div className="flex items-center gap-1.5" title="Jadwal acara dari kalender iCal">
            <span className="w-2 h-2 rounded-full bg-[#0369A1] dark:bg-sky-400" />
            <span>Kegiatan</span>
          </div>

          <div className="flex items-center gap-1.5" title="Jadwal kegiatan kelas dari SITATIB">
            <span className="w-2 h-2 rounded-full bg-[#6D28D9] dark:bg-violet-400" />
            <span>SITATIB</span>
          </div>

          <div className="flex items-center gap-1.5" title="Agenda kegiatan dari Website SMA Putra Nirmala">
            <span className="w-2 h-2 rounded-full bg-[#4338CA] dark:bg-indigo-300" />
            <span>Website</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#B45309] dark:bg-amber-400" />
            <span>Tugas</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#BE123C] dark:bg-rose-400" />
            <span>Ultah</span>
          </div>
        </div>
      </div>

      {/* Birthday Banner */}
      {birthdaysToday && birthdaysToday.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#9F1239] dark:text-[#FDA4AF]">
              Ulang Tahun Hari Ini
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {birthdaysToday.map((name, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-lg bg-[#FFE4E6] dark:bg-[#2C1118] text-[#881337] dark:text-[#FFE4E6] font-bold text-xs sm:text-sm border border-[#FDA4AF]/70 dark:border-[#9F1239]/70 flex items-center gap-1.5"
              >
                <span aria-hidden="true">🎂</span>
                <span>{name}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
