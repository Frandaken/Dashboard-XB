import React, { useEffect, useMemo, useState } from 'react';
import {
  QrCode,
  Download,
  Maximize2,
  Copy,
  Check,
  FileSpreadsheet,
  MessageCircle,
  User,
  Info,
  Building2,
  AlertCircle,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { KasPaymentConfig, KasStudentEntry } from '../types';
import {
  buildKasConfirmationText,
  buildWhatsappConfirmUrl,
  formatRupiahId
} from '../config/kasPaymentConfig';
import { copyTextToClipboard } from '../utils/summaryFormatter';
import { triggerHaptic } from '../utils/haptics';

interface KasPaymentPanelProps {
  config: KasPaymentConfig;
  isLoadingConfig?: boolean;
  students: KasStudentEntry[];
  preselectedStudentAbsen?: number | null;
  onZoomQris?: (imageUrl: string, title: string, subtitle?: string) => void;
}

export const KasPaymentPanel: React.FC<KasPaymentPanelProps> = ({
  config,
  isLoadingConfig = false,
  students,
  preselectedStudentAbsen = null,
  onZoomQris
}) => {
  const weeklyRate = config.weeklyRate || 3000;

  const [selectedAbsen, setSelectedAbsen] = useState<string>(() =>
    preselectedStudentAbsen ? String(preselectedStudentAbsen) : ''
  );
  const [amount, setAmount] = useState<number>(weeklyRate);
  const [customAmountInput, setCustomAmountInput] = useState<string>(String(weeklyRate));
  const [studentNote, setStudentNote] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [imageLoadError, setImageLoadError] = useState<boolean>(false);

  const selectedStudent = useMemo(() => {
    if (!selectedAbsen) return null;
    const absenNum = Number(selectedAbsen);
    return students.find(s => s.absen === absenNum) || null;
  }, [selectedAbsen, students]);

  useEffect(() => {
    if (preselectedStudentAbsen) {
      setSelectedAbsen(String(preselectedStudentAbsen));
    }
  }, [preselectedStudentAbsen]);

  useEffect(() => {
    if (selectedStudent && selectedStudent.tunggakan > 0) {
      setAmount(selectedStudent.tunggakan);
      setCustomAmountInput(String(selectedStudent.tunggakan));
    } else if (selectedStudent && selectedStudent.tunggakan === 0) {
      setAmount(weeklyRate);
      setCustomAmountInput(String(weeklyRate));
    }
  }, [selectedStudent, weeklyRate]);

  useEffect(() => {
    setImageLoadError(false);
  }, [config.qrisImageUrl]);

  const weeksEquivalent = useMemo(() => {
    if (amount <= 0 || weeklyRate <= 0) return 0;
    return Math.round((amount / weeklyRate) * 10) / 10;
  }, [amount, weeklyRate]);

  const quickPresets = useMemo(() => {
    const presets: Array<{ label: string; value: number; highlight?: boolean }> = [];
    if (selectedStudent && selectedStudent.tunggakan > 0) {
      presets.push({
        label: `Lunasi Tunggakan (${formatRupiahId(selectedStudent.tunggakan)})`,
        value: selectedStudent.tunggakan,
        highlight: true
      });
    }
    presets.push(
      { label: `1 Minggu (${formatRupiahId(weeklyRate)})`, value: weeklyRate },
      { label: `2 Minggu (${formatRupiahId(weeklyRate * 2)})`, value: weeklyRate * 2 },
      { label: `4 Minggu (${formatRupiahId(weeklyRate * 4)})`, value: weeklyRate * 4 }
    );
    return presets;
  }, [selectedStudent, weeklyRate]);

  const confirmationText = useMemo(
    () =>
      buildKasConfirmationText({
        student: selectedStudent,
        amount,
        weeksEquivalent: Number.isInteger(weeksEquivalent) ? weeksEquivalent : undefined,
        bankName: config.bankName,
        note: studentNote
      }),
    [selectedStudent, amount, weeksEquivalent, config.bankName, studentNote]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsappConfirmUrl(config.treasurerWhatsapp, confirmationText),
    [config.treasurerWhatsapp, confirmationText]
  );

  const handleSelectPreset = (val: number) => {
    triggerHaptic('light');
    setAmount(val);
    setCustomAmountInput(String(val));
  };

  const handleCustomAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    setCustomAmountInput(digits);
    const parsed = parseInt(digits, 10);
    setAmount(Number.isFinite(parsed) ? parsed : 0);
  };

  const handleCopyConfirmation = async () => {
    const ok = await copyTextToClipboard(confirmationText);
    if (ok) {
      triggerHaptic('light');
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const showLiveQris = Boolean(config.hasQrisImage && config.qrisImageUrl && !imageLoadError);

  return (
    <div className="space-y-4">
      {/* Manual Spreadsheet Verification Notice */}
      <div className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 flex items-start gap-2.5">
        <FileSpreadsheet className="w-4 h-4 text-amber-800 dark:text-amber-300 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
          <span className="font-bold">Verifikasi &amp; Pencatatan Manual di Google Spreadsheet: </span>
          <span>{config.verificationNotice}</span>
        </div>
      </div>

      {/* Main 2-Column Editorial Sheet: QRIS Scan Frame (Left) + Calculator & Guide (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: QRIS IMAGE DISPLAY */}
        <div className="lg:col-span-5 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden flex flex-col">
          {/* Merchant Header */}
          <div className="px-4 py-3 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
                <QrCode className="w-4 h-4 text-[#1C2754] dark:text-[#B4C3F5]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate">
                  {config.merchantName}
                </p>
                <p className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] flex items-center gap-1 truncate font-medium">
                  <Building2 className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{config.bankName}</span>
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/20 dark:border-[#6EE7B7]/30 flex-shrink-0">
              QRIS
            </span>
          </div>

          {/* QRIS Body */}
          <div className="p-4 sm:p-5 flex flex-col items-center text-center">
            {/* ALWAYS SOLID WHITE QRIS FRAME so camera scanners scan reliably in dark mode */}
            <div className="w-full max-w-[300px] aspect-square rounded-xl bg-white border-2 border-[#CBD3E4] p-3 flex items-center justify-center overflow-hidden">
              {isLoadingConfig ? (
                <div className="flex flex-col items-center gap-2 text-[#3B4459]">
                  <RefreshCw className="w-6 h-6 animate-spin text-[#46558F]" />
                  <span className="text-xs font-medium">Memuat QRIS...</span>
                </div>
              ) : showLiveQris && config.qrisImageUrl ? (
                <img
                  src={config.qrisImageUrl}
                  alt={`QRIS ${config.merchantName}`}
                  onError={() => setImageLoadError(true)}
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center px-3 py-4 text-[#3B4459] gap-2.5">
                  <div className="w-12 h-12 rounded-xl bg-[#ECEFF6] border border-dashed border-[#CBD3E4] flex items-center justify-center text-[#3B4459]">
                    <QrCode className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#0F1420]">
                      Gambar QRIS Belum Dipasang
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#3B4459]">
                      Letakkan berkas <span className="font-bold text-[#0F1420]">qris.png</span> di folder data server atau atur variabel <span className="font-bold text-[#0F1420]">KAS_QRIS_IMAGE_URL</span>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Merchant Metadata */}
            {(config.accountHolder || config.nmid) && (
              <div className="mt-3.5 w-full max-w-[300px] rounded-lg bg-[#F4F6FA] dark:bg-[#0E1118] border border-[#CBD3E4] dark:border-[#2E374E] divide-y divide-[#DCE2EF] dark:divide-[#252D40] text-xs">
                {config.accountHolder && (
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#3B4459] dark:text-[#C3CCDF] font-medium">Penerima</span>
                    <span className="font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate">
                      {config.accountHolder}
                    </span>
                  </div>
                )}
                {config.nmid && (
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#3B4459] dark:text-[#C3CCDF] font-medium">NMID</span>
                    <span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC] truncate tabular-nums">
                      {config.nmid}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* QRIS Action Buttons (Zoom & Download) */}
            {showLiveQris && config.qrisImageUrl && (
              <div className="mt-3.5 w-full max-w-[300px] grid grid-cols-2 gap-2">
                {onZoomQris && (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomQris(
                        config.qrisImageUrl!,
                        `QRIS ${config.merchantName}`,
                        `${config.bankName}${config.accountHolder ? `, ${config.accountHolder}` : ''}`
                      )
                    }
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Perbesar</span>
                  </button>
                )}
                <a
                  href={config.qrisImageUrl}
                  download="qris-kas-kelas-xb.png"
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white text-xs font-bold transition-micro cursor-pointer ${
                    onZoomQris ? '' : 'col-span-2'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Simpan QRIS</span>
                </a>
              </div>
            )}

            <p className="mt-3 text-[11px] text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed max-w-[300px]">
              Mendukung semua Bank Digital dan E-Wallet berlogo QRIS (SeaBank, Bank Jago, blu, BCA, BRI, Mandiri, GoPay, OVO, DANA, ShopeePay).
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: NOMINAL HELPER & SPREADSHEET VERIFICATION GUIDE */}
        <div className="lg:col-span-7 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
          {/* Section 1: Nominal Calculator & Student Selector */}
          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="font-editorial text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                Hitung Nominal &amp; Format Konfirmasi
              </h3>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                Referensi nominal saat transfer QRIS dan mempermudah Bendahara mencatat ke Google Spreadsheet.
              </p>
            </div>

            {/* Student Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="kas-payment-student"
                className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC] flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
                <span>Pilih Nama Siswa (Opsional)</span>
              </label>
              <select
                id="kas-payment-student"
                value={selectedAbsen}
                onChange={e => setSelectedAbsen(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#0E1118] text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
              >
                <option value="">Pilih siswa untuk melihat tunggakan...</option>
                {students.map(s => (
                  <option key={s.absen} value={String(s.absen)}>
                    {String(s.absen).padStart(2, '0')} - {s.nama}
                    {s.tunggakan > 0 ? ` (Tunggakan ${formatRupiahId(s.tunggakan)})` : ' (Lunas)'}
                  </option>
                ))}
              </select>

              {selectedStudent && (
                <div
                  className={`mt-2 px-3.5 py-2.5 rounded-lg text-xs flex items-center justify-between gap-2 border ${
                    selectedStudent.tunggakan > 0
                      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
                      : 'bg-[#E6F2EC] dark:bg-[#132B21] border-[#1E4335]/20 dark:border-[#6EE7B7]/30 text-[#1E4335] dark:text-[#6EE7B7]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    {selectedStudent.tunggakan > 0 ? (
                      <>
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Tunggakan saat ini</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Status kas saat ini sudah Lunas</span>
                      </>
                    )}
                  </span>
                  <span className="font-bold text-sm tabular-nums">
                    {selectedStudent.tunggakan > 0
                      ? formatRupiahId(selectedStudent.tunggakan)
                      : formatRupiahId(selectedStudent.totalBayar)}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Nominal Presets + Custom Input */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC] block">
                Referensi Nominal Transfer
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickPresets.map(preset => {
                  const isActive = amount === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleSelectPreset(preset.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-micro cursor-pointer border tabular-nums ${
                        isActive
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white border-[#46558F] dark:border-[#5969A4]'
                          : preset.highlight
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border-amber-300 dark:border-amber-800/70 hover:bg-amber-100'
                          : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#3B4459] dark:text-[#C3CCDF]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customAmountInput}
                    onChange={e => handleCustomAmountChange(e.target.value)}
                    placeholder="3000"
                    aria-label="Nominal transfer dalam Rupiah"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#0E1118] text-xs sm:text-sm font-bold tabular-nums text-[#0F1420] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
                  />
                </div>
                <input
                  type="text"
                  value={studentNote}
                  onChange={e => setStudentNote(e.target.value)}
                  placeholder="Catatan opsional (mis. minggu 5-6)"
                  maxLength={120}
                  aria-label="Catatan opsional konfirmasi"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#0E1118] text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#3B4459]/70 dark:placeholder:text-[#C3CCDF]/60 focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
                />
              </div>

              {amount > 0 && (
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                  Nominal diketik di aplikasi bank:{' '}
                  <strong className="text-[#0F1420] dark:text-[#F8FAFC] font-bold">
                    {formatRupiahId(amount)}
                  </strong>
                  {weeksEquivalent > 0 && (
                    <span> ({Number.isInteger(weeksEquivalent) ? weeksEquivalent : weeksEquivalent.toFixed(1)} minggu iuran)</span>
                  )}
                </p>
              )}
            </div>

            {/* Confirmation Helper Buttons */}
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyConfirmation}
                className={`flex-1 min-w-[180px] flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition-micro cursor-pointer border ${
                  copied
                    ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#1E4335]/30 dark:border-[#6EE7B7]/40'
                    : 'bg-[#ECEFF6] dark:bg-[#1D2333] hover:bg-[#DCE2EF] dark:hover:bg-[#252D40] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Format Konfirmasi Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Format Konfirmasi</span>
                  </>
                )}
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[180px] flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#1E4335] hover:bg-[#163328] text-white text-xs font-bold transition-micro cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Kirim Bukti ke Bendahara</span>
                </a>
              )}
            </div>
          </div>

          {/* Section 2: 3-Step Payment Flow */}
          <div className="p-4 sm:p-5 bg-[#F4F6FA] dark:bg-[#0E1118]/60 space-y-3">
            <h4 className="font-editorial text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC]">
              Alur Pembayaran Kas
            </h4>
            <ol className="space-y-2.5 text-xs text-[#0F1420] dark:text-[#F8FAFC]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5 tabular-nums">
                  1
                </span>
                <span className="leading-relaxed">
                  Buka aplikasi Bank Digital atau E-Wallet, lalu <strong>pindai atau impor gambar QRIS</strong> di samping.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5 tabular-nums">
                  2
                </span>
                <span className="leading-relaxed">
                  Masukkan nominal iuran secara manual (mis. <strong className="tabular-nums">{formatRupiahId(amount || weeklyRate)}</strong>) dan simpan tangkapan layar bukti transaksi.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5 tabular-nums">
                  3
                </span>
                <span className="leading-relaxed">
                  Kirim bukti transaksi ke Bendahara kelas. Bendahara akan memverifikasi mutasi dan <strong>mencatat secara manual ke Google Spreadsheet</strong>.
                </span>
              </li>
            </ol>

            {config.customNote && (
              <div className="pt-3 border-t border-[#DCE2EF] dark:border-[#252D40] flex items-start gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                <Info className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0 mt-0.5" />
                <span>{config.customNote}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
