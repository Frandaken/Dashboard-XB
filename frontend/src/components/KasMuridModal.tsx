import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Wallet,
  AlertCircle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Search,
  Download,
  RefreshCw,
  Info,
  Calendar,
  Receipt,
  ArrowUpRight,
  UserCheck,
  UserX,
  DollarSign,
  Sun,
  Moon,
  Eye,
  Camera,
  Plus,
  BarChart3,
  ChevronDown,
  QrCode
} from 'lucide-react';
import { KasDataStore, KasPaymentConfig, KasStudentEntry } from '../types';
import { ReceiptLightboxModal, ReceiptLightboxData } from './ReceiptLightboxModal';
import { UploadReceiptModal } from './UploadReceiptModal';
import { KasTrendChart } from './KasTrendChart';
import { KasPaymentPanel } from './KasPaymentPanel';
import { DEFAULT_KAS_PAYMENT_CONFIG, fetchKasPaymentConfig } from '../config/kasPaymentConfig';

interface KasMuridModalProps {
  isOpen: boolean;
  onClose: () => void;
  kasData?: KasDataStore;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

type TabType = 'penunggakan' | 'bayar' | 'pengeluaran' | 'pendapatan' | 'rekap' | 'tren';
type FilterStatus = 'all' | 'nunggak' | 'lunas' | 'lebih';

export const KasMuridModal: React.FC<KasMuridModalProps> = ({
  isOpen,
  onClose,
  kasData,
  onRefresh,
  isRefreshing = false,
  darkMode,
  onToggleDarkMode
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('penunggakan');
  const [showTrendChart, setShowTrendChart] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [selectedStudent, setSelectedStudent] = useState<KasStudentEntry | null>(null);

  // Bukti nota states with persistent localStorage fallback
  const LOCAL_STORAGE_BUKTI_KEY = 'kas_bukti_mapping_v1';
  const [buktiMapping, setBuktiMapping] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_BUKTI_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [activeReceipt, setActiveReceipt] = useState<ReceiptLightboxData | null>(null);
  const [uploadTarget, setUploadTarget] = useState<{ id: string; title: string; currentUrl?: string } | null>(null);

  // Digital Bank QRIS Payment Framework config (manual verification in Google Spreadsheet)
  const [paymentConfig, setPaymentConfig] = useState<KasPaymentConfig>(DEFAULT_KAS_PAYMENT_CONFIG);
  const [isLoadingPaymentConfig, setIsLoadingPaymentConfig] = useState<boolean>(false);
  const [paymentStudentAbsen, setPaymentStudentAbsen] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/kas/bukti-mapping')
      .then(res => res.json())
      .then(data => {
        if (data && data.ok && data.mapping) {
          setBuktiMapping(prev => {
            const merged = { ...prev, ...data.mapping };
            try {
              localStorage.setItem(LOCAL_STORAGE_BUKTI_KEY, JSON.stringify(merged));
            } catch {
              // ignore storage errors
            }
            return merged;
          });
        }
      })
      .catch(err => console.warn('Failed to load bukti mapping:', err));

    let active = true;
    setIsLoadingPaymentConfig(true);
    fetchKasPaymentConfig()
      .then(cfg => {
        if (active) setPaymentConfig(cfg);
      })
      .finally(() => {
        if (active) setIsLoadingPaymentConfig(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Escape key closes topmost layer cleanly
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeReceipt || uploadTarget) return;
      if (selectedStudent) {
        setSelectedStudent(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeReceipt, uploadTarget, selectedStudent, onClose]);

  const handleUploadSuccess = (id: string, newUrl: string) => {
    setBuktiMapping(prev => {
      const next = { ...prev, [id]: newUrl };
      try {
        localStorage.setItem(LOCAL_STORAGE_BUKTI_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const weeks = kasData?.weeks || [];
  const students = kasData?.students || [];
  const pengeluaranList = kasData?.pengeluaranList || [];
  const pendapatanLainList = kasData?.pendapatanLainList || [];
  const rekap = kasData?.rekapSummary;

  // Filtered students
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchSearch =
        student.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.absen.toString().includes(searchQuery);

      if (!matchSearch) return false;

      if (statusFilter === 'all') return true;
      if (statusFilter === 'nunggak') return student.status === 'nunggak';
      if (statusFilter === 'lunas') return student.status === 'lunas';
      if (statusFilter === 'lebih') return student.status === 'lebih';

      return true;
    });
  }, [students, searchQuery, statusFilter]);

  if (!isOpen) return null;

  // Statistics
  const totalStudents = students.length;
  const nunggakCount = students.filter(s => s.status === 'nunggak').length;
  const lunasCount = students.filter(s => s.status === 'lunas').length;
  const lebihCount = students.filter(s => s.status === 'lebih').length;
  const totalTunggakan = kasData?.totalTunggakan || 0;
  const totalTerkumpul = kasData?.totalKasTerkumpul || 0;
  const saldoAktif =
    rekap?.saldoTotal ?? (totalTerkumpul + (rekap?.pendapatanLain ?? 0) - (rekap?.totalPengeluaran ?? 0));

  const formatRupiah = (val: number) => {
    return `Rp ${val.toLocaleString('id-ID')}`;
  };

  // Export CSV
  const handleExportCSV = () => {
    if (activeTab === 'penunggakan') {
      const headers = ['Absen', 'Nama', ...weeks.map(w => w.label), 'Total Terbayar', 'Target Wajib', 'Tunggakan', 'Status'];
      const rows = students.map(s => [
        s.absen,
        `"${s.nama}"`,
        ...weeks.map(w => (s.payments[w.colIndex] ? s.payments[w.colIndex] / 1000 : 0)),
        s.totalBayar,
        s.targetWajib,
        s.tunggakan,
        s.status.toUpperCase()
      ]);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `kas_kelas_xb_penunggakan_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (activeTab === 'pengeluaran') {
      const headers = ['Tanggal', 'Barang', 'Kuantitas', 'Harga Satuan', 'Harga Total', 'Saldo Terakhir'];
      const rows = pengeluaranList.map(p => [
        p.tanggal,
        `"${p.barang}"`,
        p.kuantitas,
        p.hargaSatuan,
        p.hargaTotal,
        `"${p.saldo}"`
      ]);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `kas_kelas_xb_pengeluaran_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kas-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-6xl h-[95dvh] sm:h-auto sm:max-h-[94vh] bg-[#F4F6FA] dark:bg-[#0E1118] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl flex flex-col overflow-hidden text-[#0F1420] dark:text-[#F8FAFC] transition-colors"
        onClick={e => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="px-4 sm:px-6 py-3.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-2.5 sm:gap-3 flex-shrink-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] flex items-center justify-center flex-shrink-0 border border-[#CBD3E4] dark:border-[#39456E]">
              <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="kas-modal-title"
                className="text-base sm:text-lg font-bold font-editorial text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Buku Kas Murid Kelas XB
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium truncate">
                Iuran Wajib Rp 3.000 / minggu, SMA Putra Nirmala
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                title={darkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-amber-300" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1C2754]" />
                )}
              </button>
            )}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                title="Perbarui data dari Google Sheets"
                className="px-2 sm:px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer disabled:opacity-45 flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#46558F] dark:text-[#8FA2E6]' : ''}`} />
                <span className="hidden sm:inline text-xs font-semibold">Segarkan</span>
              </button>
            )}
            {(activeTab === 'penunggakan' || activeTab === 'pengeluaran') && (
              <button
                type="button"
                onClick={handleExportCSV}
                title="Unduh data dalam format CSV"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela buku kas"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* UNIFIED SCROLLABLE DASHBOARD VIEWPORT */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
          {/* COMPACT FINANCIAL SUMMARY RIBBON (Pita Ringkas tanpa kartu melayang) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0">
            {/* Metric 1: Saldo Kas Aktif */}
            <div className="px-4 sm:px-5 py-3 border-r border-b lg:border-b-0 border-[#DCE2EF] dark:border-[#252D40]">
              <div className="flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold">
                <span>Saldo Kas Aktif</span>
                <DollarSign className="w-3.5 h-3.5 text-[#1E4335] dark:text-[#6EE7B7]" />
              </div>
              <div className="font-editorial font-bold text-base sm:text-xl text-[#1E4335] dark:text-[#6EE7B7] leading-tight mt-1 tabular-nums">
                {formatRupiah(saldoAktif)}
              </div>
              <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 truncate">
                Siap digunakan
              </div>
            </div>

            {/* Metric 2: Total Iuran Murid */}
            <div className="px-4 sm:px-5 py-3 border-b lg:border-b-0 lg:border-r border-[#DCE2EF] dark:border-[#252D40]">
              <div className="flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold">
                <span>Total Iuran Murid</span>
                <TrendingUp className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
              </div>
              <div className="font-editorial font-bold text-base sm:text-xl text-[#1C2754] dark:text-[#E8EEFF] leading-tight mt-1 tabular-nums">
                {formatRupiah(totalTerkumpul)}
              </div>
              <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 truncate tabular-nums">
                Dari {totalStudents} murid kelas XB
              </div>
            </div>

            {/* Metric 3: Total Pengeluaran */}
            <div className="px-4 sm:px-5 py-3 border-r border-[#DCE2EF] dark:border-[#252D40]">
              <div className="flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold">
                <span>Total Pengeluaran</span>
                <TrendingDown className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
              </div>
              <div className="font-editorial font-bold text-base sm:text-xl text-rose-700 dark:text-rose-400 leading-tight mt-1 tabular-nums">
                {formatRupiah(rekap?.totalPengeluaran ?? 0)}
              </div>
              <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] mt-0.5 truncate tabular-nums">
                {pengeluaranList.length > 0 ? `${pengeluaranList.length} transaksi tercatat` : 'Belum ada pengeluaran'}
              </div>
            </div>

            {/* Metric 4: Total Tunggakan */}
            <div className="px-4 sm:px-5 py-3">
              <div className="flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold">
                <span>Total Tunggakan</span>
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              </div>
              <div className="font-editorial font-bold text-base sm:text-xl text-amber-800 dark:text-amber-300 leading-tight mt-1 tabular-nums">
                {formatRupiah(totalTunggakan)}
              </div>
              <div className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5 font-semibold truncate tabular-nums">
                {nunggakCount} murid belum lunas
              </div>
            </div>
          </div>

          {/* EDITORIAL NAVIGATION TABS (Sticky) */}
          <div className="sticky top-0 z-20 px-3 sm:px-6 pt-2 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('penunggakan')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'penunggakan'
                  ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                  : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Iuran &amp; Penunggakan</span>
            </button>

            {paymentConfig.enabled && (
              <button
                type="button"
                onClick={() => setActiveTab('bayar')}
                className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'bayar'
                    ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                    : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Bayar Kas (QRIS)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('pengeluaran')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'pengeluaran'
                  ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                  : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Pengeluaran</span>
              <span className="text-[11px] px-1.5 py-0.2 rounded bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] font-bold tabular-nums">
                {pengeluaranList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pendapatan')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'pendapatan'
                  ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                  : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Pendapatan Lain</span>
              <span className="text-[11px] px-1.5 py-0.2 rounded bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] font-bold tabular-nums">
                {pendapatanLainList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('rekap')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'rekap'
                  ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                  : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Rekap</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('tren')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-micro whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'tren'
                  ? 'border-[#46558F] dark:border-[#8FA2E6] text-[#1C2754] dark:text-[#E8EEFF] font-bold'
                  : 'border-transparent text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Grafik Tren</span>
            </button>
          </div>

          {/* TAB BODY CONTENT */}
          <div className="p-3.5 sm:p-5 flex-1">
            {/* TAB 1: PENUNGGAKAN (High-Contrast Editorial Ledger Table) */}
            {activeTab === 'penunggakan' && (
              <div className="space-y-4">
                {/* Collapsible Bar Chart Strip */}
                <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden bg-white dark:bg-[#161B27]">
                  <button
                    type="button"
                    onClick={() => setShowTrendChart(!showTrendChart)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/60 transition-micro cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BarChart3 className="w-4 h-4 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate">
                        Grafik Batang Tren Kas Bulan Berjalan
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#46558F] dark:text-[#9FB0EC] font-semibold flex-shrink-0">
                      <span className="hidden sm:inline">{showTrendChart ? 'Sembunyikan' : 'Tampilkan'}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showTrendChart ? 'rotate-180' : ''}`} />
                    </div>
                  </button>
                  {showTrendChart && (
                    <div className="p-3 sm:p-4 border-t border-[#DCE2EF] dark:border-[#252D40] bg-[#F4F6FA] dark:bg-[#0E1118]/50">
                      <KasTrendChart
                        weeks={weeks}
                        students={students}
                        pengeluaranList={pengeluaranList}
                        pendapatanLainList={pendapatanLainList}
                        rekapSummary={rekap}
                        darkMode={darkMode}
                      />
                    </div>
                  )}
                </div>

                {/* Unified Ledger Container: Filter Ribbon + High-Contrast Hairline Table */}
                <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                  {/* Search & Status Filter Strip */}
                  <div className="p-3 sm:p-3.5 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#3B4459] dark:text-[#C3CCDF] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Cari murid berdasarkan nama atau nomor absen..."
                        className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#3B4459]/70 dark:placeholder:text-[#C3CCDF]/60 focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto min-w-0 pb-0.5 sm:pb-0">
                      <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro cursor-pointer flex-shrink-0 tabular-nums ${
                          statusFilter === 'all'
                            ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                            : 'bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E] hover:text-[#0F1420] dark:hover:text-white'
                        }`}
                      >
                        Semua ({totalStudents})
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusFilter('nunggak')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro cursor-pointer flex-shrink-0 flex items-center gap-1 tabular-nums ${
                          statusFilter === 'nunggak'
                            ? 'bg-rose-700 dark:bg-rose-600 text-white'
                            : 'bg-white dark:bg-[#161B27] text-rose-800 dark:text-rose-300 border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-rose-50 dark:hover:bg-rose-950/30'
                        }`}
                      >
                        <UserX className="w-3 h-3" />
                        <span>Nunggak ({nunggakCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusFilter('lunas')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro cursor-pointer flex-shrink-0 flex items-center gap-1 tabular-nums ${
                          statusFilter === 'lunas'
                            ? 'bg-[#1E4335] text-white'
                            : 'bg-white dark:bg-[#161B27] text-[#1E4335] dark:text-[#6EE7B7] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E6F2EC] dark:hover:bg-[#132B21]'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Lunas ({lunasCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusFilter('lebih')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro cursor-pointer flex-shrink-0 tabular-nums ${
                          statusFilter === 'lebih'
                            ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                            : 'bg-white dark:bg-[#161B27] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A]'
                        }`}
                      >
                        Lebih ({lebihCount})
                      </button>
                    </div>
                  </div>

                  {/* Table Meta & Pictogram Legend */}
                  <div className="px-3.5 py-2 border-b border-[#DCE2EF] dark:border-[#252D40] bg-[#F4F6FA] dark:bg-[#0E1118]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0F1420] dark:text-[#F8FAFC] tabular-nums">
                      Daftar Murid ({filteredStudents.length} siswa)
                    </span>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-[#3B4459] dark:text-[#C3CCDF] flex-wrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2.5 rounded-2xs bg-[#1E4335] dark:bg-[#34D399] inline-block" />
                        <span>Lunas</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2.5 rounded-2xs bg-amber-500 inline-block" />
                        <span>Kurang</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2.5 rounded-2xs bg-rose-600 dark:bg-rose-500 inline-block" />
                        <span>Nunggak</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2.5 rounded-2xs bg-[#CBD3E4] dark:bg-[#2E374E] inline-block" />
                        <span>Mendatang</span>
                      </span>
                    </div>
                  </div>

                  {/* Ledger Table */}
                  <div className="overflow-x-auto sm:max-h-[54vh]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] sticky top-0 z-10 border-b border-[#CBD3E4] dark:border-[#2E374E]">
                        <tr>
                          <th className="py-2.5 px-3 font-bold w-12 text-center">No</th>
                          <th className="py-2.5 px-3 font-bold min-w-[185px]">Nama Siswa</th>
                          <th className="py-2.5 px-3 font-bold text-center">Status</th>
                          <th className="py-2.5 px-3 font-bold text-right">Terkumpul</th>
                          <th className="py-2.5 px-3 font-bold text-right">Tunggakan</th>
                          <th className="py-2.5 px-3 font-bold text-center min-w-[155px]">
                            <div className="flex flex-col items-center">
                              <span>Riwayat Minggu</span>
                              <span className="text-[10px] font-medium text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                                {weeks.length} Minggu ({weeks.filter(w => w.isElapsed).length} Berjalan)
                              </span>
                            </div>
                          </th>
                          <th className="py-2.5 px-3 font-bold text-center">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                        {filteredStudents.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-[#3B4459] dark:text-[#C3CCDF] font-medium">
                              Tidak ada data murid yang sesuai kriteria pencarian.
                            </td>
                          </tr>
                        ) : (
                          filteredStudents.map(student => {
                            const elapsedWeeks = weeks.filter(w => w.isElapsed);
                            const paidWeeksCount = weeks.filter(w => (student.payments[w.colIndex] || 0) >= 3000).length;

                            return (
                              <tr
                                key={student.absen}
                                onClick={() => setSelectedStudent(student)}
                                className="hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/75 transition-micro cursor-pointer"
                              >
                                <td className="py-2.5 px-3 text-center font-bold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                                  {String(student.absen).padStart(2, '0')}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                                  {student.nama}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  {student.status === 'lunas' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/20 dark:border-[#6EE7B7]/30">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Lunas
                                    </span>
                                  )}
                                  {student.status === 'nunggak' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60">
                                      <AlertCircle className="w-3 h-3" />
                                      Nunggak
                                    </span>
                                  )}
                                  {student.status === 'lebih' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E]">
                                      Lebih
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-[#1E4335] dark:text-[#6EE7B7] tabular-nums">
                                  {formatRupiah(student.totalBayar)}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums">
                                  {student.tunggakan > 0 ? (
                                    <span className="font-bold text-rose-700 dark:text-rose-400">
                                      {formatRupiah(student.tunggakan)}
                                    </span>
                                  ) : (
                                    <span className="text-[#3B4459]/70 dark:text-[#C3CCDF]/60 font-medium">
                                      Rp 0
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex flex-col items-center gap-1 min-w-[130px] max-w-[180px] mx-auto">
                                    <div className="flex items-center justify-center gap-[2px]">
                                      {weeks.map((w, i) => {
                                        const amt = student.payments[w.colIndex] || 0;
                                        const isPaid = amt >= 3000;
                                        const isPartial = amt > 0 && amt < 3000;
                                        const isUnpaidPast = amt === 0 && w.isElapsed;

                                        const prevW = weeks[i - 1];
                                        const isNewMonth = prevW && prevW.monthName !== w.monthName;

                                        let statusText = 'Lunas';
                                        let barClass = 'bg-[#1E4335] dark:bg-[#34D399]';

                                        if (isPaid) {
                                          statusText = `Lunas (${formatRupiah(amt)})`;
                                          barClass = 'bg-[#1E4335] dark:bg-[#34D399]';
                                        } else if (isPartial) {
                                          statusText = `Kurang (${formatRupiah(amt)} / Rp 3.000)`;
                                          barClass = 'bg-amber-500 dark:bg-amber-400';
                                        } else if (isUnpaidPast) {
                                          statusText = 'Menunggak (Rp 0)';
                                          barClass = 'bg-rose-600 dark:bg-rose-500';
                                        } else {
                                          statusText = 'Belum Jatuh Tempo';
                                          barClass = 'bg-[#CBD3E4] dark:bg-[#2E374E]';
                                        }

                                        return (
                                          <span
                                            key={w.colIndex}
                                            title={`Minggu ${i + 1} (${w.label}): ${statusText}`}
                                            className={`w-1 sm:w-1.5 h-3.5 sm:h-4 rounded-2xs transition-transform hover:scale-125 hover:z-10 cursor-pointer ${
                                              isNewMonth ? 'ml-1' : ''
                                            } ${barClass}`}
                                          />
                                        );
                                      })}
                                    </div>

                                    <span className="text-[11px] font-medium text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                                      {paidWeeksCount}/{elapsedWeeks.length} mgg lunas
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedStudent(student);
                                    }}
                                    className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-[#1C2754] dark:text-[#E8EEFF] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] transition-micro cursor-pointer"
                                  >
                                    Detail
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PENGELUARAN (Hairline-Divided Ledger Table) */}
            {activeTab === 'pengeluaran' && (
              <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                <div className="px-4 py-3.5 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                      Daftar Pengeluaran Kelas XB
                    </h3>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                      Transparansi pembelanjaan barang dan operasional kelas
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] block">
                      Total Pengeluaran
                    </span>
                    <span className="font-editorial font-bold text-base sm:text-lg text-rose-700 dark:text-rose-400 tabular-nums">
                      {formatRupiah(rekap?.totalPengeluaran ?? 0)}
                    </span>
                  </div>
                </div>

                {pengeluaranList.length === 0 ? (
                  <div className="py-12 text-center text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                    Belum ada catatan transaksi pengeluaran di lembar Google Sheets.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#F4F6FA] dark:bg-[#0E1118]/70 text-[#0F1420] dark:text-[#F8FAFC] border-b border-[#CBD3E4] dark:border-[#2E374E]">
                        <tr>
                          <th className="py-2.5 px-4 font-bold whitespace-nowrap">Tanggal</th>
                          <th className="py-2.5 px-4 font-bold min-w-[200px]">Barang / Keperluan</th>
                          <th className="py-2.5 px-4 font-bold text-right whitespace-nowrap">Rincian</th>
                          <th className="py-2.5 px-4 font-bold text-right whitespace-nowrap">Total</th>
                          <th className="py-2.5 px-4 font-bold text-right whitespace-nowrap">Saldo Setelahnya</th>
                          <th className="py-2.5 px-4 font-bold text-center whitespace-nowrap">Bukti Nota</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                        {pengeluaranList.map((item, idx) => {
                          const receiptUrl = (buktiMapping[item.id] || item.bukti || '').trim();
                          return (
                            <tr
                              key={item.id || idx}
                              className="hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/70 transition-micro"
                            >
                              <td className="py-3 px-4 font-medium text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap tabular-nums">
                                {item.tanggal}
                              </td>
                              <td className="py-3 px-4 font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                                {item.barang}
                              </td>
                              <td className="py-3 px-4 text-right text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap tabular-nums">
                                {item.kuantitas} × {formatRupiah(item.hargaSatuan)}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap tabular-nums">
                                {formatRupiah(item.hargaTotal)}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-[#0F1420] dark:text-[#F8FAFC] whitespace-nowrap tabular-nums">
                                {item.saldo || '-'}
                              </td>
                              <td className="py-3 px-4 text-center whitespace-nowrap">
                                {receiptUrl ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveReceipt({
                                          id: item.id,
                                          title: item.barang,
                                          subtitle: `${item.tanggal}, ${formatRupiah(item.hargaTotal)}`,
                                          url: receiptUrl,
                                          originalLink: receiptUrl
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] hover:opacity-90 transition-micro cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setUploadTarget({
                                          id: item.id,
                                          title: `${item.barang} (${item.tanggal})`,
                                          currentUrl: receiptUrl
                                        })
                                      }
                                      title="Ganti atau perbarui bukti"
                                      aria-label="Ganti bukti"
                                      className="p-1.5 rounded-md border border-[#CBD3E4] dark:border-[#2E374E] text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] transition-micro cursor-pointer"
                                    >
                                      <Camera className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setUploadTarget({
                                        id: item.id,
                                        title: `${item.barang} (${item.tanggal})`
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white border border-dashed border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#46558F] dark:hover:border-[#8FA2E6] transition-micro cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Unggah</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PENDAPATAN LAIN (Hairline-Divided Ledger Table) */}
            {activeTab === 'pendapatan' && (
              <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                <div className="px-4 py-3.5 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                      Pendapatan di Luar Kas Rutin
                    </h3>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                      Sumbangan sukarela, donasi, atau sumber dana kelas lainnya
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] block">
                      Total Pendapatan Lain
                    </span>
                    <span className="font-editorial font-bold text-base sm:text-lg text-[#1E4335] dark:text-[#6EE7B7] tabular-nums">
                      {formatRupiah(rekap?.pendapatanLain ?? 0)}
                    </span>
                  </div>
                </div>

                {pendapatanLainList.length === 0 ? (
                  <div className="py-12 text-center text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                    Belum ada catatan pendapatan lain di luar iuran rutin.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#F4F6FA] dark:bg-[#0E1118]/70 text-[#0F1420] dark:text-[#F8FAFC] border-b border-[#CBD3E4] dark:border-[#2E374E]">
                        <tr>
                          <th className="py-2.5 px-4 font-bold whitespace-nowrap">Tanggal</th>
                          <th className="py-2.5 px-4 font-bold min-w-[220px]">Keterangan</th>
                          <th className="py-2.5 px-4 font-bold text-right whitespace-nowrap">Nominal</th>
                          <th className="py-2.5 px-4 font-bold text-center whitespace-nowrap">Bukti</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                        {pendapatanLainList.map((item, idx) => {
                          const receiptUrl = (buktiMapping[item.id] || item.bukti || '').trim();
                          return (
                            <tr
                              key={item.id || idx}
                              className="hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/70 transition-micro"
                            >
                              <td className="py-3 px-4 font-medium text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap tabular-nums">
                                {item.tanggal}
                              </td>
                              <td className="py-3 px-4 font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                                {item.keterangan}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-[#1E4335] dark:text-[#6EE7B7] whitespace-nowrap tabular-nums">
                                {formatRupiah(item.jumlah)}
                              </td>
                              <td className="py-3 px-4 text-center whitespace-nowrap">
                                {receiptUrl ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveReceipt({
                                          id: item.id,
                                          title: item.keterangan,
                                          subtitle: `${item.tanggal}, ${formatRupiah(item.jumlah)}`,
                                          url: receiptUrl,
                                          originalLink: receiptUrl
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] hover:opacity-90 transition-micro cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setUploadTarget({
                                          id: item.id,
                                          title: `${item.keterangan} (${item.tanggal})`,
                                          currentUrl: receiptUrl
                                        })
                                      }
                                      title="Ganti atau perbarui bukti"
                                      aria-label="Ganti bukti"
                                      className="p-1.5 rounded-md border border-[#CBD3E4] dark:border-[#2E374E] text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] transition-micro cursor-pointer"
                                    >
                                      <Camera className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setUploadTarget({
                                        id: item.id,
                                        title: `${item.keterangan} (${item.tanggal})`
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white border border-dashed border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#46558F] dark:hover:border-[#8FA2E6] transition-micro cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Unggah</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: REKAP KESELURUHAN */}
            {activeTab === 'rekap' && (
              <div className="space-y-4">
                {/* Unified 3-Column Semester Ribbon */}
                <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                  <div className="px-4 py-3 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E]">
                    <h3 className="font-editorial text-sm sm:text-base font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                      Ringkasan Rekapitulasi Kas Kelas
                    </h3>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                      Laporan gabungan semester dan rincian alokasi per bulan
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DCE2EF] dark:divide-[#252D40]">
                    <div className="p-4">
                      <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] block mb-1">
                        Kas Semester Ganjil
                      </span>
                      <div className="font-editorial font-bold text-xl text-[#1E4335] dark:text-[#6EE7B7] tabular-nums">
                        {formatRupiah(rekap?.kasSemesterGanjil ?? totalTerkumpul)}
                      </div>
                      <span className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] block mt-1 tabular-nums">
                        Iuran {totalStudents} siswa kelas XB
                      </span>
                    </div>

                    <div className="p-4">
                      <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] block mb-1">
                        Pendapatan Lain / Donasi
                      </span>
                      <div className="font-editorial font-bold text-xl text-[#1C2754] dark:text-[#E8EEFF] tabular-nums">
                        {formatRupiah(rekap?.pendapatanLain ?? 0)}
                      </div>
                      <span className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] block mt-1">
                        {(rekap?.pendapatanLain ?? 0) > 0 ? 'Pemasukan khusus tercatat' : 'Belum ada pemasukan khusus'}
                      </span>
                    </div>

                    <div className="p-4">
                      <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] block mb-1">
                        Kas Semester Genap
                      </span>
                      <div className="font-editorial font-bold text-xl text-[#0F1420] dark:text-[#F8FAFC] tabular-nums">
                        {formatRupiah(rekap?.kasSemesterGenap ?? 0)}
                      </div>
                      <span className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] block mt-1">
                        {(rekap?.kasSemesterGenap ?? 0) > 0 ? 'Berjalan' : 'Belum dimulai'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visual Bar Chart Breakdown */}
                <KasTrendChart
                  weeks={weeks}
                  students={students}
                  pengeluaranList={pengeluaranList}
                  pendapatanLainList={pendapatanLainList}
                  rekapSummary={rekap}
                  darkMode={darkMode}
                />

                {/* Monthly Breakdown Table */}
                {rekap?.pengeluaranPerBulan && rekap.pengeluaranPerBulan.length > 0 && (
                  <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                    <div className="px-4 py-3 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E]">
                      <h4 className="font-editorial text-sm font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                        Realisasi Pengeluaran per Bulan
                      </h4>
                    </div>
                    <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                      {rekap.pengeluaranPerBulan.map((item, idx) => (
                        <div
                          key={idx}
                          className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/60 transition-micro"
                        >
                          <span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                            {item.bulan}
                          </span>
                          <span className="font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                            {formatRupiah(item.nominal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: GRAFIK TREN KAS */}
            {activeTab === 'tren' && (
              <KasTrendChart
                weeks={weeks}
                students={students}
                pengeluaranList={pengeluaranList}
                pendapatanLainList={pendapatanLainList}
                rekapSummary={rekap}
                darkMode={darkMode}
              />
            )}

            {/* TAB 6: BAYAR KAS VIA QRIS */}
            {activeTab === 'bayar' && paymentConfig.enabled && (
              <KasPaymentPanel
                config={paymentConfig}
                isLoadingConfig={isLoadingPaymentConfig}
                students={students}
                preselectedStudentAbsen={paymentStudentAbsen}
                onZoomQris={(imageUrl, title, subtitle) => {
                  setActiveReceipt({
                    url: imageUrl,
                    title,
                    subtitle,
                    kind: 'image'
                  });
                }}
              />
            )}
          </div>

          {/* MODAL FOOTER */}
          <div className="mt-auto px-4 sm:px-6 py-3 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 text-xs text-[#3B4459] dark:text-[#C3CCDF] flex-shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Info className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0" />
              <span className="truncate font-medium">Sinkronisasi otomatis dari Google Sheets resmi kelas</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white font-semibold transition-micro cursor-pointer flex-shrink-0"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* STUDENT INDIVIDUAL DETAIL MODAL (SUB-POPUP) */}
      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 modal-backdrop-tint animate-fade-in"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="w-full max-w-lg max-h-[92dvh] bg-[#F4F6FA] dark:bg-[#0E1118] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl flex flex-col overflow-hidden text-[#0F1420] dark:text-[#F8FAFC]"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-start justify-between gap-3 flex-shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#46558F] dark:text-[#9FB0EC] tabular-nums">
                  Detail Iuran Siswa, Absen {String(selectedStudent.absen).padStart(2, '0')}
                </p>
                <h3 className="font-editorial font-bold text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight mt-0.5 truncate">
                  {selectedStudent.nama}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Tutup detail iuran siswa"
                className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compact 3-Column Metrics Ribbon */}
            <div className="grid grid-cols-3 divide-x divide-[#DCE2EF] dark:divide-[#252D40] bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] text-center flex-shrink-0">
              <div className="p-3">
                <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] block">
                  Total Bayar
                </span>
                <span className="font-editorial font-bold text-sm sm:text-base text-[#1E4335] dark:text-[#6EE7B7] tabular-nums">
                  {formatRupiah(selectedStudent.totalBayar)}
                </span>
              </div>
              <div className="p-3">
                <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] block">
                  Target Wajib
                </span>
                <span className="font-editorial font-bold text-sm sm:text-base text-[#0F1420] dark:text-[#F8FAFC] tabular-nums">
                  {formatRupiah(selectedStudent.targetWajib)}
                </span>
              </div>
              <div className="p-3">
                <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] block">
                  Tunggakan
                </span>
                <span
                  className={`font-editorial font-bold text-sm sm:text-base tabular-nums ${
                    selectedStudent.tunggakan > 0
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-[#3B4459] dark:text-[#C3CCDF]'
                  }`}
                >
                  {formatRupiah(selectedStudent.tunggakan)}
                </span>
              </div>
            </div>

            {/* Scrollable Pictogram & Weekly Ledger */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
              {/* Pictogram Bar */}
              <div className="rounded-xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <h4 className="font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                    Piktogram {weeks.length} Minggu
                  </h4>
                  <span className="font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                    {weeks.filter(w => (selectedStudent.payments[w.colIndex] || 0) >= 3000).length}/
                    {weeks.filter(w => w.isElapsed).length} minggu lunas
                  </span>
                </div>

                <div className="flex items-end justify-between gap-1 py-1 overflow-x-auto no-scrollbar">
                  {weeks.map((w, i) => {
                    const amt = selectedStudent.payments[w.colIndex] || 0;
                    const isPaid = amt >= 3000;
                    const isPartial = amt > 0 && amt < 3000;
                    const isUnpaidPast = amt === 0 && w.isElapsed;

                    const barClass = isPaid
                      ? 'bg-[#1E4335] dark:bg-[#34D399]'
                      : isPartial
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : isUnpaidPast
                      ? 'bg-rose-600 dark:bg-rose-500'
                      : 'bg-[#CBD3E4] dark:bg-[#2E374E]';

                    return (
                      <div
                        key={w.colIndex}
                        title={`Minggu ${i + 1} (${w.label}): ${
                          isPaid
                            ? `Lunas (${formatRupiah(amt)})`
                            : isPartial
                            ? `Kurang (${formatRupiah(amt)})`
                            : isUnpaidPast
                            ? 'Menunggak (Rp 0)'
                            : 'Belum Jatuh Tempo'
                        }`}
                        className="flex flex-col items-center gap-0.5 flex-1 min-w-[14px] cursor-pointer"
                      >
                        <span className={`w-full h-5 rounded-2xs ${barClass}`} />
                        <span className="text-[10px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                          {w.dateStr}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hairline-Divided Weekly Payment History */}
              <div className="rounded-xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E] text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                  Rincian Pembayaran Mingguan
                </div>
                <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40] max-h-56 overflow-y-auto">
                  {weeks.map(w => {
                    const amt = selectedStudent.payments[w.colIndex] || 0;
                    const isPaid = amt >= 3000;
                    const isPartial = amt > 0 && amt < 3000;
                    const isUnpaidPast = amt === 0 && w.isElapsed;

                    return (
                      <div
                        key={w.colIndex}
                        className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-xs flex-shrink-0 ${
                              isPaid
                                ? 'bg-[#1E4335] dark:bg-[#34D399]'
                                : isPartial
                                ? 'bg-amber-500'
                                : isUnpaidPast
                                ? 'bg-rose-600 dark:bg-rose-500'
                                : 'bg-[#CBD3E4] dark:bg-[#2E374E]'
                            }`}
                          />
                          <span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC] truncate">
                            {w.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span
                            className={`text-[11px] font-semibold ${
                              isPaid
                                ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                                : isPartial
                                ? 'text-amber-800 dark:text-amber-300'
                                : isUnpaidPast
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-[#3B4459] dark:text-[#C3CCDF]'
                            }`}
                          >
                            {isPaid
                              ? 'Lunas'
                              : isPartial
                              ? 'Kurang Bayar'
                              : isUnpaidPast
                              ? 'Menunggak'
                              : 'Mendatang'}
                          </span>
                          <span className="font-bold tabular-nums text-[#0F1420] dark:text-[#F8FAFC] min-w-[70px] text-right">
                            {amt > 0 ? formatRupiah(amt) : isUnpaidPast ? 'Rp 0' : '-'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-4 sm:px-5 py-3 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-2 flex-shrink-0">
              {paymentConfig.enabled ? (
                <button
                  type="button"
                  onClick={() => {
                    const absen = selectedStudent.absen;
                    setSelectedStudent(null);
                    setPaymentStudentAbsen(absen);
                    setActiveTab('bayar');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E4335] hover:bg-[#163328] text-white text-xs font-bold transition-micro cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Bayar via QRIS</span>
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white text-xs font-semibold transition-micro cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX POPUP FOR RECEIPT / BUKTI NOTA / QRIS ZOOM */}
      <ReceiptLightboxModal
        isOpen={!!activeReceipt}
        onClose={() => setActiveReceipt(null)}
        data={activeReceipt}
        darkMode={darkMode}
        onReupload={
          activeReceipt?.id
            ? rcData => {
                setUploadTarget({
                  id: rcData.id || '',
                  title: rcData.title,
                  currentUrl: rcData.url
                });
              }
            : undefined
        }
      />

      {/* UPLOAD / LINK RECEIPT MODAL */}
      <UploadReceiptModal
        isOpen={!!uploadTarget}
        onClose={() => setUploadTarget(null)}
        target={uploadTarget}
        onSuccess={handleUploadSuccess}
      />
    </div>
  );
};
