import React, { useEffect } from 'react';
import {
  X,
  Settings,
  ClipboardList,
  Bell,
  Sun,
  Moon,
  ChevronRight,
  RotateCw,
  ArrowLeft,
  ShieldCheck,
  Monitor,
  ScrollText
} from 'lucide-react';
import { useAppVersion, APP_RELEASE_STATUS } from '../utils/version';

export type LayoutMode = 'dashboard' | 'scrollable';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenWeeklyExport: () => void;
  onOpenNotifications: () => void;
  onBackToMenu?: () => void;
  hasNotificationActive?: boolean;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  layoutMode?: LayoutMode;
  onChangeLayoutMode?: (mode: LayoutMode) => void;
  onRefreshData?: () => void;
  isRefreshing?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenWeeklyExport,
  onOpenNotifications,
  onBackToMenu,
  hasNotificationActive,
  darkMode,
  onToggleDarkMode,
  layoutMode = 'scrollable',
  onChangeLayoutMode,
  onRefreshData,
  isRefreshing
}) => {
  const appVersion = useAppVersion();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                aria-label="Kembali ke Menu Utama"
                title="Kembali ke Menu Utama"
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer flex-shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Pengaturan &amp; Tampilan
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                Notifikasi, ekspor agenda, dan preferensi layar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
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

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Pengaturan"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body: Hairline-divided editorial sheets */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 min-h-0">
          {/* Group 1: Agenda & Pengingat */}
          <section aria-labelledby="settings-group-agenda" className="space-y-2">
            <h3
              id="settings-group-agenda"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Agenda &amp; Pengingat
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWeeklyExport();
                }}
                className="w-full text-left px-4 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro group cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <ClipboardList className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro">
                        Ekspor Agenda Mingguan
                      </span>
                      <span className="text-xs font-medium text-[#1E4335] dark:text-[#6EE7B7]">
                        Siap kirim ke WhatsApp
                      </span>
                    </div>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                      Pilih pekan atau rentang tanggal lalu salin ringkasan jadwal, tugas, dan petugas kelas.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro flex-shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNotifications();
                }}
                className="w-full text-left px-4 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro group cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro">
                        Pengingat &amp; Notifikasi
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          hasNotificationActive
                            ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                            : 'text-[#4A556E] dark:text-[#A5B1CA]'
                        }`}
                      >
                        {hasNotificationActive ? 'Aktif' : 'Belum aktif'}
                      </span>
                    </div>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                      Pengingat malam H-1 pukul 19.00 WIB serta pemberitahuan 10, 5, dan 2 menit sebelum acara terjadwal.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro flex-shrink-0" />
              </button>
            </div>
          </section>

          {/* Group 2: Tampilan Layar */}
          <section aria-labelledby="settings-group-display" className="space-y-2">
            <h3
              id="settings-group-display"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Tampilan Layar
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-center flex-shrink-0">
                    {darkMode ? (
                      <Moon className="w-4 h-4 text-amber-300" />
                    ) : (
                      <Sun className="w-4 h-4 text-[#1C2754]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] block">
                      Tema Layar
                    </span>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                      {darkMode ? 'Mode Gelap sedang digunakan' : 'Mode Terang sedang digunakan'}
                    </p>
                  </div>
                </div>

                {onToggleDarkMode && (
                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {darkMode ? (
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-[#1C2754]" />
                    )}
                    <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
                  </button>
                )}
              </div>

              {onChangeLayoutMode && (
                <div className="px-4 py-3.5 space-y-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
                      {layoutMode === 'scrollable' ? (
                        <ScrollText className="w-4 h-4" />
                      ) : (
                        <Monitor className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] block">
                        Tata Letak Halaman
                      </span>
                      <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                        {layoutMode === 'scrollable'
                          ? 'Mode Gulir menampilkan seluruh bagian jadwal dengan bebas digulir ke bawah.'
                          : 'Mode Ringkas memadatkan tampilan utama agar pas dalam satu layar desktop.'}
                      </p>
                    </div>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Pilih tata letak halaman"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E]"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={layoutMode === 'scrollable'}
                      onClick={() => onChangeLayoutMode('scrollable')}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-micro cursor-pointer whitespace-nowrap ${
                        layoutMode === 'scrollable'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                      <span>Mode Gulir</span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={layoutMode === 'dashboard'}
                      onClick={() => onChangeLayoutMode('dashboard')}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-micro cursor-pointer whitespace-nowrap ${
                        layoutMode === 'dashboard'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Mode Ringkas</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Group 3: Data Kelas */}
          <section aria-labelledby="settings-group-data" className="space-y-2">
            <h3
              id="settings-group-data"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Data Kelas
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] block">
                      Sinkronisasi Jadwal
                    </span>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                      Diperbarui otomatis dari jadwal dan catatan resmi Kelas XB SMA Putra Nirmala.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onRefreshData) {
                      onRefreshData();
                    } else {
                      window.location.reload();
                    }
                  }}
                  disabled={isRefreshing}
                  aria-label="Muat Ulang Data Sekarang"
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#BBD8C9] dark:border-[#24523E] bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A392C] text-[#1E4335] dark:text-[#6EE7B7] transition-micro cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Memuat...' : 'Muat Ulang'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0 text-xs">
            <span
              title={`Versi Aplikasi: ${appVersion} (${APP_RELEASE_STATUS})`}
              className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] font-semibold tabular-nums text-[#0F1420] dark:text-[#F8FAFC]"
            >
              Versi {appVersion}
            </span>
            <span className="text-[#1E4335] dark:text-[#6EE7B7] font-semibold">
              {APP_RELEASE_STATUS}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-micro cursor-pointer flex-shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
