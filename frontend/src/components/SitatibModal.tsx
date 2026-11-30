import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Bell,
  Scale,
  Search,
  RefreshCw,
  ExternalLink,
  Sun,
  Moon,
  AlertTriangle,
  KeyRound,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Inbox,
  CalendarDays,
  Clock,
  User,
  ArrowRight,
  FileText,
  FileImage,
  Link2,
  Paperclip
} from 'lucide-react';
import { SitatibAttachment, SitatibOverviewData } from '../types';
import { FormattedText } from './FormattedText';
import { sortSitatibAnnouncementsByNearestDate } from '../utils/sitatibUtils';

interface SitatibModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: SitatibOverviewData | null;
  isLoading: boolean;
  onRefresh: () => void;
  initialTab?: 'announcements' | 'rules' | 'activities';
  onSelectDate?: (iso: string) => void;
  onOpenAttachment?: (attachment: SitatibAttachment, announcementTitle?: string) => void;
  disableEscapeClose?: boolean;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

function formatSyncTimestamp(iso?: string): string {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const SitatibModal: React.FC<SitatibModalProps> = ({
  isOpen,
  onClose,
  data,
  isLoading,
  onRefresh,
  initialTab = 'announcements',
  onSelectDate,
  onOpenAttachment,
  disableEscapeClose = false,
  darkMode,
  onToggleDarkMode
}) => {
  const [activeTab, setActiveTab] = useState<'announcements' | 'rules' | 'activities'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRuleCategory, setSelectedRuleCategory] = useState<string>('Semua');
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSearchQuery('');
      setSelectedRuleCategory('Semua');
      setExpandedAnnouncementId(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableEscapeClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, disableEscapeClose]);

  const announcements = useMemo(
    () => sortSitatibAnnouncementsByNearestDate(data?.announcements),
    [data?.announcements]
  );
  const rules = data?.rules ?? [];
  const activities = data?.activities ?? [];

  const ruleCategories = useMemo(() => {
    const set = new Set<string>();
    rules.forEach(r => {
      if (r.category) set.add(r.category);
    });
    return ['Semua', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'))];
  }, [rules]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return announcements;
    return announcements.filter(
      a =>
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.attachments || []).some(att => att.label.toLowerCase().includes(q))
    );
  }, [announcements, searchQuery]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      act =>
        act.title.toLowerCase().includes(q) ||
        act.dateLabel.toLowerCase().includes(q) ||
        (act.organizer || '').toLowerCase().includes(q) ||
        (act.description || '').toLowerCase().includes(q)
    );
  }, [activities, searchQuery]);

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter(r => {
      if (selectedRuleCategory !== 'Semua' && r.category !== selectedRuleCategory) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.codeOrNumber.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [rules, selectedRuleCategory, searchQuery]);

  if (!isOpen) return null;

  const isConfigured = Boolean(data?.configured);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sitatib-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center text-[#1C2754] dark:text-[#B4C3F5] flex-shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="sitatib-modal-title"
                  className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-white leading-tight truncate"
                >
                  SITATIB SMA Putra Nirmala
                </h2>
                {data?.academicYearLabel && (
                  <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md bg-[#ECEFF6] dark:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] border border-[#CBD3E4] dark:border-[#2E374E]">
                    {data.academicYearLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] truncate mt-0.5">
                Pengumuman, kegiatan kelas, dan tata tertib sekolah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Muat ulang data SITATIB"
              title="Muat ulang data dari server SITATIB"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                title={darkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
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
              aria-label="Tutup Jendela SITATIB"
              className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Search Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] space-y-3 flex-shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F6FA] dark:bg-[#121622] border border-[#CBD3E4] dark:border-[#2E374E] overflow-x-auto no-scrollbar max-w-full"
              role="tablist"
              aria-label="Tab Informasi SITATIB"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'announcements'}
                onClick={() => setActiveTab('announcements')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-micro whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'announcements'
                    ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                    : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Pengumuman</span>
                <span className="opacity-85">({announcements.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'activities'}
                onClick={() => setActiveTab('activities')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-micro whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'activities'
                    ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                    : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Kegiatan Kelas</span>
                <span className="opacity-85">({activities.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'rules'}
                onClick={() => setActiveTab('rules')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-micro whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'rules'
                    ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                    : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Tata Tertib</span>
                <span className="opacity-85">({rules.length})</span>
              </button>
            </div>

            <a
              href="https://sitatib.sma.putranirmala.sch.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-micro whitespace-nowrap shrink-0"
            >
              <span>Portal SITATIB</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
            </a>
          </div>

          {/* Search input + Rule category filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'announcements'
                    ? 'Cari pengumuman atau informasi SITATIB...'
                    : activeTab === 'activities'
                    ? 'Cari jadwal kegiatan kelas, tanggal, atau penyelenggara...'
                    : 'Cari pasal, nomor aturan, kata kunci tata tertib, atau poin...'
                }
                className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#121622] text-xs sm:text-sm text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#4A556E] dark:placeholder:text-[#A5B1CA] focus:outline-hidden focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#9FB0EC]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus kata kunci"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A556E] dark:text-[#A5B1CA] hover:text-[#0F1420] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeTab === 'rules' && ruleCategories.length > 2 && (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                {ruleCategories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedRuleCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-micro whitespace-nowrap shrink-0 cursor-pointer border ${
                      selectedRuleCategory === cat
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white border-[#46558F] dark:border-[#5969A4]'
                        : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#3B4459] dark:text-[#C3CCDF] border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
          {isLoading && !data ? (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40]">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="p-4 space-y-2">
                  <div className="h-3 w-32 rounded bg-[#DCE2EF] dark:bg-[#252D40]" />
                  <div className="h-4 w-3/4 rounded bg-[#DCE2EF] dark:bg-[#252D40]" />
                  <div className="h-3 w-full rounded bg-[#ECEFF6] dark:bg-[#1D2333]" />
                </div>
              ))}
            </div>
          ) : !isConfigured ? (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="font-editorial font-bold text-base text-[#0F1420] dark:text-white">
                  Integrasi SITATIB Belum Dikonfigurasi di Server
                </h3>
                <p className="text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                  {data?.error ||
                    'Kredensial akun layanan SITATIB belum diisi pada konfigurasi server backend.'}
                </p>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] pt-1">
                  Setelah variabel ditambahkan pada server, pengumuman dan daftar pasal tata tertib resmi akan tersinkronisasi otomatis di sini.
                </p>
              </div>
              <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-xs font-semibold text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Cek Status Server</span>
                </button>
                <a
                  href="https://sitatib.sma.putranirmala.sch.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white text-xs font-semibold transition-micro"
                >
                  <span>Buka SITATIB Langsung</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : data?.error ? (
            <div className="rounded-xl border border-rose-300 dark:border-rose-900/80 bg-white dark:bg-[#161B27] p-5 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-[#0F1420] dark:text-white">
                    Gagal Menghubungkan ke Portal SITATIB
                  </h3>
                  <p className="text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                    {data.error}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-8">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#46558F] hover:bg-[#3A477A] dark:bg-[#5969A4] dark:hover:bg-[#6A7BB8] text-white text-xs font-semibold transition-micro cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Coba Sinkron Ulang</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'announcements' ? (
            filteredAnnouncements.length === 0 ? (
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] py-10 px-4 text-center space-y-2">
                <Inbox className="w-8 h-8 text-[#4A556E] dark:text-[#A5B1CA] mx-auto stroke-1.5" />
                <p className="text-sm font-bold text-[#0F1420] dark:text-white">
                  {searchQuery
                    ? 'Tidak ada pengumuman yang cocok'
                    : 'Belum ada pengumuman aktif di SITATIB'}
                </p>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] max-w-md mx-auto">
                  {searchQuery
                    ? 'Coba kata kunci lain atau hapus pencarian untuk melihat seluruh daftar.'
                    : 'Portal SITATIB terhubung, namun belum ada butir pengumuman baru yang dipublikasikan.'}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                {filteredAnnouncements.map(item => {
                  const isExpanded = expandedAnnouncementId === item.id;
                  const isScheduleReminder = item.title
                    .trim()
                    .toLowerCase()
                    .startsWith('hai smaputnierz besok ada agenda terjadwal');
                  const displayBody = item.content;
                  const canExpand = !isScheduleReminder && displayBody.length > 180;
                  const attachments = item.attachments || [];

                  return (
                    <article key={item.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.isPinned && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-800/80 font-semibold text-[11px]">
                              Disematkan
                            </span>
                          )}
                          <span className="text-[#1E4335] dark:text-[#6EE7B7] font-semibold">
                            {item.category || 'Pengumuman SITATIB'}
                          </span>
                          {item.publishedAt && (
                            <span className="tabular-nums text-[#3B4459] dark:text-[#C3CCDF]">
                              {item.publishedAt}
                            </span>
                          )}
                        </div>

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#46558F] dark:text-[#9FB0EC] font-semibold hover:underline"
                          >
                            <span>Sumber</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <h3 className="font-editorial font-bold text-sm sm:text-base text-[#0F1420] dark:text-white leading-snug">
                        {item.title}
                      </h3>

                      {displayBody && (
                        <div className="text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                          <div className={!isExpanded && canExpand ? 'line-clamp-3' : ''}>
                            <FormattedText content={displayBody} />
                          </div>
                          {canExpand && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAnnouncementId(isExpanded ? null : item.id)
                              }
                              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#46558F] dark:text-[#9FB0EC] hover:underline cursor-pointer"
                            >
                              {isExpanded ? (
                                <>
                                  <span>Ringkas</span>
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  <span>Baca selengkapnya</span>
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {attachments.length > 0 && (
                        <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                          {attachments.map(att => {
                            const isPdf = att.kind === 'pdf';
                            const isImg = att.kind === 'image';
                            const isLink = att.kind === 'link';
                            return (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => onOpenAttachment?.(att, item.title)}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-micro cursor-pointer max-w-full ${
                                  isPdf
                                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:hover:bg-rose-950/80 dark:text-rose-200 dark:border-rose-800/80'
                                    : isImg
                                    ? 'bg-[#E6F2EC] hover:bg-[#D5E9DF] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:hover:bg-[#1A392C] dark:text-[#6EE7B7] dark:border-[#24523E]'
                                    : isLink
                                    ? 'bg-[#E8EDF9] hover:bg-[#D7E1F6] text-[#1C2754] border-[#C3CEE9] dark:bg-[#222B4A] dark:hover:bg-[#2B3760] dark:text-[#B4C3F5] dark:border-[#39487A]'
                                    : 'bg-[#F4F6FA] hover:bg-[#E8EDF9] text-[#0F1420] border-[#CBD3E4] dark:bg-[#1D2333] dark:hover:bg-[#252D40] dark:text-[#F8FAFC] dark:border-[#2E374E]'
                                }`}
                              >
                                {isPdf ? (
                                  <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                                ) : isImg ? (
                                  <FileImage className="w-3.5 h-3.5 flex-shrink-0" />
                                ) : isLink ? (
                                  <Link2 className="w-3.5 h-3.5 flex-shrink-0" />
                                ) : (
                                  <Paperclip className="w-3.5 h-3.5 flex-shrink-0" />
                                )}
                                <span className="truncate">{att.label}</span>
                                <span className="text-[11px] opacity-80 flex-shrink-0">
                                  {isPdf ? 'PDF' : isImg ? 'Gambar' : isLink ? 'Tautan' : 'Berkas'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )
          ) : activeTab === 'activities' ? (
            filteredActivities.length === 0 ? (
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] py-10 px-4 text-center space-y-2">
                <CalendarDays className="w-8 h-8 text-[#4A556E] dark:text-[#A5B1CA] mx-auto stroke-1.5" />
                <p className="text-sm font-bold text-[#0F1420] dark:text-white">
                  {searchQuery
                    ? 'Tidak ada jadwal kegiatan kelas yang cocok'
                    : 'Belum ada jadwal kegiatan kelas di SITATIB'}
                </p>
                <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] max-w-md mx-auto">
                  {searchQuery
                    ? 'Coba kata kunci lain atau hapus pencarian untuk melihat seluruh daftar.'
                    : 'Portal SITATIB terhubung, namun belum ada jadwal kegiatan kelas yang dipublikasikan.'}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                {filteredActivities.map(act => (
                  <article key={act.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] font-semibold text-[11px]">
                          Kegiatan Kelas
                        </span>
                        <span className="tabular-nums font-semibold text-[#0F1420] dark:text-[#F8FAFC]">
                          {act.dateLabel}
                        </span>
                        {act.isPast && (
                          <span className="text-[11px] font-semibold text-[#4A556E] dark:text-[#A5B1CA]">
                            Sudah berlalu
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {onSelectDate && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDate(act.startDate);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 text-[#46558F] dark:text-[#9FB0EC] font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Lihat di Kalender</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {act.sourceUrl && (
                          <a
                            href={act.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#46558F] dark:hover:text-[#9FB0EC] font-semibold whitespace-nowrap shrink-0"
                          >
                            <span>Sumber</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <h3 className="font-editorial font-bold text-sm sm:text-base text-[#0F1420] dark:text-white leading-snug">
                      {act.title}
                    </h3>

                    {(act.timeLabel || act.className || act.organizer) && (
                      <div className="flex items-center gap-3 flex-wrap text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                        {act.timeLabel && (
                          <span className="inline-flex items-center gap-1 tabular-nums text-[#46558F] dark:text-[#9FB0EC] font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{act.timeLabel}</span>
                          </span>
                        )}
                        {(act.className || act.organizer) && (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            <span>
                              {[act.className, act.organizer].filter(Boolean).join(', ')}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {act.description && (
                      <div className="pt-1 text-xs sm:text-sm text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                        <FormattedText content={act.description} />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          ) : filteredRules.length === 0 ? (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] py-10 px-4 text-center space-y-2">
              <Scale className="w-8 h-8 text-[#4A556E] dark:text-[#A5B1CA] mx-auto stroke-1.5" />
              <p className="text-sm font-bold text-[#0F1420] dark:text-white">
                {searchQuery || selectedRuleCategory !== 'Semua'
                  ? 'Tidak ada pasal tata tertib yang cocok'
                  : 'Daftar pasal tata tertib belum tersedia'}
              </p>
              <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] max-w-md mx-auto">
                {searchQuery || selectedRuleCategory !== 'Semua'
                  ? 'Coba ubah filter kategori atau kata kunci pencarian.'
                  : 'Portal SITATIB terhubung, namun tidak ada daftar pasal tata tertib yang ditemukan.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
              {filteredRules.map(rule => (
                <div key={rule.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="tabular-nums font-bold px-2 py-0.5 rounded-md bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A]">
                        {rule.codeOrNumber}
                      </span>
                      <span className="font-medium text-[#3B4459] dark:text-[#C3CCDF]">
                        {rule.category}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0F1420] dark:text-white leading-snug">
                      {rule.title}
                    </h3>

                    {rule.description && rule.description !== rule.title && (
                      <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] leading-relaxed">
                        {rule.description}
                      </p>
                    )}
                  </div>

                  {typeof rule.points === 'number' && (
                    <div className="text-right flex-shrink-0">
                      <span
                        className={`tabular-nums text-xs sm:text-sm font-bold px-2 py-0.5 rounded-md border inline-block ${
                          rule.pointType === 'penghargaan'
                            ? 'bg-[#E6F2EC] text-[#1E4335] border-[#BBD8C9] dark:bg-[#132B21] dark:text-[#6EE7B7] dark:border-[#24523E]'
                            : rule.pointType === 'pelanggaran'
                            ? 'bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/80'
                            : 'bg-[#ECEFF6] text-[#0F1420] border-[#CBD3E4] dark:bg-[#1D2333] dark:text-[#F8FAFC] dark:border-[#2E374E]'
                        }`}
                      >
                        {rule.pointType === 'penghargaan' ? '+' : ''}
                        {rule.points} poin
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#1E4335] dark:text-[#6EE7B7] flex-shrink-0" />
            <span className="truncate tabular-nums">
              {data?.authenticated
                ? `Tersinkron ${formatSyncTimestamp(data.syncedAt)} (data kelas tanpa identitas pribadi)`
                : `Status: ${isConfigured ? 'Belum terautentikasi' : 'Menunggu konfigurasi server'}`}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] text-[#0F1420] dark:text-[#F8FAFC] text-xs font-semibold transition-micro whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
