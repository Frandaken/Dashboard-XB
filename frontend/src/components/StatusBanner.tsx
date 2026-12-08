import React from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

interface StatusBannerProps {
  type: 'loading' | 'error' | 'success';
  message: string;
  onDismiss?: () => void;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({
  type,
  message,
  onDismiss
}) => {
  const styles = {
    error: {
      bg: 'bg-[#FFF1F2] dark:bg-[#2A1219] border-[#FECDD3] dark:border-[#6B1D30] text-[#9F1239] dark:text-[#FDA4AF]',
      close: 'hover:bg-[#FFE4E6] dark:hover:bg-[#3F1A24] text-[#9F1239] dark:text-[#FDA4AF]',
      icon: <AlertTriangle className="w-4 h-4 flex-shrink-0" />
    },
    success: {
      bg: 'bg-[#E6F2EC] dark:bg-[#132B21] border-[#BBD8C9] dark:border-[#24523E] text-[#1E4335] dark:text-[#6EE7B7]',
      close: 'hover:bg-[#D5E9DF] dark:hover:bg-[#1A392C] text-[#1E4335] dark:text-[#6EE7B7]',
      icon: <CheckCircle className="w-4 h-4 flex-shrink-0" />
    },
    loading: {
      bg: 'bg-[#E8EDF9] dark:bg-[#222B4A] border-[#C3CEE9] dark:border-[#39487A] text-[#1C2754] dark:text-[#E8EEFF]',
      close: 'hover:bg-[#DCE4F7] dark:hover:bg-[#2A365C] text-[#1C2754] dark:text-[#E8EEFF]',
      icon: <Info className="w-4 h-4 flex-shrink-0" />
    }
  }[type];

  return (
    <div
      role="alert"
      className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-medium ${styles.bg}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {styles.icon}
        <span className="truncate">{message}</span>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className={`p-1 rounded-md transition-micro cursor-pointer flex-shrink-0 ${styles.close}`}
          aria-label="Tutup pemberitahuan"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
