import React, { useState, useEffect, useMemo } from 'react';
import { X, Music, User, Calendar, Search, Sun, Moon } from 'lucide-react';
import {
  SONG_LYRICS_DB,
  ALL_SONGS_LIST,
  MONTHLY_SONG_SCHEDULE,
  formatLyricsVerses
} from '../constants/songSchedule';
import { MONTH_ID } from '../constants/demoData';

interface AllSongsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSong?: string;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const AllSongsModal: React.FC<AllSongsModalProps> = ({
  isOpen,
  onClose,
  initialSong,
  darkMode,
  onToggleDarkMode
}) => {
  const [activeSongTitle, setActiveSongTitle] = useState<string>(initialSong || ALL_SONGS_LIST[0]);
  const [searchQuery, setSearchQuery] = useState<string>('');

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
    if (initialSong) {
      setActiveSongTitle(initialSong);
    }
  }, [initialSong]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const currentSongData = SONG_LYRICS_DB[activeSongTitle] || {
    title: activeSongTitle,
    composer: '-',
    lyrics: []
  };

  const verses = useMemo(() => {
    return formatLyricsVerses(currentSongData.lyrics);
  }, [currentSongData.lyrics]);

  if (!isOpen) return null;

  const scheduledOccurrences: { monthName: string; week: number }[] = [];
  for (const [mStr, weeks] of Object.entries(MONTHLY_SONG_SCHEDULE)) {
    const m = parseInt(mStr, 10);
    for (const [wStr, song] of Object.entries(weeks)) {
      if (song && song.toLowerCase().trim() === activeSongTitle.toLowerCase().trim()) {
        scheduledOccurrences.push({
          monthName: MONTH_ID[m],
          week: parseInt(wStr, 10)
        });
      }
    }
  }

  const filteredSongs = ALL_SONGS_LIST.filter(s =>
    s.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-songs-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
              <Music className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="all-songs-title"
                className="font-editorial font-bold text-lg sm:text-xl text-[#0F1420] dark:text-white leading-tight truncate"
              >
                Koleksi Lirik Lagu Wajib
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                Panduan apel dan pembiasaan pagi SMA Putra Nirmala
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-300" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1C2754]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Koleksi Lagu"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Split Editorial Directory & High-Contrast Italic Lyrics */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-y-auto md:overflow-hidden">
          {/* Left Column: Song Directory */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#121622] flex flex-col p-3.5 overflow-y-auto max-h-[240px] md:max-h-none flex-shrink-0">
            <div className="relative mb-3 flex-shrink-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4A556E] dark:text-[#A5B1CA] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari judul lagu wajib..."
                aria-label="Cari judul lagu wajib"
                className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] text-xs sm:text-sm font-medium text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#4A556E] dark:placeholder:text-[#A5B1CA] focus:outline-hidden focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#9FB0EC]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian lagu"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A556E] dark:text-[#A5B1CA] hover:text-[#0F1420] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] flex-1 overflow-y-auto"
              role="listbox"
              aria-label="Daftar lagu wajib"
            >
              {filteredSongs.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                  Judul lagu tidak ditemukan.
                </div>
              ) : (
                filteredSongs.map((title, idx) => {
                  const isSelected = title === activeSongTitle;
                  const songNumber = String(idx + 1).padStart(2, '0');
                  return (
                    <button
                      key={title}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => setActiveSongTitle(title)}
                      className={`w-full text-left px-3 py-2.5 transition-micro flex items-center gap-2.5 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC] ${
                        isSelected
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC]'
                      }`}
                    >
                      <span
                        className={`text-xs font-bold tabular-nums w-5 flex-shrink-0 ${
                          isSelected
                            ? 'text-white/90'
                            : 'text-[#46558F] dark:text-[#9FB0EC]'
                        }`}
                      >
                        {songNumber}
                      </span>
                      <span className="font-semibold text-xs sm:text-sm truncate">
                        {title}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Song Details & Italic Serif Lyrics */}
          <div className="md:col-span-8 flex flex-col p-5 sm:p-7 overflow-y-auto bg-white dark:bg-[#161B27] flex-1">
            <div className="pb-4 border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="font-editorial font-bold text-xl sm:text-2xl text-[#0F1420] dark:text-white leading-tight">
                    {currentSongData.title}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1.5 text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF]">
                    <User className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                    <span>
                      Ciptaan{' '}
                      <strong className="font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                        {currentSongData.composer}
                      </strong>
                    </span>
                  </div>
                </div>

                {scheduledOccurrences.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                      Jadwal XB:
                    </span>
                    {scheduledOccurrences.map((occ, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] inline-flex items-center gap-1"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>
                          {occ.monthName} M{occ.week}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Lyrics Body */}
            <div className="pt-5 pb-2 flex-1">
              {verses.length > 0 ? (
                <div className="max-w-[54ch]">
                  {verses.map((verse, vIdx) => (
                    <div
                      key={vIdx}
                      className={
                        vIdx > 0
                          ? 'mt-6 pt-5 border-t border-[#DCE2EF] dark:border-[#252D40]'
                          : ''
                      }
                    >
                      {verse.map((line, lIdx) => (
                        <p
                          key={lIdx}
                          className="font-editorial italic font-medium text-base sm:text-lg md:text-[1.1875rem] text-[#0F1420] dark:text-white leading-[1.85]"
                        >
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-center text-sm text-[#3B4459] dark:text-[#C3CCDF] italic">
                  Lirik untuk lagu ini belum tersedia.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-xs font-medium tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
            Menampilkan {filteredSongs.length} dari {ALL_SONGS_LIST.length} lagu wajib
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white text-xs font-semibold transition-micro cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
