import React, { useEffect, useState } from 'react';
import {
  X,
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  UtensilsCrossed,
  PartyPopper,
  Loader2,
  Sun,
  Moon,
  Clock,
  AlertTriangle,
  FileText,
  Calendar,
  Send
} from 'lucide-react';
import { usePushNotifications } from '../hooks/usePushNotifications';

interface LearningStatusSummaryItem {
  iso: string;
  formattedDate: string;
  status: 'normal' | 'libur' | 'pjj' | 'non-kbm';
  label: string;
  notificationsPaused: boolean;
}

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  onToggleDarkMode
}) => {
  const {
    permission,
    isEnabled,
    isNotificationActive,
    loading,
    error,
    preferences,
    subscribe,
    unsubscribe,
    sendTestNotification,
    sendRoutineTestNotification,
    updatePreferences
  } = usePushNotifications();

  const [testSent, setTestSent] = useState<boolean>(false);
  const [routineTestSent, setRoutineTestSent] = useState<boolean>(false);
  const [pauseNotice, setPauseNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      fetch('/api/push/status')
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          const today: LearningStatusSummaryItem | undefined = data?.learningStatus?.today;
          const tomorrow: LearningStatusSummaryItem | undefined = data?.learningStatus?.tomorrow;
          if (tomorrow?.notificationsPaused) {
            const label = tomorrow.label || tomorrow.status;
            setPauseNotice(
              `Pengingat H-1 pukul 19.00 WIB dijeda sementara karena status untuk ${tomorrow.formattedDate} adalah ${label}.`
            );
          } else if (today?.notificationsPaused) {
            const label = today.label || today.status;
            setPauseNotice(
              `Push notifikasi dijeda sementara karena status hari ini (${today.formattedDate}) adalah ${label}.`
            );
          } else {
            setPauseNotice(null);
          }
        })
        .catch(() => {
          setPauseNotice(null);
        });
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleToggleSubscribe = async () => {
    if (isNotificationActive) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  const handleSendTest = async () => {
    const ok = await sendTestNotification();
    if (ok) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 4000);
    }
  };

  const handleSendRoutineTest = async () => {
    const res = await sendRoutineTestNotification();
    if (res.ok) {
      setRoutineTestSent(true);
      setTimeout(() => setRoutineTestSent(false), 4000);
    }
  };

  const isGranted = permission === 'granted';
  const isDenied = permission === 'denied';

  const statusMeta = isNotificationActive
    ? {
        label: 'Pengingat aktif',
        tone: 'text-[#1E4335] dark:text-[#6EE7B7]',
        icon: <CheckCircle2 className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7] flex-shrink-0" />,
        description:
          'Perangkat ini menerima pengingat harian otomatis setiap malam pukul 19.00 WIB, satu hari sebelum hari sekolah.'
      }
    : isDenied
    ? {
        label: 'Izin diblokir peramban',
        tone: 'text-[#9F1239] dark:text-[#FDA4AF]',
        icon: <AlertCircle className="w-4 h-4 text-[#9F1239] dark:text-[#FDA4AF] flex-shrink-0" />,
        description:
          'Izin notifikasi sedang diblokir. Buka pengaturan izin situs pada peramban untuk mengizinkan pengingat.'
      }
    : isGranted && !isEnabled
    ? {
        label: 'Pengingat nonaktif',
        tone: 'text-[#3B4459] dark:text-[#C3CCDF]',
        icon: <BellOff className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] flex-shrink-0" />,
        description:
          'Pengingat untuk perangkat ini sedang dimatikan. Aktifkan kembali kapan saja bila diperlukan.'
      }
    : {
        label: 'Pengingat belum aktif',
        tone: 'text-[#78350F] dark:text-[#FCD34D]',
        icon: <BellOff className="w-4 h-4 text-[#92400E] dark:text-[#FBBF24] flex-shrink-0" />,
        description:
          'Aktifkan agar perangkat memberi tahu jadwal esok hari, sumatif, tugas, serta giliran piket.'
      };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="push-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="push-modal-title"
                className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Pengingat &amp; Notifikasi
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                Pengingat rutin H-1 pukul 19.00 WIB untuk Kelas XB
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
              aria-label="Tutup Pengaturan Notifikasi"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 min-h-0">
          {/* Section 1: Status & Primary Actions */}
          <section aria-labelledby="notif-status-heading" className="space-y-2">
            <h3
              id="notif-status-heading"
              className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
            >
              Status perangkat
            </h3>
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              <div className="px-4 py-3.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  {statusMeta.icon}
                  <span className={`text-sm font-semibold ${statusMeta.tone}`}>
                    {statusMeta.label}
                  </span>
                </div>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                  {statusMeta.description}
                </p>
              </div>

              <div className="px-4 py-3 bg-[#F8FAFD] dark:bg-[#1B2130] flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0 mt-0.5" />
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                  Dikirim setiap malam pukul <strong className="text-[#0F1420] dark:text-[#F8FAFC] tabular-nums">19.00 WIB</strong> sebelum hari sekolah, berisi ringkasan pelajaran, peringatan <strong className="text-[#0F1420] dark:text-[#F8FAFC]">sumatif dan tugas</strong>, serta petugas piket dan MBG.
                </p>
              </div>

              {pauseNotice && (
                <div className="px-4 py-3 bg-[#FFF9E6] dark:bg-[#241B09] text-xs text-[#78350F] dark:text-[#FDE68A] flex items-start gap-2.5">
                  <BellOff className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{pauseNotice}</span>
                </div>
              )}

              {error && (
                <div className="px-4 py-3 bg-[#FFF1F2] dark:bg-[#2A1219] text-xs text-[#9F1239] dark:text-[#FDA4AF] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              <div className="p-3.5 space-y-2">
                {!isNotificationActive ? (
                  <button
                    type="button"
                    onClick={handleToggleSubscribe}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white text-xs sm:text-sm font-semibold transition-micro cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyimpan pengaturan...</span>
                      </>
                    ) : (
                      <>
                        <BellRing className="w-4 h-4" />
                        <span>{isGranted ? 'Aktifkan Kembali Pengingat' : 'Aktifkan Pengingat'}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSendRoutineTest}
                        disabled={loading}
                        className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white text-xs font-semibold transition-micro cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{routineTestSent ? 'Pengingat H-1 terkirim' : 'Uji Pengingat H-1'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendTest}
                        disabled={loading}
                        className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#E8EDF9] hover:bg-[#DCE4F7] dark:bg-[#222B4A] dark:hover:bg-[#2A365C] text-[#1C2754] dark:text-[#E8EEFF] border border-[#C3CEE9] dark:border-[#39487A] text-xs font-semibold transition-micro cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{testSent ? 'Notifikasi uji terkirim' : 'Kirim Notifikasi Uji'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleSubscribe}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#FFF1F2] dark:hover:bg-[#2A1219] hover:text-[#9F1239] dark:hover:text-[#FDA4AF] hover:border-[#FDA4AF] dark:hover:border-[#881337] text-[#3B4459] dark:text-[#C3CCDF] text-xs font-semibold transition-micro cursor-pointer disabled:opacity-60"
                    >
                      <BellOff className="w-3.5 h-3.5" />
                      <span>Nonaktifkan Pengingat</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Notification Preferences */}
          <section aria-labelledby="notif-prefs-heading" className="space-y-2">
            <div className="px-1 flex items-center justify-between gap-2">
              <h3
                id="notif-prefs-heading"
                className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
              >
                Jenis pengingat yang dikirim
              </h3>
              <span className="text-xs font-medium text-[#46558F] dark:text-[#9FB0EC] tabular-nums">
                Rutin 19.00 WIB
              </span>
            </div>

            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              <label className="flex items-start gap-3 px-4 py-3 hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] cursor-pointer transition-micro">
                <input
                  type="checkbox"
                  checked={preferences.jadwalHarian}
                  onChange={e => updatePreferences({ jadwalHarian: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                    <Calendar className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
                    <span>Agenda harian esok hari</span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                    Ringkasan mata pelajaran dan persiapan buku yang dikirim setiap malam pukul 19.00 WIB.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 px-4 py-3 hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] cursor-pointer transition-micro">
                <input
                  type="checkbox"
                  checked={preferences.sumatif}
                  onChange={e => updatePreferences({ sumatif: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#9F1239] dark:text-[#FDA4AF]">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Sumatif dan ulangan</span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                    Pemberitahuan prioritas bila esok hari terdapat Asesmen Sumatif, Ulangan Harian, atau penilaian.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 px-4 py-3 hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] cursor-pointer transition-micro">
                <input
                  type="checkbox"
                  checked={preferences.tugasPr}
                  onChange={e => updatePreferences({ tugasPr: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#78350F] dark:text-[#FCD34D]">
                    <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Tugas dan pekerjaan rumah</span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                    Pengingat pekerjaan rumah atau tugas yang harus dikumpulkan esok hari.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 px-4 py-3 hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] cursor-pointer transition-micro">
                <input
                  type="checkbox"
                  checked={preferences.piketMbg}
                  onChange={e => updatePreferences({ piketMbg: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
                    <span>Petugas piket dan MBG</span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                    Giliran piket kebersihan kelas dan pembagian Makan Bergizi Gratis esok hari.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 px-4 py-3 hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] cursor-pointer transition-micro">
                <input
                  type="checkbox"
                  checked={preferences.iceBreaking}
                  onChange={e => updatePreferences({ iceBreaking: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                    <PartyPopper className="w-3.5 h-3.5 text-[#1E4335] dark:text-[#6EE7B7] flex-shrink-0" />
                    <span>Petugas ice breaking</span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 leading-relaxed">
                    Giliran pemandu ice breaking pada jam pertama mata pelajaran Sosiologi dan Geografi.
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Guide for Mobile (Shown only when notifications are not active) */}
          {!isNotificationActive && (
            <section aria-labelledby="notif-mobile-guide" className="space-y-2">
              <h3
                id="notif-mobile-guide"
                className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
              >
                Panduan di perangkat ponsel
              </h3>
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] p-4 space-y-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                  <Smartphone className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                  <span>Langkah pengaktifan</span>
                </div>
                <ol className="list-decimal list-outside ml-4 space-y-1.5">
                  <li>
                    <strong className="text-[#0F1420] dark:text-[#F8FAFC]">Android, Windows, atau Mac:</strong> Tekan tombol <strong>Aktifkan Pengingat</strong> di atas lalu pilih Izinkan saat peramban meminta persetujuan.
                  </li>
                  <li>
                    <strong className="text-[#0F1420] dark:text-[#F8FAFC]">iPhone dan iPad:</strong> Buka di Safari, ketuk tombol <strong>Bagikan</strong>, pilih <strong>Tambah ke Layar Utama</strong>, lalu buka aplikasi dari layar utama untuk mengaktifkan pengingat.
                  </li>
                </ol>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate">
            Pengingat dikirim melalui peramban perangkat ini
          </span>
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
