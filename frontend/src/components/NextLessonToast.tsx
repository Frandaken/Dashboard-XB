import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Clock, MapPin, X } from 'lucide-react';

export interface NextLessonInfo {
  lessonName: string;
  sessionNumber: number | string;
  timeStr: string;
  minutesRemaining: number;
  milestone?: 10 | 5 | 2;
  categoryLabel?: string;
  subtitle?: string;
  location?: string;
  triggerKey?: string;
}

interface NextLessonToastProps {
  info: NextLessonInfo | null;
  onClose: () => void;
  autoCloseMs?: number;
}

export const NextLessonToast: React.FC<NextLessonToastProps> = ({
  info,
  onClose,
  autoCloseMs = 8000
}) => {
  const [progress, setProgress] = useState<number>(100);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const activeKey = info ? (info.triggerKey || `${info.lessonName}_${info.timeStr}_${info.milestone ?? info.minutesRemaining}`) : '';

  useEffect(() => {
    if (!info || !activeKey) return;

    setProgress(100);
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remainingPct = Math.max(0, 100 - (elapsed / autoCloseMs) * 100);
      setProgress(remainingPct);
      if (elapsed >= autoCloseMs) {
        clearInterval(interval);
        onCloseRef.current();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [activeKey, autoCloseMs]);

  if (!info) return null;

  const isUrgent = info.milestone === 2 || info.minutesRemaining <= 2;
  const headingLabel =
    info.categoryLabel ||
    (info.sessionNumber === 0 ? 'Pembiasaan Pagi' : 'Pelajaran Berikutnya');

  const metaSubtitle =
    info.subtitle ||
    (typeof info.sessionNumber === 'number' && info.sessionNumber > 0
      ? `Jam ke-${info.sessionNumber}`
      : info.sessionNumber === 0
      ? 'Pembiasaan'
      : String(info.sessionNumber || ''));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[70] w-[94%] max-w-xl sm:max-w-2xl transition-all duration-200 animate-fade-in pointer-events-auto"
    >
      <div
        className={`relative overflow-hidden rounded-2xl border-2 bg-white dark:bg-[#161B27] shadow-2xl text-[#0F1420] dark:text-[#F8FAFC] px-4 py-4 sm:px-6 sm:py-5 flex items-start gap-3.5 sm:gap-4 ${
          isUrgent
            ? 'border-amber-600 dark:border-amber-400'
            : 'border-[#46558F] dark:border-[#8FA2E6]'
        }`}
      >
        {/* Prominent Left Icon Badge */}
        <div
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border flex items-center justify-center flex-shrink-0 mt-0.5 ${
            isUrgent
              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
              : 'bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border-[#CBD3E4] dark:border-[#39456E]'
          }`}
        >
          <BellRing className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>

        {/* Main Content */}
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Category + Countdown Pill */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs sm:text-sm font-bold text-[#3B4459] dark:text-[#C3CCDF]">
              {headingLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs sm:text-sm font-bold tabular-nums ${
                isUrgent
                  ? 'bg-amber-700 dark:bg-amber-500 text-white dark:text-[#0E1118]'
                  : 'bg-[#46558F] dark:bg-[#5969A4] text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Mulai dalam {info.minutesRemaining} menit</span>
            </span>
          </div>

          {/* Large Editorial Event / Lesson Title */}
          <h3 className="font-editorial font-bold text-lg sm:text-2xl text-[#0F1420] dark:text-[#F8FAFC] leading-snug break-words">
            {info.lessonName}
          </h3>

          {/* Schedule Details Row */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap text-xs sm:text-sm font-semibold text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
            {metaSubtitle && (
              <span className="px-2 py-0.5 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC]">
                {metaSubtitle}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
              <span>
                {info.timeStr.toLowerCase().includes('wib')
                  ? info.timeStr
                  : `${info.timeStr} WIB`}
              </span>
            </span>
            {info.location && (
              <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                <MapPin className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0" />
                <span className="truncate">{info.location}</span>
              </span>
            )}
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pengingat acara terjadwal"
          className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white flex items-center justify-center transition-micro cursor-pointer flex-shrink-0"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Bottom Auto-Close Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#ECEFF6] dark:bg-[#1D2333]">
          <div
            className={`h-full transition-all duration-75 ${
              isUrgent
                ? 'bg-amber-600 dark:bg-amber-400'
                : 'bg-[#46558F] dark:bg-[#8FA2E6]'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
