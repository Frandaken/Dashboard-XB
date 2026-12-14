import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Shuffle,
  Lock,
  Unlock,
  Undo2,
  RotateCcw,
  Save,
  RefreshCw,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Trash2,
  Sun,
  Moon,
  LayoutGrid
} from 'lucide-react';
import {
  SEAT_LAYOUT,
  SEATING_TOTAL_ROWS,
  FRONT_ROW_PRIORITY_ABSEN,
  DEFAULT_SEATING_BG_URL,
  SEATING_LOCAL_STORAGE_KEY
} from '../constants/seatingConfig';
import {
  SeatAssignments,
  SeatNameMode,
  SeatingSnapshot,
  STUDENT_BY_ABSEN,
  createDefaultSeatingAssignments,
  normalizeSeatingAssignments,
  normalizeLockedSeatIds,
  shuffleSeatingAssignments,
  swapSeatAssignments,
  getStudentDisplayName,
  formatSeatingWhatsAppText,
  formatWIBTimestampLabel,
  renderSeatingChartToPngDataUrl
} from '../utils/seatingUtils';
import { copyTextToClipboard } from '../utils/summaryFormatter';
import { getWIBDateParts } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/haptics';

interface SeatingChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

interface HistoryEntry {
  assignments: SeatAssignments;
  lockedSeatIds: string[];
}

const MAX_HISTORY_ITEMS = 25;

function loadLocalSnapshot(): SeatingSnapshot | null {
  try {
    const raw = localStorage.getItem(SEATING_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      assignments: normalizeSeatingAssignments(parsed.assignments),
      lockedSeatIds: normalizeLockedSeatIds(parsed.lockedSeatIds),
      nameMode: parsed.nameMode === 'lengkap' ? 'lengkap' : 'panggilan',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
    };
  } catch {
    return null;
  }
}

