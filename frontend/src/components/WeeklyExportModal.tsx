import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  X,
  Calendar,
  ClipboardList,
  Check,
  CheckCheck,
  MessageCircle,
  Copy,
  Download,
  Filter,
  Eye,
  Sliders,
  Sun,
  Moon
} from 'lucide-react';
import { ClassDataStore } from '../types';
import {
  formatCustomRangeSummary,
  getDateRangeISOs,
  getSchoolWeekISODates,
  copyTextToClipboard
} from '../utils/summaryFormatter';
import { parseISODateParts, stepISODate, getWIBDateParts } from '../utils/dateUtils';
import { MONTH_ID } from '../constants/demoData';

interface WeeklyExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: ClassDataStore;
  baseIso: string;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

type ExportMode = 'week' | 'range';
type WeekPreset = 'current' | 'next' | 'prev' | 'picker';
type PreviewTab = 'visual' | 'raw';

/**
 * Parses inline WhatsApp formatting tokens (*bold*, _italic_, ~strike~, `code`)
 * into styled React nodes for live visual preview.
 */
function parseWhatsAppInline(text: string): React.ReactNode[] {
  if (!text) return [];

  const tokenRegex = /(\*[^*\n\r]+\*|_[^_\n\r]+_|~[^~\n\r]+~|`[^`\n\r]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    if (!part) return null;

    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      const content = part.slice(1, -1);
      return (
        <strong key={index} className="font-bold text-[#111b21] dark:text-white">
          {content}
        </strong>
      );
    }

    if (part.startsWith('_') && part.endsWith('_') && part.length >= 2) {
      const content = part.slice(1, -1);
      return (
        <em key={index} className="italic text-[#3b4a54] dark:text-[#c4ccd3]">
          {content}
        </em>
      );
    }

    if (part.startsWith('~') && part.endsWith('~') && part.length >= 2) {
      const content = part.slice(1, -1);
      return (
        <span key={index} className="line-through text-[#667781] dark:text-[#8696a0]">
          {content}
        </span>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      const content = part.slice(1, -1);
      return (
        <code key={index} className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 text-[11px]">
          {content}
        </code>
      );
    }

    return <span key={index}>{part}</span>;
  });
}

/**
 * Formats WhatsApp text into multi-line chat message blocks including quotes (>),
 * separators (=== / ---), and regular lines.
 */
function renderWhatsAppBlocks(text: string): React.ReactNode {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];

  let quoteBuffer: string[] = [];

  const flushQuotes = (key: number) => {
    if (quoteBuffer.length > 0) {
      elements.push(
        <div
          key={`quote-${key}`}
          className="bg-[#0000000a] dark:bg-[#ffffff14] px-2.5 py-1.5 my-1.5 rounded-md text-[12px] italic text-[#111b21] dark:text-[#e9edef] border border-black/10 dark:border-white/10"
        >
          {quoteBuffer.map((ql, qIdx) => (
            <div key={qIdx} className={qIdx > 0 ? 'mt-0.5' : ''}>
              {parseWhatsAppInline(ql)}
            </div>
          ))}
        </div>
      );
      quoteBuffer = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (line.startsWith('> ') || line.startsWith('>')) {
      quoteBuffer.push(line.startsWith('> ') ? line.slice(2) : line.slice(1));
      return;
    } else {
      flushQuotes(idx);
    }

    if (/^[=\-─_]{3,}$/.test(trimmed)) {
      elements.push(
        <div key={`hr-${idx}`} className="my-2 border-t border-black/10 dark:border-white/15" />
      );
      return;
    }

    if (trimmed === '') {
      elements.push(<div key={`empty-${idx}`} className="h-2.5" />);
      return;
    }

    elements.push(
      <div key={`line-${idx}`} className="leading-[1.55]">
        {parseWhatsAppInline(line)}
      </div>
    );
  });

  flushQuotes(lines.length);

  return elements;
}

