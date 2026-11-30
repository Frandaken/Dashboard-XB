import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { SongLyricsModal } from './SongLyricsModal';

interface MarsSalibSuciCardProps {
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  embedded?: boolean;
}

export const MarsSalibSuciCard: React.FC<MarsSalibSuciCardProps> = ({
  darkMode,
  onToggleDarkMode,
  embedded = false
}) => {
  const [showLyrics, setShowLyrics] = useState(false);

  const rowContent = (
    <>
      <div
        onClick={() => setShowLyrics(true)}
        role="button"
        tabIndex={0}
        aria-label="Buka lirik lagu Mars Salib Suci"
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setShowLyrics(true);
          }
        }}
        className="py-2 px-1 -mx-1 rounded-lg hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#1E4335] dark:text-[#6EE7B7]">
            Himne Sekolah
          </p>
          <p className="text-base sm:text-[17px] font-bold truncate leading-snug mt-0.5 text-[#0F1420] dark:text-[#FFFFFF]">
            Mars Salib Suci
          </p>
          <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-snug mt-0.5 truncate">
            Cipt. Pst. Eka Wahyu Djoko S., OSC (<em>In Cruce Salus</em>)
          </p>
        </div>

        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            setShowLyrics(true);
          }}
          aria-label="Lihat lirik Mars Salib Suci"
          className="text-xs font-semibold text-[#1E4335] dark:text-[#6EE7B7] bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A3B2D] px-3 py-1.5 rounded-lg border border-[#1E4335]/30 dark:border-[#6EE7B7]/30 flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Lirik</span>
        </button>
      </div>

      {showLyrics && (
        <SongLyricsModal
          isOpen={showLyrics}
          onClose={() => setShowLyrics(false)}
          songTitle="Mars Salib Suci"
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
        />
      )}
    </>
  );

  if (embedded) {
    return <div id="mars-salib-suci-card">{rowContent}</div>;
  }

  return (
    <div
      id="mars-salib-suci-card"
      className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col gap-2 transition-colors"
    >
      <div className="pb-2 border-b border-[#DCE2EF] dark:border-[#252D40]">
        <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] tracking-tight">
          Mars Salib Suci
        </h3>
      </div>
      {rowContent}
    </div>
  );
};
