import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#46558F] dark:bg-[#5969A4] text-white text-xs font-semibold hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title="Pasang aplikasi di layar utama perangkat Anda"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] border border-[#5969A4]/40 dark:border-[#8FA2E6]/40 text-[#1C2754] dark:text-[#E8EEFF] text-xs font-semibold hover:bg-[#DCE4F7] dark:hover:bg-[#2A365C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Pasang aplikasi di iOS"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Pasang di iOS</span>
        </button>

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
      </>
    );
  }

  return null;
};
