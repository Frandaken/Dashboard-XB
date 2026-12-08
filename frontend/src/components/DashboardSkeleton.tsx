import React from 'react';

interface DashboardSkeletonProps {
  scrollableLayout?: boolean;
}

export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({
  scrollableLayout = true
}) => {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat data kelas..."
      className={`grid grid-cols-1 lg:grid-cols-12 gap-3 ${
        scrollableLayout
          ? 'items-start overflow-visible pb-8'
          : 'flex-1 min-h-0 items-stretch overflow-visible lg:overflow-hidden pb-4 lg:pb-0'
      } animate-pulse motion-reduce:animate-none`}
    >
      {/* LEFT: HERO TODAY SCHEDULE SKELETON */}
      <section
        className={`lg:col-span-7 xl:col-span-8 flex flex-col h-auto ${
          scrollableLayout
            ? 'gap-3 w-full overflow-visible'
            : 'lg:h-full min-h-0 gap-2.5 w-full overflow-visible lg:overflow-hidden'
        }`}
      >
        {/* Date Title & Stepper Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="h-8 sm:h-9 w-60 sm:w-80 bg-[#DCE2EF] dark:bg-[#222B40] rounded-lg" />
            <div className="h-7 w-20 bg-[#46558F]/30 dark:bg-[#5969A4]/40 rounded-md" />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
            <div className="w-9 h-9 rounded-lg bg-[#DCE2EF] dark:bg-[#222B40]" />
            <div className="h-9 w-28 rounded-lg bg-[#DCE2EF] dark:bg-[#222B40]" />
            <div className="h-9 w-28 rounded-lg bg-[#DCE2EF] dark:bg-[#222B40]" />
          </div>
        </div>

        {/* Schedule Blocks Skeleton Grid */}
        <div className="flex flex-col gap-3 flex-1 min-h-0">
          {/* TIER 2: UNIFIED DAILY DUTY & BACAAN INJIL LEDGER SKELETON */}
          <div className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl overflow-hidden flex-shrink-0">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#CBD3E4] dark:divide-[#2E374E]">
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="h-5 w-44 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
                  <div className="h-4 w-20 bg-[#ECEFF6] dark:bg-[#1D2333] rounded" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="h-9 w-24 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                  <div className="h-9 w-28 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                  <div className="h-9 w-24 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                </div>
              </div>
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="h-5 w-36 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
                  <div className="h-4 w-20 bg-[#ECEFF6] dark:bg-[#1D2333] rounded" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="h-9 w-22 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                  <div className="h-9 w-26 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                  <div className="h-9 w-24 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                </div>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 border-t border-[#CBD3E4] dark:border-[#2E374E] space-y-3">
              <div className="h-5 w-44 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
              {/* Bacaan Injil Spotlight Bar Skeleton */}
              <div className="h-12 sm:h-14 w-full rounded-xl bg-[#46558F]/25 dark:bg-[#232F5C]" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[1, 2, 3, 4].map(idx => (
                  <div
                    key={idx}
                    className="rounded-lg p-3 bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] flex flex-col justify-between gap-2"
                  >
                    <div className="h-3.5 w-18 bg-[#DCE2EF] dark:bg-[#283148] rounded" />
                    <div className="h-5 w-28 bg-[#CBD3E4] dark:bg-[#323D59] rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* TIER 1: JADWAL PELAJARAN SKELETON */}
          <div
            className={`bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col ${
              scrollableLayout ? '' : 'flex-1 min-h-0 overflow-hidden'
            }`}
          >
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#DCE2EF] dark:border-[#252D40] flex-shrink-0">
              <div className="h-5 w-40 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
              <div className="h-7 w-20 bg-[#ECEFF6] dark:bg-[#1D2333] rounded-lg" />
            </div>

            <div
              className={`grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 pr-1 ${
                scrollableLayout ? '' : 'overflow-hidden flex-1'
              }`}
            >
              {[1, 2, 3, 4, 5, 6].map(idx => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F8FAFD] dark:bg-[#1B2130] flex flex-col justify-between gap-2.5 h-[132px]"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-[#DCE2EF] dark:bg-[#283148]" />
                    <div className="h-4 w-24 bg-[#DCE2EF] dark:bg-[#283148] rounded" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-5 w-4/5 bg-[#CBD3E4] dark:bg-[#323D59] rounded" />
                    <div className="h-3.5 w-1/2 bg-[#DCE2EF] dark:bg-[#283148] rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT: ASIDE SKELETON */}
      <aside
        className={`lg:col-span-5 xl:col-span-4 flex flex-col h-auto w-full gap-3 ${
          scrollableLayout
            ? 'justify-start overflow-visible'
            : 'lg:h-full min-h-0 justify-between overflow-visible lg:overflow-hidden'
        }`}
      >
        {/* Calendar Skeleton */}
        <div className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#DCE2EF] dark:border-[#252D40]">
              <div className="hidden sm:block h-5 w-24 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
              <div className="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end">
                <div className="w-8 h-8 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                <div className="h-5 w-28 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
                <div className="w-8 h-8 rounded-lg bg-[#ECEFF6] dark:bg-[#1D2333]" />
                <div className="h-8 w-18 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] ml-1" />
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map(d => (
                <div key={d} className="h-4 bg-[#ECEFF6] dark:bg-[#1D2333] rounded mx-auto w-7" />
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <div
                  key={i}
                  className="h-8 sm:h-9 rounded-lg bg-[#F4F6FA] dark:bg-[#1C2232]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Unified Musik & Himne Sekolah Skeleton */}
        <div className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col gap-3">
          <div className="pb-2 border-b border-[#DCE2EF] dark:border-[#252D40]">
            <div className="h-5 w-44 bg-[#DCE2EF] dark:bg-[#222B40] rounded" />
          </div>
          <div className="space-y-3 divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
            {[1, 2].map(idx => (
              <div key={idx} className="pt-2 first:pt-0 flex items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 bg-[#ECEFF6] dark:bg-[#1D2333] rounded" />
                  <div className="h-5 w-44 bg-[#DCE2EF] dark:bg-[#283148] rounded" />
                </div>
                <div className="h-8 w-16 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A]" />
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
