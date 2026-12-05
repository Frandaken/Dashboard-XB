import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Calendar,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Scale
} from 'lucide-react';
import {
  KasWeekColumn,
  KasStudentEntry,
  KasPengeluaranItem,
  KasPendapatanLainItem,
  KasRekapSummary
} from '../types';

interface KasTrendChartProps {
  weeks: KasWeekColumn[];
  students: KasStudentEntry[];
  pengeluaranList: KasPengeluaranItem[];
  pendapatanLainList: KasPendapatanLainItem[];
  rekapSummary?: KasRekapSummary;
  darkMode?: boolean;
}

interface MonthlyOption {
  key: string;
  label: string;
  shortLabel: string;
  monthNum: number;
  year: number;
}

const MONTH_CATALOG: MonthlyOption[] = [
  { key: 'Jul 26', label: 'Juli 2026', shortLabel: 'Juli', monthNum: 7, year: 2026 },
  { key: 'Agu 26', label: 'Agustus 2026', shortLabel: 'Agustus', monthNum: 8, year: 2026 },
  { key: 'Sep 26', label: 'September 2026', shortLabel: 'September', monthNum: 9, year: 2026 },
  { key: 'Okt 26', label: 'Oktober 2026', shortLabel: 'Oktober', monthNum: 10, year: 2026 },
  { key: 'Nov 26', label: 'November 2026', shortLabel: 'November', monthNum: 11, year: 2026 },
  { key: 'Des 26', label: 'Desember 2026', shortLabel: 'Desember', monthNum: 12, year: 2026 },
];

function parseFlexibleDate(dateStr: string): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;
  const clean = dateStr.trim();
  const dmy = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmy) {
    return {
      day: parseInt(dmy[1], 10),
      month: parseInt(dmy[2], 10),
      year: parseInt(dmy[3], 10)
    };
  }
  const ymd = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    return {
      year: parseInt(ymd[1], 10),
      month: parseInt(ymd[2], 10),
      day: parseInt(ymd[3], 10)
    };
  }
  return null;
}

function formatRupiah(val: number): string {
  return `Rp ${val.toLocaleString('id-ID')}`;
}