function saveLocalSnapshot(snapshot: SeatingSnapshot) {
  try {
    localStorage.setItem(SEATING_LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser
  }
}

export const SeatingChartModal: React.FC<SeatingChartModalProps> = ({
  isOpen,
  onClose,
  darkMode = false,
  onToggleDarkMode
}) => {
  const initialLocal = useMemo(() => loadLocalSnapshot(), []);

  const [assignments, setAssignments] = useState<SeatAssignments>(
    () => initialLocal?.assignments || createDefaultSeatingAssignments()
  );
  const [lockedSeatIds, setLockedSeatIds] = useState<string[]>(
    () => initialLocal?.lockedSeatIds || []
  );
  const [nameMode, setNameMode] = useState<SeatNameMode>(
    () => initialLocal?.nameMode || 'panggilan'
  );
  const [updatedAt, setUpdatedAt] = useState<string>(
    () => initialLocal?.updatedAt || new Date().toISOString()
  );

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [draggingSeatId, setDraggingSeatId] = useState<string | null>(null);
  const [dragOverSeatId, setDragOverSeatId] = useState<string | null>(null);

  const [customBgUrl, setCustomBgUrl] = useState<string>(DEFAULT_SEATING_BG_URL);
  const bgObjectUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoadingRemote, setIsLoadingRemote] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [copiedWa, setCopiedWa] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ tone: 'neutral' | 'success' | 'error'; text: string } | null>(null);
  const hasAutoSyncedRef = useRef<boolean>(false);

  const lockedSet = useMemo(() => new Set(lockedSeatIds), [lockedSeatIds]);
  const prioritySet = useMemo(() => new Set(FRONT_ROW_PRIORITY_ABSEN), []);

  const rows = useMemo(() => {
    const grouped: Array<{ row: number; slots: typeof SEAT_LAYOUT }> = [];
    for (let r = 1; r <= SEATING_TOTAL_ROWS; r++) {
      grouped.push({
        row: r,
        slots: SEAT_LAYOUT.filter(s => s.row === r).sort((a, b) => a.col - b.col)
      });
    }
    return grouped;
  }, []);

  // Auto-simpan ke localStorage setiap kali susunan, kunci, atau mode nama berubah
  useEffect(() => {
    saveLocalSnapshot({
      assignments,
      lockedSeatIds,
      nameMode,
      updatedAt
    });
  }, [assignments, lockedSeatIds, nameMode, updatedAt]);

  // Bersihkan Object URL latar kustom saat modal dilepas
  useEffect(() => {
    return () => {
      if (bgObjectUrlRef.current) {
        URL.revokeObjectURL(bgObjectUrlRef.current);
        bgObjectUrlRef.current = null;
      }
    };
  }, []);

  // Tutup modal atau batalkan pilihan tukar dengan Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedSeatId) {
          setSelectedSeatId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedSeatId, onClose]);

  const showTransientFeedback = useCallback(
    (tone: 'neutral' | 'success' | 'error', text: string, durationMs = 4000) => {
      setFeedback({ tone, text });
      if (durationMs > 0) {
        window.setTimeout(() => {
          setFeedback(prev => (prev?.text === text ? null : prev));
        }, durationMs);
      }
    },
    []
  );

  const pushHistory = useCallback((prevAssignments: SeatAssignments, prevLocks: string[]) => {
    setHistory(prev => {
      const next = [...prev, { assignments: prevAssignments, lockedSeatIds: prevLocks }];
      return next.length > MAX_HISTORY_ITEMS ? next.slice(next.length - MAX_HISTORY_ITEMS) : next;
    });
  }, []);

  const loadLatestFromServer = useCallback(
    async (silent = false) => {
      setIsLoadingRemote(true);
      try {
        const res = await fetch(`/api/seating/current?t=${Date.now()}`, {
          cache: 'no-store'
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          throw new Error('Gagal mengambil data denah dari server.');
        }
        const json = await res.json();
        if (json?.ok && json.data) {
          const remoteAssignments = normalizeSeatingAssignments(json.data.assignments);
          const remoteLocks = normalizeLockedSeatIds(json.data.lockedSeatIds);
          const remoteNameMode: SeatNameMode =
            json.data.nameMode === 'lengkap' ? 'lengkap' : 'panggilan';
          const remoteUpdatedAt =
            typeof json.data.updatedAt === 'string'
              ? json.data.updatedAt
              : new Date().toISOString();

          // Saat auto-sync awal, hanya timpa jika server lebih baru atau localStorage belum pernah ada
          const localTime = initialLocal?.updatedAt ? Date.parse(initialLocal.updatedAt) : 0;
          const remoteTime = Date.parse(remoteUpdatedAt) || 0;
          if (!silent || !initialLocal || remoteTime >= localTime) {
            setAssignments(remoteAssignments);
            setLockedSeatIds(remoteLocks);
            setNameMode(remoteNameMode);
            setUpdatedAt(remoteUpdatedAt);
            setSelectedSeatId(null);
            if (!silent) {
              showTransientFeedback('success', 'Denah terbaru berhasil dimuat.');
            }
          }
        } else if (!silent) {
          showTransientFeedback('neutral', 'Belum ada denah yang tersimpan di server.');
        }
      } catch (err: any) {
        if (!silent) {
          showTransientFeedback('error', err?.message || 'Tidak dapat memuat denah terbaru.');
        }
      } finally {
        setIsLoadingRemote(false);
      }
    },
    [initialLocal, showTransientFeedback]
  );

  // Muat denah terbaru secara otomatis sekali saat modal dibuka pertama kali
  useEffect(() => {
    if (isOpen && !hasAutoSyncedRef.current) {
      hasAutoSyncedRef.current = true;
      void loadLatestFromServer(true);
    }
  }, [isOpen, loadLatestFromServer]);

  if (!isOpen) return null;

  const handleShuffle = () => {
    triggerHaptic('trigger');
    pushHistory(assignments, lockedSeatIds);
    const shuffled = shuffleSeatingAssignments(
      assignments,
      lockedSeatIds,
      FRONT_ROW_PRIORITY_ABSEN
    );
    setAssignments(shuffled);
    setUpdatedAt(new Date().toISOString());
    setSelectedSeatId(null);
    showTransientFeedback(
      'neutral',
      lockedSeatIds.length > 0
        ? `Tempat duduk diacak (${lockedSeatIds.length} kursi terkunci dipertahankan).`
        : 'Tempat duduk berhasil diacak.'
    );
  };

  const handleSwapSeats = (seatIdA: string, seatIdB: string) => {
    if (seatIdA === seatIdB) return;
    triggerHaptic('light');
    pushHistory(assignments, lockedSeatIds);
    const swapped = swapSeatAssignments(assignments, seatIdA, seatIdB);
    setAssignments(swapped);
    setUpdatedAt(new Date().toISOString());
    setSelectedSeatId(null);
  };

  const handleDeskClick = (seatId: string) => {
    if (!selectedSeatId) {
      setSelectedSeatId(seatId);
      triggerHaptic('light');
      return;
    }
    if (selectedSeatId === seatId) {
      setSelectedSeatId(null);
      return;
    }
    handleSwapSeats(selectedSeatId, seatId);
  };

  const handleToggleLock = (e: React.MouseEvent, seatId: string) => {
    e.stopPropagation();
    triggerHaptic('toggle');
    pushHistory(assignments, lockedSeatIds);
    setLockedSeatIds(prev =>
      prev.includes(seatId) ? prev.filter(id => id !== seatId) : [...prev, seatId]
    );
    setUpdatedAt(new Date().toISOString());
  };

  const handleUnlockAll = () => {
    if (lockedSeatIds.length === 0) return;
    triggerHaptic('toggle');
    pushHistory(assignments, lockedSeatIds);
    setLockedSeatIds([]);
    setUpdatedAt(new Date().toISOString());
    showTransientFeedback('neutral', 'Semua kunci kursi dibuka.');
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    triggerHaptic('light');
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setAssignments(last.assignments);
    setLockedSeatIds(last.lockedSeatIds);
    setUpdatedAt(new Date().toISOString());
    setSelectedSeatId(null);
  };

  const handleResetByAbsen = () => {
    triggerHaptic('light');
    pushHistory(assignments, lockedSeatIds);
    setAssignments(createDefaultSeatingAssignments());
    setLockedSeatIds([]);
    setUpdatedAt(new Date().toISOString());
    setSelectedSeatId(null);
    showTransientFeedback('neutral', 'Susunan dikembalikan ke urutan absen 1–33.');
  };

  const handleSelectBgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showTransientFeedback('error', 'Pilih berkas gambar (PNG, JPG, atau WEBP).');
      e.target.value = '';
      return;
    }
    if (bgObjectUrlRef.current) {
      URL.revokeObjectURL(bgObjectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    bgObjectUrlRef.current = nextUrl;
    setCustomBgUrl(nextUrl);
    e.target.value = '';
    showTransientFeedback('success', 'Gambar latar kustom dipasang.');
  };

  const handleClearCustomBg = () => {
    if (bgObjectUrlRef.current) {
      URL.revokeObjectURL(bgObjectUrlRef.current);
      bgObjectUrlRef.current = null;
    }
    setCustomBgUrl('');
    showTransientFeedback('neutral', 'Kembali ke denah kelas bawaan.');
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    triggerHaptic('success');
    try {
      const saveIso = new Date().toISOString();
      let pngBase64: string | undefined;
      try {
        pngBase64 = await renderSeatingChartToPngDataUrl({
          assignments,
          lockedSeatIds,
          nameMode,
          darkMode,
          customBgUrl: customBgUrl || null,
          updatedAtIso: saveIso
        });
      } catch {
        // Tetap simpan JSON walau render PNG gagal
      }

      const res = await fetch('/api/seating/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignments,
          lockedSeatIds,
          nameMode,
          pngBase64
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('text/html')) {
        let msg = 'Gagal menyimpan denah ke server.';
        try {
          const errJson = await res.json();
          if (errJson?.error) msg = errJson.error;
        } catch {}
        throw new Error(msg);
      }

      const json = await res.json();
      const savedAtIso = json?.savedAt || saveIso;
      setUpdatedAt(savedAtIso);

      if (json?.nextcloud) {
        showTransientFeedback('success', 'Denah & arsip berhasil disimpan.');
      } else if (json?.configured && json?.nextcloudError) {
        showTransientFeedback(
          'neutral',
          'Tersimpan di cadangan server (sinkronisasi remote sedang tertunda).'
        );
      } else {
        showTransientFeedback('success', 'Denah berhasil disimpan di server.');
      }
    } catch (err: any) {
      showTransientFeedback('error', err?.message || 'Gagal menyimpan denah.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPng = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    triggerHaptic('light');
    try {
      const dataUrl = await renderSeatingChartToPngDataUrl({
        assignments,
        lockedSeatIds,
        nameMode,
        darkMode,
        customBgUrl: customBgUrl || null,
        updatedAtIso: updatedAt
      });
      const wib = getWIBDateParts();
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `denah-tempat-duduk-xb-${wib.iso}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showTransientFeedback('success', 'Gambar PNG denah berhasil diunduh.');
    } catch (err: any) {
      showTransientFeedback('error', err?.message || 'Gagal membuat gambar PNG.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    triggerHaptic('light');
    const text = formatSeatingWhatsAppText(assignments, nameMode, updatedAt);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedWa(true);
      showTransientFeedback('success', 'Susunan tempat duduk disalin untuk WhatsApp.');
      window.setTimeout(() => setCopiedWa(false), 2000);
    } else {
      showTransientFeedback('error', 'Gagal menyalin teks ke clipboard.');
    }
  };

  const selectedStudentName = selectedSeatId
    ? getStudentDisplayName(STUDENT_BY_ABSEN[assignments[selectedSeatId]], nameMode)
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seating-chart-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg border border-[#C3CEE9] dark:border-[#39487A] bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] flex items-center justify-center flex-shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="seating-chart-modal-title"
                className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Rolling Tempat Duduk
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5 tabular-nums">
                Kelas XB — 33 meja tunggal (6×5 + 3 belakang)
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
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-colors cursor-pointer"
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
              aria-label="Tutup Rolling Tempat Duduk"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#ECEFF6] dark:bg-[#131823] flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#46558F] dark:bg-[#5969A4] hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
            >
              <Shuffle className="w-4 h-4" />
              <span>Acak Tempat Duduk</span>
            </button>

            {/* Segmented Toggle: Nama Panggilan vs Nama Lengkap */}
            <div
              role="group"
              aria-label="Tampilan nama siswa"
              className="inline-flex items-center p-0.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27]"
            >
              <button
                type="button"
                onClick={() => setNameMode('panggilan')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  nameMode === 'panggilan'
                    ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF]'
                    : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                Panggilan
              </button>
              <button
                type="button"
                onClick={() => setNameMode('lengkap')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  nameMode === 'lengkap'
                    ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF]'
                    : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                Lengkap
              </button>
            </div>

            {/* Slot Latar Kustom */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelectBgFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
              <span>{customBgUrl ? 'Ganti Latar' : 'Latar Kustom'}</span>
            </button>
            {customBgUrl && (
              <button
                type="button"
                onClick={handleClearCustomBg}
                title="Hapus gambar latar kustom"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Hapus Latar</span>
              </button>
            )}
          </div>

          {/* Kanan Toolbar: Undo, Reset Absen, Buka Semua Kunci */}
          <div className="flex flex-wrap items-center gap-1.5">
            {lockedSeatIds.length > 0 && (
              <button
                type="button"
                onClick={handleUnlockAll}
                title="Buka semua kursi yang terkunci"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#8BBFA7] dark:border-[#2D684E] bg-[#E6F2EC] dark:bg-[#132B21] hover:bg-[#D5E9DF] dark:hover:bg-[#1A392C] text-[#1E4335] dark:text-[#6EE7B7] text-xs font-semibold tabular-nums transition-colors cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Buka Kunci ({lockedSeatIds.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title="Urungkan perubahan terakhir"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] disabled:opacity-45 disabled:cursor-not-allowed text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Urungkan</span>
            </button>

            <button
              type="button"
              onClick={handleResetByAbsen}
              title="Kembalikan urutan sesuai absen 1-33"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Urut Absen</span>
            </button>
          </div>
        </div>

        {/* Hint bar saat mode tukar ketuk aktif */}
        {selectedStudentName && (
          <div className="px-4 sm:px-5 py-2 border-b border-[#5969A4]/35 dark:border-[#8FA2E6]/35 bg-[#E8EDF9] dark:bg-[#1E2744] text-[#1C2754] dark:text-[#E8EEFF] text-xs font-medium flex items-center justify-between gap-2 flex-shrink-0">
            <span>
              Memilih <strong>{selectedStudentName}</strong> — ketuk meja tujuan untuk menukar posisi.
            </span>
            <button
              type="button"
              onClick={() => setSelectedSeatId(null)}
              className="px-2 py-0.5 rounded-md border border-[#5969A4]/40 dark:border-[#8FA2E6]/40 bg-white/80 dark:bg-[#161B27] text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}

        {/* Classroom Floorplan Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto relative">
          <div className="relative min-w-[680px] p-4 sm:p-6 min-h-full">
            {/* Lapisan gambar latar kustom + peredam kontras */}
            {customBgUrl && (
              <>
                <img
                  src={customBgUrl}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#F4F6FA]/82 dark:bg-[#0E1118]/82"
                />
              </>
            )}

            <div className="relative z-10 max-w-5xl mx-auto space-y-4">
              {/* Depan Kelas: Papan Tulis + Meja Guru */}
              <div className="grid grid-cols-12 gap-2.5 items-stretch pl-9 sm:pl-11">
                <div className="col-span-9 rounded-xl bg-[#46558F] dark:bg-[#5969A4] text-white px-4 py-2.5 flex items-center justify-center border border-[#3A477A] dark:border-[#7B8DC8]">
                  <span className="text-xs sm:text-sm font-bold tracking-wide">
                    Papan Tulis — Depan Kelas
                  </span>
                </div>
                <div className="col-span-3 rounded-xl bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] px-3 py-2.5 flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC]">
                  <span className="text-xs sm:text-sm font-semibold">Meja Guru</span>
                </div>
              </div>

              {/* 6 Baris Meja Tunggal (5x6 + 3 di Baris 6) */}
              <div className="space-y-2.5">
                {rows.map(({ row, slots }) => (
                  <React.Fragment key={row}>
                    {/* Garis pemisah Zona Prioritas Depan (Baris 1-3) */}
                    {row === 4 && (
                      <div className="flex items-center gap-3 pl-9 sm:pl-11 py-1">
                        <div className="flex-1 border-t border-dashed border-[#9AA7C4] dark:border-[#394563]" />
                        <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] whitespace-nowrap">
                          Batas Zona Depan (Baris 1–3)
                          {FRONT_ROW_PRIORITY_ABSEN.length > 0
                            ? ` • ${FRONT_ROW_PRIORITY_ABSEN.length} siswa prioritas`
                            : ''}
                        </span>
                        <div className="flex-1 border-t border-dashed border-[#9AA7C4] dark:border-[#394563]" />
                      </div>
                    )}

                    <div className="flex items-stretch gap-2 sm:gap-3">
                      {/* Label Baris B1..B6 */}
                      <div
                        className={`w-7 sm:w-8 flex-shrink-0 rounded-lg border flex items-center justify-center text-xs font-bold tabular-nums select-none ${
                          row <= 3
                            ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border-[#C3CEE9] dark:border-[#39487A]'
                            : 'bg-[#ECEFF6] dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border-[#CBD3E4] dark:border-[#2E374E]'
                        }`}
                        title={
                          row <= 3
                            ? `Baris ${row} (Zona Prioritas Depan)`
                            : `Baris ${row}`
                        }
                      >
                        B{row}
                      </div>

                      {/* Grid 12 kolom: 6 meja (span 2) di baris 1-5; 3 meja (span 2, start 4/6/8) di baris 6 */}
                      <div className="flex-1 grid grid-cols-12 gap-2 sm:gap-2.5">
                        {slots.map(slot => {
                          const absen = assignments[slot.seatId];
                          const student = STUDENT_BY_ABSEN[absen];
                          const displayName = getStudentDisplayName(student, nameMode);
                          const isLocked = lockedSet.has(slot.seatId);
                          const isPriority = prioritySet.has(absen);
                          const isSelected = selectedSeatId === slot.seatId;
                          const isDragOver = dragOverSeatId === slot.seatId && draggingSeatId !== slot.seatId;
                          const isDragging = draggingSeatId === slot.seatId;

                          const colStartClass =
                            slot.gridColStart12 === 4
                              ? 'col-start-4'
                              : slot.gridColStart12 === 6
                              ? 'col-start-6'
                              : slot.gridColStart12 === 8
                              ? 'col-start-8'
                              : '';

                          return (
                            <div
                              key={slot.seatId}
                              draggable
                              role="button"
                              tabIndex={0}
                              aria-pressed={isSelected}
                              aria-label={`Kursi Baris ${slot.row} Kolom ${slot.col}, absen ${absen}, ${student?.nama || ''}${isLocked ? ', terkunci' : ''}`}
                              onClick={() => handleDeskClick(slot.seatId)}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleDeskClick(slot.seatId);
                                }
                              }}
                              onDragStart={e => {
                                setDraggingSeatId(slot.seatId);
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', slot.seatId);
                              }}
                              onDragOver={e => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                if (dragOverSeatId !== slot.seatId) {
                                  setDragOverSeatId(slot.seatId);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverSeatId === slot.seatId) {
                                  setDragOverSeatId(null);
                                }
                              }}
                              onDrop={e => {
                                e.preventDefault();
                                const sourceSeatId =
                                  e.dataTransfer.getData('text/plain') || draggingSeatId;
                                setDraggingSeatId(null);
                                setDragOverSeatId(null);
                                if (sourceSeatId && sourceSeatId !== slot.seatId) {
                                  handleSwapSeats(sourceSeatId, slot.seatId);
                                }
                              }}
                              onDragEnd={() => {
                                setDraggingSeatId(null);
                                setDragOverSeatId(null);
                              }}
                              className={`col-span-2 ${colStartClass} rounded-xl border p-2 sm:p-2.5 min-h-[78px] sm:min-h-[86px] flex flex-col justify-between select-none transition-colors cursor-grab active:cursor-grabbing focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC] ${
                                isSelected
                                  ? 'bg-[#E8EDF9] dark:bg-[#222B4A] border-[#46558F] dark:border-[#9FB0EC] ring-2 ring-[#46558F]/60 dark:ring-[#9FB0EC]/60'
                                  : isDragOver
                                  ? 'bg-[#E8EDF9] dark:bg-[#222B4A] border-[#46558F] dark:border-[#9FB0EC] border-dashed ring-2 ring-[#46558F]/40'
                                  : isLocked
                                  ? 'bg-[#E6F2EC] dark:bg-[#132B21] border-[#8BBFA7] dark:border-[#2D684E]'
                                  : 'bg-white dark:bg-[#161B27] border-[#CBD3E4] dark:border-[#2E374E] hover:border-[#5969A4] dark:hover:border-[#8FA2E6]'
                              } ${isDragging ? 'opacity-50' : ''}`}
                            >
                              {/* Baris atas meja: nomor absen & tombol kunci kursi */}
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-[11px] font-bold tabular-nums leading-none ${
                                    isLocked
                                      ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                                      : 'text-[#4A556E] dark:text-[#A5B1CA]'
                                  }`}
                                >
                                  #{String(absen).padStart(2, '0')}
                                </span>

                                <button
                                  type="button"
                                  onClick={e => handleToggleLock(e, slot.seatId)}
                                  aria-label={
                                    isLocked
                                      ? `Buka kunci kursi ${displayName}`
                                      : `Kunci kursi ${displayName} agar tidak ikut teracak`
                                  }
                                  title={
                                    isLocked
                                      ? 'Kursi terkunci saat acak — klik untuk membuka kunci'
                                      : 'Kunci kursi agar tidak berubah saat diacak'
                                  }
                                  className={`w-6 h-6 -mr-1 -mt-1 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                                    isLocked
                                      ? 'text-[#1E4335] dark:text-[#6EE7B7] hover:bg-[#D5E9DF] dark:hover:bg-[#1C3D2F]'
                                      : 'text-[#6A7690] dark:text-[#7E8AA6] hover:text-[#0F1420] dark:hover:text-[#F8FAFC] hover:bg-[#ECEFF6] dark:hover:bg-[#222B4A]'
                                  }`}
                                >
                                  {isLocked ? (
                                    <Lock className="w-3.5 h-3.5" />
                                  ) : (
                                    <Unlock className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>

                              {/* Fokus utama meja: nama siswa */}
                              <div className="my-auto pt-1 text-center">
                                <p
                                  className={`font-bold text-[#0F1420] dark:text-[#F8FAFC] leading-tight break-words ${
                                    nameMode === 'lengkap'
                                      ? 'text-[11px] sm:text-xs line-clamp-2'
                                      : 'text-xs sm:text-sm truncate'
                                  }`}
                                  title={student?.nama}
                                >
                                  {displayName}
                                </p>
                                {isPriority && (
                                  <span className="mt-0.5 inline-block text-[10px] font-semibold text-[#46558F] dark:text-[#9FB0EC] leading-none">
                                    Prioritas depan
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </React.Fragment>
                ))}
              </div>

              {/* Panduan ringkas interaksi di bawah denah */}
              <p className="pl-9 sm:pl-11 pt-1 text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                Seret meja ke meja lain atau ketuk dua meja untuk menukar posisi. Ikon gembok menahan kursi saat pengacakan dan dapat dibuka kembali oleh guru kapan saja.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 flex-shrink-0">
          <div className="min-w-0 text-xs">
            {feedback ? (
              <span
                className={`font-semibold ${
                  feedback.tone === 'success'
                    ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                    : feedback.tone === 'error'
                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                    : 'text-[#3B4459] dark:text-[#C3CCDF]'
                }`}
              >
                {feedback.text}
              </span>
            ) : (
              <span className="text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                Terakhir diubah: {formatWIBTimestampLabel(updatedAt)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadLatestFromServer(false)}
              disabled={isLoadingRemote}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] disabled:opacity-60 text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRemote ? 'animate-spin' : ''}`} />
              <span>{isLoadingRemote ? 'Memuat...' : 'Muat Terbaru'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyWhatsApp()}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                copiedWa
                  ? 'border-[#8BBFA7] dark:border-[#2D684E] bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7]'
                  : 'border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC]'
              }`}
            >
              {copiedWa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWa ? 'Tersalin' : 'Salin WhatsApp'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] disabled:opacity-60 text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Menyiapkan...' : 'Unduh PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#46558F] dark:bg-[#5969A4] hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
