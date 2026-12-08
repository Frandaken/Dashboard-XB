import React from 'react';
import { ArrowDown, RefreshCw, CheckCircle2 } from 'lucide-react';

interface PullToRefreshIndicatorProps {
  pullDistance: number;
  progress: number;
  isPulling: boolean;
  isThresholdReached: boolean;
  isRefreshing: boolean;
  isSuccess: boolean;
  onManualTrigger?: () => void;
}

export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  pullDistance,
  progress,
  isThresholdReached,
  isRefreshing,
  isSuccess,
  onManualTrigger
}) => {
  const isVisible = pullDistance > 0 || isRefreshing || isSuccess;
  if (!isVisible) return null;

  const size = 24;
  const strokeWidth = 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  const translateY = isRefreshing || isSuccess ? 12 : Math.min(pullDistance * 0.75 - 10, 24);
  const opacity = Math.min(1, Math.max(0.2, progress * 1.2));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-2 inset-x-0 z-50 pointer-events-none transition-all duration-150 ease-out motion-reduce:transition-none flex items-center justify-center px-4"
      style={{
        transform: `translateY(${translateY}px)`,
        opacity
      }}
    >
      <div
        onClick={onManualTrigger}
        className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl shadow-md border transition-micro select-none ${
          isSuccess
            ? 'bg-[#E6F2EC] dark:bg-[#132B21] border-[#BBD8C9] dark:border-[#24523E] text-[#1E4335] dark:text-[#6EE7B7]'
            : isThresholdReached
            ? 'bg-[#E8EDF9] dark:bg-[#222B4A] border-[#46558F]/50 dark:border-[#8FA2E6]/50 text-[#1C2754] dark:text-[#E8EEFF]'
            : 'bg-white dark:bg-[#161B27] border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC]'
        }`}
      >
        <div className="relative w-6 h-6 flex items-center justify-center flex-shrink-0">
          {isSuccess ? (
            <CheckCircle2 className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7]" />
          ) : isRefreshing ? (
            <RefreshCw className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] animate-spin" />
          ) : (
            <>
              <svg className="w-6 h-6 -rotate-90 transform" viewBox={`0 0 ${size} ${size}`}>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  className="stroke-[#DCE2EF] dark:stroke-[#2E374E]"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  className="stroke-[#46558F] dark:stroke-[#8FA2E6] transition-all duration-75"
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <ArrowDown
                className={`w-3.5 h-3.5 absolute transition-transform duration-150 ${
                  isThresholdReached
                    ? 'text-[#46558F] dark:text-[#9FB0EC]'
                    : 'text-[#3B4459] dark:text-[#C3CCDF]'
                }`}
                style={{
                  transform: isThresholdReached
                    ? 'rotate(180deg)'
                    : `rotate(${Math.min(180, progress * 180)}deg)`
                }}
              />
            </>
          )}
        </div>

        <div className="text-xs font-semibold whitespace-nowrap">
          {isSuccess
            ? 'Data diperbarui'
            : isRefreshing
            ? 'Memuat data terbaru...'
            : isThresholdReached
            ? 'Lepaskan untuk memuat ulang'
            : 'Tarik untuk menyegarkan'}
        </div>
      </div>
    </div>
  );
};