function formatCompactRupiah(val: number): string {
  if (Math.abs(val) >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1)}jt`;
  }
  if (Math.abs(val) >= 1_000) {
    return `${Math.round(val / 1_000)}rb`;
  }
  return val.toString();
}

export const KasTrendChart: React.FC<KasTrendChartProps> = ({
  weeks,
  students,
  pengeluaranList,
  pendapatanLainList,
  rekapSummary,
  darkMode = false
}) => {
  const activeMonthKey = useMemo(() => {
    const elapsedWeeks = weeks.filter(w => w.isElapsed);
    if (elapsedWeeks.length > 0) {
      const lastWeek = elapsedWeeks[elapsedWeeks.length - 1];
      if (lastWeek && lastWeek.monthName) {
        return lastWeek.monthName;
      }
    }
    return 'Nov 26';
  }, [weeks]);

  const [selectedMonth, setSelectedMonth] = useState<string>(activeMonthKey);
  const [viewMode, setViewMode] = useState<'month' | 'semester'>('month');

  useEffect(() => {
    if (activeMonthKey && !selectedMonth) {
      setSelectedMonth(activeMonthKey);
    }
  }, [activeMonthKey, selectedMonth]);

  const currentMonthInfo = useMemo(() => {
    return (
      MONTH_CATALOG.find(m => m.key === selectedMonth) || {
        key: selectedMonth,
        label: selectedMonth,
        shortLabel: selectedMonth,
        monthNum: 11,
        year: 2026
      }
    );
  }, [selectedMonth]);

  const weeklyChartData = useMemo(() => {
    const targetWeeks = weeks.filter(w => w.monthName === selectedMonth);
    if (targetWeeks.length === 0) return [];

    return targetWeeks.map((w, idx) => {
      const iuranMinggu = students.reduce((sum, s) => {
        return sum + (s.payments[w.colIndex] || 0);
      }, 0);

      const wDate = parseFlexibleDate(w.isoDate);
      const weekDay = wDate ? wDate.day : parseInt(w.dateStr, 10) || 0;
      const weekMonth = wDate ? wDate.month : currentMonthInfo.monthNum;
      const weekYear = wDate ? wDate.year : currentMonthInfo.year;

      const prevWeek = targetWeeks[idx - 1];
      const nextWeek = targetWeeks[idx + 1];
      const prevDay = prevWeek ? (parseFlexibleDate(prevWeek.isoDate)?.day ?? 0) : 1;
      const nextDay = nextWeek ? (parseFlexibleDate(nextWeek.isoDate)?.day ?? 31) : 31;

      const minDay = idx === 0 ? 1 : Math.floor((prevDay + weekDay) / 2) + 1;
      const maxDay = idx === targetWeeks.length - 1 ? 31 : Math.floor((weekDay + nextDay) / 2);

      const pendapatanLainMinggu = pendapatanLainList.filter(item => {
        const pDate = parseFlexibleDate(item.tanggal);
        if (!pDate) return false;
        return (
          pDate.year === weekYear &&
          pDate.month === weekMonth &&
          pDate.day >= minDay &&
          pDate.day <= maxDay
        );
      }).reduce((sum, item) => sum + item.jumlah, 0);

      const totalPemasukan = iuranMinggu + pendapatanLainMinggu;

      const totalPengeluaran = pengeluaranList.filter(item => {
        const pDate = parseFlexibleDate(item.tanggal);
        if (!pDate) return false;
        return (
          pDate.year === weekYear &&
          pDate.month === weekMonth &&
          pDate.day >= minDay &&
          pDate.day <= maxDay
        );
      }).reduce((sum, item) => sum + item.hargaTotal, 0);

      return {
        name: `Mgg ${idx + 1}`,
        fullName: `Minggu ${idx + 1} (${w.label})`,
        tanggal: w.label,
        pemasukan: totalPemasukan,
        pengeluaran: totalPengeluaran,
        selisih: totalPemasukan - totalPengeluaran,
        iuran: iuranMinggu,
        pendapatanLain: pendapatanLainMinggu
      };
    });
  }, [weeks, students, selectedMonth, pengeluaranList, pendapatanLainList, currentMonthInfo]);

  const semesterChartData = useMemo(() => {
    return MONTH_CATALOG.map(catalog => {
      const monthWeeks = weeks.filter(w => w.monthName === catalog.key);
      const totalIuran = monthWeeks.reduce((acc, w) => {
        const weekSum = students.reduce((sum, s) => sum + (s.payments[w.colIndex] || 0), 0);
        return acc + weekSum;
      }, 0);

      const totalPendapatanLain = pendapatanLainList.filter(item => {
        const pDate = parseFlexibleDate(item.tanggal);
        return pDate && pDate.month === catalog.monthNum && pDate.year === catalog.year;
      }).reduce((sum, item) => sum + item.jumlah, 0);

      const totalPemasukan = totalIuran + totalPendapatanLain;

      const rekapBulan = rekapSummary?.pengeluaranPerBulan?.find(r =>
        r.bulan.toLowerCase().includes(catalog.shortLabel.toLowerCase())
      );

      let totalPengeluaran = 0;
      if (rekapBulan && rekapBulan.nominal > 0) {
        totalPengeluaran = rekapBulan.nominal;
      } else {
        totalPengeluaran = pengeluaranList.filter(item => {
          const pDate = parseFlexibleDate(item.tanggal);
          return pDate && pDate.month === catalog.monthNum && pDate.year === catalog.year;
        }).reduce((sum, item) => sum + item.hargaTotal, 0);
      }

      return {
        name: catalog.shortLabel,
        fullName: catalog.label,
        pemasukan: totalPemasukan,
        pengeluaran: totalPengeluaran,
        selisih: totalPemasukan - totalPengeluaran
      };
    });
  }, [weeks, students, pendapatanLainList, pengeluaranList, rekapSummary]);

  const activeData = viewMode === 'month' ? weeklyChartData : semesterChartData;

  const monthTotals = useMemo(() => {
    const source = viewMode === 'month' ? weeklyChartData : semesterChartData;
    const pemasukan = source.reduce((acc, d) => acc + d.pemasukan, 0);
    const pengeluaran = source.reduce((acc, d) => acc + d.pengeluaran, 0);
    return { pemasukan, pengeluaran, selisih: pemasukan - pengeluaran };
  }, [viewMode, weeklyChartData, semesterChartData]);

  const isCurrentMonthActive = selectedMonth === activeMonthKey && viewMode === 'month';

  return (
    <div className="bg-white dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] overflow-hidden">
      {/* Header & Control Strip */}
      <div className="px-4 py-3.5 border-b border-[#DCE2EF] dark:border-[#252D40] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-editorial font-bold text-sm sm:text-base text-[#0F1420] dark:text-[#F8FAFC] leading-tight">
              Tren Pemasukan &amp; Pengeluaran Kas
            </h3>
            {isCurrentMonthActive && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border border-[#1E4335]/20 dark:border-[#6EE7B7]/30">
                Bulan Berjalan
              </span>
            )}
          </div>
          <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
            {viewMode === 'month'
              ? `Perbandingan arus kas mingguan periode ${currentMonthInfo.label}`
              : 'Perbandingan arus kas semester ganjil per bulan'}
          </p>
        </div>

        {/* Mode Switcher & Month Selector */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg p-0.5 bg-[#ECEFF6] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] text-xs">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-micro cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                  : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => setViewMode('semester')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-micro cursor-pointer ${
                viewMode === 'semester'
                  ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                  : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
              }`}
            >
              1 Semester
            </button>
          </div>

          {viewMode === 'month' && (
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={e => setSelectedMonth(e.target.value)}
                aria-label="Pilih bulan kas kelas"
                className="appearance-none bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#ECEFF6] dark:hover:bg-[#252D40] border border-[#CBD3E4] dark:border-[#2E374E] rounded-lg py-1.5 pl-2.5 pr-7 text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#8FA2E6]"
              >
                {MONTH_CATALOG.map(cat => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label} {cat.key === activeMonthKey ? '(Berjalan)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#3B4459] dark:text-[#C3CCDF] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      {/* Compact Period Summary Ribbon (Hairline-Divided, Zero Nested Cards) */}
      <div className="grid grid-cols-3 divide-x divide-[#DCE2EF] dark:divide-[#252D40] bg-[#F4F6FA] dark:bg-[#0E1118]/70 border-b border-[#DCE2EF] dark:border-[#252D40]">
        <div className="px-3 sm:px-4 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#1E4335] dark:text-[#6EE7B7]" />
            <span>Pemasukan</span>
          </div>
          <div className="font-bold text-xs sm:text-base text-[#1E4335] dark:text-[#6EE7B7] mt-0.5 tabular-nums">
            {formatRupiah(monthTotals.pemasukan)}
          </div>
        </div>

        <div className="px-3 sm:px-4 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
            <span>Pengeluaran</span>
          </div>
          <div className="font-bold text-xs sm:text-base text-rose-700 dark:text-rose-400 mt-0.5 tabular-nums">
            {formatRupiah(monthTotals.pengeluaran)}
          </div>
        </div>

        <div className="px-3 sm:px-4 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#3B4459] dark:text-[#C3CCDF]">
            <Scale className="w-3.5 h-3.5 text-[#46558F] dark:text-[#8FA2E6]" />
            <span>Surplus</span>
          </div>
          <div
            className={`font-bold text-xs sm:text-base mt-0.5 tabular-nums ${
              monthTotals.selisih >= 0
                ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {monthTotals.selisih >= 0
              ? `+${formatRupiah(monthTotals.selisih)}`
              : `-${formatRupiah(Math.abs(monthTotals.selisih))}`}
          </div>
        </div>
      </div>

      {/* Main Recharts Bar Chart Viewport */}
      <div className="p-3.5 sm:p-4">
        <div className="w-full h-56 sm:h-64">
          {activeData.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#3B4459] dark:text-[#C3CCDF] text-xs gap-1.5 border border-dashed border-[#CBD3E4] dark:border-[#2E374E] rounded-xl">
              <Calendar className="w-5 h-5 opacity-70" />
              <span>Belum ada data jadwal kas untuk periode ini</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? '#252D40' : '#DCE2EF'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fontWeight: 600, fill: darkMode ? '#C3CCDF' : '#3B4459' }}
                  axisLine={{ stroke: darkMode ? '#2E374E' : '#CBD3E4' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fontWeight: 500, fill: darkMode ? '#C3CCDF' : '#3B4459' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatCompactRupiah}
                />
                <Tooltip
                  cursor={{ fill: darkMode ? 'rgba(143, 162, 230, 0.08)' : 'rgba(70, 85, 143, 0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3 shadow-xl text-xs min-w-[185px]">
                        <div className="font-editorial font-bold text-[#0F1420] dark:text-[#F8FAFC] border-b border-[#DCE2EF] dark:border-[#252D40] pb-1.5 mb-2">
                          {data.fullName || data.name}
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-[#1E4335] dark:text-[#6EE7B7]">
                            <span className="flex items-center gap-1.5 font-medium">
                              <span className="w-2 h-2 rounded-xs bg-[#1E4335] dark:bg-[#34D399]" />
                              Pemasukan
                            </span>
                            <span className="font-bold tabular-nums">
                              {formatRupiah(data.pemasukan)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 text-rose-700 dark:text-rose-300">
                            <span className="flex items-center gap-1.5 font-medium">
                              <span className="w-2 h-2 rounded-xs bg-[#BE123C] dark:bg-[#FB7185]" />
                              Pengeluaran
                            </span>
                            <span className="font-bold tabular-nums">
                              {formatRupiah(data.pengeluaran)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#DCE2EF] dark:border-[#252D40] font-bold text-[#0F1420] dark:text-[#F8FAFC]">
                            <span>Surplus</span>
                            <span
                              className={`tabular-nums ${
                                data.selisih >= 0
                                  ? 'text-[#1E4335] dark:text-[#6EE7B7]'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {data.selisih >= 0
                                ? `+${formatRupiah(data.selisih)}`
                                : `-${formatRupiah(Math.abs(data.selisih))}`}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  iconType="square"
                  iconSize={8}
                  formatter={value => (
                    <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] mr-3">
                      {value}
                    </span>
                  )}
                />
                <Bar
                  dataKey="pemasukan"
                  name="Pemasukan (Iuran & Donasi)"
                  fill={darkMode ? '#34D399' : '#1E4335'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="pengeluaran"
                  name="Pengeluaran Kas"
                  fill={darkMode ? '#FB7185' : '#BE123C'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
