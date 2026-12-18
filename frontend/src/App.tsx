import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Copy, Check, Clock } from 'lucide-react';
import { Header } from './components/Header';
import { TaskBanner } from './components/TaskBanner';
import { UpcomingDeadlinesTab } from './components/UpcomingDeadlinesTab';
import { ScheduleBlocks } from './components/ScheduleBlocks';
import { CalendarSection } from './components/CalendarSection';
import { SongScheduleList } from './components/SongScheduleList';
import { MarsSalibSuciCard } from './components/MarsSalibSuciCard';
import { StatusBanner } from './components/StatusBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { NotFoundUI } from './components/NotFoundUI';
import { TopLoadingBar } from './components/TopLoadingBar';

// Code-split modals to minimize main JS bundle
const DayDetailModal = React.lazy(() => import('./components/DayDetailModal').then(m => ({ default: m.DayDetailModal })));
const AllSongsModal = React.lazy(() => import('./components/AllSongsModal').then(m => ({ default: m.AllSongsModal })));
const WheelOfNamesModal = React.lazy(() => import('./components/WheelOfNamesModal').then(m => ({ default: m.WheelOfNamesModal })));
const GroupGeneratorModal = React.lazy(() => import('./components/GroupGeneratorModal').then(m => ({ default: m.GroupGeneratorModal })));
const SeatingChartModal = React.lazy(() => import('./components/SeatingChartModal').then(m => ({ default: m.SeatingChartModal })));
const IceBreakingScheduleModal = React.lazy(() => import('./components/IceBreakingScheduleModal').then(m => ({ default: m.IceBreakingScheduleModal })));
const KasMuridModal = React.lazy(() => import('./components/KasMuridModal').then(m => ({ default: m.KasMuridModal })));
const WeeklyExportModal = React.lazy(() => import('./components/WeeklyExportModal').then(m => ({ default: m.WeeklyExportModal })));
const SiswaListModal = React.lazy(() => import('./components/SiswaListModal').then(m => ({ default: m.SiswaListModal })));
const SettingsModal = React.lazy(() => import('./components/SettingsModal').then(m => ({ default: m.SettingsModal })));
const HamburgerMenuModal = React.lazy(() => import('./components/HamburgerMenuModal').then(m => ({ default: m.HamburgerMenuModal })));
const NotificationModal = React.lazy(() => import('./components/NotificationModal').then(m => ({ default: m.NotificationModal })));
const ReceiptLightboxModal = React.lazy(() => import('./components/ReceiptLightboxModal').then(m => ({ default: m.ReceiptLightboxModal })));
const GlobalSearchModal = React.lazy(() => import('./components/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal })));
const SitatibModal = React.lazy(() => import('./components/SitatibModal').then(m => ({ default: m.SitatibModal })));
import { MobileQuickActions } from './components/MobileQuickActions';
import { EventNoticeBanner } from './components/EventNoticeBanner';
import { SitatibSummaryBanner } from './components/SitatibSummaryBanner';
import { SitatibActivityBanner } from './components/SitatibActivityBanner';
import { WebsiteAgendaBanner } from './components/WebsiteAgendaBanner';
import { LearningStatusBanner } from './components/LearningStatusBanner';
import type { ReceiptLightboxData } from './components/ReceiptLightboxModal';
import { NextLessonToast, NextLessonInfo } from './components/NextLessonToast';
import { usePushNotifications } from './hooks/usePushNotifications';
import { usePullToRefresh } from './hooks/usePullToRefresh';
import { PullToRefreshIndicator } from './components/PullToRefreshIndicator';
import { validateFirestoreConnection } from './firebase';
import { ClassDataStore, SitatibAttachment, SitatibOverviewData, TaskAttachment, WebsiteAgendaItem } from './types';
import { parseCSV, parseDoaRows, parseMbgRows, parsePiketRows, parseIceBreakingRows, parseKasData } from './utils/csvParser';
import { parsePelajaranICS, parseBirthdayICS } from './utils/icalParser';
import { buildSitatibActivitiesByDate, sortSitatibAnnouncementsByNearestDate } from './utils/sitatibUtils';
import { buildWebsiteAgendaByDate, mergeWebsiteAgendaByDate } from './utils/websiteAgendaUtils';
import { DEMO_CSV, MONTH_ID } from './constants/demoData';
import { KAS_DEMO_CSV } from './constants/kasDemoData';
import { getWIBDateParts, parseISODateParts, stepISODate } from './utils/dateUtils';
import { getCurrentWIBTimeHHMM } from './utils/iceBreakingUtils';
import { isTaskTimePassed, getUpcomingDeadlines } from './utils/taskUtils';
import { formatDailySummary, copyTextToClipboard } from './utils/summaryFormatter';
import { triggerHaptic } from './utils/haptics';

export default function App() {
  // 1. Default to light mode (false unless explicitly saved as 'dark' in localStorage)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return false; // Default to light mode as requested
  });

  const [layoutMode, setLayoutMode] = useState<'dashboard' | 'scrollable'>(() => {
    const saved = localStorage.getItem('layout_mode_v2');
    return saved === 'dashboard' ? 'dashboard' : 'scrollable';
  });

  useEffect(() => {
    localStorage.setItem('layout_mode_v2', layoutMode);
  }, [layoutMode]);

  const isScrollableMode = layoutMode === 'scrollable';

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Validate Cloud Firestore connection on initial mount
  useEffect(() => {
    validateFirestoreConnection().catch(() => {});
  }, []);

  const toggleDarkMode = () => {
    triggerHaptic('toggle');
    setDarkMode(prev => !prev);
  };

  // Hamburger modal state (Menu navigasi)
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  // All songs lyrics modal
  const [isAllSongsOpen, setIsAllSongsOpen] = useState<boolean>(false);
  // Ice Breaking schedule modal
  const [isIceBreakingModalOpen, setIsIceBreakingModalOpen] = useState<boolean>(false);
  // Push Notification settings modal
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState<boolean>(false);
  const { isNotificationActive } = usePushNotifications();
  // 5-minute pre-lesson in-app toast popup
  const [nextLessonNotice, setNextLessonNotice] = useState<NextLessonInfo | null>(null);
  // Global search modal state
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // Global keyboard shortcut: Cmd+K / Ctrl+K / '/' to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      } else if (e.key === '/' && !isSearchOpen) {
        const target = e.target as HTMLElement | null;
        const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (!isInput) {
          e.preventDefault();
          setIsSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  const [dataStore, setDataStore] = useState<ClassDataStore>(() => {
    try {
      const doaRows = parseCSV(DEMO_CSV.doa);
      const doaByDate = parseDoaRows(doaRows);
      const mbgRows = parseCSV(DEMO_CSV.mbg);
      const mbgByDate = parseMbgRows(mbgRows);
      const piketRows = parseCSV(DEMO_CSV.piket);
      const piketByDow = parsePiketRows(piketRows);
      const iceBreakingRows = parseCSV(DEMO_CSV.icebreaking);
      const iceBreakingByDate = parseIceBreakingRows(iceBreakingRows);
      const kasData = parseKasData(
        KAS_DEMO_CSV.penunggakan,
        KAS_DEMO_CSV.pengeluaran,
        KAS_DEMO_CSV.pendapatan_lain,
        KAS_DEMO_CSV.rekap
      );

      return {
        doaByDate,
        mbgByDate,
        piketByDow,
        iceBreakingByDate,
        pelajaranByDate: {},
        tasksByDate: {},
        eventNoticesByDate: {},
        sitatibActivitiesByDate: {},
        websiteAgendaByDate: {},
        birthdayByMonthDay: {},
        kasData
      };
    } catch {
      return {
        doaByDate: {},
        mbgByDate: {},
        piketByDow: {},
        iceBreakingByDate: {},
        pelajaranByDate: {},
        tasksByDate: {},
        eventNoticesByDate: {},
        sitatibActivitiesByDate: {},
        websiteAgendaByDate: {},
        birthdayByMonthDay: {}
      };
    }
  });

  // Real-time clock for current time in WIB (updates every 15s to react exactly to period start/end)
  const [currentWIBTime, setCurrentWIBTime] = useState<string>(() => getCurrentWIBTimeHHMM());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentWIBTime(getCurrentWIBTimeHHMM());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const [status, setStatus] = useState<{ type: 'loading' | 'error' | 'success'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);

  // Compute today's date strictly in Western Indonesia Time (WIB / Asia/Jakarta, UTC+7)
  const todayWIB = useMemo(() => {
    return getWIBDateParts();
  }, []);

  const activeNoticeRef = useRef<NextLessonInfo | null>(null);
  const shownPopupsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    activeNoticeRef.current = nextLessonNotice;
  }, [nextLessonNotice]);

  const handleCloseNextLessonNotice = useCallback(() => {
    setNextLessonNotice(null);
  }, []);

  // Pengingat 10, 5, dan 2 menit sebelum acara terjadwal (Pelajaran, Kegiatan SITATIB, Agenda Sekolah)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const parseStartMinutes = (timeText?: string): number | null => {
      if (!timeText) return null;
      const match = timeText.match(/(\d{1,2})[:.](\d{2})/);
      if (!match) return null;
      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
        return null;
      }
      return h * 60 + m;
    };

    const hasShownPopup = (key: string): boolean => {
      if (shownPopupsRef.current.has(key)) return true;
      try {
        return sessionStorage.getItem(key) === 'true';
      } catch {
        return false;
      }
    };

    const markShownPopup = (key: string) => {
      shownPopupsRef.current.add(key);
      try {
        sessionStorage.setItem(key, 'true');
      } catch {
        // Ignore storage quota or restricted iframe errors
      }
    };

    const checkScheduledEventReminders = () => {
      // Jangan menimpa popup yang sedang aktif ditampilkan
      if (activeNoticeRef.current) return;

      // Selalu baca tanggal & waktu WIB terbaru agar tetap akurat meski tab terbuka melewati tengah malam
      const nowParts = getWIBDateParts();
      const [rawH = 0, rawM = 0, rawS = 0] = nowParts.timeStr.split(':').map(Number);
      const nowTotalSec = (rawH % 24) * 3600 + rawM * 60 + rawS;
      const todayIso = nowParts.iso;
      const isFriday = nowParts.dowName.toLowerCase().includes('jumat');

      interface TimedEventCandidate {
        id: string;
        lessonName: string;
        sessionNumber: number | string;
        timeStr: string;
        startSec: number;
        categoryLabel: string;
        subtitle: string;
        location?: string;
      }

      const candidates: TimedEventCandidate[] = [];
      const seenCandidateKeys = new Set<string>();

      const pushCandidate = (cand: TimedEventCandidate) => {
        const dedupKey = `${cand.startSec}_${cand.lessonName.toLowerCase().trim()}`;
        if (seenCandidateKeys.has(dedupKey)) return;
        seenCandidateKeys.add(dedupKey);
        candidates.push(cand);
      };

      // 1. Jadwal Pelajaran hari ini (lewati saat hari libur)
      const todayLearningStatus = dataStore.doaByDate[todayIso]?.learningStatus || 'normal';
      const todaySchedule = todayLearningStatus === 'libur' ? [] : (dataStore.pelajaranByDate[todayIso] || []);
      let academicCounter = 0;
      for (let idx = 0; idx < todaySchedule.length; idx++) {
        const period = todaySchedule[idx];
        if (!period.time || !period.cleanName) continue;

        const isNonAcademicFriday =
          isFriday &&
          (period.cleanName.toLowerCase().includes('literasi') ||
            period.cleanName.toLowerCase().includes('senam'));

        let sessionNumber: number | string = idx + 1;
        if (isFriday) {
          if (isNonAcademicFriday) {
            sessionNumber = 0;
          } else {
            academicCounter += 1;
            sessionNumber = academicCounter;
          }
        }

        const startMin = parseStartMinutes(period.time);
        if (startMin === null) continue;

        pushCandidate({
          id: `pelajaran_${period.cleanName}_${period.time}`,
          lessonName: period.cleanName,
          sessionNumber,
          timeStr: period.time,
          startSec: startMin * 60,
          categoryLabel: sessionNumber === 0 ? 'Pembiasaan Pagi' : 'Pelajaran Berikutnya',
          subtitle: sessionNumber === 0 ? 'Pembiasaan' : `Jam ke-${sessionNumber}`,
          location: period.location
        });
      }

      // 2. Kegiatan Kelas SITATIB hari ini (yang memiliki jam mulai)
      const todaySitatib = dataStore.sitatibActivitiesByDate?.[todayIso] || [];
      for (const act of todaySitatib) {
        const startMin = parseStartMinutes(act.timeLabel);
        if (startMin === null || !act.title) continue;
        pushCandidate({
          id: `sitatib_${act.id || act.title}_${act.timeLabel}`,
          lessonName: act.title,
          sessionNumber: 'Kegiatan',
          timeStr: act.timeLabel || '',
          startSec: startMin * 60,
          categoryLabel: 'Kegiatan SITATIB',
          subtitle: act.organizer || act.className || 'Kegiatan Kelas'
        });
      }

      // 3. Agenda Website Sekolah hari ini (yang memiliki jam mulai)
      const todayWebsiteAgenda = dataStore.websiteAgendaByDate?.[todayIso] || [];
      for (const item of todayWebsiteAgenda) {
        const startMin = parseStartMinutes(item.timeLabel);
        if (startMin === null || !item.title) continue;
        pushCandidate({
          id: `web_${item.id || item.title}_${item.timeLabel}`,
          lessonName: item.title,
          sessionNumber: 'Agenda',
          timeStr: item.timeLabel || '',
          startSec: startMin * 60,
          categoryLabel: 'Agenda Sekolah',
          subtitle: item.category || 'SMA Putra Nirmala'
        });
      }

      if (candidates.length === 0) return;

      // Urutkan dari acara yang paling dekat waktunya
      candidates.sort((a, b) => a.startSec - b.startSec);

      for (const candidate of candidates) {
        const diffSec = candidate.startSec - nowTotalSec;
        if (diffSec <= 0 || diffSec > 10 * 60) continue;

        // Tiga tonggak pengingat: 10 menit (301..600 dtk), 5 menit (121..300 dtk), 2 menit (1..120 dtk)
        let milestone: 10 | 5 | 2;
        if (diffSec <= 2 * 60) {
          milestone = 2;
        } else if (diffSec <= 5 * 60) {
          milestone = 5;
        } else {
          milestone = 10;
        }

        const storageKey = `next_lesson_popup_${todayIso}_${candidate.id}_${milestone}m`;
        if (!hasShownPopup(storageKey)) {
          markShownPopup(storageKey);
          const minutesRemaining = Math.max(1, Math.ceil(diffSec / 60));
          setNextLessonNotice({
            lessonName: candidate.lessonName,
            sessionNumber: candidate.sessionNumber,
            timeStr: candidate.timeStr,
            minutesRemaining,
            milestone,
            categoryLabel: candidate.categoryLabel,
            subtitle: candidate.subtitle,
            location: candidate.location,
            triggerKey: storageKey
          });
          break;
        }
      }
    };

    checkScheduledEventReminders();
    const interval = setInterval(checkScheduledEventReminders, 5000); // periksa setiap 5 detik
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkScheduledEventReminders();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    dataStore.doaByDate,
    dataStore.pelajaranByDate,
    dataStore.sitatibActivitiesByDate,
    dataStore.websiteAgendaByDate
  ]);

  // Compute default active school date:
  // On weekend:
  // - If today is Sunday (dayOfWeek === 0), jump to upcoming Monday (+1 day, e.g. 27 -> 28).
  // - If today is Saturday (dayOfWeek === 6), jump to upcoming Monday (+2 days, e.g. 26 -> 28).
  // On weekdays: default to today.
  const defaultSchoolISO = useMemo(() => {
    if (todayWIB.dayOfWeek === 0) {
      return stepISODate(todayWIB.iso, 1);
    }
    if (todayWIB.dayOfWeek === 6) {
      return stepISODate(todayWIB.iso, 2);
    }
    return todayWIB.iso;
  }, [todayWIB.dayOfWeek, todayWIB.iso]);

  // Active date displayed in the hero section (default to next active school day on weekend)
  const [activeISO, setActiveISO] = useState<string>(() => defaultSchoolISO);
  const [isManualDate, setIsManualDate] = useState<boolean>(false);
  const isManualDateRef = useRef<boolean>(false);
  useEffect(() => {
    isManualDateRef.current = isManualDate;
  }, [isManualDate]);
  const inFlightFetchRef = useRef<Promise<void> | null>(null);

  const [selectedISO, setSelectedISO] = useState<string | null>(null);
  const [heroActiveTab, setHeroActiveTab] = useState<'schedule' | 'deadlines'>('schedule');

  const [swipeOffsetX, setSwipeOffsetX] = useState<number>(0);
  const [isSwipingHorizontally, setIsSwipingHorizontally] = useState<boolean>(false);
  const [swipeHintDirection, setSwipeHintDirection] = useState<'prev' | 'next' | null>(null);
  const [swipeReadyDirection, setSwipeReadyDirection] = useState<'prev' | 'next' | null>(null);

  const swipeStateRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    startTime: number;
    axis: 'horizontal' | 'vertical' | null;
    thresholdHapticFired: boolean;
  } | null>(null);

  const isInsideHorizontalScroller = (target: EventTarget | null, boundary: HTMLElement): boolean => {
    let el = target instanceof HTMLElement ? target : null;
    while (el && el !== boundary) {
      const style = window.getComputedStyle(el);
      const canScrollX =
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        el.scrollWidth > el.clientWidth + 2;
      if (canScrollX) return true;
      el = el.parentElement;
    }
    return false;
  };

  const resetSwipeState = () => {
    swipeStateRef.current = null;
    setIsSwipingHorizontally(false);
    setSwipeOffsetX(0);
    setSwipeHintDirection(null);
    setSwipeReadyDirection(null);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (heroActiveTab !== 'schedule' || e.touches.length !== 1) return;
    const boundary = e.currentTarget;
    if (isInsideHorizontalScroller(e.target, boundary)) return;

    const touch = e.touches[0];
    swipeStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      startTime: Date.now(),
      axis: null,
      thresholdHapticFired: false
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const state = swipeStateRef.current;
    if (!state || heroActiveTab !== 'schedule' || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    state.lastX = touch.clientX;

    if (state.axis === null) {
      const distance = Math.hypot(dx, dy);
      if (distance < 12) return;

      if (Math.abs(dx) > Math.abs(dy) * 1.25) {
        state.axis = 'horizontal';
        setIsSwipingHorizontally(true);
      } else {
        state.axis = 'vertical';
        return;
      }
    }

    if (state.axis !== 'horizontal') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const damped =
      prefersReducedMotion
        ? 0
        : Math.sign(dx) * Math.min(48, Math.pow(Math.abs(dx), 0.82) * 1.35);
    setSwipeOffsetX(damped);

    const hintDir: 'prev' | 'next' | null =
      dx >= 16 ? 'prev' : dx <= -16 ? 'next' : null;
    setSwipeHintDirection(hintDir);

    const readyDir: 'prev' | 'next' | null =
      dx >= 56 ? 'prev' : dx <= -56 ? 'next' : null;

    setSwipeReadyDirection(readyDir);
    if (readyDir && !state.thresholdHapticFired) {
      state.thresholdHapticFired = true;
      triggerHaptic('threshold');
    } else if (!readyDir && state.thresholdHapticFired) {
      state.thresholdHapticFired = false;
    }
  };

  const handleTouchEnd = () => {
    const state = swipeStateRef.current;
    if (!state) return;

    if (state.axis === 'horizontal') {
      const dx = state.lastX - state.startX;
      const elapsed = Math.max(1, Date.now() - state.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const shouldCommit = Math.abs(dx) >= 56 || (Math.abs(dx) >= 32 && velocity >= 0.35);

      if (shouldCommit) {
        if (dx < 0) {
          if (!state.thresholdHapticFired) triggerHaptic('light');
          handleStepDay(1);
        } else if (dx > 0) {
          if (!state.thresholdHapticFired) triggerHaptic('light');
          handleStepDay(-1);
        }
      }
    }

    resetSwipeState();
  };

  const [isRandomPickerOpen, setIsRandomPickerOpen] = useState<boolean>(false);
  const [isGroupGeneratorOpen, setIsGroupGeneratorOpen] = useState<boolean>(false);
  const [isSeatingChartOpen, setIsSeatingChartOpen] = useState<boolean>(false);
  const [isKasModalOpen, setIsKasModalOpen] = useState<boolean>(false);
  const [isWeeklyExportOpen, setIsWeeklyExportOpen] = useState<boolean>(false);
  const [isSiswaModalOpen, setIsSiswaModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isSitatibModalOpen, setIsSitatibModalOpen] = useState<boolean>(false);
  const [sitatibInitialTab, setSitatibInitialTab] = useState<'announcements' | 'rules' | 'activities'>('announcements');
  const [sitatibData, setSitatibData] = useState<SitatibOverviewData | null>(null);
  const [isSitatibLoading, setIsSitatibLoading] = useState<boolean>(false);
  const [previewAttachment, setPreviewAttachment] = useState<ReceiptLightboxData | null>(null);
  const inFlightSitatibRef = useRef<Promise<SitatibOverviewData | null> | null>(null);
  const lastSitatibSyncRef = useRef<number>(0);
  const loadedWebsiteMonthsRef = useRef<Set<string>>(new Set());
  const inFlightWebsiteMonthsRef = useRef<Set<string>>(new Set());

  const fetchWithRetry = useCallback(async (url: string, init?: RequestInit, retries: number = 2, timeoutMs: number = 25000): Promise<Response> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          ...init,
          signal: init?.signal || controller.signal
        });
        clearTimeout(timeoutId);
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
          continue;
        }
        return res;
      } catch (err) {
        clearTimeout(timeoutId);
        lastError = err;
        const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (isOffline || attempt >= retries) {
          throw err;
        }
        await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
    throw lastError;
  }, []);

  const fetchSitatibOverview = useCallback(async (
    forceFresh: boolean = false,
    silent: boolean = false
  ): Promise<SitatibOverviewData | null> => {
    if (inFlightSitatibRef.current && !forceFresh) {
      return inFlightSitatibRef.current;
    }

    const run = (async () => {
      if (!silent) {
        setIsSitatibLoading(true);
      }
      try {
        const qs = forceFresh ? `?fresh=1&t=${Date.now()}` : `?t=${Date.now()}`;
        const res = await fetchWithRetry(
          `/api/sitatib/overview${qs}`,
          {
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache'
            }
          },
          1
        );
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          return null;
        }
        const rawJson = (await res.json()) as SitatibOverviewData;
        const normalizedJson: SitatibOverviewData = {
          ...rawJson,
          announcements: sortSitatibAnnouncementsByNearestDate(rawJson.announcements)
        };
        const sitatibActivitiesByDate = buildSitatibActivitiesByDate(normalizedJson.activities);
        lastSitatibSyncRef.current = Date.now();
        setSitatibData(normalizedJson);
        setDataStore(prev => ({ ...prev, sitatibData: normalizedJson, sitatibActivitiesByDate }));
        return normalizedJson;
      } catch {
        return null;
      } finally {
        if (!silent) {
          setIsSitatibLoading(false);
        }
        inFlightSitatibRef.current = null;
      }
    })();

    inFlightSitatibRef.current = run;
    return run;
  }, [fetchWithRetry]);

  const fetchWebsiteAgenda = useCallback(async (
    month?: string,
    forceFresh: boolean = false
  ): Promise<{ items: WebsiteAgendaItem[]; months: string[] } | null> => {
    try {
      const params = new URLSearchParams();
      if (month) params.set('month', month);
      if (forceFresh) params.set('fresh', '1');
      params.set('t', String(Date.now()));
      const res = await fetchWithRetry(
        `/api/website-agenda?${params.toString()}`,
        {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache'
          }
        },
        1
      );
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('text/html')) {
        return null;
      }
      const json = await res.json();
      if (!json?.ok || !Array.isArray(json.items)) {
        return null;
      }
      const months: string[] = Array.isArray(json.months) ? json.months : (month ? [month] : []);
      months.forEach(m => loadedWebsiteMonthsRef.current.add(m));
      return {
        items: json.items as WebsiteAgendaItem[],
        months
      };
    } catch {
      return null;
    }
  }, [fetchWithRetry]);

  const openSitatibModal = useCallback((tab: 'announcements' | 'rules' | 'activities' = 'announcements') => {
    setSitatibInitialTab(tab);
    setIsSitatibModalOpen(true);
    // Segera sinkronkan pengumuman SITATIB terbaru saat panel dibuka
    void fetchSitatibOverview(true, true);
  }, [fetchSitatibOverview]);

  const handleOpenAttachment = useCallback((attachment: TaskAttachment, subjectTitle?: string) => {
    setPreviewAttachment({
      url: attachment.url,
      title: subjectTitle ? `Lampiran: ${subjectTitle}` : (attachment.filename || 'Lampiran Tugas'),
      subtitle: attachment.filename || 'File Lampiran',
      originalLink: attachment.url
    });
  }, []);

  const handleOpenSitatibAttachment = useCallback((attachment: SitatibAttachment, announcementTitle?: string) => {
    setPreviewAttachment({
      id: attachment.id,
      url: attachment.url,
      kind: attachment.kind,
      title: announcementTitle || attachment.label,
      subtitle: attachment.label,
      originalLink: attachment.kind === 'link' ? (attachment.sourceUrl || attachment.url) : attachment.url
    });
  }, []);

  // 404 Route state & browser pathname listener
  const [is404, setIs404] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      return p !== '' && p !== '/' && p !== '/index.html';
    }
    return false;
  });
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return typeof window !== 'undefined' ? window.location.pathname : '/';
  });

  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      setCurrentPath(path);
      const notFound = path !== '' && path !== '/' && path !== '/index.html';
      setIs404(notFound);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const handleGoHome = () => {
    if (typeof window !== 'undefined' && window.history) {
      window.history.pushState({}, '', '/');
    }
    setIs404(false);
    setCurrentPath('/');
  };

  const [viewYear, setViewYear] = useState<number>(() => todayWIB.year);
  const [viewMonth, setViewMonth] = useState<number>(() => todayWIB.month);

  // Check if a specific date has any academic/school activity
  const hasSchoolData = useCallback((iso: string, store: ClassDataStore) => {
    return !!(
      store.doaByDate[iso] ||
      store.mbgByDate[iso] ||
      store.iceBreakingByDate[iso] ||
      (store.pelajaranByDate[iso] && store.pelajaranByDate[iso].length > 0) ||
      (store.eventNoticesByDate && store.eventNoticesByDate[iso] && store.eventNoticesByDate[iso].length > 0) ||
      (store.sitatibActivitiesByDate && store.sitatibActivitiesByDate[iso] && store.sitatibActivitiesByDate[iso].length > 0) ||
      (store.websiteAgendaByDate && store.websiteAgendaByDate[iso] && store.websiteAgendaByDate[iso].length > 0)
    );
  }, []);

  // Helper to find the most relevant active date in the semester dataset
  const findBestActiveDate = useCallback((targetIso: string, store: ClassDataStore): string => {
    if (hasSchoolData(targetIso, store)) return targetIso;

    const availableDates = new Set<string>();
    Object.keys(store.doaByDate).forEach(d => availableDates.add(d));
    Object.keys(store.mbgByDate).forEach(d => availableDates.add(d));
    Object.keys(store.iceBreakingByDate || {}).forEach(d => availableDates.add(d));
    Object.keys(store.pelajaranByDate).forEach(d => {
      if (store.pelajaranByDate[d]?.length) availableDates.add(d);
    });
    Object.keys(store.eventNoticesByDate || {}).forEach(d => {
      if (store.eventNoticesByDate[d]?.length) availableDates.add(d);
    });
    Object.keys(store.sitatibActivitiesByDate || {}).forEach(d => {
      if (store.sitatibActivitiesByDate?.[d]?.length) availableDates.add(d);
    });
    Object.keys(store.websiteAgendaByDate || {}).forEach(d => {
      if (store.websiteAgendaByDate?.[d]?.length) availableDates.add(d);
    });

    const sortedDates = Array.from(availableDates).sort();
    if (sortedDates.length === 0) return targetIso;

    // Check same MMDD
    const targetMMDD = targetIso.slice(5);
    const matchInSemester = sortedDates.find(d => d.slice(5) === targetMMDD);
    if (matchInSemester && hasSchoolData(matchInSemester, store)) return matchInSemester;

    // Find closest date with school data
    const pastDates = sortedDates.filter(d => d <= targetIso);
    const futureDates = sortedDates.filter(d => d >= targetIso);

    if (pastDates.length > 0 && futureDates.length > 0) {
      const lastPast = pastDates[pastDates.length - 1];
      const firstFuture = futureDates[0];
      // On weekends, always prefer the upcoming future school day (Monday) rather than previous Friday
      const targetDow = parseISODateParts(targetIso).dayOfWeek;
      if (targetDow === 0 || targetDow === 6) {
        return firstFuture;
      }
      const targetTime = new Date(targetIso + 'T12:00:00Z').getTime();
      const pastDiff = Math.abs(targetTime - new Date(lastPast + 'T12:00:00Z').getTime());
      const futureDiff = Math.abs(new Date(firstFuture + 'T12:00:00Z').getTime() - targetTime);
      return futureDiff < pastDiff ? firstFuture : lastPast;
    }

    if (futureDates.length > 0) return futureDates[0];
    return sortedDates[sortedDates.length - 1];
  }, [hasSchoolData]);

  // Fetch real data with fallback (isSilent prevents skeleton flashing during periodic 5-minute background sync)
  const fetchData = useCallback((forceFresh: boolean = false, isSilent: boolean = false): Promise<void> => {
    if (inFlightFetchRef.current) {
      return inFlightFetchRef.current;
    }

    const run = (async () => {
    const syncStartedAt = performance.now();
    const syncTag = `[Dashboard XB Sync @ ${new Date().toLocaleTimeString('id-ID')}]`;
    console.group(`${syncTag} Memulai sinkronisasi data (forceFresh=${forceFresh}, isSilent=${isSilent}, online=${typeof navigator !== 'undefined' ? navigator.onLine : 'unknown'}, origin=${typeof window !== 'undefined' ? window.location.origin : 'unknown'})`);

    const totalSteps = (forceFresh ? 1 : 0) + 13;
    let completedSteps = 0;
    const reportSyncStep = () => {
      completedSteps += 1;
      const nextProgress = Math.min(90, Math.round(10 + (completedSteps / totalSteps) * 80));
      setSyncProgress(prev => (nextProgress > prev ? nextProgress : prev));
    };

    setSyncProgress(8);
    setIsSyncing(true);

    if (!isSilent) {
      setIsLoading(true);
      setStatus({ type: 'loading', message: 'Memperbarui data kelas...' });
    }

    if (forceFresh) {
      try {
        const refreshRes = await fetchWithRetry('/api/refresh', { method: 'POST' }, 1);
        console.debug(`${syncTag} POST /api/refresh -> HTTP ${refreshRes.status}`);
      } catch (e: any) {
        console.warn(`${syncTag} POST /api/refresh gagal:`, e?.message || e);
      } finally {
        reportSyncStep();
      }
    }

    interface EndpointDebugRow {
      endpoint: string;
      status: string;
      http: number | string;
      cache: string;
      ms: number;
      bytes: number;
      source: 'LIVE' | 'FALLBACK' | 'EMPTY';
      error: string;
    }
    const debugRows: EndpointDebugRow[] = [];

    // Probe /api/health untuk diagnosa koneksi Nginx -> Backend & status .env
    const probeHealth = async () => {
      const t0 = performance.now();
      try {
        const res = await fetchWithRetry(`/api/health?t=${Date.now()}`, { cache: 'no-cache' });
        const ms = Math.round(performance.now() - t0);
        const contentType = res.headers.get('content-type') || '';
        const bodyText = await res.text();
        if (!res.ok) {
          console.warn(`${syncTag} [HEALTH] Backend /api/health HTTP ${res.status} (${ms}ms):`, bodyText.slice(0, 300));
          return;
        }
        if (contentType.includes('text/html') || bodyText.trim().startsWith('<!doctype') || bodyText.trim().startsWith('<html')) {
          console.warn(`${syncTag} [HEALTH] /api/health mengembalikan HTML SPA (proxy /api/ ke backend kemungkinan belum tersambung)! Preview:`, bodyText.trim().slice(0, 200));
          return;
        }
        try {
          const json = JSON.parse(bodyText);
          console.info(`${syncTag} [HEALTH] OK (${ms}ms):`, json);
          if (json?.env && (!json.env.pelajaranConfigured || !json.env.birthdayConfigured)) {
            console.warn(`${syncTag} [HEALTH WARNING] Env kalender belum lengkap di server! pelajaranConfigured=${json.env.pelajaranConfigured}, birthdayConfigured=${json.env.birthdayConfigured}.`);
          }
        } catch {
          console.warn(`${syncTag} [HEALTH] Response non-JSON (${ms}ms):`, bodyText.slice(0, 200));
        }
      } catch (err: any) {
        const ms = Math.round(performance.now() - t0);
        console.warn(`${syncTag} [HEALTH] Tidak dapat menghubungi /api/health (${ms}ms):`, err?.message || err);
      }
    };

    const fetchEndpoint = async (path: string, fallbackKey?: keyof typeof DEMO_CSV) => {
      const t0 = performance.now();
      const sep = path.includes('?') ? '&' : '?';
      const url = forceFresh
        ? `${path}${sep}fresh=1&t=${Date.now()}`
        : `${path}${sep}t=${Date.now()}`;
      try {
        const res = await fetchWithRetry(url, {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache'
          }
        });
        const ms = Math.round(performance.now() - t0);
        const contentType = res.headers.get('content-type') || '';
        const xCache = res.headers.get('x-cache') || '-';
        const text = await res.text();
        const trimmed = text.trim();

        if (!res.ok) {
          let serverError = trimmed.slice(0, 300);
          try {
            const parsedErr = JSON.parse(trimmed);
            serverError = JSON.stringify(parsedErr);
          } catch {}
          throw new Error(`HTTP ${res.status} ${res.statusText} | Body: ${serverError}`);
        }

        // If an API endpoint returns HTML (e.g. <!doctype html> from SPA fallback or proxy error), reject it to trigger fallback
        if (path.startsWith('/api/') && (contentType.includes('text/html') || trimmed.startsWith('<!doctype') || trimmed.startsWith('<html') || trimmed.startsWith('<HTML'))) {
          throw new Error(`API ${path} mengembalikan HTML (${contentType}) alih-alih data. Preview: ${trimmed.slice(0, 150)}`);
        }

        if (path.startsWith('/api/calendar/') && !trimmed.includes('BEGIN:VCALENDAR')) {
          throw new Error(`Payload kalender ${path} tidak mengandung BEGIN:VCALENDAR. Preview: ${trimmed.slice(0, 150)}`);
        }

        console.debug(`${syncTag} [OK] ${path} | HTTP ${res.status} | X-Cache=${xCache} | ${contentType} | ${text.length} bytes | ${ms}ms`);
        debugRows.push({
          endpoint: path,
          status: 'OK',
          http: res.status,
          cache: xCache,
          ms,
          bytes: text.length,
          source: 'LIVE',
          error: '-'
        });
        return { text, isFallback: false };
      } catch (err: any) {
        const ms = Math.round(performance.now() - t0);
        const errMsg = err?.message || String(err);
        console.warn(`${syncTag} [FALLBACK] ${path} (${ms}ms) -> ${fallbackKey ? 'DEMO_CSV' : 'EMPTY/KAS_DEMO'}:`, errMsg);
        debugRows.push({
          endpoint: path,
          status: 'FAILED',
          http: errMsg.match(/HTTP\s+(\d+)/)?.[1] || 'ERR',
          cache: '-',
          ms,
          bytes: 0,
          source: fallbackKey ? 'FALLBACK' : 'EMPTY',
          error: errMsg
        });
        return {
          text: fallbackKey ? DEMO_CSV[fallbackKey] : '',
          isFallback: true
        };
      }
    };

    try {
      const curYear = new Date().getFullYear();
      const rangeStart = new Date(curYear - 1, 0, 1);
      const rangeEnd = new Date(curYear + 1, 11, 31);

      if (forceFresh) {
        loadedWebsiteMonthsRef.current.clear();
      }

      const [, sitatibPayload, websiteAgendaPayload, doaRes, mbgRes, piketRes, iceBreakingRes, pelajaranRes, birthdayRes, penunggakanRes, pengeluaranRes, pendapatanLainRes, rekapRes] = await Promise.all([
        probeHealth().finally(reportSyncStep),
        fetchSitatibOverview(true, isSilent).finally(reportSyncStep),
        fetchWebsiteAgenda(undefined, forceFresh).finally(reportSyncStep),
        fetchEndpoint('/api/sheets/doa', 'doa').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/mbg', 'mbg').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/piket', 'piket').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/icebreaking', 'icebreaking').finally(reportSyncStep),
        fetchEndpoint('/api/calendar/pelajaran').finally(reportSyncStep),
        fetchEndpoint('/api/calendar/birthday').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/penunggakan').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/pengeluaran').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/pendapatan_lain').finally(reportSyncStep),
        fetchEndpoint('/api/sheets/rekap').finally(reportSyncStep)
      ]);

      setSyncProgress(prev => Math.max(prev, 95));

      console.table(debugRows);

      const doaRows = parseCSV(doaRes.text);
      const doaByDate = parseDoaRows(doaRows);

      const mbgRows = parseCSV(mbgRes.text);
      const mbgByDate = parseMbgRows(mbgRows);

      const piketRows = parseCSV(piketRes.text);
      const piketByDow = parsePiketRows(piketRows);

      const iceBreakingRows = parseCSV(iceBreakingRes.text);
      const iceBreakingByDate = parseIceBreakingRows(iceBreakingRows);

      // Parse pelajaran iCal (keeping subjects on different schedules strictly separated)
      const { pelajaranByDate, tasksByDate, eventNoticesByDate } = parsePelajaranICS(pelajaranRes.text, rangeStart, rangeEnd);

      // Parse birthday iCal (kalender ulang tahun tunggal gabungan)
      const birthdayByMonthDay = parseBirthdayICS(birthdayRes.text, rangeStart, rangeEnd);

      // Parse Kas Data (falling back to KAS_DEMO_CSV if network failed or empty)
      const kasPenunggakanText = penunggakanRes.text || KAS_DEMO_CSV.penunggakan;
      const kasPengeluaranText = pengeluaranRes.text || KAS_DEMO_CSV.pengeluaran;
      const kasPendapatanLainText = pendapatanLainRes.text || KAS_DEMO_CSV.pendapatan_lain;
      const kasRekapText = rekapRes.text || KAS_DEMO_CSV.rekap;
      const kasData = parseKasData(
        kasPenunggakanText,
        kasPengeluaranText,
        kasPendapatanLainText,
        kasRekapText
      );

      // Parse SITATIB class activities into a dedicated map strictly separate from iCal
      const sitatibActivitiesByDate = buildSitatibActivitiesByDate(sitatibPayload?.activities);

      // Parse SMA Putra Nirmala Website agenda into its own dedicated map
      const websiteAgendaByDate = buildWebsiteAgendaByDate(websiteAgendaPayload?.items);

      const failedCount = debugRows.filter(r => r.status === 'FAILED').length;
      const totalBirthdayNames = Object.values(birthdayByMonthDay).reduce((acc, list) => acc + list.length, 0);
      console.info(`${syncTag} Ringkasan Parsing (${Math.round(performance.now() - syncStartedAt)}ms, failed=${failedCount}/${debugRows.length}):`, {
        pelajaranDates: Object.keys(pelajaranByDate).length,
        tasksDates: Object.keys(tasksByDate).length,
        eventNoticesDates: Object.keys(eventNoticesByDate).length,
        sitatibActivityDates: Object.keys(sitatibActivitiesByDate).length,
        websiteAgendaDates: Object.keys(websiteAgendaByDate).length,
        birthdayMonthDays: Object.keys(birthdayByMonthDay).length,
        birthdayTotalNames: totalBirthdayNames,
        doaDates: Object.keys(doaByDate).length,
        mbgDates: Object.keys(mbgByDate).length,
        piketDays: Object.keys(piketByDow).length,
        iceBreakingDates: Object.keys(iceBreakingByDate).length,
        kasStudents: kasData?.students?.length ?? 0,
        kasPengeluaranRows: kasData?.pengeluaranList?.length ?? 0
      });

      const kasAllFailed =
        penunggakanRes.isFallback &&
        pengeluaranRes.isFallback &&
        pendapatanLainRes.isFallback &&
        rekapRes.isFallback;

      let mergedStore!: ClassDataStore;
      setDataStore(prev => {
        const hasPrevLive =
          Object.keys(prev.doaByDate).length > 0 ||
          Object.keys(prev.pelajaranByDate).length > 0;

        mergedStore = {
          doaByDate: doaRes.isFallback && hasPrevLive && Object.keys(prev.doaByDate).length > 0 ? prev.doaByDate : doaByDate,
          mbgByDate: mbgRes.isFallback && hasPrevLive && Object.keys(prev.mbgByDate).length > 0 ? prev.mbgByDate : mbgByDate,
          piketByDow: piketRes.isFallback && hasPrevLive && Object.keys(prev.piketByDow).length > 0 ? prev.piketByDow : piketByDow,
          iceBreakingByDate: iceBreakingRes.isFallback && hasPrevLive && Object.keys(prev.iceBreakingByDate).length > 0 ? prev.iceBreakingByDate : iceBreakingByDate,
          pelajaranByDate: pelajaranRes.isFallback && hasPrevLive && Object.keys(prev.pelajaranByDate).length > 0 ? prev.pelajaranByDate : pelajaranByDate,
          tasksByDate: pelajaranRes.isFallback && hasPrevLive && Object.keys(prev.tasksByDate).length > 0 ? prev.tasksByDate : tasksByDate,
          eventNoticesByDate: pelajaranRes.isFallback && hasPrevLive && Object.keys(prev.eventNoticesByDate || {}).length > 0 ? prev.eventNoticesByDate : eventNoticesByDate,
          sitatibActivitiesByDate: sitatibPayload ? sitatibActivitiesByDate : (prev.sitatibActivitiesByDate || sitatibActivitiesByDate),
          websiteAgendaByDate: websiteAgendaPayload ? websiteAgendaByDate : (prev.websiteAgendaByDate || websiteAgendaByDate),
          birthdayByMonthDay: birthdayRes.isFallback && hasPrevLive && Object.keys(prev.birthdayByMonthDay).length > 0 ? prev.birthdayByMonthDay : birthdayByMonthDay,
          kasData: kasAllFailed && prev.kasData ? prev.kasData : kasData,
          sitatibData: sitatibPayload ?? prev.sitatibData
        };
        return mergedStore;
      });

      const newStore: ClassDataStore = mergedStore || {
        doaByDate,
        mbgByDate,
        piketByDow,
        iceBreakingByDate,
        pelajaranByDate,
        tasksByDate,
        eventNoticesByDate,
        sitatibActivitiesByDate,
        websiteAgendaByDate,
        birthdayByMonthDay,
        kasData,
        sitatibData: sitatibPayload ?? undefined
      };

      setActiveISO(prev => {
        if (!isManualDateRef.current) {
          if (hasSchoolData(prev, newStore)) {
            return prev;
          }
          if (hasSchoolData(defaultSchoolISO, newStore)) {
            return defaultSchoolISO;
          }
          return findBestActiveDate(defaultSchoolISO, newStore);
        }
        return prev;
      });

      setStatus(null);
      setIsLoading(false);
    } catch (err: any) {
      console.warn(`${syncTag} Fatal error in fetchData:`, err?.message || err);
      if (!isSilent) {
        setStatus({
          type: 'error',
          message: 'Gagal memuat sebagian data. Silakan muat ulang halaman.'
        });
      }
      setIsLoading(false);
    } finally {
      console.groupEnd();
      setSyncProgress(100);
      setIsSyncing(false);
      inFlightFetchRef.current = null;
    }
    })();

    inFlightFetchRef.current = run;
    return run;
  }, [defaultSchoolISO, fetchSitatibOverview, fetchWebsiteAgenda, fetchWithRetry, findBestActiveDate, hasSchoolData]);

  // Lazily fetch Website agenda whenever user navigates calendar to a month outside the initial window
  useEffect(() => {
    const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    if (loadedWebsiteMonthsRef.current.has(monthKey) || inFlightWebsiteMonthsRef.current.has(monthKey)) {
      return;
    }
    inFlightWebsiteMonthsRef.current.add(monthKey);
    void fetchWebsiteAgenda(monthKey, false)
      .then(result => {
        if (result && result.items.length > 0) {
          setDataStore(prev => ({
            ...prev,
            websiteAgendaByDate: mergeWebsiteAgendaByDate(prev.websiteAgendaByDate, result.items)
          }));
        }
      })
      .finally(() => {
        inFlightWebsiteMonthsRef.current.delete(monthKey);
      });
  }, [viewYear, viewMonth, fetchWebsiteAgenda]);

  useEffect(() => {
    // Initial load: use server 60s cache / deduplication to avoid hammering Google Sheets
    fetchData(false, false);

    // Periodic 5-minute background sync: runs silently without screen refresh or skeleton unmounting
    const interval = setInterval(() => {
      fetchData(false, true);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [fetchData]);

  // Automatic real-time SITATIB announcement refresh:
  // 1) Poll every 60s while tab is visible
  // 2) Refresh on tab visibility return, window focus, or network reconnect (15s cooldown)
  useEffect(() => {
    const refreshIfStale = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (Date.now() - lastSitatibSyncRef.current < 15_000) return;
      void fetchSitatibOverview(true, true);
    };

    const sitatibInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void fetchSitatibOverview(true, true);
    }, 60 * 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshIfStale();
      }
    };

    window.addEventListener('focus', refreshIfStale);
    window.addEventListener('online', refreshIfStale);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(sitatibInterval);
      window.removeEventListener('focus', refreshIfStale);
      window.removeEventListener('online', refreshIfStale);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchSitatibOverview]);

  // Disable pull-to-refresh gesture when any modal is open or when in 404 state
  const isAnyModalOpen = Boolean(
    isMenuOpen ||
    isAllSongsOpen ||
    isIceBreakingModalOpen ||
    isNotificationModalOpen ||
    isSearchOpen ||
    isRandomPickerOpen ||
    isGroupGeneratorOpen ||
    isSeatingChartOpen ||
    isKasModalOpen ||
    isWeeklyExportOpen ||
    isSiswaModalOpen ||
    isSettingsModalOpen ||
    isSitatibModalOpen ||
    previewAttachment ||
    selectedISO
  );

  const sitatibBadgeText = useMemo(() => {
    if (!sitatibData) return 'Pasal, Agenda & Info';
    if (!sitatibData.configured) return 'Belum tersambung';
    const annCount = sitatibData.announcements?.length ?? 0;
    const actCount = sitatibData.activities?.length ?? 0;
    const ruleCount = sitatibData.rules?.length ?? 0;
    if (actCount > 0 && annCount > 0) return `${annCount} Info, ${actCount} Kegiatan`;
    if (actCount > 0) return `${actCount} Kegiatan`;
    if (annCount > 0) return `${annCount} Pengumuman`;
    if (ruleCount > 0) return `${ruleCount} Pasal`;
    return 'Terhubung';
  }, [sitatibData]);

  const handlePullRefresh = useCallback(async () => {
    await fetchData(true, true);
  }, [fetchData]);

  const {
    containerRef,
    pullDistance,
    progress,
    isPulling,
    isThresholdReached,
    isRefreshing: isPullRefreshing,
    isSuccess: isPullSuccess,
    triggerRefresh
  } = usePullToRefresh({
    onRefresh: handlePullRefresh,
    disabled: isAnyModalOpen || is404
  });

  // Information for today & the currently displayed active date
  const todayDoa = dataStore.doaByDate[todayWIB.iso];
  const todayLearningStatus = todayDoa?.learningStatus || 'normal';
  const activeInfo = useMemo(() => parseISODateParts(activeISO), [activeISO]);
  const activeDow = activeInfo.dowName;
  const activeMbg = dataStore.mbgByDate[activeISO];
  const activePiket = dataStore.piketByDow[activeDow];
  const activeDoa = dataStore.doaByDate[activeISO];
  const activeIceBreaking = dataStore.iceBreakingByDate[activeISO];
  const activePelajaran = dataStore.pelajaranByDate[activeISO] || [];
  const activeTasks = useMemo(() => {
    const raw = (dataStore.tasksByDate[activeISO] || []).filter(t => t.taskType !== 'agenda');
    return raw.filter(t => !isTaskTimePassed(t, activeISO, todayWIB.iso, currentWIBTime));
  }, [dataStore.tasksByDate, activeISO, todayWIB.iso, currentWIBTime]);
  const activeEventNotices = useMemo(() => {
    return (dataStore.eventNoticesByDate?.[activeISO] || []).filter(n => {
      // 1. jika acara sudah selesai, tidak usah tampilkan
      if (n.endDate && n.endDate < todayWIB.iso) return false;
      return true;
    });
  }, [dataStore.eventNoticesByDate, activeISO, todayWIB.iso]);

  const activeSitatibActivities = useMemo(() => {
    return dataStore.sitatibActivitiesByDate?.[activeISO] || [];
  }, [dataStore.sitatibActivitiesByDate, activeISO]);

  const activeWebsiteAgenda = useMemo(() => {
    return dataStore.websiteAgendaByDate?.[activeISO] || [];
  }, [dataStore.websiteAgendaByDate, activeISO]);

  const activeMonthDayKey = `${String(activeInfo.month + 1).padStart(2, '0')}-${String(activeInfo.day).padStart(2, '0')}`;
  const activeBirthdays = dataStore.birthdayByMonthDay[activeMonthDayKey] || [];

  // Count of future pending assignments (sumatif & PR) across all future dates whose time has not passed
  const upcomingDeadlinesCount = useMemo(() => {
    return getUpcomingDeadlines(dataStore.tasksByDate, todayWIB.iso, currentWIBTime).totalCount;
  }, [dataStore.tasksByDate, todayWIB.iso, currentWIBTime]);

  // Helper check for calendar dots (only show indicator if there are pending active tasks)
  const hasTasksForISO = (iso: string): boolean => {
    return (dataStore.tasksByDate[iso] || []).some(
      t => t.taskType !== 'agenda' && !isTaskTimePassed(t, iso, todayWIB.iso, currentWIBTime)
    );
  };

  const hasEventNoticeForISO = (iso: string): boolean => {
    return Boolean(dataStore.eventNoticesByDate?.[iso]?.length);
  };

  const hasSitatibActivityForISO = (iso: string): boolean => {
    return Boolean(dataStore.sitatibActivitiesByDate?.[iso]?.length);
  };

  const hasWebsiteAgendaForISO = (iso: string): boolean => {
    return Boolean(dataStore.websiteAgendaByDate?.[iso]?.length);
  };

  const hasDataForISO = (iso: string): boolean => {
    const info = parseISODateParts(iso);
    const md = `${String(info.month + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
    return (
      !!dataStore.doaByDate[iso] ||
      !!dataStore.mbgByDate[iso] ||
      !!dataStore.iceBreakingByDate[iso] ||
      !!dataStore.piketByDow[info.dowName] ||
      (dataStore.pelajaranByDate[iso] && dataStore.pelajaranByDate[iso].length > 0) ||
      hasEventNoticeForISO(iso) ||
      hasSitatibActivityForISO(iso) ||
      hasWebsiteAgendaForISO(iso) ||
      hasTasksForISO(iso) ||
      (dataStore.birthdayByMonthDay[md] && dataStore.birthdayByMonthDay[md].length > 0)
    );
  };

  const getBirthdaysForISO = (iso: string): string[] => {
    const info = parseISODateParts(iso);
    const md = `${String(info.month + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
    return dataStore.birthdayByMonthDay[md] || [];
  };

  // Selected date details for modal
  const selectedDetails = useMemo(() => {
    if (!selectedISO) return null;
    const info = parseISODateParts(selectedISO);
    const md = `${String(info.month + 1).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;

    return {
      isoDate: selectedISO,
      dow: info.dowName,
      mbg: dataStore.mbgByDate[selectedISO],
      piket: dataStore.piketByDow[info.dowName],
      doa: dataStore.doaByDate[selectedISO],
      iceBreaking: dataStore.iceBreakingByDate[selectedISO],
      pelajaran: dataStore.pelajaranByDate[selectedISO] || [],
      tasks: (dataStore.tasksByDate[selectedISO] || []).filter(
        t => t.taskType !== 'agenda' && !isTaskTimePassed(t, selectedISO, todayWIB.iso, currentWIBTime)
      ),
      eventNotices: dataStore.eventNoticesByDate?.[selectedISO] || [],
      sitatibActivities: dataStore.sitatibActivitiesByDate?.[selectedISO] || [],
      websiteAgenda: dataStore.websiteAgendaByDate?.[selectedISO] || [],
      birthdays: dataStore.birthdayByMonthDay[md] || []
    };
  }, [selectedISO, dataStore, todayWIB.iso, currentWIBTime]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const [slideDirection, setSlideDirection] = useState<number>(1);
  const shouldReduceMotion = useReducedMotion();

  const handleJumpToToday = () => {
    const curWIB = getWIBDateParts();
    setViewYear(curWIB.year);
    setViewMonth(curWIB.month);
    if (curWIB.iso !== activeISO) {
      setSlideDirection(curWIB.iso >= activeISO ? 1 : -1);
      setActiveISO(curWIB.iso);
      setIsManualDate(true);
    }
    setSelectedISO(null);
  };

  const handleStepDay = (delta: number) => {
    setSlideDirection(delta >= 0 ? 1 : -1);
    setActiveISO(prev => stepISODate(prev, delta));
    setIsManualDate(true);
  };

  const handleSelectDate = (newIso: string) => {
    const parts = parseISODateParts(newIso);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    if (newIso !== activeISO) {
      setSlideDirection(newIso >= activeISO ? 1 : -1);
      setActiveISO(newIso);
      setIsManualDate(true);
    }
  };

  const scheduleSlideVariants = {
    enter: (direction: number) => ({
      x: shouldReduceMotion ? 0 : (direction > 0 ? 36 : -36),
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring', stiffness: 360, damping: 28 },
        opacity: { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
      }
    },
    exit: (direction: number) => ({
      x: shouldReduceMotion ? 0 : (direction > 0 ? -36 : 36),
      opacity: 0,
      transition: {
        x: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
        opacity: { duration: 0.14, ease: 'easeIn' }
      }
    })
  };

  const titleSlideVariants = {
    enter: (direction: number) => ({
      x: shouldReduceMotion ? 0 : (direction > 0 ? 16 : -16),
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring', stiffness: 380, damping: 30 },
        opacity: { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
      }
    },
    exit: (direction: number) => ({
      x: shouldReduceMotion ? 0 : (direction > 0 ? -16 : 16),
      opacity: 0,
      transition: {
        x: { duration: 0.14, ease: [0.16, 1, 0.3, 1] },
        opacity: { duration: 0.12, ease: 'easeIn' }
      }
    })
  };

  // Safe Date object for components expecting a Date instance
  const safeActiveDate = useMemo(() => {
    return new Date(Date.UTC(activeInfo.year, activeInfo.month, activeInfo.day, 12, 0, 0));
  }, [activeInfo.year, activeInfo.month, activeInfo.day]);

  const [dailyCopied, setDailyCopied] = useState<boolean>(false);

  const handleCopyDailySummary = useCallback(async () => {
    const text = formatDailySummary({
      isoDate: activeISO || todayWIB.iso,
      doa: activeDoa,
      pelajaran: activePelajaran,
      tasks: dataStore.tasksByDate[activeISO] || [],
      eventNotices: activeEventNotices,
      sitatibActivities: activeSitatibActivities,
      websiteAgenda: activeWebsiteAgenda,
      piket: activePiket,
      mbg: activeMbg,
      iceBreaking: activeIceBreaking,
      birthdays: activeBirthdays
    });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setDailyCopied(true);
      setTimeout(() => setDailyCopied(false), 2000);
    }
    return ok;
  }, [activeISO, todayWIB.iso, activeDoa, activePelajaran, dataStore.tasksByDate, activeEventNotices, activeSitatibActivities, activeWebsiteAgenda, activePiket, activeMbg, activeIceBreaking, activeBirthdays]);

  if (is404) {
    return (
      <>
        <TopLoadingBar isLoading={isSyncing} progress={syncProgress} />

        {/* Pre-event reminder popup (10, 5, and 2 minutes before scheduled events) */}
        <NextLessonToast
          info={nextLessonNotice}
          onClose={handleCloseNextLessonNotice}
        />

        <NotFoundUI
          onGoHome={handleGoHome}
          onOpenMenu={() => setIsMenuOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPath={currentPath}
        />

        {/* Keep Hamburger Menu & Modals accessible from 404 page */}
        <HamburgerMenuModal
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          onOpenSongLyrics={() => setIsAllSongsOpen(true)}
          onOpenRandomPicker={() => setIsRandomPickerOpen(true)}
          onOpenGroupGenerator={() => setIsGroupGeneratorOpen(true)}
          onOpenSeatingChart={() => setIsSeatingChartOpen(true)}
          onOpenIceBreaking={() => setIsIceBreakingModalOpen(true)}
          onOpenNotifications={() => setIsNotificationModalOpen(true)}
          hasNotificationActive={isNotificationActive}
          onOpenKasMurid={() => setIsKasModalOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onOpenSiswa={() => setIsSiswaModalOpen(true)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenSitatib={() =>
            openSitatibModal(
              sitatibData?.announcements?.length
                ? 'announcements'
                : sitatibData?.rules?.length
                ? 'rules'
                : 'announcements'
            )
          }
          sitatibBadgeText={sitatibBadgeText}
        />

        {isWeeklyExportOpen && (
          <WeeklyExportModal
            isOpen={isWeeklyExportOpen}
            onClose={() => setIsWeeklyExportOpen(false)}
            store={dataStore}
            baseIso={activeISO || todayWIB.iso}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        <WheelOfNamesModal
          isOpen={isRandomPickerOpen}
          onClose={() => setIsRandomPickerOpen(false)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <GroupGeneratorModal
          isOpen={isGroupGeneratorOpen}
          onClose={() => setIsGroupGeneratorOpen(false)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        {isSeatingChartOpen && (
          <React.Suspense fallback={null}>
            <SeatingChartModal
              isOpen={isSeatingChartOpen}
              onClose={() => setIsSeatingChartOpen(false)}
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
            />
          </React.Suspense>
        )}

        <AllSongsModal
          isOpen={isAllSongsOpen}
          onClose={() => setIsAllSongsOpen(false)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <IceBreakingScheduleModal
          isOpen={isIceBreakingModalOpen}
          onClose={() => setIsIceBreakingModalOpen(false)}
          schedules={dataStore.iceBreakingByDate}
          pelajaranByDate={dataStore.pelajaranByDate}
          todayISO={todayWIB.iso}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <KasMuridModal
          isOpen={isKasModalOpen}
          onClose={() => setIsKasModalOpen(false)}
          kasData={dataStore.kasData}
          onRefresh={() => fetchData(true)}
          isRefreshing={isLoading}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <NotificationModal
          isOpen={isNotificationModalOpen}
          onClose={() => setIsNotificationModalOpen(false)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <SiswaListModal
          isOpen={isSiswaModalOpen}
          onClose={() => setIsSiswaModalOpen(false)}
          dataStore={dataStore}
          todayISO={todayWIB.iso}
          onSelectDate={iso => {
            handleGoHome();
            handleSelectDate(iso);
            setSelectedISO(null);
          }}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          onOpenWeeklyExport={() => {
            setIsSettingsModalOpen(false);
            setIsWeeklyExportOpen(true);
          }}
          onOpenNotifications={() => {
            setIsSettingsModalOpen(false);
            setIsNotificationModalOpen(true);
          }}
          onBackToMenu={() => {
            setIsSettingsModalOpen(false);
            setIsMenuOpen(true);
          }}
          hasNotificationActive={isNotificationActive}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          layoutMode={layoutMode}
          onChangeLayoutMode={setLayoutMode}
          onRefreshData={() => fetchData(true)}
          isRefreshing={isLoading}
        />

        <React.Suspense fallback={null}>
          {isSitatibModalOpen && (
            <SitatibModal
              isOpen={isSitatibModalOpen}
              onClose={() => setIsSitatibModalOpen(false)}
              data={sitatibData}
              isLoading={isSitatibLoading}
              onRefresh={() => fetchSitatibOverview(true)}
              initialTab={sitatibInitialTab}
              onOpenAttachment={handleOpenSitatibAttachment}
              disableEscapeClose={Boolean(previewAttachment)}
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
            />
          )}
          {previewAttachment && (
            <ReceiptLightboxModal
              isOpen={!!previewAttachment}
              onClose={() => setPreviewAttachment(null)}
              data={previewAttachment}
              darkMode={darkMode}
            />
          )}
        </React.Suspense>
      </>
    );
  }

  return (
    // 5. Overflow scrolling on mobile enabled (or full page scrollable without fixed containers in User/Scrollable mode)
    <div
      ref={containerRef}
      className={`${
        isScrollableMode
          ? 'min-h-screen h-auto overflow-x-clip overflow-y-visible'
          : 'min-h-screen lg:h-screen lg:max-h-screen overflow-y-auto lg:overflow-hidden'
      } bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] p-2.5 sm:p-3 lg:p-4 flex flex-col font-sans transition-colors duration-200 relative`}
      style={{
        overscrollBehaviorY: isScrollableMode ? 'auto' : 'contain'
      }}
    >
      {/* Subtle Top Data-Sync Loading Bar */}
      <TopLoadingBar isLoading={isSyncing} progress={syncProgress} />

      {/* Mobile Pull-To-Refresh Visual Feedback Indicator */}
      <PullToRefreshIndicator
        pullDistance={pullDistance}
        progress={progress}
        isPulling={isPulling}
        isThresholdReached={isThresholdReached}
        isRefreshing={isPullRefreshing}
        isSuccess={isPullSuccess}
        onManualTrigger={triggerRefresh}
      />

      {/* Pre-event reminder popup (10, 5, and 2 minutes before scheduled events) */}
      <NextLessonToast
        info={nextLessonNotice}
        onClose={handleCloseNextLessonNotice}
      />

      <div
        className={`max-w-[1600px] w-full mx-auto flex flex-col ${
          isScrollableMode ? 'gap-3.5' : 'flex-1 min-h-0 gap-3'
        } transition-transform duration-200 ease-out`}
        style={{
          transform: pullDistance > 0 ? `translateY(${Math.min(pullDistance * 0.45, 42)}px)` : undefined,
          willChange: pullDistance > 0 ? 'transform' : undefined
        }}
      >
        {/* Top Header with Dark Mode Toggle & Hamburger Button */}
        <Header
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onOpenMenu={() => setIsMenuOpen(true)}
          onOpenNotifications={() => setIsNotificationModalOpen(true)}
          hasNotificationActive={isNotificationActive}
          onOpenKasMurid={() => setIsKasModalOpen(true)}
          onOpenRandomPicker={() => setIsRandomPickerOpen(true)}
          onOpenGroupGenerator={() => setIsGroupGeneratorOpen(true)}
          onOpenSeatingChart={() => setIsSeatingChartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
        />

        {/* Status Notification (Only show on error) */}
        {status && status.type === 'error' && (
          <StatusBanner
            type={status.type}
            message={status.message}
            onDismiss={() => setStatus(null)}
          />
        )}

        {/* Main Grid: Skeleton Loader during data loading, or actual Dashboard */}
        {isLoading ? (
          <DashboardSkeleton scrollableLayout={isScrollableMode} />
        ) : (
          <main
            className={`grid grid-cols-1 lg:grid-cols-12 gap-3.5 ${
              isScrollableMode
                ? 'h-auto items-start overflow-visible pb-8'
                : 'flex-1 min-h-0 items-stretch overflow-visible lg:overflow-hidden pb-4 lg:pb-0'
            } animate-fade-in`}
          >
            {/* LEFT: TODAY DASHBOARD (Col Span 7-8) */}
            <section
              id="hero-today-section"
              onTouchStart={heroActiveTab === 'schedule' ? handleTouchStart : undefined}
              onTouchMove={heroActiveTab === 'schedule' ? handleTouchMove : undefined}
              onTouchEnd={heroActiveTab === 'schedule' ? handleTouchEnd : undefined}
              onTouchCancel={heroActiveTab === 'schedule' ? resetSwipeState : undefined}
              className={`lg:col-span-7 xl:col-span-8 flex flex-col h-auto ${
                isScrollableMode
                  ? 'gap-3 w-full overflow-visible touch-pan-y select-none sm:select-auto'
                  : 'lg:h-full min-h-0 gap-2.5 w-full overflow-hidden touch-pan-y select-none sm:select-auto'
              }`}
              style={
                heroActiveTab === 'schedule' && (isSwipingHorizontally || swipeOffsetX !== 0)
                  ? {
                      transform: `translate3d(${swipeOffsetX}px, 0, 0)`,
                      transition: isSwipingHorizontally ? 'none' : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)'
                    }
                  : undefined
              }
            >
              {/* Subtle directional edge hint while actively swiping */}
              {heroActiveTab === 'schedule' && isSwipingHorizontally && swipeHintDirection && typeof document !== 'undefined' &&
                createPortal(
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none fixed top-1/2 -translate-y-1/2 z-40 flex items-center gap-1 px-3 py-1.5 rounded-lg border shadow-md text-xs font-bold transition-colors ${
                      swipeHintDirection === 'prev' ? 'left-3' : 'right-3'
                    } ${
                      swipeReadyDirection
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white border-[#46558F] dark:border-[#8FA2E6]'
                        : 'bg-white/95 dark:bg-[#161B27]/95 text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
                    }`}
                  >
                    {swipeHintDirection === 'prev' ? (
                      <>
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Sebelumnya</span>
                      </>
                    ) : (
                      <>
                        <span>Berikutnya</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </div>,
                  document.body
                )}
              {/* Shortcut Grid: Mobile only (sm:hidden) */}
              <MobileQuickActions
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenKasMurid={() => setIsKasModalOpen(true)}
                onOpenNotifications={() => setIsNotificationModalOpen(true)}
                hasNotificationActive={isNotificationActive}
                onOpenRandomPicker={() => setIsRandomPickerOpen(true)}
                onOpenGroupGenerator={() => setIsGroupGeneratorOpen(true)}
                onOpenSeatingChart={() => setIsSeatingChartOpen(true)}
                onOpenSitatib={() =>
                  openSitatibModal(
                    sitatibData?.announcements?.length
                      ? 'announcements'
                      : sitatibData?.rules?.length
                      ? 'rules'
                      : 'announcements'
                  )
                }
                darkMode={darkMode}
                onToggleDarkMode={toggleDarkMode}
              />

              {/* Today's Learning Status Banner (hidden when normal) */}
              {todayLearningStatus !== 'normal' && (
                <LearningStatusBanner
                  status={todayLearningStatus}
                  label={todayDoa?.learningStatusLabel}
                  dateFormatted={todayWIB.formattedDate}
                  scope="today"
                />
              )}

              {/* Hero Section Tabs: Switch between Daily Schedule and Upcoming Deadlines */}
              <div className="flex items-center justify-between gap-2 p-1 bg-[#ECEFF6] dark:bg-[#161B27] rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0">
                <div className="flex items-center gap-1 w-full sm:w-auto" role="tablist" aria-label="Pilihan Tampilan Agenda">
                  <button
                    type="button"
                    onClick={() => setHeroActiveTab('schedule')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] ${
                      heroActiveTab === 'schedule'
                        ? 'bg-white dark:bg-[#222B4A] text-[#0F1420] dark:text-[#FFFFFF] border border-[#5969A4]/50 dark:border-[#8FA2E6]/50 font-bold'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#FFFFFF] hover:bg-white/60 dark:hover:bg-[#1D2333] border border-transparent'
                    }`}
                    aria-selected={heroActiveTab === 'schedule'}
                    role="tab"
                  >
                    <CalendarIcon className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                    <span>Agenda Harian</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHeroActiveTab('deadlines')}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] ${
                      heroActiveTab === 'deadlines'
                        ? 'bg-white dark:bg-[#2A1F08] text-[#78350F] dark:text-[#FEF3C7] border border-[#B45309]/50 dark:border-[#FBBF24]/50 font-bold'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-[#FFFFFF] hover:bg-white/60 dark:hover:bg-[#1D2333] border border-transparent'
                    }`}
                    aria-selected={heroActiveTab === 'deadlines'}
                    role="tab"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#92400E] dark:text-[#FDE68A]" />
                    <span>Tenggat Mendatang</span>
                    {upcomingDeadlinesCount > 0 ? (
                      <span
                        className={`text-xs font-bold px-1.5 py-0.5 rounded-md leading-none tabular-nums ${
                          heroActiveTab === 'deadlines'
                            ? 'bg-[#FEF3C7] dark:bg-[#3D2C0B] text-[#78350F] dark:text-[#FDE68A]'
                            : 'bg-[#DCE2EF] dark:bg-[#252D40] text-[#0F1420] dark:text-[#F8FAFC]'
                        }`}
                      >
                        {upcomingDeadlinesCount > 3 ? `3/${upcomingDeadlinesCount}` : upcomingDeadlinesCount}
                      </span>
                    ) : heroActiveTab === 'deadlines' ? (
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded-md leading-none tabular-nums bg-[#DCE2EF] dark:bg-[#252D40] text-[#3B4459] dark:text-[#C3CCDF]">
                        0
                      </span>
                    ) : null}
                  </button>
                </div>

                {heroActiveTab === 'deadlines' ? (
                  <span className="hidden sm:inline-block text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold px-2 tabular-nums">
                    {upcomingDeadlinesCount === 0
                      ? 'Tidak ada tenggat mendatang'
                      : upcomingDeadlinesCount > 3
                      ? `3 dari ${upcomingDeadlinesCount} tugas terdekat`
                      : upcomingDeadlinesCount === 1
                      ? '1 tugas terdekat'
                      : `${upcomingDeadlinesCount} tugas terdekat`}
                  </span>
                ) : (
                  <span className="hidden sm:inline-block text-xs text-[#3B4459] dark:text-[#C3CCDF] font-semibold px-2">
                    Jadwal dan agenda kelas
                  </span>
                )}
              </div>

              {heroActiveTab === 'schedule' ? (
                <>
                  {/* Date Title with Navigation */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CBD3E4] dark:border-[#2E374E] flex-shrink-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="relative overflow-hidden inline-flex min-h-[38px] items-center">
                        <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
                          <motion.h2
                            key={activeISO}
                            custom={slideDirection}
                            variants={titleSlideVariants}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            className="font-editorial font-bold text-2xl sm:text-3xl lg:text-[32px] text-[#0F1420] dark:text-[#FFFFFF] tracking-tight leading-tight"
                          >
                            {activeInfo.formattedDate}
                          </motion.h2>
                        </AnimatePresence>
                      </div>
                      {activeISO === todayWIB.iso ? (
                        <span className="px-3 py-1 rounded-md text-xs sm:text-sm font-bold bg-[#46558F] dark:bg-[#5969A4] text-white whitespace-nowrap">
                          Hari Ini
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-1 rounded-md text-xs sm:text-sm font-semibold bg-[#ECEFF6] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E]">
                            {(todayWIB.dayOfWeek === 0 || todayWIB.dayOfWeek === 6) && activeISO === defaultSchoolISO
                              ? `Agenda ${activeInfo.dowName} depan`
                              : 'Sedang ditampilkan'}
                          </span>
                          <button
                            onClick={() => {
                              setSlideDirection(todayWIB.iso >= activeISO ? 1 : -1);
                              setActiveISO(todayWIB.iso);
                              setIsManualDate(true);
                            }}
                            className="px-3 py-1 rounded-md text-xs sm:text-sm font-semibold bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#E8EEFF] border border-[#5969A4]/45 dark:border-[#8FA2E6]/45 hover:bg-[#DCE4F7] dark:hover:bg-[#2B375E] transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                            title={`Lihat Agenda Hari Ini (${todayWIB.dowName}, ${todayWIB.day} ${MONTH_ID[todayWIB.month]})`}
                            aria-label="Kembali ke agenda hari ini"
                          >
                            Lihat Hari Ini
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Prev / Next Day Steppers & Salin Agenda */}
                    <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                      <button
                        onClick={handleCopyDailySummary}
                        aria-label={dailyCopied ? 'Agenda hari ini tersalin ke clipboard' : 'Salin Agenda Harian'}
                        title={dailyCopied ? 'Tersalin ke clipboard!' : 'Salin Agenda Hari Ini ke WhatsApp'}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F] ${
                          dailyCopied
                            ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#1E4335]/40 dark:border-[#6EE7B7]/40'
                            : 'border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] text-[#0F1420] dark:text-[#F8FAFC]'
                        }`}
                      >
                        {dailyCopied ? (
                          <Check className="w-4 h-4 animate-subtle-bounce" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        onClick={() => handleStepDay(-1)}
                        aria-label="Agenda Hari Sebelumnya"
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] text-xs sm:text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                        title="Hari Sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Sebelumnya</span>
                      </button>
                      <button
                        onClick={() => handleStepDay(1)}
                        aria-label="Agenda Hari Berikutnya"
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] hover:bg-[#ECEFF6] dark:hover:bg-[#1D2333] hover:border-[#5969A4] text-xs sm:text-sm font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#46558F]"
                        title="Hari Berikutnya"
                      >
                        <span>Berikutnya</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Dynamic Day Content with horizontal slide transition */}
                  <div className={isScrollableMode ? 'flex flex-col relative overflow-x-clip' : 'flex-1 flex flex-col min-h-0 relative overflow-hidden'}>
                    <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
                      <motion.div
                        key={activeISO}
                        custom={slideDirection}
                        variants={scheduleSlideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        className={isScrollableMode ? 'flex flex-col gap-3 w-full' : 'flex-1 flex flex-col gap-2.5 min-h-0 w-full'}
                      >
                        {/* Smart Notice if displayed date differs from WIB date */}
                        {activeISO !== todayWIB.iso && !isManualDate && (
                          <div className="px-3.5 py-2.5 rounded-xl bg-[#E8EDF9] dark:bg-[#1D2542] border border-[#5969A4]/40 dark:border-[#8FA2E6]/40 text-[#0F1420] dark:text-[#F8FAFC] text-xs sm:text-[13px] flex items-center gap-2 flex-shrink-0">
                            <CalendarIcon className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
                            <span className="font-medium">
                              {todayWIB.dayOfWeek === 0 || todayWIB.dayOfWeek === 6
                                ? `Hari ini libur sekolah (${todayWIB.formattedDate}). Menampilkan agenda hari efektif terdekat: ${activeInfo.formattedDate}.`
                                : `Menampilkan agenda hari efektif terdekat: ${activeInfo.formattedDate}.`}
                            </span>
                          </div>
                        )}

                        {/* Viewed Date Learning Status Notice (when browsing a non-today date with non-normal status) */}
                        {activeISO !== todayWIB.iso && activeDoa?.learningStatus && activeDoa.learningStatus !== 'normal' && (
                          <LearningStatusBanner
                            status={activeDoa.learningStatus}
                            label={activeDoa.learningStatusLabel}
                            dateFormatted={activeInfo.formattedDate}
                            scope="date"
                          />
                        )}

                        {/* 1. SITATIB Pengumuman Banner */}
                        <SitatibSummaryBanner
                          data={sitatibData}
                          onOpenModal={openSitatibModal}
                          onOpenAttachment={handleOpenSitatibAttachment}
                        />

                        {/* 2. SITATIB Class Activity Banner */}
                        {activeSitatibActivities.length > 0 && (
                          <SitatibActivityBanner
                            activities={activeSitatibActivities}
                            todayISO={todayWIB.iso}
                            onOpenSitatibActivities={() => openSitatibModal('activities')}
                          />
                        )}

                        {/* 3. Official SMA Putra Nirmala Website Agenda Banner */}
                        {activeWebsiteAgenda.length > 0 && (
                          <WebsiteAgendaBanner
                            items={activeWebsiteAgenda}
                            todayISO={todayWIB.iso}
                          />
                        )}

                        {/* Event Notice Banner (All-day / Multi-day events from iCal) */}
                        {activeEventNotices.length > 0 && (
                          <EventNoticeBanner
                            notices={activeEventNotices}
                            onOpenAttachment={handleOpenAttachment}
                            todayISO={todayWIB.iso}
                          />
                        )}

                        {/* Penugasan Banner */}
                        {activeTasks.length > 0 && (
                          <TaskBanner
                            tasks={activeTasks}
                            onOpenAttachment={handleOpenAttachment}
                          />
                        )}

                        {/* Schedule Blocks (Tier 2 Ledger + Bacaan Injil Spotlight, Tier 1 Jadwal Pelajaran) */}
                        <ScheduleBlocks
                          mbg={activeMbg}
                          piket={activePiket}
                          doa={activeDoa}
                          pelajaran={activePelajaran}
                          dowName={activeDow}
                          iceBreaking={activeIceBreaking}
                          onOpenAttachment={handleOpenAttachment}
                          isoDate={activeISO}
                          isToday={activeISO === todayWIB.iso}
                          scrollableLayout={isScrollableMode}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                /* Upcoming Deadlines Tab View */
                <div className={isScrollableMode ? 'flex flex-col overflow-visible' : 'flex-1 flex flex-col min-h-0 overflow-y-auto pr-0.5'}>
                  <UpcomingDeadlinesTab
                    tasksByDate={dataStore.tasksByDate}
                    todayISO={todayWIB.iso}
                    currentTimeWIB={currentWIBTime}
                    onSelectDate={iso => {
                      setSelectedISO(iso);
                      handleSelectDate(iso);
                    }}
                    onOpenAttachment={handleOpenAttachment}
                    onSwitchToSchedule={() => setHeroActiveTab('schedule')}
                    darkMode={darkMode}
                  />
                </div>
              )}
            </section>

            {/* RIGHT RAIL: CALENDAR & UNIFIED MUSIK & HIMNE SEKOLAH (Col Span 4-5) */}
            <aside
              className={`lg:col-span-5 xl:col-span-4 flex flex-col h-auto w-full ${
                isScrollableMode
                  ? 'justify-start gap-3.5 overflow-visible'
                  : 'lg:h-full min-h-0 justify-between gap-3 overflow-visible lg:overflow-hidden'
              }`}
            >
              <CalendarSection
                viewYear={viewYear}
                viewMonth={viewMonth}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onToday={handleJumpToToday}
                previewISO={activeISO}
                todayISO={todayWIB.iso}
                selectedISO={selectedISO}
                onSelectDate={iso => {
                  setSelectedISO(iso);
                  handleSelectDate(iso);
                }}
                hasDataFn={hasDataForISO}
                hasTaskFn={hasTasksForISO}
                hasEventNoticeFn={hasEventNoticeForISO}
                hasSitatibActivityFn={hasSitatibActivityForISO}
                hasWebsiteAgendaFn={hasWebsiteAgendaForISO}
                hasBirthdayFn={getBirthdaysForISO}
                birthdaysToday={activeBirthdays}
              />

              {/* Unified Editorial Music & Hymn Sheet */}
              <section
                aria-label="Musik dan Himne Sekolah"
                className="bg-white dark:bg-[#161B27] border border-[#CBD3E4] dark:border-[#2E374E] rounded-xl p-3.5 sm:p-4 flex flex-col transition-colors"
              >
                <div className="pb-2.5 mb-1 border-b border-[#DCE2EF] dark:border-[#252D40]">
                  <h3 className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-[#F8FAFC] tracking-tight">
                    Musik &amp; Himne Sekolah
                  </h3>
                </div>

                <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                  <div className="py-1.5">
                    <SongScheduleList
                      embedded
                      currentDate={safeActiveDate}
                      darkMode={darkMode}
                      onToggleDarkMode={toggleDarkMode}
                      onOpenAllSongs={() => setIsAllSongsOpen(true)}
                    />
                  </div>
                  <div className="pt-1.5">
                    <MarsSalibSuciCard
                      embedded
                      darkMode={darkMode}
                      onToggleDarkMode={toggleDarkMode}
                    />
                  </div>
                </div>
              </section>
            </aside>
          </main>
        )}
      </div>

      {/* Offline Status Toast */}
      <OfflineIndicator />

      {/* Lazy-Loaded Modals wrapped in Suspense for optimal bundle splitting */}
      <React.Suspense fallback={null}>
        {/* Hamburger Navigation Modal (No placeholders) */}
        {isMenuOpen && (
          <HamburgerMenuModal
            isOpen={isMenuOpen}
            onClose={() => setIsMenuOpen(false)}
            onOpenSongLyrics={() => setIsAllSongsOpen(true)}
            onOpenRandomPicker={() => setIsRandomPickerOpen(true)}
            onOpenGroupGenerator={() => setIsGroupGeneratorOpen(true)}
            onOpenSeatingChart={() => setIsSeatingChartOpen(true)}
            onOpenIceBreaking={() => setIsIceBreakingModalOpen(true)}
            onOpenNotifications={() => setIsNotificationModalOpen(true)}
            hasNotificationActive={isNotificationActive}
            onOpenKasMurid={() => setIsKasModalOpen(true)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            onOpenSiswa={() => setIsSiswaModalOpen(true)}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onOpenSitatib={() =>
              openSitatibModal(
                sitatibData?.announcements?.length
                  ? 'announcements'
                  : sitatibData?.rules?.length
                  ? 'rules'
                  : 'announcements'
              )
            }
            sitatibBadgeText={sitatibBadgeText}
          />
        )}
        {/* Random Name Picker (Wheel of Names) Modal */}
        {isRandomPickerOpen && (
          <WheelOfNamesModal
            isOpen={isRandomPickerOpen}
            onClose={() => setIsRandomPickerOpen(false)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Random Group Name Picker (Team Generator) Modal */}
        {isGroupGeneratorOpen && (
          <GroupGeneratorModal
            isOpen={isGroupGeneratorOpen}
            onClose={() => setIsGroupGeneratorOpen(false)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Rolling Tempat Duduk (33 Single Desks) Modal */}
        {isSeatingChartOpen && (
          <SeatingChartModal
            isOpen={isSeatingChartOpen}
            onClose={() => setIsSeatingChartOpen(false)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* All Songs Lyrics Modal */}
        {isAllSongsOpen && (
          <AllSongsModal
            isOpen={isAllSongsOpen}
            onClose={() => setIsAllSongsOpen(false)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Jadwal Petugas Ice Breaking Modal */}
        {isIceBreakingModalOpen && (
          <IceBreakingScheduleModal
            isOpen={isIceBreakingModalOpen}
            onClose={() => setIsIceBreakingModalOpen(false)}
            schedules={dataStore.iceBreakingByDate}
            pelajaranByDate={dataStore.pelajaranByDate}
            todayISO={todayWIB.iso}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            onSelectDate={iso => {
              setSelectedISO(iso);
              setActiveISO(iso);
              setIsManualDate(true);
            }}
          />
        )}

        {/* Buku Kas & Penunggakan Murid Modal */}
        {isKasModalOpen && (
          <KasMuridModal
            isOpen={isKasModalOpen}
            onClose={() => setIsKasModalOpen(false)}
            kasData={dataStore.kasData}
            onRefresh={() => fetchData(true)}
            isRefreshing={isLoading}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Day Detail Modal (When user clicks on a calendar date) */}
        {selectedDetails && (
          <DayDetailModal
            isoDate={selectedDetails.isoDate}
            onClose={() => setSelectedISO(null)}
            doa={selectedDetails.doa}
            mbg={selectedDetails.mbg}
            piket={selectedDetails.piket}
            iceBreaking={selectedDetails.iceBreaking}
            pelajaran={selectedDetails.pelajaran}
            tasks={selectedDetails.tasks}
            eventNotices={selectedDetails.eventNotices}
            sitatibActivities={selectedDetails.sitatibActivities}
            websiteAgenda={selectedDetails.websiteAgenda}
            birthdays={selectedDetails.birthdays}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            onOpenAllSongs={() => setIsAllSongsOpen(true)}
            onOpenAttachment={handleOpenAttachment}
            onOpenSitatibActivities={() => openSitatibModal('activities')}
          />
        )}

        {/* Push Notification Settings Modal */}
        {isNotificationModalOpen && (
          <NotificationModal
            isOpen={isNotificationModalOpen}
            onClose={() => setIsNotificationModalOpen(false)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Weekly & Custom Range Schedule Export Modal */}
        {isWeeklyExportOpen && (
          <WeeklyExportModal
            isOpen={isWeeklyExportOpen}
            onClose={() => setIsWeeklyExportOpen(false)}
            store={dataStore}
            baseIso={activeISO || todayWIB.iso}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Daftar Siswa Kelas XB Modal */}
        {isSiswaModalOpen && (
          <SiswaListModal
            isOpen={isSiswaModalOpen}
            onClose={() => setIsSiswaModalOpen(false)}
            dataStore={dataStore}
            todayISO={todayWIB.iso}
            onSelectDate={iso => {
              handleSelectDate(iso);
              setSelectedISO(null);
            }}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}

        {/* Settings Modal (Pengaturan & Ekspor) */}
        {isSettingsModalOpen && (
          <SettingsModal
            isOpen={isSettingsModalOpen}
            onClose={() => setIsSettingsModalOpen(false)}
            onOpenWeeklyExport={() => {
              setIsSettingsModalOpen(false);
              setIsWeeklyExportOpen(true);
            }}
            onOpenNotifications={() => {
              setIsSettingsModalOpen(false);
              setIsNotificationModalOpen(true);
            }}
            onBackToMenu={() => {
              setIsSettingsModalOpen(false);
              setIsMenuOpen(true);
            }}
            hasNotificationActive={isNotificationActive}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            layoutMode={layoutMode}
            onChangeLayoutMode={setLayoutMode}
            onRefreshData={() => fetchData(true)}
            isRefreshing={isLoading}
          />
        )}

        {/* Lightbox Modal for Task Attachment Previews (Photos, Documents, Drive Files) */}
        {previewAttachment && (
          <ReceiptLightboxModal
            isOpen={!!previewAttachment}
            onClose={() => setPreviewAttachment(null)}
            data={previewAttachment}
            darkMode={darkMode}
          />
        )}

        {/* Global Search Bar Modal (Subjects, Tasks, Event Notices, Students, SITATIB) */}
        {isSearchOpen && (
          <GlobalSearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            dataStore={dataStore}
            onSelectDate={iso => {
              handleSelectDate(iso);
              setSelectedISO(null);
            }}
            onOpenAttachment={handleOpenAttachment}
            onOpenSitatib={openSitatibModal}
            darkMode={darkMode}
            todayISO={todayWIB.iso}
          />
        )}

        {/* SITATIB Pengumuman, Kegiatan Kelas & Tata Tertib Modal */}
        {isSitatibModalOpen && (
          <SitatibModal
            isOpen={isSitatibModalOpen}
            onClose={() => setIsSitatibModalOpen(false)}
            data={sitatibData}
            isLoading={isSitatibLoading}
            onRefresh={() => fetchSitatibOverview(true)}
            initialTab={sitatibInitialTab}
            onSelectDate={iso => {
              handleSelectDate(iso);
              setSelectedISO(iso);
            }}
            onOpenAttachment={handleOpenSitatibAttachment}
            disableEscapeClose={Boolean(previewAttachment)}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        )}
      </React.Suspense>
    </div>
  );
}
