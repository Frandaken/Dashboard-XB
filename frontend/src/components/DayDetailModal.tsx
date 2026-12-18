import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Music,
  BookOpen,
  PartyPopper,
  Clock,
  ChevronRight,
  Sun,
  Moon,
  Copy,
  Check,
  Cake
} from 'lucide-react';
import {
  DoaSchedule,
  MbgSchedule,
  PiketSchedule,
  PeriodItem,
  TaskItem,
  IceBreakingSchedule,
  TaskAttachment,
  CalendarEventNotice,
  SitatibClassActivity,
  WebsiteAgendaItem
} from '../types';
import { parseISODateParts, getWIBDateParts } from '../utils/dateUtils';
import { getSongForDate } from '../constants/songSchedule';
import { getFirstLessonSession } from '../utils/iceBreakingUtils';
import { formatDailySummary, copyTextToClipboard } from '../utils/summaryFormatter';
import { TaskBanner } from './TaskBanner';
import { EventNoticeBanner } from './EventNoticeBanner';
import { SitatibActivityBanner } from './SitatibActivityBanner';
import { WebsiteAgendaBanner } from './WebsiteAgendaBanner';
import { LearningStatusBanner } from './LearningStatusBanner';
import { ScheduleBlocks } from './ScheduleBlocks';
import { SongLyricsModal } from './SongLyricsModal';
import { AllSongsModal } from './AllSongsModal';

