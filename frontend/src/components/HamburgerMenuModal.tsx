import React, { useEffect } from 'react';
import {
  X,
  Music,
  ChevronRight,
  RotateCw,
  Users,
  PartyPopper,
  BellRing,
  Wallet,
  Sun,
  Moon,
  Settings,
  FerrisWheel,
  Scale,
  LayoutGrid
} from 'lucide-react';
import { useAppVersion, APP_RELEASE_STATUS } from '../utils/version';

interface HamburgerMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSongLyrics: () => void;
  onOpenRandomPicker: () => void;
  onOpenGroupGenerator: () => void;
  onOpenSeatingChart?: () => void;
  onOpenIceBreaking?: () => void;
  onOpenNotifications?: () => void;
  hasNotificationActive?: boolean;
  onOpenKasMurid?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onOpenSiswa?: () => void;
  onOpenSettings?: () => void;
  onOpenSitatib?: () => void;
  sitatibBadgeText?: string;
}

interface MenuItemRowProps {
  icon: React.ReactNode;
  iconTone?: 'slate' | 'forest' | 'neutral';
  title: string;
  description: string;
  meta?: string;
  onClick: () => void;
  trailingIcon?: React.ReactNode;
}

const MenuItemRow: React.FC<MenuItemRowProps> = ({
  icon,
  iconTone = 'slate',
  title,
  description,
  meta,
  onClick,
  trailingIcon
}) => {
  const toneClass =
    iconTone === 'forest'
      ? 'bg-[#E6F2EC] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:text-[#6EE7B7] dark:border-[#24523E]'
      : iconTone === 'neutral'
      ? 'bg-[#ECEFF6] text-[#3B4459] border-[#CBD3E4] dark:bg-[#1D2333] dark:text-[#C3CCDF] dark:border-[#2E374E]'
      : 'bg-[#E8EDF9] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:text-[#B4C3F5] dark:border-[#39487A]';

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-4 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro group cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${toneClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro">
              {title}
            </span>
            {meta && (
              <span className="text-[11px] font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF] bg-[#ECEFF6] dark:bg-[#1D2333] px-2 py-0.5 rounded-md border border-[#CBD3E4] dark:border-[#2E374E]">
                {meta}
              </span>
            )}
          </div>
          <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-snug">
            {description}
          </p>
        </div>
      </div>

      <span className="text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro flex-shrink-0">
        {trailingIcon || <ChevronRight className="w-4 h-4" />}
      </span>
    </button>
  );
};

