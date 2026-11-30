import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  BookOpen,
  AlertTriangle,
  AlertCircle,
  Megaphone,
  Calendar,
  Clock,
  FileImage,
  ArrowRight,
  ArrowLeft,
  CornerDownLeft,
  Filter,
  Users,
  Copy,
  Check,
  CheckCircle2,
  Scale
} from 'lucide-react';
import { ClassDataStore, TaskAttachment, TaskItem } from '../types';
import { STUDENTS_DATA, PIKET_SCHEDULE_MAP } from '../constants/studentsData';
import { parseISODateParts, getWIBDateParts } from '../utils/dateUtils';
import { copyTextToClipboard } from '../utils/summaryFormatter';
import { isTaskTimePassed } from '../utils/taskUtils';
import { getCurrentWIBTimeHHMM } from '../utils/iceBreakingUtils';
import { FormattedText } from './FormattedText';
import {
  StudentProfileView,
  StudentSummaryData,
  buildStudentSummary
} from './StudentProfileView';

export type { StudentSummaryData };

export type SearchCategory = 'all' | 'student' | 'subject' | 'task' | 'event' | 'sitatib';

export interface SubjectScheduleSlot {
  dayName: string;
  dowIndex: number;
  timeStr: string;
  jpCount: number;
  formattedLine: string;
  location?: string;
}

export interface SubjectDetailData {
  name: string;
  totalJp: number;
  slots: SubjectScheduleSlot[];
  upcomingTasks: Array<{
    isoDate: string;
    formattedDate: string;
    task: TaskItem;
  }>;
}

export interface SearchResultItem {
  id: string;
  category: 'student' | 'subject' | 'task' | 'event' | 'sitatib';
  title: string;
  subject?: string;
  subtitle?: string;
  badgeText: string;
  badgeColor: 'blue' | 'amber' | 'rose' | 'emerald' | 'purple';
  isoDate: string;
  formattedDate: string;
  details?: string;
  hasAttachment?: boolean;
  attachment?: TaskAttachment;
  time?: string;
  score?: number;
  subjectData?: SubjectDetailData;
  studentData?: StudentSummaryData;
  sitatibTab?: 'announcements' | 'rules' | 'activities';
  isSitatibActivity?: boolean;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataStore: ClassDataStore;
  onSelectDate: (isoDate: string) => void;
  onOpenAttachment?: (attachment: TaskAttachment, subjectTitle?: string) => void;
  onOpenSitatib?: (tab: 'announcements' | 'rules' | 'activities') => void;
  darkMode?: boolean;
  todayISO?: string;
}

function computeJpCount(timeStr: string, rawSummary?: string): number {
  if (rawSummary) {
    const match = rawSummary.match(/JP\s*(\d+)(?:\s*-\s*(\d+))?/i);
    if (match) {
      const s = parseInt(match[1], 10);
      const e = match[2] ? parseInt(match[2], 10) : s;
      return Math.max(1, e - s + 1);
    }
  }
  const clean = timeStr.replace(/:/g, '.');
  const parts = clean.split(/\s*-\s*/);
  if (parts.length === 2) {
    const [h1, m1] = parts[0].split('.').map(Number);
    const [h2, m2] = parts[1].split('.').map(Number);
    if (!isNaN(h1) && !isNaN(h2)) {
      const diff = h2 * 60 + (m2 || 0) - (h1 * 60 + (m1 || 0));
      if (diff > 0) {
        return Math.max(1, Math.round(diff / 45));
      }
    }
  }
  return 1;
}

