import React from 'react';
import { CalendarOff, Laptop, CalendarRange, BellOff } from 'lucide-react';
import { LearningStatus } from '../types';

interface LearningStatusBannerProps {
  status?: LearningStatus;
  label?: string;
  dateFormatted?: string;
  scope?: 'today' | 'date';
}

interface StatusThemeConfig {
  title: string;
  description: string;
  kicker: string;
  bg: string;
  border: string;
  iconBox: string;
  kickerText: string;
  pauseBadgeText: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function getStatusConfig(status: Exclude<LearningStatus, 'normal'>, label?: string, scope: 'today' | 'date' = 'today'): StatusThemeConfig {
  const cleanLabel = (label || '').trim();
  const isToday = scope === 'today';

  if (status === 'libur') {
    return {
      title: cleanLabel && cleanLabel.toLowerCase() !== 'libur' ? cleanLabel : 'Hari Libur',
      description: isToday
        ? 'Tidak ada kegiatan belajar mengajar hari ini. Push notifikasi rutin dihentikan sementara.'
        : 'Tidak ada kegiatan belajar mengajar pada tanggal ini. Push notifikasi rutin dihentikan sementara.',
      kicker: isToday ? 'Status hari ini' : 'Status pembelajaran',
      bg: 'bg-[#FFF9E6] dark:bg-[#241B09]',
      border: 'border-[#B45309]/40 dark:border-[#FBBF24]/40',
      iconBox: 'bg-[#92400E] text-white dark:bg-[#B45309] dark:text-white',
      kickerText: 'text-[#92400E] dark:text-[#FDE68A]',
      pauseBadgeText: 'text-[#78350F] dark:text-[#FDE68A]',
      Icon: CalendarOff
    };
  }

  if (status === 'pjj') {
    const title = !cleanLabel || cleanLabel.toUpperCase() === 'PJJ'
      ? 'Pembelajaran Jarak Jauh (PJJ)'
      : cleanLabel;
    return {
      title,
      description: isToday
        ? 'Pembelajaran hari ini dilaksanakan secara daring. Push notifikasi rutin dihentikan sementara.'
        : 'Pembelajaran pada tanggal ini dilaksanakan secara daring. Push notifikasi rutin dihentikan sementara.',
      kicker: isToday ? 'Status hari ini' : 'Status pembelajaran',
      bg: 'bg-[#E8EDF9] dark:bg-[#1D2542]',
      border: 'border-[#5969A4]/45 dark:border-[#8FA2E6]/45',
      iconBox: 'bg-[#46558F] text-white dark:bg-[#5969A4] dark:text-white',
      kickerText: 'text-[#1C2754] dark:text-[#C9D6FF]',
      pauseBadgeText: 'text-[#1C2754] dark:text-[#C9D6FF]',
      Icon: Laptop
    };
  }

  return {
    title: cleanLabel || 'Kegiatan non-KBM',
    description: isToday
      ? 'Kelas mengikuti agenda non-KBM sesuai jadwal sekolah hari ini. Push notifikasi rutin dihentikan sementara.'
      : 'Kelas mengikuti agenda non-KBM sesuai jadwal sekolah pada tanggal ini. Push notifikasi rutin dihentikan sementara.',
    kicker: isToday ? 'Status hari ini' : 'Status pembelajaran',
    bg: 'bg-[#EEF6F2] dark:bg-[#11241B]',
    border: 'border-[#1E4335]/40 dark:border-[#6EE7B7]/40',
    iconBox: 'bg-[#1E4335] text-white dark:bg-[#1B4A37] dark:text-[#A7F3D0]',
    kickerText: 'text-[#1E4335] dark:text-[#6EE7B7]',
    pauseBadgeText: 'text-[#1E4335] dark:text-[#A7F3D0]',
    Icon: CalendarRange
  };
}

export const LearningStatusBanner: React.FC<LearningStatusBannerProps> = ({
  status,
  label,
  dateFormatted,
  scope = 'today'
}) => {
  if (!status || status === 'normal') return null;

  const resolvedScope: 'today' | 'date' = scope === 'date' ? 'date' : 'today';
  const config = getStatusConfig(status, label, resolvedScope);
  const { Icon } = config;

  return (
    <section
      aria-label={`${config.kicker}: ${config.title}`}
      className={`w-full rounded-xl border p-3.5 transition-colors flex-shrink-0 animate-fade-in ${config.bg} ${config.border}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${config.iconBox}`}
        >
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-x-3 gap-y-0.5 flex-wrap text-xs font-semibold">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={config.kickerText}>{config.kicker}</span>
              {dateFormatted && (
                <>
                  <span aria-hidden="true" className="text-[#4A556E] dark:text-[#A5B1CA]">·</span>
                  <span className="text-[#3B4459] dark:text-[#C3CCDF] tabular-nums">
                    {dateFormatted}
                  </span>
                </>
              )}
            </div>

            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${config.pauseBadgeText}`}>
              <BellOff className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Notifikasi dijeda</span>
            </span>
          </div>

          <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#FFFFFF] tracking-tight leading-snug mt-0.5">
            {config.title}
          </h3>

          <p className="mt-1 text-xs sm:text-[13px] font-medium text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
            {config.description}
          </p>
        </div>
      </div>
    </section>
  );
};
