import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Music, User, Sun, Moon } from 'lucide-react';
import { SONG_LYRICS_DB, formatLyricsVerses } from '../constants/songSchedule';

interface SongLyricsModalProps {
  isOpen: boolean;
  onClose: () => void;
  songTitle: string;
  weekNumber?: number;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const SongLyricsModal: React.FC<SongLyricsModalProps> = ({
  isOpen,
  onClose,
  songTitle,
  weekNumber,
  darkMode,
  onToggleDarkMode
}) => {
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
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const songData = SONG_LYRICS_DB[songTitle] || {
    title: songTitle,
    composer: '-',
    lyrics: ['(Lirik lengkap dapat dinyanyikan bersama saat apel pagi)']
  };

  const verses = useMemo(() => {
    return formatLyricsVerses(songData.lyrics);
  }, [songData.lyrics]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-lyrics-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] flex-shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Music className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="song-lyrics-title"
                className="font-editorial font-bold text-lg sm:text-xl text-[#0F1420] dark:text-white leading-tight"
              >
                {songData.title}
              </h2>
              <div className="flex items-center gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-1 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                  <span>
                    Ciptaan{' '}
                    <strong className="font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                      {songData.composer}
                    </strong>
                  </span>
                </span>
                {weekNumber && (
                  <span className="px-2 py-0.5 rounded-md bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] font-semibold tabular-nums">
                    Minggu ke-{weekNumber}
                  </span>
                )}
              </div>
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
              aria-label="Tutup Lirik Lagu"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* High-Contrast Italic Serif Lyrics Reading Surface */}
        <div className="px-5 py-6 sm:px-8 sm:py-7 overflow-y-auto text-center flex-1 bg-white dark:bg-[#161B27]">
          <div className="max-w-[54ch] mx-auto">
            {verses.map((verse, vIdx) => (
              <div
                key={vIdx}
                className={
                  vIdx > 0
                    ? 'mt-6 pt-5 border-t border-[#DCE2EF] dark:border-[#252D40]'
                    : ''
                }
              >
                {verse.map((line, lIdx) =>
                  line === '' ? (
                    <div key={lIdx} className="h-3" />
                  ) : (
                    <p
                      key={lIdx}
                      className="font-editorial italic font-medium text-base sm:text-lg md:text-[1.1875rem] text-[#0F1420] dark:text-white leading-[1.85]"
                    >
                      {line}
                    </p>
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
            SMA Putra Nirmala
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

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};