export const HamburgerMenuModal: React.FC<HamburgerMenuModalProps> = ({
  isOpen,
  onClose,
  onOpenSongLyrics,
  onOpenRandomPicker,
  onOpenGroupGenerator,
  onOpenSeatingChart,
  onOpenIceBreaking,
  onOpenNotifications,
  hasNotificationActive,
  onOpenKasMurid,
  darkMode,
  onToggleDarkMode,
  onOpenSiswa,
  onOpenSettings,
  onOpenSitatib,
  sitatibBadgeText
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

  const hasAdminGroup = Boolean(onOpenKasMurid || onOpenSitatib || onOpenSiswa);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.png"
              alt="Logo Kelas XB"
              className="w-9 h-9 rounded-lg object-cover border border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="menu-modal-title"
                className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Menu Kelas XB
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                SMA Putra Nirmala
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

            {hasNotificationActive && (onOpenSettings || onOpenNotifications) && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenSettings) onOpenSettings();
                  else if (onOpenNotifications) onOpenNotifications();
                }}
                aria-label="Pengaturan Notifikasi Perangkat (Aktif)"
                title="Notifikasi Perangkat Aktif"
                className="w-9 h-9 rounded-lg border border-[#BBD8C9] dark:border-[#24523E] bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A392C] flex items-center justify-center text-[#1E4335] dark:text-[#6EE7B7] transition-micro cursor-pointer"
              >
                <BellRing className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Menu Navigasi"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Categorized Editorial Sheets */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 min-h-0">
          {/* Category 1: Administrasi & Informasi Kelas */}
          {hasAdminGroup && (
            <section aria-labelledby="menu-group-admin" className="space-y-2">
              <h3
                id="menu-group-admin"
                className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
              >
                Administrasi &amp; Informasi Kelas
              </h3>
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                {onOpenKasMurid && (
                  <MenuItemRow
                    icon={<Wallet className="w-4 h-4" />}
                    iconTone="forest"
                    title="Buku Kas Murid"
                    meta="Iuran & Saldo"
                    description="Catatan iuran mingguan, pengeluaran, saldo kas, dan rekap siswa."
                    onClick={() => {
                      onClose();
                      onOpenKasMurid();
                    }}
                  />
                )}

                {onOpenSitatib && (
                  <MenuItemRow
                    icon={<Scale className="w-4 h-4" />}
                    iconTone="slate"
                    title="SITATIB & Tata Tertib"
                    meta={sitatibBadgeText || 'Pengumuman & Pasal'}
                    description="Pengumuman sekolah, jadwal kegiatan kelas, dan pasal tata tertib."
                    onClick={() => {
                      onClose();
                      onOpenSitatib();
                    }}
                  />
                )}

                {onOpenSiswa && (
                  <MenuItemRow
                    icon={<Users className="w-4 h-4" />}
                    iconTone="slate"
                    title="Daftar Siswa"
                    meta="33 Siswa"
                    description="Direktori siswa Kelas XB, nomor absen, profil, dan jadwal piket."
                    onClick={() => {
                      onClose();
                      onOpenSiswa();
                    }}
                  />
                )}
              </div>
            </section>
          )}

          {/* Category 2: Alat Interaktif & Aktivitas */}
          <section aria-labelledby="menu-group-tools" className="space-y-2">
            <h3
              id="menu-group-tools"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Alat Interaktif &amp; Aktivitas
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              <MenuItemRow
                icon={<FerrisWheel className="w-4 h-4" />}
                iconTone="slate"
                title="Roda Putar Siswa"
                description="Pilih satu nama siswa secara acak untuk tanya jawab, kuis, atau giliran."
                onClick={() => {
                  onClose();
                  onOpenRandomPicker();
                }}
              />

              <MenuItemRow
                icon={<Users className="w-4 h-4" />}
                iconTone="slate"
                title="Pembagian Kelompok"
                description="Susun kelompok belajar otomatis dengan opsi pemerataan dan ekspor."
                onClick={() => {
                  onClose();
                  onOpenGroupGenerator();
                }}
              />

              {onOpenSeatingChart && (
                <MenuItemRow
                  icon={<LayoutGrid className="w-4 h-4" />}
                  iconTone="slate"
                  title="Rolling Tempat Duduk"
                  meta="33 Kursi"
                  description="Acak, kunci, dan tukar posisi denah 33 meja tunggal Kelas XB."
                  onClick={() => {
                    onClose();
                    onOpenSeatingChart();
                  }}
                />
              )}

              <MenuItemRow
                icon={<PartyPopper className="w-4 h-4" />}
                iconTone="forest"
                title="Petugas Ice Breaking"
                meta="Jadwal Lengkap"
                description="Daftar giliran pemandu ice breaking jam pertama Sosiologi dan Geografi."
                onClick={() => {
                  onClose();
                  if (onOpenIceBreaking) onOpenIceBreaking();
                }}
              />

              <MenuItemRow
                icon={<Music className="w-4 h-4" />}
                iconTone="forest"
                title="Koleksi Lagu Wajib"
                meta="Lirik Lengkap"
                description="Daftar lirik lagu kebangsaan dan himne apel pagi semester aktif."
                onClick={() => {
                  onClose();
                  onOpenSongLyrics();
                }}
              />
            </div>
          </section>

          {/* Category 3: Pengaturan & Pembaruan */}
          <section aria-labelledby="menu-group-settings" className="space-y-2">
            <h3
              id="menu-group-settings"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Pengaturan &amp; Pembaruan
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              {onOpenSettings && (
                <MenuItemRow
                  icon={<Settings className="w-4 h-4" />}
                  iconTone="neutral"
                  title="Pengaturan & Tampilan"
                  meta="Tema & Notifikasi"
                  description="Atur mode tampilan, tema layar, notifikasi perangkat, dan ekspor ringkasan."
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                />
              )}

              <MenuItemRow
                icon={<RotateCw className="w-4 h-4" />}
                iconTone="neutral"
                title="Muat Ulang Data"
                meta="Sinkronisasi"
                description="Segarkan jadwal pelajaran, penugasan, piket, doa, dan agenda terbaru."
                onClick={() => {
                  window.location.reload();
                }}
                trailingIcon={<RotateCw className="w-4 h-4" />}
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0 text-xs">
            <span
              title={`Versi Dashboard: ${appVersion} (${APP_RELEASE_STATUS})`}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] font-semibold tabular-nums text-[#0F1420] dark:text-[#F8FAFC]"
            >
              <span>Versi {appVersion}</span>
            </span>
            <span className="text-[#1E4335] dark:text-[#6EE7B7] font-semibold">
              {APP_RELEASE_STATUS}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-micro cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
