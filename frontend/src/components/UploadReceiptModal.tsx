import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Link as LinkIcon,
  CheckCircle2,
  AlertCircle,
  FileText,
  Camera,
  HardDrive,
  Info
} from 'lucide-react';
import { parseReceiptUrl } from '../utils/receiptUtils';

interface UploadReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: {
    id: string;
    title: string;
    currentUrl?: string;
  } | null;
  onSuccess: (id: string, newUrl: string) => void;
}

export const UploadReceiptModal: React.FC<UploadReceiptModalProps> = ({
  isOpen,
  onClose,
  target,
  onSuccess
}) => {
  const [mode, setMode] = useState<'upload' | 'link'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [linkInput, setLinkInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !target) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setErrorMessage('Ukuran file maksimal 20MB');
      return;
    }

    setErrorMessage('');
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (mode === 'upload' && !selectedFile) {
      setErrorMessage('Pilih file bukti terlebih dahulu');
      return;
    }

    if (mode === 'link' && !linkInput.trim()) {
      setErrorMessage('Masukkan URL tautan bukti (Google Drive atau web)');
      return;
    }

    setIsSubmitting(true);
    try {
      let payload: Record<string, unknown> = {
        pengeluaranId: target.id
      };

      if (mode === 'upload' && selectedFile) {
        payload = {
          ...payload,
          filename: selectedFile.name,
          contentType: selectedFile.type,
          base64Data: previewDataUrl
        };
      } else {
        payload = {
          ...payload,
          linkUrl: linkInput.trim()
        };
      }

      const res = await fetch('/api/kas/upload-bukti', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const text = await res.text();
      let json: { ok?: boolean; url?: string; error?: string } | null = null;
      try {
        json = JSON.parse(text);
      } catch {
        if (res.status === 413) {
          throw new Error('Ukuran berkas terlalu besar untuk diunggah (melebihi batas server). Gunakan berkas di bawah 20MB.');
        }
        throw new Error(`Server mengembalikan respon tidak terduga (${res.status})`);
      }

      if (!res.ok || !json?.ok || !json.url) {
        throw new Error(json?.error || 'Gagal menyimpan bukti');
      }

      onSuccess(target.id, json.url);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah bukti';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const parsedLinkPreview = mode === 'link' && linkInput.trim() ? parseReceiptUrl(linkInput.trim()) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="upload-modal-title"
                className="font-editorial text-base font-bold text-[#0F1420] dark:text-[#F8FAFC] leading-tight"
              >
                Unggah Bukti Transaksi
              </h3>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate max-w-[280px] font-medium">
                {target.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup unggah bukti"
            className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer disabled:opacity-45"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#ECEFF6] dark:bg-[#1D2333] p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-micro cursor-pointer ${
              mode === 'upload'
                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-white/60 dark:hover:bg-[#161B27]/60'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Unggah File / Foto</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('link')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-micro cursor-pointer ${
              mode === 'link'
                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-white/60 dark:hover:bg-[#161B27]/60'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Tautan Google Drive</span>
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 bg-white dark:bg-[#161B27]">
          {mode === 'upload' ? (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewDataUrl ? (
                <div className="relative rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden bg-[#0E1118] max-h-56 flex items-center justify-center">
                  {selectedFile?.type === 'application/pdf' ? (
                    <div className="p-6 text-center text-[#F8FAFC]">
                      <FileText className="w-11 h-11 text-rose-400 mx-auto mb-2" />
                      <p className="text-xs font-bold truncate max-w-xs">{selectedFile.name}</p>
                      <p className="text-[11px] text-[#C3CCDF] mt-0.5">Dokumen PDF siap disimpan</p>
                    </div>
                  ) : (
                    <img
                      src={previewDataUrl}
                      alt="Pratinjau Nota"
                      className="max-h-56 w-auto object-contain"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewDataUrl('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute top-2.5 right-2.5 px-2.5 py-1 bg-[#0E1118]/85 hover:bg-[#0E1118] text-white border border-white/20 rounded-lg text-xs font-semibold transition-micro cursor-pointer"
                  >
                    Ganti File
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#46558F] dark:hover:border-[#8FA2E6] rounded-xl p-6 text-center cursor-pointer transition-micro bg-[#F4F6FA] dark:bg-[#0E1118]"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center mx-auto mb-3">
                    <Camera className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] mb-1">
                    Ambil Foto atau Pilih Berkas
                  </h4>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mb-3">
                    Mendukung JPG, PNG, WEBP, atau file PDF (Maks. 20MB)
                  </p>
                  <span className="inline-block px-3.5 py-1.5 bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-lg text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                    Jelajahi Berkas
                  </span>
                </div>
              )}

              <div className="flex items-start gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] bg-[#ECEFF6] dark:bg-[#1D2333] px-3 py-2 rounded-lg border border-[#DCE2EF] dark:border-[#252D40]">
                <HardDrive className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0 mt-0.5" />
                <span>
                  Berkas disimpan langsung ke penyimpanan server (<span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC]">/app/data/uploads</span>).
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC] mb-1.5">
                  Tautan Berbagi Google Drive atau Web
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/file/d/..."
                  value={linkInput}
                  onChange={e => setLinkInput(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#0E1118] text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#3B4459]/70 dark:placeholder:text-[#C3CCDF]/60 focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
                />
              </div>

              {parsedLinkPreview && (
                <div className="p-3 bg-[#F4F6FA] dark:bg-[#0E1118] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#1E4335] dark:text-[#6EE7B7] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tautan valid terdeteksi</span>
                  </div>
                  {parsedLinkPreview.isDrive && (
                    <div className="flex items-center gap-2.5">
                      <img
                        src={parsedLinkPreview.previewUrl}
                        alt="Pratinjau Drive"
                        className="w-16 h-16 object-cover rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0"
                        onError={e => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      <div className="text-xs text-[#3B4459] dark:text-[#C3CCDF] min-w-0">
                        <p className="truncate">
                          ID Berkas: <span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC]">{parsedLinkPreview.driveFileId}</span>
                        </p>
                        <p className="mt-0.5 text-[11px]">
                          Pastikan izin akses Google Drive diatur ke Siapa saja yang memiliki link.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-start gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] bg-[#ECEFF6] dark:bg-[#1D2333] px-3 py-2.5 rounded-lg border border-[#DCE2EF] dark:border-[#252D40] leading-relaxed">
                <Info className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0 mt-0.5" />
                <span>
                  Tautan ini juga dapat diletakkan langsung pada kolom ke-7 (<strong className="text-[#0F1420] dark:text-[#F8FAFC]">Bukti</strong>) di lembar Pengeluaran Google Sheets agar otomatis sinkron.
                </span>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200 rounded-xl text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DCE2EF] dark:border-[#252D40]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#DCE2EF] dark:hover:bg-[#252D40] transition-micro cursor-pointer disabled:opacity-45"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white transition-micro flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Bukti</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
