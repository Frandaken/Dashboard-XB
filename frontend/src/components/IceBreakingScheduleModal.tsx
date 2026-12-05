import React, { useState, useEffect } from 'react';
import { X, Search, PartyPopper, Calendar, Clock, CheckCircle2, Sun, Moon, ArrowRight } from 'lucide-react';
import { IceBreakingSchedule, PeriodItem } from '../types';
import { getFirstLessonSession } from '../utils/iceBreakingUtils';

interface IceBreakingScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedules: Record<string, IceBreakingSchedule>;
  pelajaranByDate?: Record<string, PeriodItem[]>;
  todayISO: string;
  onSelectDate?: (iso: string) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const IceBreakingScheduleModal: React.FC<IceBreakingScheduleModalProps> = ({
  isOpen,
  onClose,
  schedules,
  pelajaranByDate = {},
  todayISO,
  onSelectDate,
  darkMode,
  onToggleDarkMode
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'upcoming' | 'assigned'>('all');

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

  // Convert map to sorted array by isoDate
  const scheduleList: IceBreakingSchedule[] = (Object.values(schedules || {}) as IceBreakingSchedule[])
    .filter(item => Boolean(item && item.isoDate))
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate));

  // Filter based on search & filter tabs
  const filteredList = scheduleList.filter(item => {
    const hasOfficers = item.petugas && item.petugas.length > 0;
    if (filterType === 'assigned' && !hasOfficers) return false;
    if (filterType === 'upcoming' && item.isoDate < todayISO) return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    const officersStr = (item.petugas || []).join(' ').toLowerCase();
    const subjectStr = item.pelajaranPertama.toLowerCase();
    const dayStr = item.hari.toLowerCase();
    const dateStr = item.tanggal.toLowerCase();
    return (
      officersStr.includes(query) ||
      subjectStr.includes(query) ||
      dayStr.includes(query) ||
      dateStr.includes(query)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ice-breaking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint transition-colors duration-200 animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#CBD3E4] dark:border-[#39456E] flex items-center justify-center flex-shrink-0">
              <PartyPopper className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="ice-breaking-modal-title"
                className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] leading-tight truncate"
              >
                Jadwal Petugas Ice Breaking
              </h2>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] font-medium truncate">
                SMA Putra Nirmala, Jam Pertama Sosiologi &amp; Geografi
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
              aria-label="Tutup Jadwal Ice Breaking"
              className="w-8 h-8 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] flex items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Search Ribbon */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#ECEFF6] dark:bg-[#1D2333] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between flex-shrink-0">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#3B4459] dark:text-[#C3CCDF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari nama petugas, mata pelajaran, atau tanggal..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#3B4459]/70 dark:placeholder:text-[#C3CCDF]/60 focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
            />
          </div>

          {/* Filter Segment */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-micro cursor-pointer tabular-nums ${
                filterType === 'all'
                  ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                  : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333]'
              }`}
            >
              Semua ({scheduleList.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('upcoming')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-micro cursor-pointer ${
                filterType === 'upcoming'
                  ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                  : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333]'
              }`}
            >
              Mendatang
            </button>
            <button
              type="button"
              onClick={() => setFilterType('assigned')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-micro cursor-pointer ${
                filterType === 'assigned'
                  ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                  : 'text-[#3B4459] dark:text-[#C3CCDF] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333]'
              }`}
            >
              Terjadwal
            </button>
          </div>
        </div>

        {/* Content Sheet (Hairline-Divided Editorial List) */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
          {filteredList.length === 0 ? (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] p-10 text-center space-y-2">
              <Calendar className="w-8 h-8 mx-auto text-[#3B4459] dark:text-[#C3CCDF]" />
              <p className="text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                Tidak ada jadwal yang cocok
              </p>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                Coba ubah kata kunci pencarian atau pilih filter lainnya.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              {filteredList.map(item => {
                const isToday = item.isoDate === todayISO;
                const isPast = item.isoDate < todayISO;
                const hasOfficers = item.petugas && item.petugas.length > 0;
                const session = getFirstLessonSession(item.isoDate, item.pelajaranPertama, pelajaranByDate[item.isoDate]);

                return (
                  <div
                    key={item.isoDate}
                    className={`px-4 py-3.5 transition-micro ${
                      isToday
                        ? 'bg-[#E6F2EC]/70 dark:bg-[#132B21]/75 border-l-4 border-l-[#1E4335] dark:border-l-[#6EE7B7]'
                        : 'hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333]/70'
                    }`}
                  >
                    {/* Row Header: Date + Subject + Time */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#DCE2EF] dark:border-[#252D40]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Calendar className="w-4 h-4 text-[#46558F] dark:text-[#8FA2E6] flex-shrink-0" />
                        <span className="font-bold text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC]">
                          {item.hari}, {item.tanggal}
                        </span>

                        {isToday && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#1E4335] dark:bg-[#6EE7B7] text-white dark:text-[#0E1118]">
                            Hari Ini
                          </span>
                        )}

                        {isPast && !isToday && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#ECEFF6] dark:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Lewat</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] border border-[#CBD3E4] dark:border-[#39456E]">
                          <span>Jam Pertama:</span>
                          <strong className="font-bold">{item.pelajaranPertama}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#DCE2EF] dark:border-[#252D40] tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>{session.timeRange}</span>
                        </span>
                      </div>
                    </div>

                    {/* Row Body: Officers + Jump to Date */}
                    <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] mr-1">
                          Petugas:
                        </span>
                        {hasOfficers ? (
                          item.petugas.map((officer, oIdx) => (
                            <span
                              key={oIdx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/20 dark:border-[#6EE7B7]/30"
                            >
                              <span className="w-4 h-4 rounded-sm bg-[#1E4335] dark:bg-[#6EE7B7] text-white dark:text-[#0E1118] text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {oIdx + 1}
                              </span>
                              <span>{officer}</span>
                            </span>
                          ))
                        ) : (
                          <span className="text-xs italic text-[#3B4459] dark:text-[#C3CCDF]">
                            Belum ditentukan di spreadsheet
                          </span>
                        )}
                      </div>

                      {onSelectDate && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDate(item.isoDate);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#46558F] dark:text-[#9FB0EC] hover:underline self-end sm:self-auto cursor-pointer"
                        >
                          <span>Buka di Kalender</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0 text-xs">
          <span className="text-[#3B4459] dark:text-[#C3CCDF] font-medium">
            Sumber: Google Sheets resmi kelas XB (Otomatis sinkron)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#697AB8] text-white font-semibold transition-micro cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
