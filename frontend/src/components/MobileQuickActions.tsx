import React, { useState, useEffect, useRef } from 'react';
import { Users, FerrisWheel, Search, Wallet, Bell, Sun, Moon, Download, Smartphone, X, ChevronDown, Check, Scale, LayoutGrid } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface MobileQuickActionsProps {
  onOpenSearch?: () => void;
  onOpenKasMurid?: () => void;
  onOpenNotifications?: () => void;
  hasNotificationActive?: boolean;
  onOpenRandomPicker?: () => void;
  onOpenGroupGenerator?: () => void;
  onOpenSeatingChart?: () => void;
  onOpenSitatib?: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  className?: string;
}

export const MobileQuickActions: React.FC<MobileQuickActionsProps> = ({
  onOpenSearch,
  onOpenKasMurid,
  onOpenNotifications,
  hasNotificationActive,
  onOpenRandomPicker,
  onOpenGroupGenerator,
  onOpenSeatingChart,
  onOpenSitatib,
  darkMode,
  onToggleDarkMode,
  className = ''
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isDropdownOpen]);

  return (
    <div className={`sm:hidden w-full ${className}`}>
      <div className="grid grid-cols-3 xs:grid-cols-6 gap-1.5 p-1.5 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-[#ECEFF6] dark:bg-[#161B27]">
        {/* 1. Dropdown Pembagian Kelompok & Spin Wheel */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(prev => !prev)}
            aria-expanded={isDropdownOpen}
            aria-label="Menu Pembagian Kelompok dan Roda Putar Siswa"
            title="Kelompok dan Roda Putar"
            className={`w-full h-11 px-1.5 py-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${
              isDropdownOpen
                ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] border-[#5969A4] dark:border-[#8FA2E6]'
                : 'bg-white dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40]'
            }`}
          >
            <div className="flex items-center gap-0.5 leading-none">
              <Users className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
              <ChevronDown className={`w-3 h-3 text-[#3B4459] dark:text-[#C3CCDF] transition-transform duration-150 ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </div>
            <span className="truncate leading-none text-[10px]">Kelompok</span>
          </button>

          {isDropdownOpen && (
            <div
              role="menu"
              className="absolute left-0 top-full mt-1.5 w-56 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] shadow-xl p-1.5 space-y-1 z-50 animate-fade-in"
            >
              {onOpenRandomPicker && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenRandomPicker();
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                    <FerrisWheel className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">Roda Putar Siswa</div>
                    <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF]">Pilih siswa acak</div>
                  </div>
                </button>
              )}
              {onOpenGroupGenerator && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenGroupGenerator();
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">Bagi Kelompok</div>
                    <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF]">Rata gender dan seimbang</div>
                  </div>
                </button>
              )}
              {onOpenSeatingChart && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenSeatingChart();
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#46558F] dark:text-[#9FB0EC] border border-[#CBD3E4] dark:border-[#344068] flex items-center justify-center flex-shrink-0">
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">Rolling Tempat Duduk</div>
                    <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF]">Acak &amp; tukar 33 kursi</div>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2. Tombol Pencarian Cepat */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Cari mata pelajaran, tugas, atau acara"
          title="Pencarian Cepat"
          className="h-11 px-1.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#1D2333] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40] text-[#0F1420] dark:text-[#F8FAFC] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
          <span className="truncate leading-none text-[10px]">Cari</span>
        </button>

        {/* 3. Tombol Kas Murid (Nirmala Forest secondary accent) */}
        <button
          type="button"
          onClick={onOpenKasMurid}
          aria-label="Buka Buku Kas Murid"
          title="Buku Kas Murid"
          className="h-11 px-1.5 py-1 rounded-lg border border-[#1E4335]/35 dark:border-[#6EE7B7]/35 bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A3B2D] text-[#1E4335] dark:text-[#6EE7B7] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5" />
          <span className="truncate leading-none text-[10px]">Kas Murid</span>
        </button>

        {/* 4. Tombol Pengingat Jadwal */}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Atur Pengingat Jadwal"
          title="Atur Pengingat Jadwal"
          className={`h-11 px-1.5 py-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            hasNotificationActive
              ? 'border-[#5969A4]/45 dark:border-[#8FA2E6]/45 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF]'
              : 'border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#1D2333] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40] text-[#0F1420] dark:text-[#F8FAFC]'
          }`}
        >
          <Bell className={`w-3.5 h-3.5 ${hasNotificationActive ? 'text-[#46558F] dark:text-[#9FB0EC]' : 'text-[#3B4459] dark:text-[#C3CCDF]'}`} />
          <span className="truncate leading-none text-[10px]">Pengingat</span>
        </button>

        {/* 5. Tombol Ganti Mode Gelap/Terang */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
          className="h-11 px-1.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#1D2333] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40] text-[#0F1420] dark:text-[#F8FAFC] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
        >
          {darkMode ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-300" />
              <span className="truncate leading-none text-[10px]">Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#0F1420]" />
              <span className="truncate leading-none text-[10px]">Gelap</span>
            </>
          )}
        </button>

        {/* 6. Tombol Pasang Aplikasi / SITATIB */}
        {isInstalled ? (
          onOpenSitatib ? (
            <button
              type="button"
              onClick={onOpenSitatib}
              aria-label="Buka Panel SITATIB dan Pengumuman"
              title="SITATIB dan Tata Tertib"
              className="h-11 px-1.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#1D2333] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40] text-[#0F1420] dark:text-[#F8FAFC] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
              <span className="truncate leading-none text-[10px]">SITATIB</span>
            </button>
          ) : (
            <div
              title="Aplikasi sudah terpasang"
              className="h-11 px-1.5 py-1 rounded-lg border border-[#5969A4]/35 dark:border-[#8FA2E6]/35 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-default"
            >
              <Check className="w-3.5 h-3.5" />
              <span className="truncate leading-none text-[10px]">Terpasang</span>
            </div>
          )
        ) : isInstallable ? (
          <button
            type="button"
            onClick={install}
            aria-label="Pasang Aplikasi ke Layar Utama"
            title="Pasang Aplikasi ke Layar Utama"
            className="h-11 px-1.5 py-1 rounded-lg border border-[#46558F] bg-[#46558F] dark:bg-[#5969A4] text-white hover:bg-[#3A477A] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="truncate leading-none text-[10px]">Pasang</span>
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            aria-label="Panduan Pasang Aplikasi di iOS"
            title="Pasang di iOS"
            className="h-11 px-1.5 py-1 rounded-lg border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="truncate leading-none text-[10px]">Pasang iOS</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowInstallGuide(true)}
            aria-label="Panduan Pasang Aplikasi Kelas XB"
            title="Pasang Aplikasi ke Layar Utama"
            className="h-11 px-1.5 py-1 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#1D2333] hover:bg-[#F4F6FA] dark:hover:bg-[#242C40] text-[#0F1420] dark:text-[#F8FAFC] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
            <span className="truncate leading-none text-[10px]">Aplikasi</span>
          </button>
        )}
      </div>

      {/* iOS Safari Installation Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop-tint transition-colors duration-200 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] p-5 shadow-xl text-[#0F1420] dark:text-[#F8FAFC] animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD3E4] dark:border-[#2E374E]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#46558F] dark:bg-[#5969A4] text-white flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm">Pasang di iPhone / iPad</h3>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan"
                className="p-1 rounded-md text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">1</span>
                <span>Ketuk tombol <strong>Bagikan (Share)</strong> di bar bawah Safari browser.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">2</span>
                <span>Gulir ke bawah dan pilih <strong>&quot;Tambah ke Layar Utama&quot;</strong>.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">3</span>
                <span>Ketuk <strong>Tambah</strong> di pojok kanan atas untuk menyelesaikan.</span>
              </p>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#46558F] dark:bg-[#5969A4] py-2 text-xs font-semibold text-white hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {/* Generic Browser Installation Guide Modal */}
      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop-tint transition-colors duration-200 p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setShowInstallGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] p-5 shadow-xl text-[#0F1420] dark:text-[#F8FAFC] animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD3E4] dark:border-[#2E374E]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#46558F] dark:bg-[#5969A4] text-white flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm">Pasang Aplikasi Kelas XB</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Tutup panduan"
                className="p-1 rounded-md text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">1</span>
                <span>Buka menu browser (ikon <strong>⋮</strong> di pojok kanan atas pada Android Chrome atau bilah alamat pada desktop).</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">2</span>
                <span>Pilih <strong>&quot;Pasang aplikasi&quot;</strong> atau <strong>&quot;Tambahkan ke Layar Utama&quot;</strong>.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#E8EDF9] dark:bg-[#222B4A] font-bold text-[11px] text-[#1C2754] dark:text-[#E8EEFF] flex items-center justify-center tabular-nums">3</span>
                <span>Jika opsi belum muncul, pastikan dashboard dibuka langsung di tab browser utama.</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#46558F] dark:bg-[#5969A4] py-2 text-xs font-semibold text-white hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
