import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Users,
  Shuffle,
  Download,
  Copy,
  Check,
  Crown,
  RotateCcw,
  FastForward,
  Sun,
  Moon,
  ChevronDown
} from 'lucide-react';
import { Student, STUDENTS_DATA } from '../constants/studentsData';
import { cryptoShuffle, cryptoRandomInt } from '../utils/cryptoRandom';

interface GroupGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

interface GeneratedGroup {
  id: string;
  name: string;
  members: Student[];
  representativeId?: number; // student absen
}

export const GroupGeneratorModal: React.FC<GroupGeneratorModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  onToggleDarkMode
}) => {
  const [nameMode, setNameMode] = useState<'panggilan' | 'nama'>('panggilan');
  const [selectedAbsens, setSelectedAbsens] = useState<number[]>(() => STUDENTS_DATA.map(s => s.absen));
  const [splitMode, setSplitMode] = useState<'numGroups' | 'maxPeople'>('numGroups');
  const [numGroups, setNumGroups] = useState<number>(5);
  const [maxPeople, setMaxPeople] = useState<number>(7);
  const [genderBalance, setGenderBalance] = useState<boolean>(true);
  const [pickRepresentative, setPickRepresentative] = useState<boolean>(true);

  const [generatedGroups, setGeneratedGroups] = useState<GeneratedGroup[] | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [generationTimestamp, setGenerationTimestamp] = useState<string>('');

  // Progressive batch (kloter) reveal state
  const [isRevealing, setIsRevealing] = useState<boolean>(false);
  const [showRepresentatives, setShowRepresentatives] = useState<boolean>(true);
  const [revealedAbsens, setRevealedAbsens] = useState<Set<number>>(new Set());
  const [currentKloter, setCurrentKloter] = useState<number>(0);
  const [totalKloters, setTotalKloters] = useState<number>(0);
  const revealTimerRef = useRef<NodeJS.Timeout | null>(null);
  const klotersRef = useRef<number[][]>([]);
  const kloterIndexRef = useRef<number>(0);

  const stopRevealTimer = () => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  const startProgressiveReveal = (groups: GeneratedGroup[]) => {
    stopRevealTimer();

    // 1. In each group, randomize the order of slot reveals
    const groupOrders: number[][] = groups.map(g => {
      const indices = g.members.map((_, i) => i);
      return cryptoShuffle(indices);
    });

    // 2. Build kloter batches: 1 member per group appears simultaneously per round
    const maxGroupSize = Math.max(...groups.map(g => g.members.length));
    const kloters: number[][] = [];
    for (let round = 0; round < maxGroupSize; round++) {
      const batch: number[] = [];
      for (let g = 0; g < groups.length; g++) {
        const order = groupOrders[g];
        if (round < order.length) {
          const memberIdx = order[round];
          const student = groups[g].members[memberIdx];
          batch.push(student.absen);
        }
      }
      if (batch.length > 0) {
        kloters.push(batch);
      }
    }

    klotersRef.current = kloters;
    kloterIndexRef.current = 0;
    setTotalKloters(kloters.length);
    setCurrentKloter(0);
    setIsRevealing(true);
    setShowRepresentatives(false); // Hide Ketua while names are being drawn
    setRevealedAbsens(new Set());

    const stepKloter = () => {
      const idx = kloterIndexRef.current;
      if (idx < kloters.length) {
        const batch = kloters[idx];
        setRevealedAbsens(prev => {
          const next = new Set(prev);
          batch.forEach(a => next.add(a));
          return next;
        });
        setCurrentKloter(idx + 1);
        kloterIndexRef.current = idx + 1;
        revealTimerRef.current = setTimeout(stepKloter, 850);
      } else {
        setIsRevealing(false);
        revealTimerRef.current = setTimeout(() => {
          setShowRepresentatives(true);
          revealTimerRef.current = null;
        }, 500);
      }
    };

    revealTimerRef.current = setTimeout(stepKloter, 300);
  };

  const handleSkipAnimation = () => {
    stopRevealTimer();
    if (generatedGroups) {
      const all = new Set<number>();
      generatedGroups.forEach(g => g.members.forEach(m => all.add(m.absen)));
      setRevealedAbsens(all);
    }
    setIsRevealing(false);
    setShowRepresentatives(true);
  };

  useEffect(() => {
    return () => {
      stopRevealTimer();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopRevealTimer();
      setIsRevealing(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeStudents = useMemo(() => {
    return STUDENTS_DATA.filter(s => selectedAbsens.includes(s.absen));
  }, [selectedAbsens]);

  // Handle participant toggling
  const handleToggleStudent = (absen: number) => {
    setSelectedAbsens(prev =>
      prev.includes(absen) ? prev.filter(a => a !== absen) : [...prev, absen].sort((a, b) => a - b)
    );
  };

  const handleSelectAll = () => setSelectedAbsens(STUDENTS_DATA.map(s => s.absen));
  const handleDeselectAll = () => setSelectedAbsens([]);

  // Generate groups logic
  const handleGenerate = () => {
    if (activeStudents.length === 0) return;

    let targetGroupCount = 2;
    if (splitMode === 'numGroups') {
      targetGroupCount = Math.max(1, Math.min(numGroups, activeStudents.length));
    } else {
      const perGroup = Math.max(1, maxPeople);
      targetGroupCount = Math.max(1, Math.ceil(activeStudents.length / perGroup));
    }

    const totalStudents = activeStudents.length;
    const baseSize = Math.floor(totalStudents / targetGroupCount);
    const remainder = totalStudents % targetGroupCount;

    const capacities = Array.from({ length: targetGroupCount }, (_, idx) =>
      idx < remainder ? baseSize + 1 : baseSize
    );

    const groups: GeneratedGroup[] = Array.from({ length: targetGroupCount }, (_, idx) => ({
      id: `group_${idx + 1}`,
      name: `Kelompok ${idx + 1}`,
      members: []
    }));

    if (genderBalance) {
      const males = cryptoShuffle<Student>(activeStudents.filter(s => s.gender === 'L'));
      const females = cryptoShuffle<Student>(activeStudents.filter(s => s.gender === 'P'));

      for (const male of males) {
        let bestGroup = -1;
        let minMales = Infinity;
        for (let i = 0; i < targetGroupCount; i++) {
          if (groups[i].members.length < capacities[i]) {
            const maleCount = groups[i].members.filter(m => m.gender === 'L').length;
            if (maleCount < minMales) {
              minMales = maleCount;
              bestGroup = i;
            }
          }
        }
        if (bestGroup !== -1) {
          groups[bestGroup].members.push(male);
        }
      }

      for (const female of females) {
        let bestGroup = -1;
        let minFemales = Infinity;
        for (let i = 0; i < targetGroupCount; i++) {
          if (groups[i].members.length < capacities[i]) {
            const femaleCount = groups[i].members.filter(m => m.gender === 'P').length;
            if (femaleCount < minFemales) {
              minFemales = femaleCount;
              bestGroup = i;
            }
          }
        }
        if (bestGroup !== -1) {
          groups[bestGroup].members.push(female);
        }
      }
    } else {
      const shuffled = cryptoShuffle<Student>(activeStudents);
      let sIdx = 0;
      for (let g = 0; g < targetGroupCount; g++) {
        const cap = capacities[g];
        for (let c = 0; c < cap; c++) {
          if (sIdx < shuffled.length) {
            groups[g].members.push(shuffled[sIdx++]);
          }
        }
      }
    }

    groups.forEach(g => {
      g.members.sort((a, b) => a.absen - b.absen);
      if (pickRepresentative && g.members.length > 0) {
        const randIdx = cryptoRandomInt(0, g.members.length - 1);
        g.representativeId = g.members[randIdx].absen;
      }
    });

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}`;
    setGenerationTimestamp(timeStr);
    setGeneratedGroups(groups);
    startProgressiveReveal(groups);
  };

  // Re-pick representatives without changing members
  const handleRepickRepresentatives = () => {
    if (!generatedGroups) return;
    setGeneratedGroups(prev => {
      if (!prev) return null;
      return prev.map(g => {
        if (g.members.length === 0) return g;
        const randIdx = cryptoRandomInt(0, g.members.length - 1);
        return {
          ...g,
          representativeId: g.members[randIdx].absen
        };
      });
    });
    setShowRepresentatives(true);
  };

  // Inline rename group
  const handleRenameGroup = (groupId: string, newName: string) => {
    setGeneratedGroups(prev => {
      if (!prev) return null;
      return prev.map(g => (g.id === groupId ? { ...g, name: newName } : g));
    });
  };

  // Export & Download CSV
  const handleDownloadCSV = () => {
    if (!generatedGroups) return;

    let csvContent = 'Kelompok,No_Absen,Nama_Siswa,Gender,Peran\r\n';

    generatedGroups.forEach(g => {
      g.members.forEach(m => {
        const isRep = g.representativeId === m.absen;
        const role = isRep ? 'Perwakilan' : 'Anggota';
        const nameToUse = nameMode === 'nama' ? m.nama : m.panggilan;
        const safeGroupName = `"${g.name.replace(/"/g, '""')}"`;
        const safeStudentName = `"${nameToUse.replace(/"/g, '""')}"`;
        csvContent += `${safeGroupName},${m.absen},${safeStudentName},${m.gender},${role}\r\n`;
      });
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `kelompok_XB_${generationTimestamp || 'terbaru'}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    fetch('/api/kelompok/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, csvContent })
    }).catch(() => {});
  };

  // Copy WhatsApp Friendly Text (preserve exact export format)
  const handleCopyText = () => {
    if (!generatedGroups) return;

    let text = `📋 *PEMBAGIAN KELOMPOK KELAS XB - SMA PUTRA NIRMALA*\n`;
    text += `Total Peserta: ${activeStudents.length} Siswa | ${generatedGroups.length} Kelompok\n\n`;

    generatedGroups.forEach(g => {
      text += `🌟 *${g.name.toUpperCase()}* (${g.members.length} Siswa)\n`;
      g.members.forEach(m => {
        const isRep = g.representativeId === m.absen;
        const nameToUse = nameMode === 'nama' ? m.nama : m.panggilan;
        const repPrefix = isRep ? '👑 [Perwakilan] ' : '• ';
        text += `${repPrefix}${nameToUse} (Absen ${m.absen})\n`;
      });
      text += '\n';
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-generator-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 modal-backdrop-tint transition-colors duration-200 animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="group-generator-title"
                className="font-editorial font-bold text-base sm:text-lg leading-tight text-[#0F1420] dark:text-[#F8FAFC] truncate"
              >
                Pembagian Kelompok
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium truncate">
                SMA Putra Nirmala, Kelas XB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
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

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Pembagian Kelompok"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* Unified Configuration Sheet (No Nested Card Stack) */}
          <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden">
            {/* Row 1: 3-column Settings Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DCE2EF] dark:divide-[#252D40]">
              {/* 1. Format Nama */}
              <div className="p-3.5 space-y-2">
                <label className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC] block">
                  Format Nama
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#DCE2EF] dark:border-[#252D40]">
                  <button
                    type="button"
                    onClick={() => setNameMode('panggilan')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-micro cursor-pointer ${
                      nameMode === 'panggilan'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    Panggilan
                  </button>
                  <button
                    type="button"
                    onClick={() => setNameMode('nama')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-micro cursor-pointer ${
                      nameMode === 'nama'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    Nama Lengkap
                  </button>
                </div>
              </div>

              {/* 2. Metode Pembagian */}
              <div className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                    Metode Pembagian
                  </label>
                  <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#DCE2EF] dark:border-[#252D40]">
                    <button
                      type="button"
                      onClick={() => setSplitMode('numGroups')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-micro cursor-pointer ${
                        splitMode === 'numGroups'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF]'
                      }`}
                    >
                      Jumlah Grup
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitMode('maxPeople')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-micro cursor-pointer ${
                        splitMode === 'maxPeople'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF]'
                      }`}
                    >
                      Maks Orang
                    </button>
                  </div>
                </div>

                {splitMode === 'numGroups' ? (
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <input
                      type="range"
                      min={2}
                      max={Math.min(12, Math.max(2, activeStudents.length))}
                      value={numGroups}
                      onChange={e => setNumGroups(Number(e.target.value))}
                      className="flex-1 accent-[#46558F] dark:accent-[#8FA2E6] cursor-pointer"
                    />
                    <span className="font-bold text-xs tabular-nums bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] px-2.5 py-1 rounded-md border border-[#CBD3E4] dark:border-[#2E374E] min-w-[70px] text-center">
                      {numGroups} Grup
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <input
                      type="range"
                      min={2}
                      max={Math.min(15, Math.max(2, activeStudents.length))}
                      value={maxPeople}
                      onChange={e => setMaxPeople(Number(e.target.value))}
                      className="flex-1 accent-[#46558F] dark:accent-[#8FA2E6] cursor-pointer"
                    />
                    <span className="font-bold text-xs tabular-nums bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] px-2.5 py-1 rounded-md border border-[#CBD3E4] dark:border-[#2E374E] min-w-[78px] text-center">
                      {maxPeople} Org/Grup
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Opsi Keseimbangan & Ketua */}
              <div className="p-3.5 flex flex-col justify-center space-y-2.5">
                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genderBalance}
                    onChange={e => setGenderBalance(e.target.checked)}
                    className="rounded accent-[#46558F] dark:accent-[#8FA2E6] w-4 h-4 cursor-pointer"
                  />
                  <span>Seimbangkan Gender (L / P)</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pickRepresentative}
                    onChange={e => setPickRepresentative(e.target.checked)}
                    className="rounded accent-[#46558F] dark:accent-[#8FA2E6] w-4 h-4 cursor-pointer"
                  />
                  <span>Pilih Perwakilan (Ketua Kelompok)</span>
                </label>
              </div>
            </div>

            {/* Row 2: Action Trigger Ribbon */}
            <div className="px-3.5 py-3 border-t border-[#DCE2EF] dark:border-[#252D40] bg-[#ECEFF6] dark:bg-[#1D2333] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                  Siswa Aktif:{' '}
                  <strong className="text-[#1C2754] dark:text-[#E8EEFF] font-bold">
                    {activeStudents.length}
                  </strong>{' '}
                  / {STUDENTS_DATA.length}
                </span>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-xs font-semibold px-2.5 py-1 rounded-md bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#F4F6FA] dark:hover:bg-[#252D40] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="text-xs font-semibold px-2.5 py-1 rounded-md bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#F4F6FA] dark:hover:bg-[#252D40] text-[#3B4459] dark:text-[#C3CCDF] transition-micro cursor-pointer"
                >
                  Kosongkan
                </button>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={activeStudents.length === 0}
                className="px-5 py-2.5 rounded-xl bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] disabled:opacity-45 text-white font-bold text-xs sm:text-sm transition-micro flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Shuffle className="w-4 h-4" />
                <span>{generatedGroups ? 'Acak Ulang Kelompok' : 'Mulai Acak Kelompok'}</span>
              </button>
            </div>

            {/* Row 3: Collapsible Participant Roster */}
            <details className="border-t border-[#DCE2EF] dark:border-[#252D40] group">
              <summary className="px-3.5 py-2.5 text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/60 cursor-pointer flex items-center justify-between list-none">
                <span className="tabular-nums">
                  Atur Siswa yang Masuk Undian ({activeStudents.length} Terpilih)
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                  <span className="group-open:hidden">Buka daftar</span>
                  <span className="hidden group-open:inline">Tutup daftar</span>
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
                </span>
              </summary>
              <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#DCE2EF] dark:border-[#252D40] bg-[#F4F6FA] dark:bg-[#0E1118]/60 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
                {STUDENTS_DATA.map(s => {
                  const isSelected = selectedAbsens.includes(s.absen);
                  return (
                    <label
                      key={s.absen}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer select-none transition-micro ${
                        isSelected
                          ? 'border-[#46558F]/35 dark:border-[#8FA2E6]/40 bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] font-semibold'
                          : 'border-[#DCE2EF] dark:border-[#252D40] bg-[#ECEFF6] dark:bg-[#161B27]/40 text-[#3B4459]/70 dark:text-[#C3CCDF]/50 line-through'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleStudent(s.absen)}
                        className="rounded accent-[#46558F] dark:accent-[#8FA2E6] w-3.5 h-3.5 flex-shrink-0"
                      />
                      <span className="text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                        {String(s.absen).padStart(2, '0')}
                      </span>
                      <span className="truncate">{s.panggilan}</span>
                    </label>
                  );
                })}
              </div>
            </details>
          </div>

          {/* Generated Groups Board */}
          {generatedGroups && (
            <div className="space-y-3 pt-1">
              {/* Result Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[#CBD3E4] dark:border-[#2E374E]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] tabular-nums">
                    Hasil Pembagian ({generatedGroups.length} Kelompok)
                  </h3>
                  {isRevealing && totalKloters > 0 && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] tabular-nums">
                      Kloter {currentKloter}/{totalKloters}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isRevealing ? (
                    <button
                      type="button"
                      onClick={handleSkipAnimation}
                      className="px-3 py-1.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white text-xs font-bold transition-micro flex items-center gap-1.5 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Lewati Animasi</span>
                    </button>
                  ) : (
                    <>
                      {pickRepresentative && (
                        <button
                          type="button"
                          onClick={handleRepickRepresentatives}
                          className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-950 dark:text-amber-200 text-xs font-semibold transition-micro flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Kocok Ulang Ketua</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleCopyText}
                        className="px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-micro flex items-center gap-1.5 cursor-pointer"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-[#1E4335] dark:text-[#6EE7B7]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#3B4459] dark:text-[#C3CCDF]" />
                        )}
                        <span>{copied ? 'Tersalin' : 'Salin WhatsApp'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadCSV}
                        className="px-3 py-1.5 rounded-lg bg-[#1E4335] hover:bg-[#163328] dark:bg-[#1E4335] dark:hover:bg-[#275745] text-white text-xs font-semibold transition-micro flex items-center gap-1.5 cursor-pointer"
                        title="Unduh hasil pembagian ini sebagai file CSV baru"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh CSV</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Group Sheets Grid (Crisp Hairline-Divided Member Lists) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {generatedGroups.map(group => {
                  const groupRevealedMembers = group.members.filter(m => revealedAbsens.has(m.absen));

                  return (
                    <div
                      key={group.id}
                      className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden flex flex-col"
                    >
                      {/* Editable Group Header */}
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#ECEFF6] dark:bg-[#1D2333] border-b border-[#CBD3E4] dark:border-[#2E374E]">
                        <input
                          type="text"
                          value={group.name}
                          onChange={e => handleRenameGroup(group.id, e.target.value)}
                          className="font-editorial font-bold text-sm text-[#0F1420] dark:text-[#F8FAFC] bg-transparent border-b border-dashed border-[#CBD3E4] dark:border-[#39456E] focus:border-[#46558F] dark:focus:border-[#8FA2E6] focus:outline-none w-full"
                          title="Klik untuk mengubah nama kelompok"
                        />
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0 tabular-nums">
                          {groupRevealedMembers.length}/{group.members.length}
                        </span>
                      </div>

                      {/* Hairline-Divided Members List */}
                      <ul className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                        {group.members.map(member => {
                          const isRevealed = revealedAbsens.has(member.absen);
                          const isRep = group.representativeId === member.absen;
                          const displayName = nameMode === 'nama' ? member.nama : member.panggilan;

                          if (!isRevealed) {
                            return (
                              <li
                                key={member.absen}
                                className="h-9 px-3.5 flex items-center"
                              >
                                <div className="w-2/3 h-2.5 rounded bg-[#ECEFF6] dark:bg-[#1D2333]" />
                              </li>
                            );
                          }

                          const showCrown = isRep && pickRepresentative && showRepresentatives;

                          return (
                            <li
                              key={member.absen}
                              className={`flex items-center justify-between gap-2 px-3.5 py-2 text-xs animate-fade-in ${
                                showCrown
                                  ? 'bg-amber-50/90 dark:bg-amber-950/35 font-bold text-[#0F1420] dark:text-[#F8FAFC]'
                                  : 'text-[#0F1420] dark:text-[#F8FAFC]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] font-bold text-[#3B4459] dark:text-[#C3CCDF] w-5 tabular-nums flex-shrink-0">
                                  {String(member.absen).padStart(2, '0')}
                                </span>
                                <span className="truncate font-semibold">{displayName}</span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold flex-shrink-0 ${
                                    member.gender === 'L'
                                      ? 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E]'
                                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60'
                                  }`}
                                >
                                  {member.gender}
                                </span>
                              </div>

                              {showCrown && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70 flex-shrink-0">
                                  <Crown className="w-3 h-3 text-amber-700 dark:text-amber-300" />
                                  <span>Ketua</span>
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium">
            Pengacakan adil menggunakan generator acak kriptografis
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white text-xs font-semibold transition-micro cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
