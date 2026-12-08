import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#FFFBEB] dark:bg-[#2B1F0B] px-3.5 py-2 text-xs font-semibold text-[#78350F] dark:text-[#FDE68A] shadow-lg border border-[#F59E0B]/50 dark:border-[#D97706]/60 animate-fade-in"
    >
      <WifiOff className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] flex-shrink-0" />
      <span>Sedang luring, menampilkan data tersimpan.</span>
    </div>
  );
};
