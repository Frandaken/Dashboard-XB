import React, { useState, useEffect, useRef } from 'react';
import { Menu, Sun, Moon, Bell, Wallet, Users, FerrisWheel, ChevronDown, Search, LayoutGrid } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { getWIBDateParts, WIBDateInfo } from '../utils/dateUtils';
import { MONTH_ID } from '../constants/demoData';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenMenu: () => void;
  onOpenNotifications?: () => void;
  hasNotificationActive?: boolean;
  onOpenKasMurid?: () => void;
  onOpenRandomPicker?: () => void;
  onOpenGroupGenerator?: () => void;
  onOpenSeatingChart?: () => void;
  onOpenSearch?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  onOpenMenu,
  onOpenNotifications,
  hasNotificationActive,
  onOpenKasMurid,
  onOpenRandomPicker,
  onOpenGroupGenerator,
  onOpenSeatingChart,
  onOpenSearch
}) => {
  const [wibInfo, setWibInfo] = useState<WIBDateInfo>(() => getWIBDateParts());
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      setWibInfo(getWIBDateParts());
    };

    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  return (
    <header
      id="classroom-header"
      className="flex items-center justify-between gap-3 border-b border-[#CBD3E4] dark:border-[#2E374E] pb-3 flex-shrink-0 transition-colors"
    >
      {/* Zone 1: Menu & Institutional Identity */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          onClick={onOpenMenu}
          aria-label="Buka Menu Navigasi"
          title="Buka Menu Navigasi"
          className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] hover:border-[#5969A4] dark:hover:border-[#8FA2E6] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-colors duration-150 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC] flex-shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <img
            src="/icon.png"
            alt="Logo SMA Putra Nirmala Kelas XB"
            className="w-8 h-8 xs:w-9 xs:h-9 sm:w-10 sm:h-10 rounded-lg object-cover flex-shrink-0 border border-[#CBD3E4] dark:border-[#2E374E]"
          />
          <div className="min-w-0">
            <h1 className="font-editorial text-sm xs:text-base sm:text-lg lg:text-xl xl:text-2xl text-[#0F1420] dark:text-[#F8FAFC] font-bold tracking-tight leading-tight whitespace-nowrap truncate">
              Dashboard Kelas XB
            </h1>
            <p className="mt-0.5 leading-none text-[#3B4459] dark:text-[#C3CCDF] font-medium text-[11px] sm:text-xs whitespace-nowrap">
              SMA Putra Nirmala
            </p>
          </div>
        </div>
      </div>

      {/* Zone 2: Center Global Search Bar (Desktop / Tablet) */}
      {onOpenSearch && (
        <div className="hidden md:flex flex-1 min-w-0 max-w-[220px] lg:max-w-sm xl:max-w-md mx-2 lg:mx-4">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Cari mata pelajaran, tugas, atau acara"
            title="Cari mata pelajaran, tugas, atau acara (Ctrl+K)"
            className="w-full h-9 flex items-center justify-between px-3 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:border-[#5969A4] dark:hover:border-[#8FA2E6] hover:bg-[#F9FAFD] dark:hover:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] text-xs sm:text-[13px] transition-colors duration-150 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-[#5969A4] dark:text-[#9FB0EC] flex-shrink-0" />
              <span className="truncate font-normal">
                Cari pelajaran, siswa, atau tugas...
              </span>
            </div>
            <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF] bg-[#ECEFF6] dark:bg-[#22293D] border border-[#CBD3E4] dark:border-[#2E374E] rounded flex-shrink-0">
              Ctrl K
            </kbd>
          </button>
        </div>
      )}

      {/* Zone 3: Compact Tools & High-Contrast Live WIB Clock */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        {/* Shortcut Dropdown: Pembagian Kelompok, Roda Putar & Rolling Tempat Duduk */}
        {(onOpenRandomPicker || onOpenGroupGenerator || onOpenSeatingChart) && (
          <div className="relative hidden sm:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(prev => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="true"
              aria-label="Menu Pembagian Kelompok, Roda Putar Siswa, dan Rolling Tempat Duduk"
              title="Kelompok, Roda Putar, dan Rolling Tempat Duduk"
              className={`h-9 px-2.5 lg:px-3 rounded-lg border flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC] ${
                isDropdownOpen
                  ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] border-[#5969A4] dark:border-[#8FA2E6]'
                  : 'bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4]'
              }`}
            >
              <Users className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
              <span className="hidden lg:inline">Kelompok</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#3B4459] dark:text-[#C3CCDF] transition-transform duration-150 ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] shadow-lg p-1.5 space-y-1 z-50 animate-fade-in"
              >
                {onOpenRandomPicker && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onOpenRandomPicker();
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1F2638] transition-colors duration-150 flex items-center gap-2.5 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                      <FerrisWheel className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] block leading-tight">
                        Roda Putar Siswa
                      </span>
                      <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                        Pilih siswa secara acak
                      </p>
                    </div>
                  </button>
                )}

                {onOpenGroupGenerator && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onOpenGroupGenerator();
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1F2638] transition-colors duration-150 flex items-center gap-2.5 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] block leading-tight">
                        Pembagian Kelompok
                      </span>
                      <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                        Bagi tim seimbang dan rata gender
                      </p>
                    </div>
                  </button>
                )}

                {onOpenSeatingChart && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onOpenSeatingChart();
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1F2638] transition-colors duration-150 flex items-center gap-2.5 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] block leading-tight">
                        Rolling Tempat Duduk
                      </span>
                      <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                        Acak &amp; tukar denah 33 kursi kelas
                      </p>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tablet Search Button */}
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Cari mata pelajaran, tugas, atau acara"
            title="Cari mata pelajaran, tugas, atau acara"
            className="hidden sm:flex md:hidden w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] transition-colors duration-150 items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        {/* Kas Murid Quick-Access Button (Secondary Institutional Nirmala Forest Accent) */}
        {onOpenKasMurid && (
          <button
            onClick={onOpenKasMurid}
            aria-label="Buka Buku Kas Murid"
            title="Buku Kas Murid Kelas XB"
            className="hidden sm:flex w-9 h-9 rounded-lg border border-[#1E4335]/30 dark:border-[#6EE7B7]/30 bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A3B2D] transition-colors duration-150 items-center justify-center text-[#1E4335] dark:text-[#6EE7B7] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
          >
            <Wallet className="w-4 h-4" />
          </button>
        )}

        {/* Notification Settings Button */}
        {!hasNotificationActive && onOpenNotifications && (
          <button
            onClick={onOpenNotifications}
            aria-label="Atur Pengingat Jadwal"
            title="Atur Pengingat Jadwal"
            className="hidden sm:flex relative w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] transition-colors duration-150 items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
          >
            <Bell className="w-4 h-4" />
          </button>
        )}

        {/* Dark Mode Toggle Button */}
        <button
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          title={darkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
          className="hidden sm:flex w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] transition-colors duration-150 items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-amber-300" />
          ) : (
            <Moon className="w-4 h-4 text-[#0F1420]" />
          )}
        </button>

        <div className="hidden sm:block">
          <PWAInstallButton />
        </div>

        {/* Live Clock strictly synchronized to WIB — High Contrast for Dim Classroom Displays */}
        <div className="text-right pl-2 sm:pl-2.5 ml-0.5 border-l border-[#CBD3E4] dark:border-[#2E374E] flex flex-col items-end justify-center flex-shrink-0 min-w-0 select-none">
          <span className="text-[11px] sm:text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] leading-tight block mb-0.5 whitespace-nowrap">
            <span className="xl:hidden inline">
              {wibInfo.dowName}, {wibInfo.day} {MONTH_ID[wibInfo.month]?.slice(0, 3)} {wibInfo.year}
            </span>
            <span className="hidden xl:inline">
              {wibInfo.formattedDate}
            </span>
          </span>
          <div
            className="text-base xs:text-lg sm:text-xl md:text-2xl xl:text-[28px] font-extrabold text-[#0F1420] dark:text-[#FFFFFF] tabular-nums leading-none tracking-tight whitespace-nowrap"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {wibInfo.timeStr}{' '}
            <span className="text-[10px] sm:text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
              WIB
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
