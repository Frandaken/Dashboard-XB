import React, { useState, useEffect } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ExternalLink,
  Download,
  FileImage,
  FileText,
  AlertCircle,
  Upload,
  RefreshCw
} from 'lucide-react';
import { parseReceiptUrl } from '../utils/receiptUtils';

export interface ReceiptLightboxData {
  id?: string;
  title: string;
  subtitle?: string;
  url: string;
  originalLink?: string;
  kind?: 'pdf' | 'image' | 'file' | 'link';
}

interface ReceiptLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ReceiptLightboxData | null;
  onReupload?: (data: ReceiptLightboxData) => void;
  darkMode?: boolean;
}

export const ReceiptLightboxModal: React.FC<ReceiptLightboxModalProps> = ({
  isOpen,
  onClose,
  data,
  onReupload
}) => {
  const [scale, setScale] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [imgError, setImgError] = useState<boolean>(false);
  const [notFoundError, setNotFoundError] = useState<boolean>(false);
  const [isCheckingFile, setIsCheckingFile] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && data?.url) {
      setScale(1);
      setRotation(0);
      setImgError(false);
      setNotFoundError(false);

      const isLocalUpload = data.url.startsWith('/api/uploads/') || data.url.startsWith('/uploads/');
      if (isLocalUpload) {
        setIsCheckingFile(true);
        fetch(data.url, { method: 'HEAD' })
          .then(res => {
            if (!res.ok || res.headers.get('content-type')?.includes('text/html')) {
              setNotFoundError(true);
            }
          })
          .catch(() => {
            setNotFoundError(true);
          })
          .finally(() => {
            setIsCheckingFile(false);
          });
      }
    }
  }, [isOpen, data?.url]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const parsed = parseReceiptUrl(data.url);
  const targetUrl = parsed?.previewUrl || data.url;
  const directLink = data.originalLink || parsed?.originalUrl || data.url;
  const isPdf = parsed?.type === 'pdf' || data.kind === 'pdf';
  const isImgForced = data.kind === 'image';
  const isLinkOnly = !isPdf && !isImgForced && parsed?.type === 'link';
  const isGoogleDrive = /drive\.google\.com|docs\.google\.com/i.test(directLink) && !/docs\.google\.com\/forms/i.test(directLink);
  const isGoogleForm = /forms\.gle|docs\.google\.com\/forms/i.test(directLink);
  const downloadHref = targetUrl.startsWith('/api/sitatib/attachment')
    ? `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}download=1`
    : targetUrl;

  const handleZoomIn = () => setScale(s => Math.min(s + 0.25, 3));
  const handleZoomOut = () => setScale(s => Math.max(s - 0.25, 0.5));
  const handleRotate = () => setRotation(r => (r + 90) % 360);
  const handleReset = () => {
    setScale(1);
    setRotation(0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-4xl h-[92vh] max-h-[850px] bg-[#F4F6FA] dark:bg-[#0E1118] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#0F1420] dark:text-[#F8FAFC]"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-4 py-3 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 flex-shrink-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
              {isPdf || isLinkOnly ? <FileText className="w-4 h-4" /> : <FileImage className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h3
                id="receipt-modal-title"
                className="font-editorial text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate leading-tight"
              >
                {data.title}
              </h3>
              {data.subtitle && (
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate font-medium">
                  {data.subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {!isPdf && !isLinkOnly && !imgError && !notFoundError && (
              <>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  title="Perkecil"
                  aria-label="Perkecil gambar"
                  className="p-1.5 rounded-lg bg-[#F4F6FA] hover:bg-[#ECEFF6] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  title="Perbesar"
                  aria-label="Perbesar gambar"
                  className="p-1.5 rounded-lg bg-[#F4F6FA] hover:bg-[#ECEFF6] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  title="Putar 90 derajat"
                  aria-label="Putar gambar 90 derajat"
                  className="p-1.5 rounded-lg bg-[#F4F6FA] hover:bg-[#ECEFF6] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                {(scale !== 1 || rotation !== 0) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-2 py-1.5 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] border border-[#CBD3E4] dark:border-[#39456E] text-xs font-semibold text-[#1C2754] dark:text-[#E8EEFF] transition-micro cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <div className="h-4 w-px bg-[#CBD3E4] dark:bg-[#2E374E] mx-0.5 hidden sm:block" />
              </>
            )}

            {onReupload && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReupload(data);
                }}
                title="Unggah Ulang Bukti"
                className="px-2.5 py-1.5 rounded-lg bg-[#F4F6FA] hover:bg-[#ECEFF6] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] transition-micro flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
                <span className="hidden sm:inline">Ganti</span>
              </button>
            )}

            <a
              href={directLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka di Tab Baru"
              className="px-2.5 py-1.5 rounded-lg bg-[#F4F6FA] hover:bg-[#ECEFF6] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] transition-micro flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Buka</span>
            </a>

            {!isLinkOnly && !notFoundError && (
              <a
                href={downloadHref}
                download={`lampiran_${data.title.replace(/[^a-zA-Z0-9_-]/g, '_')}`}
                title="Unduh File"
                aria-label="Unduh berkas"
                className="p-1.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white transition-micro cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Tutup (Esc)"
              aria-label="Tutup pratinjau"
              className="p-1.5 rounded-lg bg-[#F4F6FA] hover:bg-rose-50 hover:text-rose-700 dark:bg-[#1D2333] dark:hover:bg-rose-950/60 border border-[#CBD3E4] dark:border-[#2E374E] text-[#3B4459] dark:text-[#C3CCDF] dark:hover:text-rose-200 transition-micro ml-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Focused Viewer Stage */}
        <div className="flex-1 relative overflow-auto bg-[#ECEFF6] dark:bg-[#0B0E14] flex items-center justify-center p-3 sm:p-6 select-none">
          {notFoundError ? (
            <div className="text-center p-6 sm:p-8 max-w-md bg-white dark:bg-[#161B27] rounded-2xl border border-rose-200 dark:border-rose-800/70 shadow-xl animate-fade-in">
              <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-editorial font-bold text-[#0F1420] dark:text-[#F8FAFC] text-base mb-1.5">
                Berkas Tidak Ditemukan (404)
              </h4>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed mb-4">
                Berkas fisik belum ada di server atau telah terhapus saat pembaruan sistem. Silakan periksa kembali tautan berkas.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                {onReupload && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReupload(data);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] text-white rounded-lg text-xs font-bold transition-micro cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Unggah Ulang Bukti</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2 bg-[#ECEFF6] hover:bg-[#DCE2EF] dark:bg-[#1D2333] dark:hover:bg-[#252D40] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] rounded-lg text-xs font-semibold transition-micro cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : isCheckingFile ? (
            <div className="text-center p-8 text-[#3B4459] dark:text-[#C3CCDF] flex flex-col items-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-[#46558F] dark:text-[#8FA2E6]" />
              <p className="text-xs font-semibold">Memeriksa ketersediaan berkas...</p>
            </div>
          ) : isPdf ? (
            <iframe
              src={targetUrl}
              title={data.title}
              onError={() => setNotFoundError(true)}
              className="w-full h-full rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white"
            />
          ) : isLinkOnly ? (
            <div className="text-center p-6 sm:p-8 max-w-md w-full bg-white dark:bg-[#161B27] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-xl space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-editorial font-bold text-[#0F1420] dark:text-[#F8FAFC] text-base">
                  {data.kind === 'file'
                    ? 'Lampiran Berkas'
                    : isGoogleDrive
                    ? 'Tautan Berkas Google Drive'
                    : isGoogleForm
                    ? 'Tautan Formulir Pendataan'
                    : 'Tautan Lampiran Eksternal'}
                </h4>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                  {data.kind === 'file'
                    ? 'Berkas dokumen siap diunduh atau dibuka pada tab baru.'
                    : isGoogleDrive
                    ? 'Berkas ini tersimpan dalam bentuk tautan Google Drive atau dokumen cloud.'
                    : 'Tautan ini mengarah ke halaman eksternal terkait pengumuman.'}
                </p>
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-xs text-[#0F1420] dark:text-[#F8FAFC] break-all select-all">
                {directLink}
              </div>
              <a
                href={directLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white rounded-xl text-xs font-bold transition-micro cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>
                  {data.kind === 'file'
                    ? 'Unduh / Buka Berkas'
                    : isGoogleDrive
                    ? 'Buka Berkas di Google Drive'
                    : isGoogleForm
                    ? 'Buka Formulir di Tab Baru'
                    : 'Buka Tautan di Tab Baru'}
                </span>
              </a>
            </div>
          ) : imgError ? (
            <div className="text-center p-8 max-w-md bg-white dark:bg-[#161B27] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-editorial font-bold text-[#0F1420] dark:text-[#F8FAFC] text-base mb-1">
                Gagal Memuat Pratinjau Foto
              </h4>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mb-4 leading-relaxed">
                Gambar mungkin memiliki izin akses pribadi di Google Drive atau format tidak didukung browser secara langsung.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {onReupload && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReupload(data);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] text-white rounded-lg text-xs font-bold transition-micro cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Unggah Ulang</span>
                  </button>
                )}
                <a
                  href={directLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#ECEFF6] hover:bg-[#DCE2EF] dark:bg-[#1D2333] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] rounded-lg text-xs font-semibold transition-micro cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Buka Tautan Asli</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center overflow-auto">
              <img
                src={targetUrl}
                alt={data.title}
                onError={() => setImgError(true)}
                style={{
                  transform: `scale(${scale}) rotate(${rotation}deg)`,
                  transition: 'transform 0.15s ease-out'
                }}
                className="max-h-full max-w-full object-contain rounded-lg shadow-lg origin-center"
              />
            </div>
          )}
        </div>

        {/* Bottom Caption */}
        <div className="px-4 py-2.5 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] flex-shrink-0">
          <span className="tabular-nums font-medium">
            {!isPdf && !isLinkOnly && !imgError && !notFoundError ? `Skala ${Math.round(scale * 100)}%` : 'Pratinjau Dokumen'}
          </span>
          <span className="font-medium">Tekan Esc untuk menutup</span>
        </div>
      </div>
    </div>
  );
};
