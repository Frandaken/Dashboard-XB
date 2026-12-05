import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  RotateCcw,
  Volume2,
  VolumeX,
  Trash2,
  Award,
  Play,
  Shuffle,
  History,
  List,
  Check,
  RotateCw,
  Sun,
  Moon,
  FerrisWheel,
  Maximize2,
  Minimize2,
  Users,
  Settings,
  ArrowRight
} from 'lucide-react';
import { Student, STUDENTS_DATA } from '../constants/studentsData';
import { cryptoRandomFloat } from '../utils/cryptoRandom';
import { playTickSound, playFanfareSound } from '../utils/audioEffects';

interface WheelOfNamesModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export interface SpinHistoryItem {
  id: string;
  student: Student;
  timestamp: string;
  removed: boolean;
  spinNumber: number;
}

// 4 vivid classic slice colors preserved for maximum classroom projector legibility:
// Biru -> Merah -> Kuning -> Hijau
const WHEEL_COLORS = [
  '#3369e8', // Biru
  '#d50f25', // Merah
  '#eeb211', // Kuning
  '#009925', // Hijau
];

const CANVAS_SIZE = 1000; // Crisp supersampled 1000x1000 resolution for crystal-clear text

export const WheelOfNamesModal: React.FC<WheelOfNamesModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  onToggleDarkMode,
}) => {
  const [nameMode, setNameMode] = useState<'panggilan' | 'nama'>('panggilan');
  const [activeStudents, setActiveStudents] = useState<Student[]>(() => [...STUDENTS_DATA]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isWaitingWinner, setIsWaitingWinner] = useState(false); // 1-second suspense pause state
  const [winner, setWinner] = useState<Student | null>(null);
  const [showWinnerDialog, setShowWinnerDialog] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoRemoveWinner, setAutoRemoveWinner] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Navigation tabs:
  // On desktop: aside tabs between entries & history
  // On mobile: top switcher between 'wheel', 'entries', and 'history'
  const [mobileTab, setMobileTab] = useState<'wheel' | 'entries' | 'history'>('wheel');
  const [rightTab, setRightTab] = useState<'entries' | 'history'>('entries');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'removed' | 'kept'>('all');
  const [history, setHistory] = useState<SpinHistoryItem[]>(() => {
    try {
      const saved = sessionStorage.getItem('wheel_spin_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentAngleRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const winnerPauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const winningSliceIndexRef = useRef<number | null>(null);
  const lastTickSliceRef = useRef(-1);
  const currentHistoryIdRef = useRef<string | null>(null);
  const spinCounterRef = useRef<number>(history.length);

  // Sync history to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('wheel_spin_history', JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  // Sync entries to student list
  const entriesText = activeStudents
    .map(s => (nameMode === 'nama' ? s.nama : s.panggilan))
    .join('\n');

  // Helper: get slice color in repeating 4-color cycle (#3369e8 -> #d50f25 -> #eeb211 -> #009925)
  const getSliceColor = (index: number) => {
    return WHEEL_COLORS[index % WHEEL_COLORS.length];
  };

  // Draw wheel on high-res canvas with supreme text legibility and suspense highlight
  const drawWheel = useCallback((angle: number, highlightedIndex: number | null = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = CANVAS_SIZE;
    const height = CANVAS_SIZE;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 34;
    const hubRadius = 66;

    ctx.clearRect(0, 0, width, height);

    const isDark = typeof darkMode === 'boolean'
      ? darkMode
      : (typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false);

    const count = activeStudents.length;
    if (count === 0) {
      // Empty wheel placeholder
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#161B27' : '#ECEFF6';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#2E374E' : '#CBD3E4';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = isDark ? '#C3CCDF' : '#3B4459';
      ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tidak ada nama di dalam roda', centerX, centerY);
      ctx.restore();
      return;
    }

    const arcSize = (Math.PI * 2) / count;

    // Outer shadow rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? 'rgba(0,0,0,0.55)' : 'rgba(15,20,32,0.14)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Outer frame border ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? '#2E374E' : '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Draw slices
    for (let i = 0; i < count; i++) {
      const sliceAngle = angle + i * arcSize;
      const student = activeStudents[i];
      const text = nameMode === 'nama' ? student.nama : student.panggilan;
      const isWinnerSlice = highlightedIndex === i;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, sliceAngle, sliceAngle + arcSize);
      ctx.closePath();

      // Slice background (4 bright classic colors preserved)
      ctx.fillStyle = getSliceColor(i);
      ctx.fill();
      ctx.strokeStyle = isWinnerSlice ? '#FBBF24' : '#FFFFFF';
      ctx.lineWidth = isWinnerSlice ? 5 : (count > 24 ? 2 : 3);
      ctx.stroke();

      // Suspense highlight on winning slice during 1-second pause
      if (isWinnerSlice) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fill();
      }

      // Draw Slice Text with Extreme Legibility
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(sliceAngle + arcSize / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const baseFontSize = Math.max(28, Math.min(80, Math.floor(1180 / Math.max(count, 8))));
      let fontSize = baseFontSize;
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

      const textX = radius - 18;
      const maxTextWidth = textX - hubRadius - 16;
      let displayText = text;

      let measuredWidth = ctx.measureText(displayText).width;
      if (measuredWidth > maxTextWidth) {
        const minFontSize = Math.max(18, Math.floor(baseFontSize * 0.65));
        while (measuredWidth > maxTextWidth && fontSize > minFontSize) {
          fontSize -= 1;
          ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          measuredWidth = ctx.measureText(displayText).width;
        }
        if (measuredWidth > maxTextWidth) {
          while (ctx.measureText(displayText + '…').width > maxTextWidth && displayText.length > 0) {
            displayText = displayText.slice(0, -1);
          }
          displayText += '…';
        }
      }

      // High-Contrast Stroke Halo for 100% legibility on any bright color
      ctx.lineWidth = Math.max(4.5, fontSize * 0.25);
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = 'rgba(15, 20, 32, 0.96)';
      ctx.strokeText(displayText, textX, 0);

      // Crisp Pure White Lettering on top
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(displayText, textX, 0);

      ctx.restore();
      ctx.restore();
    }

    // Outer edge pins / pegs
    ctx.save();
    for (let i = 0; i < count; i++) {
      const pinAngle = angle + i * arcSize;
      const pinX = centerX + (radius + 2) * Math.cos(pinAngle);
      const pinY = centerY + (radius + 2) * Math.sin(pinAngle);
      ctx.beginPath();
      ctx.arc(pinX, pinY, 5, 0, Math.PI * 2);
      ctx.fillStyle = highlightedIndex === i ? '#F59E0B' : '#FBBF24';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // Center Hub / Button (harmonized with Putra Nirmala Slate Blue)
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, hubRadius + 4, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#161B27' : '#FFFFFF';
    ctx.shadowColor = 'rgba(15,20,32,0.35)';
    ctx.shadowBlur = 12;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(centerX, centerY, hubRadius - 8, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#5969A4' : '#46558F';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PUTAR', centerX, centerY);
    ctx.restore();

    // Pointer Ticker at 0 rad (3 o'clock / Right side)
    ctx.save();
    ctx.translate(centerX + radius + 2, centerY);
    ctx.beginPath();
    ctx.moveTo(24, -20);
    ctx.lineTo(-26, 0);
    ctx.lineTo(24, 20);
    ctx.closePath();
    ctx.fillStyle = highlightedIndex !== null ? '#DC2626' : '#EF4444';
    ctx.shadowColor = highlightedIndex !== null ? 'rgba(220,38,38,0.7)' : 'rgba(15,20,32,0.45)';
    ctx.shadowBlur = highlightedIndex !== null ? 14 : 8;
    ctx.fill();
    ctx.strokeStyle = isDark ? '#161B27' : '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(15, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }, [activeStudents, nameMode, darkMode]);

  // Helper to determine exactly which slice is currently under the pointer at 0 rad (3 o'clock)
  const getSliceAtPointer = useCallback((angle: number, totalSlices: number): number => {
    if (totalSlices <= 0) return 0;
    const arcSize = (Math.PI * 2) / totalSlices;
    const normalized = ((0 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const index = Math.floor(normalized / arcSize);
    return Math.min(totalSlices - 1, Math.max(0, index));
  }, []);

  // Redraw when modal opens or state changes
  useEffect(() => {
    if (!isOpen) return;

    drawWheel(currentAngleRef.current, winningSliceIndexRef.current);
    const rafId = requestAnimationFrame(() => {
      drawWheel(currentAngleRef.current, winningSliceIndexRef.current);
    });
    const timerId = setTimeout(() => {
      drawWheel(currentAngleRef.current, winningSliceIndexRef.current);
    }, 50);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isOpen, drawWheel, darkMode]);

  // Handle spin with dramatic deceleration curve and 1-second suspense pause
  const handleSpin = useCallback(() => {
    if (isSpinning || isWaitingWinner || activeStudents.length === 0) return;

    setMobileTab('wheel');

    if (winnerPauseTimerRef.current) {
      clearTimeout(winnerPauseTimerRef.current);
      winnerPauseTimerRef.current = null;
    }

    setIsSpinning(true);
    setIsWaitingWinner(false);
    winningSliceIndexRef.current = null;
    setWinner(null);
    setShowWinnerDialog(false);

    const count = activeStudents.length;

    const fullSpins = 7 + Math.floor(cryptoRandomFloat() * 4);
    const randomOffset = cryptoRandomFloat() * (Math.PI * 2);
    const totalRotation = fullSpins * Math.PI * 2 + randomOffset;

    const startAngle = currentAngleRef.current;
    const finalAngle = startAngle + totalRotation;

    const spinDuration = 6500 + Math.floor(cryptoRandomFloat() * 800);
    const startTime = performance.now();

    lastTickSliceRef.current = -1;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / spinDuration);

      const easeOut = 1 - Math.pow(1 - progress, 4.6);
      const currentAngle = startAngle + (finalAngle - startAngle) * easeOut;
      currentAngleRef.current = currentAngle;

      const currentSlice = getSliceAtPointer(currentAngle, count);
      if (currentSlice !== lastTickSliceRef.current) {
        lastTickSliceRef.current = currentSlice;
        playTickSound(soundEnabled);
      }

      drawWheel(currentAngle, null);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        currentAngleRef.current = finalAngle;

        const winningIndex = getSliceAtPointer(finalAngle, count);
        const selectedWinner = activeStudents[winningIndex];

        winningSliceIndexRef.current = winningIndex;
        setWinner(selectedWinner);
        setIsWaitingWinner(true);

        drawWheel(finalAngle, winningIndex);

        winnerPauseTimerRef.current = setTimeout(() => {
          setIsSpinning(false);
          setIsWaitingWinner(false);
          setShowWinnerDialog(true);
          playFanfareSound(soundEnabled);

          spinCounterRef.current += 1;
          const historyId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          currentHistoryIdRef.current = historyId;

          const newHistoryItem: SpinHistoryItem = {
            id: historyId,
            student: selectedWinner,
            timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            removed: autoRemoveWinner,
            spinNumber: spinCounterRef.current,
          };

          setHistory(prev => [newHistoryItem, ...prev]);

          if (autoRemoveWinner && selectedWinner) {
            setActiveStudents(prev => prev.filter(s => s.absen !== selectedWinner.absen || s.nama !== selectedWinner.nama));
          }
        }, 1000);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, [isSpinning, isWaitingWinner, activeStudents, getSliceAtPointer, soundEnabled, drawWheel, autoRemoveWinner]);

  // Clean up animation & pause timer on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (winnerPauseTimerRef.current) {
        clearTimeout(winnerPauseTimerRef.current);
      }
    };
  }, []);

  // Keyboard shortcut: Spacebar to spin, Escape to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const target = e.target as HTMLElement | null;
        const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (!isInput) {
          e.preventDefault();
          if (!isSpinning && !isWaitingWinner && activeStudents.length > 0) {
            handleSpin();
          }
        }
      } else if (e.key === 'Escape' && !isSpinning && !isWaitingWinner) {
        if (showWinnerDialog) {
          setShowWinnerDialog(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSpinning, isWaitingWinner, activeStudents.length, showWinnerDialog, handleSpin, onClose]);

  // Handle textarea editing
  const handleEntriesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const rawLines = e.target.value.split('\n');
    const matchedStudents: Student[] = [];

    rawLines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const found = STUDENTS_DATA.find(
        s => s.nama.toLowerCase() === trimmed.toLowerCase() || s.panggilan.toLowerCase() === trimmed.toLowerCase()
      );

      if (found) {
        matchedStudents.push(found);
      } else {
        matchedStudents.push({
          absen: idx + 1,
          nama: trimmed,
          gender: 'L',
          panggilan: trimmed.split(' ')[0]
        });
      }
    });

    setActiveStudents(matchedStudents);
  };

  // Shuffle names in wheel
  const handleShuffle = () => {
    if (isSpinning || isWaitingWinner || activeStudents.length <= 1) return;
    const shuffled = [...activeStudents];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(cryptoRandomFloat() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setActiveStudents(shuffled);
    playTickSound(soundEnabled);
  };

  const handleReset = () => {
    setActiveStudents([...STUDENTS_DATA]);
    setWinner(null);
    winningSliceIndexRef.current = null;
    setShowWinnerDialog(false);
  };

  const handleClearAllEntries = () => {
    if (isSpinning || isWaitingWinner) return;
    setActiveStudents([]);
    setWinner(null);
    winningSliceIndexRef.current = null;
    setShowWinnerDialog(false);
  };

  const handleRemoveWinner = () => {
    if (!winner) return;
    setActiveStudents(prev => prev.filter(s => s.absen !== winner.absen || s.nama !== winner.nama));
    if (currentHistoryIdRef.current) {
      setHistory(prev =>
        prev.map(item =>
          item.id === currentHistoryIdRef.current ? { ...item, removed: true } : item
        )
      );
    }
    setShowWinnerDialog(false);
  };

  // Toggle removed status of an item from history
  const handleToggleHistoryRemoved = (historyItem: SpinHistoryItem) => {
    if (historyItem.removed) {
      setActiveStudents(prev => {
        const exists = prev.some(s => s.absen === historyItem.student.absen || s.nama === historyItem.student.nama);
        if (exists) return prev;
        return [...prev, historyItem.student].sort((a, b) => a.absen - b.absen);
      });
      setHistory(prev =>
        prev.map(item =>
          item.id === historyItem.id ? { ...item, removed: false } : item
        )
      );
    } else {
      setActiveStudents(prev =>
        prev.filter(s => s.absen !== historyItem.student.absen && s.nama !== historyItem.student.nama)
      );
      setHistory(prev =>
        prev.map(item =>
          item.id === historyItem.id ? { ...item, removed: true } : item
        )
      );
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const filteredHistory = history.filter(item => {
    if (historyFilter === 'removed') return item.removed;
    if (historyFilter === 'kept') return !item.removed;
    return true;
  });

  const removedCount = history.filter(item => item.removed).length;
  const keptCount = history.filter(item => !item.removed).length;

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wheel-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 modal-backdrop-tint transition-colors duration-200 animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget && !isSpinning && !isWaitingWinner) onClose();
      }}
    >
      <div
        className={`bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] border-0 sm:border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
          isFullscreen
            ? 'fixed inset-0 sm:inset-2 z-50 rounded-none sm:rounded-2xl'
            : 'w-full h-full sm:h-[94vh] sm:max-h-[94vh] max-w-7xl rounded-none sm:rounded-2xl'
        }`}
      >
        {/* Header */}
        <header className="flex items-center justify-between px-3.5 sm:px-5 py-3 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
              <FerrisWheel className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="wheel-title"
                  className="font-editorial font-bold text-base sm:text-lg leading-tight text-[#0F1420] dark:text-[#F8FAFC] truncate"
                >
                  Roda Putar Siswa
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex-shrink-0 tabular-nums">
                  <Users className="w-3 h-3" />
                  <span>{activeStudents.length} Nama</span>
                </span>
              </div>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium truncate">
                SMA Putra Nirmala, Kelas XB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh'}
              aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh'}
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Dark Mode Toggle */}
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

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Matikan Suara Roda' : 'Aktifkan Suara Roda'}
              aria-label={soundEnabled ? 'Matikan Suara Roda' : 'Aktifkan Suara Roda'}
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#46558F] dark:text-[#8FA2E6]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#3B4459] dark:text-[#C3CCDF]" />
              )}
            </button>

            {/* Close Modal */}
            <button
              type="button"
              onClick={onClose}
              disabled={isSpinning || isWaitingWinner}
              aria-label="Tutup Roda Putar Siswa"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer disabled:opacity-45"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Tabs (Shown on screens < lg) */}
        <div className="flex lg:hidden items-center border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#ECEFF6] dark:bg-[#1D2333] p-1.5 gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileTab('wheel')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-micro cursor-pointer ${
              mobileTab === 'wheel'
                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                : 'text-[#3B4459] dark:text-[#C3CCDF]'
            }`}
          >
            <FerrisWheel className="w-3.5 h-3.5" />
            <span>Roda Putar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('entries');
              setRightTab('entries');
            }}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-micro cursor-pointer tabular-nums ${
              mobileTab === 'entries'
                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                : 'text-[#3B4459] dark:text-[#C3CCDF]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Daftar ({activeStudents.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('history');
              setRightTab('history');
            }}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-micro cursor-pointer tabular-nums ${
              mobileTab === 'history'
                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                : 'text-[#3B4459] dark:text-[#C3CCDF]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat ({history.length})</span>
          </button>
        </div>

        {/* Main Body: Calm Editorial Wheel Stage on Left + Unified Aside on Right */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          {/* LEFT: Wheel Stage */}
          <main
            className={`${
              mobileTab === 'wheel' ? 'flex' : 'hidden'
            } lg:flex flex-1 flex-col items-center justify-between lg:justify-center p-3 sm:p-5 lg:p-6 overflow-hidden min-h-0 relative bg-[#F4F6FA] dark:bg-[#0E1118]`}
          >
            {/* Top Status / Helper Text */}
            <div className="w-full text-center mb-1 flex-shrink-0 min-h-[22px]">
              <span className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium">
                {isWaitingWinner ? (
                  <span className="text-[#1C2754] dark:text-[#E8EEFF] font-bold">
                    Jarum berhenti di: {winner ? (nameMode === 'nama' ? winner.nama : winner.panggilan) : ''}
                  </span>
                ) : isSpinning ? (
                  <span className="text-[#46558F] dark:text-[#8FA2E6] font-bold">
                    Sedang memutar roda untuk menentukan siswa terpilih
                  </span>
                ) : (
                  <>
                    Klik roda atau tekan{' '}
                    <kbd className="px-1.5 py-0.5 rounded border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] text-[#0F1420] dark:text-[#F8FAFC] text-[11px] font-bold">
                      Spasi
                    </kbd>{' '}
                    untuk memutar
                  </>
                )}
              </span>
            </div>

            {/* Wheel Canvas Container */}
            <div className="relative flex items-center justify-center w-full flex-1 min-h-0 max-h-[calc(100%-88px)] py-1">
              <div
                className={`relative aspect-square h-full max-h-[min(58vh,440px)] sm:max-h-[min(72vh,640px)] max-w-full flex items-center justify-center cursor-pointer select-none transition-transform duration-100 ${
                  isSpinning || isWaitingWinner ? 'pointer-events-none' : 'hover:scale-[1.01] active:scale-[0.99]'
                }`}
                onClick={handleSpin}
                title={isSpinning ? 'Sedang memutar...' : isWaitingWinner ? 'Menentukan hasil...' : 'Klik untuk memutar roda'}
              >
                <canvas
                  ref={canvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="w-full h-full max-w-full max-h-full object-contain drop-shadow-xl rounded-full"
                />
              </div>
            </div>

            {/* Primary Spin CTA & Compact Meta Bar */}
            <div className="w-full max-w-md mt-2 sm:mt-3 flex-shrink-0 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || isWaitingWinner || activeStudents.length === 0}
                className="w-full py-3 sm:py-3.5 px-6 rounded-xl bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] disabled:opacity-45 text-white font-bold text-sm sm:text-base transition-micro cursor-pointer flex items-center justify-center gap-2.5 disabled:cursor-not-allowed"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                <span>
                  {isWaitingWinner
                    ? `Terpilih: ${winner ? (nameMode === 'nama' ? winner.nama : winner.panggilan) : ''}`
                    : isSpinning
                    ? 'Sedang Memutar Roda...'
                    : 'Putar Roda'}
                </span>
              </button>

              <div className="flex items-center justify-between w-full text-xs text-[#3B4459] dark:text-[#C3CCDF] px-1 pt-0.5 tabular-nums">
                <span className="truncate font-medium">
                  Peluang: {activeStudents.length > 0 ? (100 / activeStudents.length).toFixed(1) : 0}% ({activeStudents.length} Nama)
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setMobileTab('entries');
                    setRightTab('entries');
                  }}
                  className="lg:hidden text-xs font-bold text-[#46558F] dark:text-[#9FB0EC] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Atur Nama</span>
                </button>
              </div>
            </div>
          </main>

          {/* RIGHT: Editorial Settings, Entries Roster & Spin History */}
          <aside
            className={`${
              mobileTab !== 'wheel' ? 'flex' : 'hidden'
            } lg:flex w-full lg:w-96 xl:w-[420px] flex-col border-t lg:border-t-0 lg:border-l border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden flex-shrink-0 h-full`}
          >
            {/* Desktop Top Tab Switcher */}
            <div className="hidden lg:block p-3 border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0 bg-[#ECEFF6] dark:bg-[#1D2333]">
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#161B27] rounded-lg border border-[#CBD3E4] dark:border-[#2E374E]">
                <button
                  type="button"
                  onClick={() => setRightTab('entries')}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold transition-micro flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                    rightTab === 'entries'
                      ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                      : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Daftar Siswa</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded font-bold ${
                      rightTab === 'entries'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC]'
                    }`}
                  >
                    {activeStudents.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRightTab('history')}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold transition-micro flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                    rightTab === 'history'
                      ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                      : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Riwayat</span>
                  {history.length > 0 && (
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded font-bold ${
                        rightTab === 'history'
                          ? 'bg-white/20 text-white'
                          : 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5]'
                      }`}
                    >
                      {history.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Tab 1: Entries & Roster Settings (Hairline-Divided Sections) */}
            {(mobileTab === 'entries' || (mobileTab === 'wheel' && rightTab === 'entries')) ? (
              <div className="flex-1 flex flex-col divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-y-auto min-h-0">
                {/* Format Nama Siswa */}
                <div className="p-3.5 sm:p-4 space-y-2 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC] block">
                      Format Nama di Roda
                    </label>
                    <span className="text-[11px] font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                      Keterbacaan Proyektor
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#DCE2EF] dark:border-[#252D40]">
                    <button
                      type="button"
                      onClick={() => setNameMode('panggilan')}
                      className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-micro cursor-pointer text-center ${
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
                      className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-micro cursor-pointer text-center ${
                        nameMode === 'nama'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                      }`}
                    >
                      Nama Lengkap
                    </button>
                  </div>
                </div>

                {/* Auto Remove Winner Toggle */}
                <label className="px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 flex-shrink-0 cursor-pointer hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/50 transition-micro">
                  <div>
                    <div className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                      Hapus Otomatis Pemenang
                    </div>
                    <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF]">
                      Keluarkan siswa terpilih agar tidak terundi ulang
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoRemoveWinner}
                    onChange={e => setAutoRemoveWinner(e.target.checked)}
                    className="w-4 h-4 accent-[#46558F] dark:accent-[#8FA2E6] rounded cursor-pointer flex-shrink-0"
                  />
                </label>

                {/* Entries Textarea & Actions */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col min-h-[200px]">
                  <div className="flex items-center justify-between gap-2 mb-2.5 flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                        Entri Peserta
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] tabular-nums">
                        {activeStudents.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleShuffle}
                        disabled={isSpinning || isWaitingWinner || activeStudents.length <= 1}
                        title="Acak urutan nama di roda"
                        className="text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] flex items-center gap-1 cursor-pointer disabled:opacity-45 px-2 py-1 rounded-md bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] transition-micro border border-[#CBD3E4] dark:border-[#2E374E]"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
                        <span>Acak</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSpinning || isWaitingWinner}
                        title="Kembalikan seluruh 33 murid kelas XB"
                        className="text-xs font-semibold text-[#46558F] dark:text-[#9FB0EC] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-45 px-2 py-1 rounded-md hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] transition-micro"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleClearAllEntries}
                        disabled={isSpinning || isWaitingWinner || activeStudents.length === 0}
                        title="Kosongkan seluruh daftar entri"
                        aria-label="Kosongkan daftar entri"
                        className="text-[#3B4459] dark:text-[#C3CCDF] hover:text-rose-700 dark:hover:text-rose-300 flex items-center cursor-pointer disabled:opacity-40 p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-micro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={entriesText}
                    onChange={handleEntriesChange}
                    disabled={isSpinning || isWaitingWinner}
                    placeholder="Masukkan satu nama per baris..."
                    rows={7}
                    className="w-full flex-1 p-3 text-xs leading-relaxed rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#3B4459]/70 dark:placeholder:text-[#C3CCDF]/60 resize-none focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
                  />
                  <div className="mt-1.5 text-[11px] text-[#3B4459] dark:text-[#C3CCDF] flex items-center justify-between font-medium">
                    <span>Satu nama per baris</span>
                    <span>Diperbarui langsung</span>
                  </div>

                  {/* Mobile Action to Go Back & Spin */}
                  <div className="lg:hidden flex-shrink-0 pt-3">
                    <button
                      type="button"
                      onClick={() => setMobileTab('wheel')}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-micro"
                    >
                      <span>Buka Roda &amp; Putar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Tab 2: Spin History */
              <div className="flex-1 flex flex-col min-h-0">
                {/* History Filter Chips & Clear Action */}
                <div className="px-3.5 py-2.5 border-b border-[#DCE2EF] dark:border-[#252D40] bg-[#F4F6FA] dark:bg-[#0E1118]/60 flex items-center justify-between gap-2 flex-shrink-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setHistoryFilter('all')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-micro cursor-pointer tabular-nums ${
                        historyFilter === 'all'
                          ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                          : 'bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E]'
                      }`}
                    >
                      Semua ({history.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryFilter('removed')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-micro cursor-pointer tabular-nums ${
                        historyFilter === 'removed'
                          ? 'bg-rose-700 dark:bg-rose-600 text-white'
                          : 'bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E]'
                      }`}
                    >
                      Dihapus ({removedCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryFilter('kept')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-micro cursor-pointer tabular-nums ${
                        historyFilter === 'kept'
                          ? 'bg-[#1E4335] text-white'
                          : 'bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E]'
                      }`}
                    >
                      Disimpan ({keptCount})
                    </button>
                  </div>

                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearHistory}
                      title="Bersihkan riwayat sesi ini"
                      className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline flex items-center gap-1 cursor-pointer flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>

                {/* Hairline-Divided History List */}
                <div className="flex-1 overflow-y-auto min-h-0">
                  {filteredHistory.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#3B4459] dark:text-[#C3CCDF]">
                      <History className="w-8 h-8 stroke-1.5 mb-2 opacity-60" />
                      <p className="text-xs font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                        {history.length === 0
                          ? 'Belum ada putaran pada sesi ini'
                          : 'Tidak ada data dengan filter terpilih'}
                      </p>
                      <p className="text-[11px] mt-1">
                        {history.length === 0
                          ? 'Putar roda untuk mencatat hasil pengundian siswa.'
                          : 'Ubah filter di atas untuk melihat riwayat lainnya.'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                      {filteredHistory.map(item => (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/60 transition-micro"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-[11px] font-bold text-[#0F1420] dark:text-[#F8FAFC] flex items-center justify-center flex-shrink-0 tabular-nums">
                              {item.spinNumber}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-[#0F1420] dark:text-[#F8FAFC] truncate">
                                {nameMode === 'nama' ? item.student.nama : item.student.panggilan}
                              </div>
                              <div className="text-[11px] text-[#3B4459] dark:text-[#C3CCDF] flex items-center gap-2 tabular-nums">
                                <span>Absen {item.student.absen}</span>
                                <span>{item.timestamp}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {item.removed ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60 flex items-center gap-1">
                                <Trash2 className="w-3 h-3" />
                                <span>Dihapus</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/20 dark:border-[#6EE7B7]/30 flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>Disimpan</span>
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleToggleHistoryRemoved(item)}
                              title={item.removed ? 'Kembalikan siswa ke dalam roda' : 'Hapus siswa dari roda'}
                              aria-label={item.removed ? 'Kembalikan siswa ke dalam roda' : 'Hapus siswa dari roda'}
                              className="p-1.5 rounded-md text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] transition-micro cursor-pointer"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mobile Action to Go Back & Spin */}
                <div className="lg:hidden flex-shrink-0 p-3 border-t border-[#DCE2EF] dark:border-[#252D40]">
                  <button
                    type="button"
                    onClick={() => setMobileTab('wheel')}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-micro"
                  >
                    <span>Buka Roda &amp; Putar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Winner Dialog Modal Overlay */}
        {showWinnerDialog && winner && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center p-4 modal-backdrop-tint animate-fade-in"
            onClick={e => {
              if (e.target === e.currentTarget) setShowWinnerDialog(false);
            }}
          >
            <div className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center mx-auto">
                <Award className="w-7 h-7" />
              </div>

              <div>
                <p className="text-xs font-bold text-[#46558F] dark:text-[#9FB0EC]">
                  Siswa Terpilih
                </p>
                <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F1420] dark:text-[#F8FAFC] mt-1">
                  {nameMode === 'nama' ? winner.nama : winner.panggilan}
                </h3>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-1 font-medium tabular-nums">
                  Absen {winner.absen}, {winner.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#DCE2EF] dark:border-[#252D40]">
                <button
                  type="button"
                  onClick={handleRemoveWinner}
                  className="px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-800 dark:text-rose-200 text-xs font-bold transition-micro flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus dari Roda</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWinnerDialog(false)}
                  className="px-3 py-2.5 rounded-xl bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white text-xs font-bold transition-micro cursor-pointer"
                >
                  Simpan &amp; Lanjut
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
