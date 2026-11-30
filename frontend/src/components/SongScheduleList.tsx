import React, { useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import { MONTH_ID } from '../constants/demoData';
import { getWeekOfMonth, MONTHLY_SONG_SCHEDULE } from '../constants/songSchedule';
import { SongLyricsModal } from './SongLyricsModal';
import { AllSongsModal } from './AllSongsModal';

interface SongScheduleListProps {
  viewYear?: number;
  viewMonth?: number;
  currentDate?: Date;
  selectedISO?: string | null;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onOpenAllSongs?: () => void;
  embedded?: boolean;
}

export const SongScheduleList: React.FC<SongScheduleListProps> = ({
  currentDate,
  darkMode,
  onToggleDarkMode,
  onOpenAllSongs,
  embedded = false
}) => {
  const [showLyrics, setShowLyrics] = useState(false);
  const [showAllSongsLocal, setShowAllSongsLocal] = useState(false);

  const dateToUse = currentDate || new Date();
  const year = dateToUse.getFullYear();
  const month = dateToUse.getMonth();
  const day = dateToUse.getDate();
  const week = getWeekOfMonth(year, month, day);

  const rawSong = MONTHLY_SONG_SCHEDULE[month]?.[week];
  const songTitle = typeof rawSong === 'string' ? rawSong.trim() : '';
  const isBlank = !songTitle || songTitle === '-' || songTitle.toLowerCase() === 'blank';

  const handleOpenAllSongs = () => {
    if (onOpenAllSongs) {
      onOpenAllSongs();
    } else {
      setShowAllSongsLocal(true);
    }
  };

  const innerContent = (
    <>
      {isBlank ? (
        <button
          type="button"
          onClick={handleOpenAllSongs}
          className="w-full text-left py-2.5 px-1 rounded-lg hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] transition-colors duration-150 cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
              Lagu Wajib, Minggu ke-{week} {MONTH_ID[month]} {year}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC] leading-snug mt-0.5">
              Koleksi Lagu Wajib
            </p>
            <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
              Belum ada jadwal pekan ini, buka daftar lagu lengkap
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
        </button>
      ) : (
        <div
          onClick={() => setShowLyrics(true)}
          role="button"
          tabIndex={0}
          aria-label={`Buka lirik lagu ${songTitle}`}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setShowLyrics(true);
            }
          }}
          className="py-2 px-1 -mx-1 rounded-lg hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
              Lagu Wajib, Minggu ke-{week} {MONTH_ID[month]} {year}
            </p>
            <p className="text-base sm:text-[17px] font-bold text-[#0F1420] dark:text-[#FFFFFF] leading-snug mt-0.5 truncate">
              {songTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setShowLyrics(true);
            }}
            aria-label={`Lihat teks lirik lagu ${songTitle}`}
            className="text-xs font-semibold text-[#1C2754] dark:text-[#E8EEFF] bg-[#E8EDF9] dark:bg-[#222B4A] hover:bg-[#DCE4F7] dark:hover:bg-[#2B375E] px-3 py-1.5 rounded-lg border border-[#5969A4]/40 dark:border-[#8FA2E6]/40 flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lirik</span>
          </button>
        </div>
      )}

      {!isBlank && showLyrics && (
        <SongLyricsModal
          isOpen={showLyrics}
          onClose={() => setShowLyrics(false)}
          songTitle={songTitle}
          weekNumber={week}
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}

      {isBlank && showAllSongsLocal && (
        <AllSongsModal
          isOpen={showAllSongsLocal}
          onClose={() => setShowAllSongsLocal(false)}
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}
    </>
  );

  if (embedded) {
    return <div id="song-schedule-card">{innerContent}</div>;
  }

  return (
    <div
      id="song-schedule-card"
      className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col gap-2 transition-colors"
    >
      <div className="pb-2 border-b border-[#DCE2EF] dark:border-[#252D40]">
        <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] tracking-tight">
          Lagu Wajib Minggu Ini
        </h3>
      </div>
      {innerContent}
    </div>
  );
};