interface DayDetailModalProps {
  isoDate: string | null;
  onClose: () => void;
  doa?: DoaSchedule;
  mbg?: MbgSchedule;
  piket?: PiketSchedule;
  iceBreaking?: IceBreakingSchedule;
  pelajaran?: PeriodItem[];
  tasks?: TaskItem[];
  eventNotices?: CalendarEventNotice[];
  sitatibActivities?: SitatibClassActivity[];
  websiteAgenda?: WebsiteAgendaItem[];
  birthdays?: string[];
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onOpenAllSongs?: () => void;
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
  onOpenSitatibActivities?: () => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({
  isoDate,
  onClose,
  doa,
  mbg,
  piket,
  iceBreaking,
  pelajaran = [],
  tasks = [],
  eventNotices = [],
  sitatibActivities = [],
  websiteAgenda = [],
  birthdays = [],
  darkMode,
  onToggleDarkMode,
  onOpenAllSongs,
  onOpenAttachment,
  onOpenSitatibActivities
}) => {
  const [showLyricsModal, setShowLyricsModal] = useState(false);
  const [showAllSongsModal, setShowAllSongsModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyDailySummary = useCallback(async () => {
    if (!isoDate) return;
    const text = formatDailySummary({
      isoDate,
      doa,
      pelajaran,
      tasks,
      eventNotices,
      sitatibActivities,
      websiteAgenda,
      piket,
      mbg,
      iceBreaking,
      birthdays
    });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [
    isoDate,
    doa,
    pelajaran,
    tasks,
    eventNotices,
    sitatibActivities,
    websiteAgenda,
    piket,
    mbg,
    iceBreaking,
    birthdays
  ]);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof darkMode === 'boolean') return darkMode;
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (typeof darkMode === 'boolean') {
      setIsDark(darkMode);
      return;
    }
    const checkDark = () => {
      if (typeof document !== 'undefined') {
        setIsDark(document.documentElement.classList.contains('dark'));
      }
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    if (typeof document !== 'undefined') {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
    return () => observer.disconnect();
  }, [darkMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showLyricsModal) {
          setShowLyricsModal(false);
        } else if (showAllSongsModal) {
          setShowAllSongsModal(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, showLyricsModal, showAllSongsModal]);

  if (!isoDate) return null;

  const info = parseISODateParts(isoDate);
  const dow = info.dowName;
  const formattedDate = info.formattedDate;
  const todayISO = getWIBDateParts().iso;
  const isToday = isoDate === todayISO;
  const d = new Date(Date.UTC(info.year, info.month, info.day, 12, 0, 0));
  const daySong = getSongForDate(d);
  const hasSong =
    Boolean(daySong.song) &&
    daySong.song !== '-' &&
    daySong.song.toLowerCase() !== 'blank';

  return (
    <div
      id="day-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="day-detail-title"
                className="font-editorial font-bold text-lg sm:text-xl text-[#0F1420] dark:text-white leading-tight"
              >
                {formattedDate}
              </h2>
              {isToday && (
                <span className="px-2 py-0.5 rounded-md bg-[#46558F] dark:bg-[#5969A4] text-white text-[11px] font-semibold">
                  Hari Ini
                </span>
              )}
            </div>
            <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium mt-0.5">
              Agenda Harian Kelas XB SMA Putra Nirmala
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleCopyDailySummary}
              aria-label={copied ? 'Tersalin ke papan klip' : 'Salin Agenda Harian'}
              title={copied ? 'Tersalin!' : 'Salin Agenda Hari Ini ke WhatsApp'}
              className={`h-9 px-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold transition-micro cursor-pointer ${
                copied
                  ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#BBD8C9] dark:border-[#24523E]'
                  : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A]'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salin</span>
                </>
              )}
            </button>

            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-300" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1C2754]" />
                )}
              </button>
            )}

            <button
              id="modal-close-btn"
              type="button"
              onClick={onClose}
              aria-label="Tutup Rincian Hari"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 min-h-0">
          {doa?.learningStatus && doa.learningStatus !== 'normal' && (
            <LearningStatusBanner
              status={doa.learningStatus}
              label={doa.learningStatusLabel}
              dateFormatted={formattedDate}
              scope={isToday ? 'today' : 'date'}
            />
          )}

          {eventNotices && eventNotices.length > 0 && (
            <EventNoticeBanner notices={eventNotices} onOpenAttachment={onOpenAttachment} />
          )}

          {sitatibActivities && sitatibActivities.length > 0 && (
            <SitatibActivityBanner
              activities={sitatibActivities}
              todayISO={todayISO}
              onOpenSitatibActivities={
                onOpenSitatibActivities
                  ? () => {
                      onClose();
                      onOpenSitatibActivities();
                    }
                  : undefined
              }
            />
          )}

          {websiteAgenda && websiteAgenda.length > 0 && (
            <WebsiteAgendaBanner items={websiteAgenda} todayISO={todayISO} />
          )}

          {/* Birthday Alert */}
          {birthdays.length > 0 && (
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70 rounded-xl flex items-center gap-2.5">
              <Cake className="w-4 h-4 text-amber-800 dark:text-amber-300 flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-amber-950 dark:text-amber-100">
                Ulang tahun hari ini:{' '}
                <strong className="font-bold">{birthdays.join(', ')}</strong>
              </span>
            </div>
          )}

          {/* Compact Lagu Wajib Strip */}
          {hasSong ? (
            <button
              type="button"
              onClick={() => setShowLyricsModal(true)}
              aria-label={`Buka lirik lagu ${daySong.song}`}
              title="Klik untuk melihat lirik lagu"
              className="w-full text-left px-4 py-3 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] hover:border-[#46558F] dark:hover:border-[#8FA2E6] flex items-center justify-between gap-3 transition-micro cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]">
                  <Music className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] block leading-tight tabular-nums">
                    Lagu Wajib Minggu ke-{daySong.week}
                  </span>
                  <span className="text-sm font-bold truncate block leading-tight mt-0.5 text-[#0F1420] dark:text-white group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC]">
                    {daySong.song}
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-white bg-[#46558F] dark:bg-[#5969A4] px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 flex-shrink-0">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Lirik</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (onOpenAllSongs) {
                  onOpenAllSongs();
                } else {
                  setShowAllSongsModal(true);
                }
              }}
              className="w-full text-left px-4 py-3 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] hover:border-[#46558F] dark:hover:border-[#8FA2E6] transition-micro group cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]">
                  <Music className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[#0F1420] dark:text-white group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro block leading-tight">
                    Koleksi Lagu Wajib
                  </span>
                  <span className="text-xs text-[#3B4459] dark:text-[#C3CCDF] block mt-0.5">
                    Tidak ada lagu wajib khusus tanggal ini. Buka daftar lirik lengkap.
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] flex-shrink-0" />
            </button>
          )}

          {/* Penugasan Banner */}
          {tasks.length > 0 && (
            <TaskBanner tasks={tasks} onOpenAttachment={onOpenAttachment} />
          )}

          {/* Petugas Ice Breaking Strip */}
          {Boolean(iceBreaking && iceBreaking.petugas && iceBreaking.petugas.length > 0) && (
            <div className="px-4 py-3.5 rounded-xl border border-[#BBD8C9] dark:border-[#24523E] bg-[#E6F2EC] dark:bg-[#132B21]">
              <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[#BBD8C9] dark:border-[#24523E] flex-wrap">
                <div className="flex items-center gap-2">
                  <PartyPopper className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7]" />
                  <h3 className="font-bold text-xs sm:text-sm text-[#1E4335] dark:text-[#6EE7B7]">
                    Petugas Ice Breaking
                  </h3>
                </div>
                {iceBreaking?.pelajaranPertama && (() => {
                  const sess = getFirstLessonSession(
                    isoDate,
                    iceBreaking.pelajaranPertama,
                    pelajaran
                  );
                  return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-[#1E4335] dark:text-[#D1FAE5] bg-white dark:bg-[#0E1F18] px-2.5 py-0.5 rounded-md border border-[#BBD8C9] dark:border-[#24523E]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {iceBreaking.pelajaranPertama} ({sess.timeRange})
                      </span>
                    </span>
                  );
                })()}
              </div>

              <div className="flex flex-wrap gap-2">
                {iceBreaking?.petugas.map((name, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold border border-[#BBD8C9] dark:border-[#24523E]"
                  >
                    <span className="text-[11px] font-bold tabular-nums text-[#1E4335] dark:text-[#6EE7B7]">
                      {idx + 1}.
                    </span>
                    <span>{name}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tahap 1 Schedule Blocks */}
          <ScheduleBlocks
            mbg={mbg}
            piket={piket}
            doa={doa}
            pelajaran={pelajaran}
            dowName={dow}
            compact={true}
            onOpenAttachment={onOpenAttachment}
            isoDate={isoDate || undefined}
            isToday={isToday}
          />
        </div>
      </div>

      {hasSong && (
        <SongLyricsModal
          isOpen={showLyricsModal}
          onClose={() => setShowLyricsModal(false)}
          songTitle={daySong.song}
          weekNumber={daySong.week}
          darkMode={isDark}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}

      {!hasSong && showAllSongsModal && (
        <AllSongsModal
          isOpen={showAllSongsModal}
          onClose={() => setShowAllSongsModal(false)}
          darkMode={isDark}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}
    </div>
  );
};