function normalizeTimeSlot(timeStr: string): string {
  return timeStr.replace(/:/g, '.').replace(/\s*-\s*/g, '-').trim();
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  dataStore,
  onSelectDate,
  onOpenAttachment,
  onOpenSitatib,
  darkMode: _darkMode,
  todayISO
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [selectedSubject, setSelectedSubject] = useState<SubjectDetailData | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentSummaryData | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  const activeTodayISO = todayISO || getWIBDateParts().iso;

  useEffect(() => {
    if (isOpen) {
      if (!selectedSubject && !selectedStudent) {
        const timer = setTimeout(() => {
          inputRef.current?.focus();
        }, 50);
        return () => clearTimeout(timer);
      }
    } else {
      setQuery('');
      setCategory('all');
      setSelectedIndex(0);
      setSelectedSubject(null);
      setSelectedStudent(null);
      setCopiedNotification(null);
    }
  }, [isOpen, selectedSubject, selectedStudent]);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const list: SearchResultItem[] = [];

    // 1. Index Students via shared buildStudentSummary
    STUDENTS_DATA.forEach(student => {
      const studentSummary = buildStudentSummary(student, dataStore, activeTodayISO);
      const piketDay = PIKET_SCHEDULE_MAP[student.absen] || 'Belum Dijadwalkan';
      const kasStudent = studentSummary.kas;

      const kasStatusText = kasStudent
        ? kasStudent.status === 'lunas'
          ? 'Kas lunas'
          : kasStudent.status === 'lebih'
          ? `Kas lebih Rp ${kasStudent.lebihBayar.toLocaleString('id-ID')}`
          : `Kas nunggak Rp ${kasStudent.tunggakan.toLocaleString('id-ID')}`
        : 'Kas belum terdata';

      const detailParts = [kasStatusText, `Piket ${piketDay}`];
      if (studentSummary.birthday) {
        detailParts.push(`Ulang tahun ${studentSummary.birthday}`);
      }

      list.push({
        id: `student_${student.absen}`,
        category: 'student',
        title: student.nama,
        subtitle: `Panggilan ${student.panggilan} (${student.gender === 'L' ? 'Laki-laki' : 'Perempuan'})`,
        badgeText: `Absen ${student.absen}`,
        badgeColor: 'purple',
        isoDate: activeTodayISO,
        formattedDate: `Piket ${piketDay}`,
        details: detailParts.join(', '),
        studentData: studentSummary
      });
    });

    // 2. Index Subjects (Mata Pelajaran)
    if (dataStore.pelajaranByDate) {
      const subjectMap = new Map<
        string,
        {
          cleanName: string;
          slotsMap: Map<string, SubjectScheduleSlot>;
        }
      >();

      Object.keys(dataStore.pelajaranByDate).forEach(iso => {
        const periods = dataStore.pelajaranByDate[iso] || [];
        const dateInfo = parseISODateParts(iso);
        if (dateInfo.dayOfWeek < 1 || dateInfo.dayOfWeek > 5) return;

        const dayName = dateInfo.dowName;
        const dowIndex = dateInfo.dayOfWeek;

        periods.forEach(p => {
          const name = p.cleanName?.trim();
          if (!name || name === 'Pelajaran' || name.toLowerCase().includes('kegiatan')) return;

          if (!subjectMap.has(name)) {
            subjectMap.set(name, {
              cleanName: name,
              slotsMap: new Map()
            });
          }

          const subjObj = subjectMap.get(name)!;
          const cleanTime = normalizeTimeSlot(p.time);
          const slotKey = `${dayName}_${cleanTime}`;

          if (!subjObj.slotsMap.has(slotKey)) {
            const jpCount = computeJpCount(p.time, p.rawSummary);
            subjObj.slotsMap.set(slotKey, {
              dayName,
              dowIndex,
              timeStr: cleanTime,
              jpCount,
              formattedLine: `${dayName} (${cleanTime}, ${jpCount} JP)`,
              location: p.location
            });
          }
        });
      });

      subjectMap.forEach((subjObj, subjectName) => {
        const slots = Array.from(subjObj.slotsMap.values()).sort((a, b) => {
          if (a.dowIndex !== b.dowIndex) return a.dowIndex - b.dowIndex;
          return a.timeStr.localeCompare(b.timeStr);
        });

        const totalJp = slots.reduce((acc, s) => acc + s.jpCount, 0);

        const upcomingTasks: SubjectDetailData['upcomingTasks'] = [];
        if (dataStore.tasksByDate) {
          const currentWIB = getCurrentWIBTimeHHMM();
          Object.keys(dataStore.tasksByDate)
            .sort()
            .forEach(iso => {
              if (iso < activeTodayISO) return;
              const tasks = dataStore.tasksByDate[iso] || [];
              tasks.forEach(t => {
                if (t.subject.toLowerCase().trim() === subjectName.toLowerCase().trim()) {
                  if (isTaskTimePassed(t, iso, activeTodayISO, currentWIB)) return;
                  const dateInfo = parseISODateParts(iso);
                  upcomingTasks.push({
                    isoDate: iso,
                    formattedDate: dateInfo.formattedDate,
                    task: t
                  });
                }
              });
            });
        }

        const subjectDetail: SubjectDetailData = {
          name: subjectName,
          totalJp,
          slots,
          upcomingTasks
        };

        const daysSummary = Array.from(new Set(slots.map(s => s.dayName))).join(', ');
        const subtitleText =
          slots.length > 0
            ? `${slots.length} sesi per minggu, ${totalJp} JP`
            : 'Jadwal mingguan';
        const scheduleSummary = slots.map(s => s.formattedLine).join('; ');

        list.push({
          id: `subject_${subjectName}`,
          category: 'subject',
          title: subjectName,
          subject: subjectName,
          subtitle: subtitleText,
          badgeText: `${totalJp} JP`,
          badgeColor: 'blue',
          isoDate: activeTodayISO,
          formattedDate: daysSummary || 'Mingguan',
          details: scheduleSummary || 'Buka untuk melihat jadwal mingguan dan tugas mendatang',
          subjectData: subjectDetail
        });
      });
    }

    // 3. Index Tasks (Penugasan PR & Sumatif)
    if (dataStore.tasksByDate) {
      Object.keys(dataStore.tasksByDate).forEach(iso => {
        const tasks = dataStore.tasksByDate[iso] || [];
        const dateInfo = parseISODateParts(iso);
        tasks.forEach((t, idx) => {
          const isSumatif = t.taskType === 'sumatif';
          const isPr = t.taskType === 'pr';
          const title =
            t.taskTitle || (t.taskText ? t.taskText.split('\n')[0] : '') || t.subject;
          const details =
            t.taskDetails ||
            (t.taskText && t.taskText.includes('\n')
              ? t.taskText.split('\n').slice(1).join(' ')
              : '');

          list.push({
            id: `task_${iso}_${idx}_${t.subject}`,
            category: 'task',
            title,
            subject: t.subject,
            subtitle: t.time ? `${t.subject}, ${t.time}` : t.subject,
            badgeText: isSumatif ? 'Sumatif' : isPr ? 'PR' : 'Tugas',
            badgeColor: isSumatif ? 'rose' : 'amber',
            isoDate: iso,
            formattedDate: dateInfo.formattedDate,
            details,
            hasAttachment: Boolean(t.attachment),
            attachment: t.attachment,
            time: t.time
          });
        });
      });
    }

    // 4. Index Event Notices (Active / Upcoming only)
    if (dataStore.eventNoticesByDate) {
      const seenEventIds = new Set<string>();
      Object.keys(dataStore.eventNoticesByDate).forEach(iso => {
        const notices = dataStore.eventNoticesByDate[iso] || [];
        notices.forEach(e => {
          if (e.endDate && e.endDate < activeTodayISO) return;

          const dedupeKey = e.id || `${e.title}_${e.startDate}`;
          if (seenEventIds.has(dedupeKey)) return;
          seenEventIds.add(dedupeKey);

          const dateInfo = parseISODateParts(e.startDate || iso);
          const isMulti = e.startDate && e.endDate && e.startDate !== e.endDate;
          const dateLabel = isMulti
            ? `${dateInfo.formattedDate} s/d ${e.endDate}`
            : dateInfo.formattedDate;

          list.push({
            id: `event_${dedupeKey}`,
            category: 'event',
            title: e.title,
            subtitle: e.location
              ? `Lokasi: ${e.location}`
              : isMulti
              ? `Acara (${e.totalDays || 1} Hari)`
              : 'Pengumuman Acara',
            badgeText: 'Acara',
            badgeColor: 'emerald',
            isoDate: e.startDate || iso,
            formattedDate: dateLabel,
            details: e.description || e.location || '',
            hasAttachment: Boolean(e.attachment),
            attachment: e.attachment
          });
        });
      });
    }

    // 5. Index SITATIB
    if (dataStore.sitatibData) {
      (dataStore.sitatibData.activities || []).forEach(act => {
        const dateInfo = parseISODateParts(act.startDate);
        list.push({
          id: `sitatib_act_${act.id}`,
          category: 'sitatib',
          title: act.title,
          subtitle:
            [act.className, act.organizer].filter(Boolean).join(', ') ||
            'Jadwal Kegiatan Kelas SITATIB',
          badgeText: 'SITATIB Kegiatan',
          badgeColor: 'purple',
          isoDate: act.startDate,
          formattedDate: act.dateLabel || dateInfo.formattedDate,
          time: act.timeLabel,
          details:
            act.description ||
            (act.isPast ? 'Kegiatan telah berlalu' : 'Agenda kelas dari SITATIB'),
          sitatibTab: 'activities',
          isSitatibActivity: true
        });
      });

      (dataStore.sitatibData.announcements || []).forEach(a => {
        list.push({
          id: `sitatib_ann_${a.id}`,
          category: 'sitatib',
          title: a.title,
          subtitle: a.category || 'Pengumuman SITATIB',
          badgeText: 'SITATIB Info',
          badgeColor: 'emerald',
          isoDate: activeTodayISO,
          formattedDate: a.publishedAt || 'Pengumuman Sekolah',
          details: a.content,
          sitatibTab: 'announcements'
        });
      });

      (dataStore.sitatibData.rules || []).forEach(r => {
        list.push({
          id: `sitatib_rule_${r.id}`,
          category: 'sitatib',
          title: `${r.codeOrNumber} ${r.title}`,
          subtitle: r.category,
          badgeText: typeof r.points === 'number' ? `${r.points} poin` : 'Tata Tertib',
          badgeColor: r.pointType === 'pelanggaran' ? 'rose' : 'emerald',
          isoDate: activeTodayISO,
          formattedDate: 'Pasal Tata Tertib',
          details: r.description,
          sitatibTab: 'rules'
        });
      });
    }

    return list;
  }, [dataStore, activeTodayISO]);

  const filteredResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();

    const byCategory = allItems.filter(item => {
      if (category === 'all') return true;
      return item.category === category;
    });

    if (!trimmed) {
      return byCategory.slice(0, 40);
    }

    const scored = byCategory
      .map(item => {
        const titleLower = item.title.toLowerCase();
        const subjectLower = (item.subject || '').toLowerCase();
        const detailsLower = (item.details || '').toLowerCase();
        const subtitleLower = (item.subtitle || '').toLowerCase();
        const dateLower = item.formattedDate.toLowerCase();

        let score = 0;

        if (titleLower === trimmed) {
          score += 120;
        } else if (titleLower.startsWith(trimmed)) {
          score += 80;
        } else if (titleLower.includes(trimmed)) {
          score += 50;
        }

        if (item.category === 'student' && item.studentData) {
          const panggilan = item.studentData.student.panggilan.toLowerCase();
          const absenStr = String(item.studentData.student.absen);
          if (panggilan === trimmed) {
            score += 150;
          } else if (panggilan.startsWith(trimmed)) {
            score += 90;
          } else if (panggilan.includes(trimmed)) {
            score += 60;
          }

          const cleanNum = trimmed.replace(/^(#|absen\s*)/, '').trim();
          if (cleanNum && cleanNum === absenStr) {
            score += 140;
          }
        }

        if (subjectLower.includes(trimmed)) score += 40;
        if (subtitleLower.includes(trimmed)) score += 30;
        if (detailsLower.includes(trimmed)) score += 20;
        if (dateLower.includes(trimmed)) score += 15;

        return { ...item, score };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 60);
  }, [allItems, query, category]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, category]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedSubject || selectedStudent) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setSelectedSubject(null);
          setSelectedStudent(null);
        }
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < filteredResults.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter') {
        if (filteredResults.length > 0 && filteredResults[selectedIndex]) {
          e.preventDefault();
          handleSelectItem(filteredResults[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredResults, selectedIndex, selectedSubject, selectedStudent, onClose]);

  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector(
        `[data-index="${selectedIndex}"]`
      ) as HTMLElement | null;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const handleSelectItem = (item: SearchResultItem) => {
    if (item.category === 'subject' && item.subjectData) {
      setSelectedSubject(item.subjectData);
    } else if (item.category === 'student' && item.studentData) {
      setSelectedStudent(item.studentData);
    } else if (item.category === 'sitatib' && item.isSitatibActivity) {
      onSelectDate(item.isoDate);
      onClose();
    } else if (item.category === 'sitatib' && onOpenSitatib) {
      onClose();
      onOpenSitatib(item.sitatibTab || 'announcements');
    } else {
      onSelectDate(item.isoDate);
      onClose();
    }
  };

  const highlightMatch = (text: string, q: string) => {
    if (!q.trim()) return text;
    const parts = text.split(
      new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    );
    return parts.map((part, i) =>
      part.toLowerCase() === q.toLowerCase() ? (
        <mark
          key={i}
          className="bg-amber-200 dark:bg-amber-900/70 text-[#0F1420] dark:text-amber-100 rounded-xs px-0.5 font-bold"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const counts = useMemo(() => {
    return {
      all: allItems.length,
      student: allItems.filter(i => i.category === 'student').length,
      subject: allItems.filter(i => i.category === 'subject').length,
      task: allItems.filter(i => i.category === 'task').length,
      event: allItems.filter(i => i.category === 'event').length,
      sitatib: allItems.filter(i => i.category === 'sitatib').length
    };
  }, [allItems]);

  const handleCopySubjectSchedule = async (subject: SubjectDetailData) => {
    const lines = [
      `📚 *Jadwal Mata Pelajaran: ${subject.name}*`,
      `Kelas XB | Total: ${subject.totalJp} JP/minggu`,
      '',
      '*Jadwal Mingguan:*',
      ...subject.slots.map(s => `- ${s.formattedLine}`),
      ''
    ];

    if (subject.upcomingTasks.length > 0) {
      lines.push('*Penugasan / Agenda Mendatang:*');
      subject.upcomingTasks.forEach(t => {
        lines.push(
          `- [${t.task.taskType?.toUpperCase() || 'TUGAS'}] ${t.formattedDate}: ${
            t.task.taskTitle || t.task.taskText
          }`
        );
      });
    } else {
      lines.push('Tidak ada penugasan atau ulangan mendatang.');
    }

    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) {
      setCopiedNotification(`Jadwal ${subject.name} tersalin`);
      setTimeout(() => setCopiedNotification(null), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 pt-12 sm:pt-4 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-[#F4F6FA] dark:bg-[#0E1118] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl flex flex-col overflow-hidden max-h-[88vh] text-[#0F1420] dark:text-[#F8FAFC]"
        onClick={e => e.stopPropagation()}
      >
        <h2 id="global-search-title" className="sr-only">
          Pencarian Cepat Kelas XB SMA Putra Nirmala
        </h2>

        {/* SUB-VIEW 1: DETAIL MATA PELAJARAN */}
        {selectedSubject ? (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden animate-fade-in">
            <div className="px-4 sm:px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between gap-3 bg-white dark:bg-[#161B27] flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedSubject(null)}
                  className="h-9 px-2.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0"
                  title="Kembali ke hasil pencarian"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Kembali</span>
                </button>

                <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] text-[#1C2754] dark:bg-[#222B4A] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>

                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-editorial font-bold text-[#0F1420] dark:text-white leading-tight truncate">
                    {selectedSubject.name}
                  </h3>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                    Mata Pelajaran Kelas XB SMA Putra Nirmala
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopySubjectSchedule(selectedSubject)}
                  title="Salin Jadwal & Tugas"
                  className={`h-9 px-2.5 rounded-lg border text-xs font-semibold transition-micro cursor-pointer inline-flex items-center gap-1.5 ${
                    copiedNotification
                      ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#BBD8C9] dark:border-[#24523E]'
                      : 'bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] border-[#CBD3E4] dark:border-[#2E374E]'
                  }`}
                >
                  {copiedNotification ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Salin</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup modal"
                  className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
              {/* Jadwal Pelajaran Mingguan */}
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DCE2EF] dark:border-[#252D40] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                    <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                      Jadwal Pelajaran Mingguan
                    </h4>
                  </div>
                  <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]">
                    Total {selectedSubject.totalJp} JP/minggu
                  </span>
                </div>

                {selectedSubject.slots.length === 0 ? (
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] p-4">
                    Jadwal pelajaran belum terdaftar dalam kalender rutin.
                  </p>
                ) : (
                  <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                    {selectedSubject.slots.map((slot, sIdx) => (
                      <div
                        key={sIdx}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-16 text-xs font-bold text-[#0F1420] dark:text-white flex-shrink-0">
                            {slot.dayName}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs sm:text-sm font-semibold tabular-nums text-[#0F1420] dark:text-[#F8FAFC]">
                              {slot.timeStr}
                            </span>
                            {slot.location && (
                              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate">
                                {slot.location}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="px-2.5 py-1 rounded-md text-xs font-bold tabular-nums bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex-shrink-0">
                          {slot.jpCount} JP
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Penugasan & Agenda Mendatang */}
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DCE2EF] dark:border-[#252D40] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#46558F] dark:text-[#9FB0EC]" />
                    <h4 className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                      Penugasan &amp; Agenda Mendatang
                    </h4>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
                    {selectedSubject.upcomingTasks.length} agenda
                  </span>
                </div>

                {selectedSubject.upcomingTasks.length === 0 ? (
                  <div className="p-6 text-center flex flex-col items-center justify-center">
                    <CheckCircle2 className="w-7 h-7 text-[#1E4335] dark:text-[#6EE7B7] mb-1.5" />
                    <p className="text-xs sm:text-sm font-bold text-[#0F1420] dark:text-white">
                      Tidak ada penugasan atau ulangan mendatang
                    </p>
                    <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                      Semua tugas mata pelajaran ini sudah selesai atau belum diumumkan.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
                    {selectedSubject.upcomingTasks.map((tItem, tIdx) => {
                      const isSumatif = tItem.task.taskType === 'sumatif';
                      const isPr = tItem.task.taskType === 'pr';

                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => {
                            onSelectDate(tItem.isoDate);
                            onClose();
                          }}
                          className="w-full text-left px-4 py-3.5 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro cursor-pointer flex items-start justify-between gap-3 group"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                                  isSumatif
                                    ? 'bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80'
                                    : isPr
                                    ? 'bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/80'
                                    : 'bg-[#E8EDF9] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:text-[#B4C3F5] dark:border-[#39487A]'
                                }`}
                              >
                                {isSumatif ? 'Sumatif' : isPr ? 'PR' : 'Tugas'}
                              </span>

                              <span className="text-xs font-semibold text-[#3B4459] dark:text-[#C3CCDF] inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{tItem.formattedDate}</span>
                              </span>

                              {tItem.task.attachment && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4335] dark:text-[#6EE7B7] bg-[#E6F2EC] dark:bg-[#132B21] px-1.5 py-0.5 rounded border border-[#BBD8C9] dark:border-[#24523E]">
                                  <FileImage className="w-3 h-3" />
                                  <span>Lampiran</span>
                                </span>
                              )}
                            </div>

                            <h5 className="text-sm font-bold text-[#0F1420] dark:text-white leading-snug">
                              <FormattedText
                                content={tItem.task.taskTitle || tItem.task.taskText.split('\n')[0]}
                                inline
                              />
                            </h5>

                            {tItem.task.taskDetails && (
                              <div className="text-xs text-[#3B4459] dark:text-[#C3CCDF] line-clamp-2 mt-1 leading-relaxed">
                                <FormattedText content={tItem.task.taskDetails} />
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1 text-xs font-semibold text-[#46558F] dark:text-[#9FB0EC] self-center flex-shrink-0">
                            <span>Buka</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between text-xs flex-shrink-0">
              <button
                type="button"
                onClick={() => setSelectedSubject(null)}
                className="text-[#46558F] dark:text-[#9FB0EC] font-semibold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Pencarian</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] font-semibold transition-micro cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : selectedStudent ? (
          /* SUB-VIEW 2: UNIFIED STUDENT PROFILE VIEW */
          <StudentProfileView
            summary={selectedStudent}
            dataStore={dataStore}
            onBack={() => setSelectedStudent(null)}
            onClose={onClose}
            onSelectDate={onSelectDate}
            onSelectStudent={student =>
              setSelectedStudent(buildStudentSummary(student, dataStore, activeTodayISO))
            }
            backLabel="Kembali ke Pencarian"
            backTitle="Kembali ke hasil pencarian"
          />
        ) : (
          /* MAIN SEARCH VIEW */
          <>
            {/* Top Search Bar */}
            <div className="px-4 py-3.5 border-b border-[#CBD3E4] dark:border-[#2E374E] flex items-center gap-3 bg-white dark:bg-[#161B27] flex-shrink-0">
              <Search className="w-5 h-5 text-[#46558F] dark:text-[#9FB0EC] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Cari siswa, mata pelajaran, tugas PR, sumatif, atau SITATIB..."
                aria-label="Cari nama siswa, mata pelajaran, tugas, acara, atau SITATIB"
                className="flex-1 bg-transparent text-sm sm:text-base font-medium text-[#0F1420] dark:text-white placeholder:text-[#4A556E] dark:placeholder:text-[#A5B1CA] focus:outline-hidden"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  title="Hapus pencarian"
                  aria-label="Hapus pencarian"
                  className="p-1.5 rounded-md text-[#4A556E] dark:text-[#A5B1CA] hover:text-[#0F1420] dark:hover:text-white hover:bg-[#F4F6FA] dark:hover:bg-[#1D2333] transition-micro cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pencarian"
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Unified Slate Blue Filter Category Tabs */}
            <div className="px-4 py-2.5 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#121622] flex items-center gap-1.5 overflow-x-auto flex-shrink-0 w-full min-w-0 max-w-full touch-pan-x overscroll-x-contain no-scrollbar">
              {[
                { key: 'all' as const, label: 'Semua', count: counts.all, icon: Filter },
                { key: 'student' as const, label: 'Siswa', count: counts.student, icon: Users },
                { key: 'subject' as const, label: 'Mata Pelajaran', count: counts.subject, icon: BookOpen },
                { key: 'task' as const, label: 'Tugas & PR', count: counts.task, icon: AlertCircle },
                { key: 'event' as const, label: 'Acara', count: counts.event, icon: Megaphone },
                ...(counts.sitatib > 0
                  ? [{ key: 'sitatib' as const, label: 'SITATIB', count: counts.sitatib, icon: Scale }]
                  : [])
              ].map(tab => {
                const Icon = tab.icon;
                const active = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setCategory(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-micro whitespace-nowrap cursor-pointer flex-shrink-0 inline-flex items-center gap-1.5 border ${
                      active
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white border-[#46558F] dark:border-[#5969A4]'
                        : 'bg-white dark:bg-[#161B27] text-[#3B4459] dark:text-[#C3CCDF] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span className={active ? 'text-white/90' : 'text-[#4A556E] dark:text-[#A5B1CA]'}>
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Results Area */}
            <div
              ref={resultsContainerRef}
              className="flex-1 overflow-y-auto p-3 sm:p-4 min-h-[240px]"
            >
              {filteredResults.length === 0 ? (
                <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] py-10 px-4 text-center flex flex-col items-center justify-center">
                  <Search className="w-8 h-8 text-[#4A556E] dark:text-[#A5B1CA] mb-2 stroke-1.5" />
                  <p className="text-sm font-bold text-[#0F1420] dark:text-white">
                    Tidak ada hasil ditemukan
                  </p>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-1 max-w-sm">
                    Coba cari nama siswa (mis. &quot;Alecha&quot;, &quot;Kim&quot;, &quot;12&quot;), mata pelajaran (&quot;Fisika&quot;, &quot;Matematika&quot;), atau tugas (&quot;Sumatif&quot;, &quot;PR&quot;).
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 max-w-md">
                    <span className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mr-1">Saran:</span>
                    {['Fisika', 'Matematika', 'Alecha', 'Xander', 'Sumatif', 'PR', 'Kim', 'Biologi'].map(
                      tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setQuery(tag);
                            inputRef.current?.focus();
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#F4F6FA] hover:bg-[#E8EDF9] dark:bg-[#1D2333] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] transition-micro cursor-pointer"
                        >
                          {tag}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                  {filteredResults.map((item, idx) => {
                    const isSelected = selectedIndex === idx;

                    return (
                      <div
                        key={item.id}
                        data-index={idx}
                        onClick={() => handleSelectItem(item)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`px-3.5 py-3 transition-micro cursor-pointer flex items-start justify-between gap-3 group border-l-3 ${
                          isSelected
                            ? 'bg-[#E8EDF9]/65 dark:bg-[#222B4A]/70 border-l-[#46558F] dark:border-l-[#9FB0EC]'
                            : 'bg-white dark:bg-[#161B27] border-l-transparent hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 mt-0.5 ${
                              item.badgeColor === 'rose'
                                ? 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80'
                                : item.category === 'task'
                                ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/80'
                                : item.category === 'event'
                                ? 'bg-[#E6F2EC] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:text-[#6EE7B7] dark:border-[#24523E]'
                                : 'bg-[#E8EDF9] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:text-[#B4C3F5] dark:border-[#39487A]'
                            }`}
                          >
                            {item.category === 'student' ? (
                              <Users className="w-4 h-4" />
                            ) : item.category === 'subject' ? (
                              <BookOpen className="w-4 h-4" />
                            ) : item.category === 'sitatib' ? (
                              <Scale className="w-4 h-4" />
                            ) : item.badgeColor === 'rose' ? (
                              <AlertTriangle className="w-4 h-4" />
                            ) : item.category === 'task' ? (
                              <AlertCircle className="w-4 h-4" />
                            ) : (
                              <Megaphone className="w-4 h-4" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
                                  item.badgeColor === 'rose'
                                    ? 'bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80'
                                    : item.badgeColor === 'amber'
                                    ? 'bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/80'
                                    : item.badgeColor === 'emerald'
                                    ? 'bg-[#E6F2EC] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:text-[#6EE7B7] dark:border-[#24523E]'
                                    : 'bg-[#E8EDF9] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:text-[#B4C3F5] dark:border-[#39487A]'
                                }`}
                              >
                                {item.badgeText}
                              </span>

                              {item.category !== 'subject' && item.subject && (
                                <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                                  {item.subject}
                                </span>
                              )}

                              {item.hasAttachment && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4335] dark:text-[#6EE7B7] bg-[#E6F2EC] dark:bg-[#132B21] px-1.5 py-0.5 rounded border border-[#BBD8C9] dark:border-[#24523E]">
                                  <FileImage className="w-3 h-3" />
                                  <span>Lampiran</span>
                                </span>
                              )}
                            </div>

                            <h4 className="text-sm font-bold text-[#0F1420] dark:text-white leading-snug">
                              {highlightMatch(item.title, query)}
                            </h4>

                            {item.details && (
                              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] line-clamp-2 mt-0.5 leading-relaxed">
                                {highlightMatch(item.details, query)}
                              </p>
                            )}

                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[#3B4459] dark:text-[#C3CCDF] flex-wrap">
                              <span className="inline-flex items-center gap-1 font-medium">
                                <Calendar className="w-3 h-3 text-[#46558F] dark:text-[#9FB0EC]" />
                                <span>{item.formattedDate}</span>
                              </span>

                              {item.time && (
                                <span className="inline-flex items-center gap-1 tabular-nums font-semibold">
                                  <Clock className="w-3 h-3 text-[#46558F] dark:text-[#9FB0EC]" />
                                  <span>{item.time}</span>
                                </span>
                              )}

                              {item.subtitle && item.category !== 'task' && (
                                <span className="truncate">{item.subtitle}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-center flex-shrink-0">
                          {item.hasAttachment && item.attachment && onOpenAttachment && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onOpenAttachment(item.attachment!, item.subject || item.title);
                              }}
                              title="Buka lampiran langsung"
                              className="p-1.5 rounded-lg border border-[#BBD8C9] dark:border-[#24523E] bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] hover:bg-[#D5E9DF] dark:hover:bg-[#1B3A2C] transition-micro cursor-pointer"
                            >
                              <FileImage className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <div
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro ${
                              isSelected
                                ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                                : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E]'
                            }`}
                          >
                            <span className="hidden sm:inline">
                              {item.category === 'subject'
                                ? 'Jadwal'
                                : item.category === 'student'
                                ? 'Profil'
                                : 'Buka'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-white dark:bg-[#161B27] border-t border-[#CBD3E4] dark:border-[#2E374E] flex items-center justify-between text-xs text-[#3B4459] dark:text-[#C3CCDF] flex-shrink-0">
              <div className="hidden sm:flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 text-[11px] font-semibold bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] rounded text-[#0F1420] dark:text-[#F8FAFC]">
                    ↑↓
                  </kbd>
                  <span>Navigasi</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 text-[11px] font-semibold bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] rounded text-[#0F1420] dark:text-[#F8FAFC] inline-flex items-center gap-0.5">
                    <CornerDownLeft className="w-2.5 h-2.5" />
                    <span>Enter</span>
                  </kbd>
                  <span>Pilih</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 text-[11px] font-semibold bg-[#F4F6FA] dark:bg-[#1D2333] border border-[#CBD3E4] dark:border-[#2E374E] rounded text-[#0F1420] dark:text-[#F8FAFC]">
                    Esc
                  </kbd>
                  <span>Tutup</span>
                </span>
              </div>

              <div className="text-right flex-1 sm:flex-initial tabular-nums font-medium">
                <span>Ditemukan {filteredResults.length} hasil</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