export const WeeklyExportModal: React.FC<WeeklyExportModalProps> = ({
  isOpen,
  onClose,
  store,
  baseIso,
  darkMode,
  onToggleDarkMode
}) => {
  const initialAnchorParts = useMemo(() => {
    const schoolDays = getSchoolWeekISODates(baseIso);
    const anchorIso = schoolDays[2] || schoolDays[0] || baseIso;
    return parseISODateParts(anchorIso);
  }, [baseIso]);

  const [exportMode, setExportMode] = useState<ExportMode>('week');
  const [weekPreset, setWeekPreset] = useState<WeekPreset>('current');

  const [selectedYear, setSelectedYear] = useState<number>(() => initialAnchorParts.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => initialAnchorParts.month);
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(() => {
    return Math.min(5, Math.max(1, Math.ceil(initialAnchorParts.day / 7)));
  });

  const applyWeekPreset = useCallback(
    (preset: 'prev' | 'current' | 'next') => {
      setWeekPreset(preset);

      let targetIso = baseIso;
      if (preset === 'prev') {
        targetIso = stepISODate(baseIso, -7);
      } else if (preset === 'next') {
        targetIso = stepISODate(baseIso, 7);
      }

      const schoolDays = getSchoolWeekISODates(targetIso);
      const anchorIso = schoolDays[2] || schoolDays[0] || targetIso;
      const parts = parseISODateParts(anchorIso);

      setSelectedYear(parts.year);
      setSelectedMonth(parts.month);
      setSelectedWeekNum(Math.min(5, Math.max(1, Math.ceil(parts.day / 7))));
    },
    [baseIso]
  );

  useEffect(() => {
    if (isOpen && weekPreset === 'current') {
      const schoolDays = getSchoolWeekISODates(baseIso);
      const anchorIso = schoolDays[2] || schoolDays[0] || baseIso;
      const parts = parseISODateParts(anchorIso);
      setSelectedYear(parts.year);
      setSelectedMonth(parts.month);
      setSelectedWeekNum(Math.min(5, Math.max(1, Math.ceil(parts.day / 7))));
    }
  }, [isOpen, baseIso, weekPreset]);

  const defaultRange = useMemo(() => {
    const schoolDays = getSchoolWeekISODates(baseIso);
    return {
      start: schoolDays[0] || baseIso,
      end: schoolDays[schoolDays.length - 1] || baseIso
    };
  }, [baseIso]);

  const [customStartIso, setCustomStartIso] = useState<string>(() => defaultRange.start);
  const [customEndIso, setCustomEndIso] = useState<string>(() => defaultRange.end);
  const [schoolDaysOnly, setSchoolDaysOnly] = useState<boolean>(true);

  const [includeLessons, setIncludeLessons] = useState<boolean>(true);
  const [includeTasks, setIncludeTasks] = useState<boolean>(true);
  const [includeAgenda, setIncludeAgenda] = useState<boolean>(true);
  const [includePiket, setIncludePiket] = useState<boolean>(true);
  const [includeMbg, setIncludeMbg] = useState<boolean>(true);
  const [includeIceBreaking, setIncludeIceBreaking] = useState<boolean>(true);
  const [includeDoa, setIncludeDoa] = useState<boolean>(true);
  const [includeBirthdays, setIncludeBirthdays] = useState<boolean>(true);
  const [includeSong, setIncludeSong] = useState<boolean>(true);
  const [includeKasNote, setIncludeKasNote] = useState<boolean>(true);

  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('visual');
  const currentTimeStr = useMemo(() => getWIBDateParts().timeStr.slice(0, 5), []);

  const handleCopyFromContainer = (e: React.ClipboardEvent) => {
    e.clipboardData.setData('text/plain', generatedText);
    e.preventDefault();
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const targetDateIsos = useMemo(() => {
    if (exportMode === 'week') {
      if (weekPreset === 'current') {
        return getSchoolWeekISODates(baseIso);
      }
      if (weekPreset === 'next') {
        return getSchoolWeekISODates(stepISODate(baseIso, 7));
      }
      if (weekPreset === 'prev') {
        return getSchoolWeekISODates(stepISODate(baseIso, -7));
      }
      if (weekPreset === 'picker') {
        const approxDay = Math.min(28, (selectedWeekNum - 1) * 7 + 3);
        const approxDate = new Date(Date.UTC(selectedYear, selectedMonth, approxDay, 12, 0, 0));
        const approxIso = approxDate.toISOString().slice(0, 10);
        return getSchoolWeekISODates(approxIso);
      }
      return getSchoolWeekISODates(baseIso);
    } else {
      return getDateRangeISOs(customStartIso, customEndIso, schoolDaysOnly);
    }
  }, [
    exportMode,
    weekPreset,
    baseIso,
    selectedYear,
    selectedMonth,
    selectedWeekNum,
    customStartIso,
    customEndIso,
    schoolDaysOnly
  ]);

  const generatedText = useMemo(() => {
    return formatCustomRangeSummary(targetDateIsos, store, {
      includeLessons,
      includeTasks,
      includeAgenda,
      includePiket,
      includeMbg,
      includeIceBreaking,
      includeDoa,
      includeBirthdays,
      includeSong,
      includeKasNote
    });
  }, [
    targetDateIsos,
    store,
    includeLessons,
    includeTasks,
    includeAgenda,
    includePiket,
    includeMbg,
    includeIceBreaking,
    includeDoa,
    includeBirthdays,
    includeSong,
    includeKasNote
  ]);

  const handleCopyText = async () => {
    const ok = await copyTextToClipboard(generatedText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([generatedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const startStr = targetDateIsos[0] || 'jadwal';
    const endStr = targetDateIsos[targetDateIsos.length - 1] || 'jadwal';
    link.href = url;
    link.download = `agenda_kelas_xb_${startStr}_sd_${endStr}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const firstDateFormatted =
    targetDateIsos.length > 0 ? parseISODateParts(targetDateIsos[0]).formattedDate : '';
  const lastDateFormatted =
    targetDateIsos.length > 0
      ? parseISODateParts(targetDateIsos[targetDateIsos.length - 1]).formattedDate
      : '';

  const contentOptions: Array<{
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
  }> = [
    { label: 'Jadwal Pelajaran', checked: includeLessons, onChange: setIncludeLessons },
    { label: 'Tugas & PR', checked: includeTasks, onChange: setIncludeTasks },
    { label: 'Agenda Kegiatan', checked: includeAgenda, onChange: setIncludeAgenda },
    { label: 'Petugas Doa', checked: includeDoa, onChange: setIncludeDoa },
    { label: 'Petugas Piket', checked: includePiket, onChange: setIncludePiket },
    { label: 'Petugas MBG', checked: includeMbg, onChange: setIncludeMbg },
    { label: 'Petugas Ice Breaking', checked: includeIceBreaking, onChange: setIncludeIceBreaking },
    { label: 'Ulang Tahun', checked: includeBirthdays, onChange: setIncludeBirthdays },
    { label: 'Lagu Wajib', checked: includeSong, onChange: setIncludeSong },
    { label: 'Info Iuran Kas', checked: includeKasNote, onChange: setIncludeKasNote }
  ];

  const activeFilterCount = contentOptions.filter(opt => opt.checked).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-4xl h-[94vh] max-h-[880px] bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 flex-shrink-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#BBD8C9] dark:border-[#24523E] flex items-center justify-center flex-shrink-0">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="export-modal-title"
                className="font-editorial font-semibold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Ekspor Agenda Mingguan
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                Pilih periode dan bagian jadwal untuk disalin ke WhatsApp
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
              aria-label="Tutup Ekspor Agenda"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* MODAL BODY (SPLIT VIEW: CONTROLS & LIVE PREVIEW) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT PANEL: HAIRLINE-DIVIDED CONFIGURATION SHEET */}
          <div className="lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#CBD3E4] dark:border-[#2E374E] overflow-y-auto space-y-4 bg-[#F4F6FA] dark:bg-[#0E1118]">
            {/* Period Selector Sheet */}
            <section aria-labelledby="export-period-heading" className="space-y-2">
              <h3
                id="export-period-heading"
                className="px-1 text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
              >
                Periode jadwal
              </h3>
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                {/* Mode switcher */}
                <div className="p-3">
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] rounded-lg text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setExportMode('week')}
                      className={`py-1.5 px-2 rounded-md transition-micro cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        exportMode === 'week'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Pilih Minggu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportMode('range')}
                      className={`py-1.5 px-2 rounded-md transition-micro cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        exportMode === 'range'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Rentang Tanggal</span>
                    </button>
                  </div>
                </div>

                {/* Week mode vs Range mode */}
                {exportMode === 'week' ? (
                  <>
                    <div className="p-3.5 space-y-2.5">
                      <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] block">
                        Pilihan pekan cepat
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'prev', label: 'Pekan Lalu' },
                            { id: 'current', label: 'Pekan Ini' },
                            { id: 'next', label: 'Pekan Depan' }
                          ] as const
                        ).map(preset => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyWeekPreset(preset.id)}
                            className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-micro cursor-pointer whitespace-nowrap ${
                              weekPreset === preset.id
                                ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] border-[#46558F] dark:border-[#8FA2E6]'
                                : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#ECEFF6] dark:hover:bg-[#242C40]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                          Pilih bulan dan minggu
                        </span>
                        {weekPreset === 'picker' && (
                          <span className="text-xs font-semibold text-[#46558F] dark:text-[#9FB0EC]">
                            Dipilih manual
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="export-month-select"
                            className="text-xs text-[#3B4459] dark:text-[#C3CCDF] block mb-1"
                          >
                            Bulan
                          </label>
                          <select
                            id="export-month-select"
                            value={selectedMonth}
                            onChange={e => {
                              setSelectedMonth(Number(e.target.value));
                              setWeekPreset('picker');
                            }}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer"
                          >
                            {MONTH_ID.map((m, idx) => (
                              <option key={idx} value={idx}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="export-week-select"
                            className="text-xs text-[#3B4459] dark:text-[#C3CCDF] block mb-1"
                          >
                            Minggu ke
                          </label>
                          <select
                            id="export-week-select"
                            value={selectedWeekNum}
                            onChange={e => {
                              setSelectedWeekNum(Number(e.target.value));
                              setWeekPreset('picker');
                            }}
                            className="w-full px-2.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer"
                          >
                            <option value={1}>Minggu ke-1</option>
                            <option value={2}>Minggu ke-2</option>
                            <option value={3}>Minggu ke-3</option>
                            <option value={4}>Minggu ke-4</option>
                            <option value={5}>Minggu ke-5</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                      <div>
                        <label
                          htmlFor="export-start-date"
                          className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] block mb-1"
                        >
                          Dari tanggal
                        </label>
                        <input
                          id="export-start-date"
                          type="date"
                          value={customStartIso}
                          onChange={e => setCustomStartIso(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] tabular-nums"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="export-end-date"
                          className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] block mb-1"
                        >
                          Sampai tanggal
                        </label>
                        <input
                          id="export-end-date"
                          type="date"
                          value={customEndIso}
                          onChange={e => setCustomEndIso(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] tabular-nums"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={schoolDaysOnly}
                        onChange={e => setSchoolDaysOnly(e.target.checked)}
                        className="rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] w-4 h-4 cursor-pointer"
                      />
                      <span>Hanya hari sekolah (Senin–Jumat)</span>
                    </label>
                  </div>
                )}

                {/* Selected Period Summary Row */}
                <div className="px-3.5 py-3 bg-[#E8EDF9]/75 dark:bg-[#222B4A]/70 space-y-0.5">
                  <span className="text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF] block">
                    Periode terpilih
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-[#1C2754] dark:text-[#E8EEFF] leading-snug">
                    {firstDateFormatted && lastDateFormatted
                      ? `${firstDateFormatted} – ${lastDateFormatted}`
                      : 'Belum ada tanggal terpilih'}
                  </p>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                    Total {targetDateIsos.length} hari {schoolDaysOnly ? 'sekolah' : 'kalender'}
                  </p>
                </div>
              </div>
            </section>

            {/* Content Filter Sheet */}
            <section aria-labelledby="export-filter-heading" className="space-y-2">
              <div className="px-1 flex items-center justify-between gap-2">
                <h3
                  id="export-filter-heading"
                  className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF]"
                >
                  Bagian yang disertakan
                </h3>
                <span className="text-xs text-[#46558F] dark:text-[#9FB0EC] font-medium tabular-nums">
                  {activeFilterCount} dari {contentOptions.length} dipilih
                </span>
              </div>
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFilters(f => !f)}
                  aria-expanded={showFilters}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                    <span>Pilih isi ringkasan</span>
                  </span>
                  <span className="text-[#46558F] dark:text-[#9FB0EC]">
                    {showFilters ? 'Sembunyikan' : 'Atur bagian'}
                  </span>
                </button>

                {showFilters && (
                  <div className="px-4 py-3 border-t border-[#DCE2EF] dark:border-[#252D40] grid grid-cols-2 gap-2.5 text-xs">
                    {contentOptions.map(option => (
                      <label
                        key={option.label}
                        className="flex items-center gap-2 text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={option.checked}
                          onChange={e => option.onChange(e.target.checked)}
                          className="rounded border-[#CBD3E4] dark:border-[#2E374E] accent-[#46558F] dark:accent-[#5969A4] w-4 h-4 cursor-pointer"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT PANEL: LIVE WHATSAPP PREVIEW */}
          <div className="lg:col-span-7 flex flex-col overflow-hidden bg-white dark:bg-[#161B27]">
            {/* Preview Toolbar (aligned to Putra Nirmala editorial chrome) */}
            <div className="px-4 py-2.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-2 flex-shrink-0 z-10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#E6F2EC] dark:bg-[#132B21] border border-[#BBD8C9] dark:border-[#24523E] flex items-center justify-center flex-shrink-0 text-[#1E4335] dark:text-[#6EE7B7]">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold truncate leading-tight text-[#0F1420] dark:text-[#F8FAFC]">
                    Pratinjau Grup Kelas XB
                  </h3>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate">
                    Tampilan pesan siap kirim ke WhatsApp
                  </p>
                </div>
              </div>

              {/* View Switcher: Visual vs Raw */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <div className="flex items-center bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] rounded-lg p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('visual')}
                    className={`px-2.5 py-1 rounded-md transition-micro cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                      previewTab === 'visual'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Pesan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('raw')}
                    className={`px-2.5 py-1 rounded-md transition-micro cursor-pointer whitespace-nowrap ${
                      previewTab === 'raw'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>Teks Mentah</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyText}
                  title="Salin format WhatsApp ke clipboard"
                  className={`px-2.5 py-1.5 rounded-lg transition-micro cursor-pointer inline-flex items-center gap-1 text-xs font-semibold border whitespace-nowrap ${
                    copied
                      ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#BBD8C9] dark:border-[#24523E]'
                      : 'bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{copied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>

            {/* Chat Body Area */}
            <div
              onCopy={handleCopyFromContainer}
              className={`flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 transition-colors relative ${
                previewTab === 'raw' ? 'bg-[#F4F6FA] dark:bg-[#0E1118]' : ''
              }`}
              style={
                previewTab === 'visual'
                  ? {
                      backgroundColor: darkMode ? '#0b141a' : '#efeae2',
                      backgroundImage: darkMode
                        ? 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)'
                        : 'radial-gradient(rgba(0, 0, 0, 0.06) 1px, transparent 1px)',
                      backgroundSize: '16px 16px'
                    }
                  : undefined
              }
            >
              {previewTab === 'visual' ? (
                <div className="max-w-2xl mx-auto flex flex-col items-center">
                  {/* Date Header inside WhatsApp preview */}
                  <div className="mb-2.5 px-3 py-1 rounded-lg text-xs font-medium border bg-[#ffffffe6] dark:bg-[#182229eb] text-[#3b4a54] dark:text-[#c4ccd3] border-black/10 dark:border-white/10">
                    {firstDateFormatted ? `${firstDateFormatted} – ${lastDateFormatted}` : 'Agenda Kelas XB'}
                  </div>

                  {/* Authentic WhatsApp Outgoing Message Speech Bubble */}
                  <div
                    className="w-full rounded-2xl rounded-tr-xs p-3.5 sm:p-4 text-[12px] sm:text-[13px] border leading-relaxed select-text transition-colors relative"
                    style={{
                      backgroundColor: darkMode ? '#005c4b' : '#d9fdd3',
                      borderColor: darkMode ? '#006c57' : '#c6ecc0',
                      color: darkMode ? '#e9edef' : '#111b21'
                    }}
                  >
                    <div className="space-y-0.5 break-words font-sans">
                      {renderWhatsAppBlocks(generatedText)}
                    </div>

                    <div className="mt-2.5 pt-1.5 border-t border-black/10 dark:border-white/15 flex items-center justify-end text-[11px]">
                      <div className="flex items-center gap-1.5 opacity-80 flex-shrink-0 tabular-nums">
                        <span>{currentTimeStr}</span>
                        <CheckCheck className="w-4 h-4 text-[#53bdeb] flex-shrink-0" aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <pre className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] p-4 text-xs font-sans leading-relaxed text-[#0F1420] dark:text-[#F8FAFC] whitespace-pre-wrap break-words select-text">
                  {generatedText}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="px-4 sm:px-5 py-3 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="hidden sm:inline text-xs text-[#3B4459] dark:text-[#C3CCDF]">
            Format teks mengikuti standar penulisan tebal dan kutipan WhatsApp.
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleDownloadTxt}
              title="Unduh sebagai berkas .txt"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#F4F6FA] hover:bg-[#E8EDF9] dark:bg-[#1D2333] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer border border-[#CBD3E4] dark:border-[#2E374E] whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh .txt</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold transition-micro cursor-pointer whitespace-nowrap ${
                copied
                  ? 'bg-[#1E4335] dark:bg-[#1F5C45] text-white'
                  : 'bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Pesan Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Pesan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
