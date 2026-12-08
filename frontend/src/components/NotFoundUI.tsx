import React from 'react';
import { Home, Sun, Moon, Menu, Calendar, FerrisWheel, ChevronRight } from 'lucide-react';

interface NotFoundUIProps {
  onGoHome: () => void;
  onOpenMenu?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  currentPath?: string;
}

export const NotFoundUI: React.FC<NotFoundUIProps> = ({
  onGoHome,
  onOpenMenu,
  darkMode = false,
  onToggleDarkMode,
  currentPath = typeof window !== 'undefined' ? window.location.pathname : '/404'
}) => {
  return (
    <div className="min-h-screen w-full bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] flex flex-col font-sans transition-colors duration-200">
      {/* Top Bar */}
      <header className="w-full border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] sticky top-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-3 text-left cursor-pointer rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
        >
          <img
            src="/icon.png"
            alt="Logo Kelas XB"
            className="w-8 h-8 rounded-lg object-cover border border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0"
          />
          <span className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] whitespace-nowrap">
            Jadwal Kelas XB
          </span>
        </button>

        <div className="flex items-center gap-2 flex-shrink-0">
          {onToggleDarkMode && (
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              title={darkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-[#1C2754]" />
              )}
            </button>
          )}

          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              className="h-9 px-3.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Menu className="w-4 h-4" />
              <span>Menu</span>
            </button>
          )}
        </div>
      </header>

      {/* Main 404 Editorial Sheet */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full max-w-xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl overflow-hidden animate-fade-in">
          <div className="p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-semibold tabular-nums text-[#46558F] dark:text-[#9FB0EC]">
                Kesalahan 404
              </p>
              <h1 className="font-editorial font-semibold text-2xl sm:text-3xl text-[#0F1420] dark:text-[#F8FAFC] tracking-tight text-balance leading-tight">
                Halaman tidak ditemukan
              </h1>
              <p className="text-sm sm:text-base text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed max-w-prose">
                Tautan yang dibuka tidak tersedia atau sudah dipindahkan. Kembali ke beranda untuk melihat jadwal pelajaran dan agenda Kelas XB hari ini.
              </p>
            </div>

            {currentPath && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-xs text-[#3B4459] dark:text-[#C3CCDF] break-all">
                <span className="font-medium mr-1.5">Alamat diminta:</span>
                <span className="font-semibold text-[#9F1239] dark:text-[#FDA4AF]">{currentPath}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onGoHome}
                className="px-5 py-2.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white font-semibold text-sm transition-micro inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </button>

              {onOpenMenu && (
                <button
                  type="button"
                  onClick={onOpenMenu}
                  className="px-5 py-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] font-semibold text-sm transition-micro inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Menu className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                  <span>Buka Menu Kelas</span>
                </button>
              )}
            </div>
          </div>

          {/* Hairline-divided Quick Navigation */}
          <div className="border-t border-[#CBD3E4] dark:border-[#2E374E] bg-[#F8FAFD] dark:bg-[#121621]">
            <p className="px-6 sm:px-8 pt-3.5 pb-2 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
              Akses cepat
            </p>
            <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40] border-t border-[#DCE2EF] dark:border-[#252D40]">
              <button
                type="button"
                onClick={onGoHome}
                className="w-full px-6 sm:px-8 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] text-left transition-micro cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro">
                      Jadwal Pelajaran
                    </div>
                    <div className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                      Mata pelajaran, jam belajar, piket, dan tugas harian
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] flex-shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onGoHome();
                  if (onOpenMenu) setTimeout(onOpenMenu, 150);
                }}
                className="w-full px-6 sm:px-8 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] text-left transition-micro cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] flex items-center justify-center flex-shrink-0">
                    <FerrisWheel className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro">
                      Alat Kelas &amp; Kelompok
                    </div>
                    <div className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                      Roda Putar Siswa, pembagian kelompok, dan Buku Kas
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] flex-shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
