import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Users,
  Copy,
  Check,
  Sun,
  Moon,
  CalendarDays,
  ArrowUpDown,
  ChevronRight
} from 'lucide-react';
import { ClassDataStore } from '../types';
import { Student, STUDENTS_DATA, PIKET_SCHEDULE_MAP } from '../constants/studentsData';
import { copyTextToClipboard } from '../utils/summaryFormatter';
import { getWIBDateParts } from '../utils/dateUtils';
import { StudentProfileView, buildStudentSummary } from './StudentProfileView';

interface SiswaListModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataStore: ClassDataStore;
  todayISO?: string;
  onSelectDate?: (isoDate: string) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const SiswaListModal: React.FC<SiswaListModalProps> = ({
  isOpen,
  onClose,
  dataStore,
  todayISO,
  onSelectDate,
  darkMode,
  onToggleDarkMode
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'L' | 'P'>('ALL');
  const [sortBy, setSortBy] = useState<'absen' | 'nama'>('absen');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeTodayISO = todayISO || getWIBDateParts().iso;

  const selectedStudentSummary = useMemo(() => {
    if (!selectedStudent) return null;
    return buildStudentSummary(selectedStudent, dataStore, activeTodayISO);
  }, [selectedStudent, dataStore, activeTodayISO]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedStudent(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (selectedStudent) {
          setSelectedStudent(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!selectedStudent) {
      timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timer) clearTimeout(timer);
    };
  }, [isOpen, selectedStudent, onClose]);

  useEffect(() => {
    if (copiedId !== null) {
      const timer = setTimeout(() => setCopiedId(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [copiedId]);

  const totalStudents = STUDENTS_DATA.length;
  const countL = useMemo(() => STUDENTS_DATA.filter(s => s.gender === 'L').length, []);
  const countP = useMemo(() => STUDENTS_DATA.filter(s => s.gender === 'P').length, []);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return STUDENTS_DATA.filter(student => {
      if (genderFilter !== 'ALL' && student.gender !== genderFilter) {
        return false;
      }

      if (!query) return true;

      const numQuery = query.replace(/^#/, '');
      if (numQuery && !isNaN(Number(numQuery)) && student.absen === Number(numQuery)) {
        return true;
      }

      if (student.nama.toLowerCase().includes(query)) return true;
      if (student.panggilan.toLowerCase().includes(query)) return true;

      const piketDay = PIKET_SCHEDULE_MAP[student.absen]?.toLowerCase() || '';
      if (piketDay.includes(query)) return true;

      return false;
    }).sort((a, b) => {
      if (sortBy === 'nama') {
        return a.nama.localeCompare(b.nama);
      }
      return a.absen - b.absen;
    });
  }, [searchQuery, genderFilter, sortBy]);

  const handleCopyStudent = async (student: Student) => {
    const text = `No. Absen ${student.absen}: ${student.nama} (${student.panggilan}) - Kelas XB`;
    const success = await copyTextToClipboard(text);
    if (success) {
      setCopiedId(student.absen);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="siswa-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 modal-backdrop-tint animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-[#F4F6FA] dark:bg-[#0E1118] text-[#0F1420] dark:text-[#F8FAFC] rounded-2xl border border-[#CBD3E4] dark:border-[#2E374E] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {selectedStudentSummary ? (
          <StudentProfileView
            summary={selectedStudentSummary}
            dataStore={dataStore}
            onBack={() => setSelectedStudent(null)}
            onClose={onClose}
            onSelectDate={onSelectDate}
            onSelectStudent={student => setSelectedStudent(student)}
            backLabel="Kembali ke Daftar Siswa"
            backTitle="Kembali ke daftar siswa"
          />
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      id="siswa-modal-title"
                      className="font-editorial font-bold text-base sm:text-lg text-[#0F1420] dark:text-white leading-tight truncate"
                    >
                      Daftar Siswa Kelas XB
                    </h2>
                    <span className="text-xs font-semibold tabular-nums text-[#1C2754] dark:text-[#B4C3F5] bg-[#E8EDF9] dark:bg-[#222B4A] px-2 py-0.5 rounded-md border border-[#C3CEE9] dark:border-[#39487A]">
                      {totalStudents} Siswa
                    </span>
                  </div>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-0.5">
                    SMA Putra Nirmala, Tahun Ajaran 2026/2027
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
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
                  aria-label="Tutup Daftar Siswa"
                  className="w-9 h-9 rounded-lg border border-[#CBD3E4] dark:border-[#2E374E] bg-[#F4F6FA] dark:bg-[#1D2333] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] flex items-center justify-center text-[#0F1420] dark:text-[#F8FAFC] transition-micro cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-[#161B27] border-b border-[#CBD3E4] dark:border-[#2E374E] space-y-2.5 flex-shrink-0">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] absolute left-3.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari nama lengkap, panggilan, nomor absen, atau hari piket..."
                  className="w-full pl-10 pr-9 py-2 rounded-lg text-sm bg-[#F4F6FA] dark:bg-[#121622] border border-[#CBD3E4] dark:border-[#2E374E] text-[#0F1420] dark:text-[#F8FAFC] placeholder:text-[#4A556E] dark:placeholder:text-[#A5B1CA] focus:outline-hidden focus:ring-2 focus:ring-[#46558F] dark:focus:ring-[#9FB0EC]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2.5 w-6 h-6 rounded-md flex items-center justify-center text-[#4A556E] dark:text-[#A5B1CA] hover:text-[#0F1420] dark:hover:text-white transition-micro cursor-pointer"
                    aria-label="Hapus kata kunci pencarian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F4F6FA] dark:bg-[#121622] border border-[#CBD3E4] dark:border-[#2E374E]">
                  <button
                    type="button"
                    onClick={() => setGenderFilter('ALL')}
                    className={`px-2.5 py-1 rounded-md font-semibold tabular-nums transition-micro cursor-pointer ${
                      genderFilter === 'ALL'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    Semua ({totalStudents})
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenderFilter('L')}
                    className={`px-2.5 py-1 rounded-md font-semibold tabular-nums transition-micro cursor-pointer ${
                      genderFilter === 'L'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    Laki-laki ({countL})
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenderFilter('P')}
                    className={`px-2.5 py-1 rounded-md font-semibold tabular-nums transition-micro cursor-pointer ${
                      genderFilter === 'P'
                        ? 'bg-[#46558F] dark:bg-[#5969A4] text-white'
                        : 'text-[#3B4459] dark:text-[#C3CCDF] hover:text-[#0F1420] dark:hover:text-white'
                    }`}
                  >
                    Perempuan ({countP})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSortBy(prev => (prev === 'absen' ? 'nama' : 'absen'))}
                  className="px-2.5 py-1.5 rounded-lg font-semibold bg-[#F4F6FA] dark:bg-[#1D2333] text-[#0F1420] dark:text-[#F8FAFC] border border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A] transition-micro cursor-pointer inline-flex items-center gap-1.5 ml-auto"
                  title="Ganti urutan daftar siswa"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#46558F] dark:text-[#9FB0EC]" />
                  <span>{sortBy === 'absen' ? 'Urut: No. Absen' : 'Urut: Nama A-Z'}</span>
                </button>
              </div>
            </div>

            {/* Unified Editorial Directory Sheet */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
              {filteredStudents.length === 0 ? (
                <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] py-12 px-4 text-center">
                  <Search className="w-8 h-8 text-[#4A556E] dark:text-[#A5B1CA] mx-auto mb-2.5 stroke-1.5" />
                  <p className="text-sm font-bold text-[#0F1420] dark:text-white">
                    Tidak ada siswa yang cocok
                  </p>
                  <p className="text-xs text-[#3B4459] dark:text-[#C3CCDF] mt-1 max-w-xs mx-auto">
                    Coba cari dengan nama panggilan, nomor absen, atau hari piket lainnya.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setGenderFilter('ALL');
                    }}
                    className="mt-4 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#46558F] dark:bg-[#5969A4] text-white hover:bg-[#3A477A] dark:hover:bg-[#6A7BB8] transition-micro cursor-pointer"
                  >
                    Reset Pencarian
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] divide-y divide-[#DCE2EF] dark:divide-[#252D40] overflow-hidden">
                  {filteredStudents.map(student => {
                    const isCopied = copiedId === student.absen;
                    const piketDay = PIKET_SCHEDULE_MAP[student.absen] || '-';
                    const absenLabel = String(student.absen).padStart(2, '0');

                    return (
                      <div
                        key={student.absen}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedStudent(student)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedStudent(student);
                          }
                        }}
                        title={`Klik untuk melihat profil ${student.nama}`}
                        className="px-4 py-3 bg-white dark:bg-[#161B27] hover:bg-[#F3F5F9] dark:hover:bg-[#1D2333] transition-micro flex items-center justify-between gap-3 group cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#46558F] dark:focus-visible:ring-[#9FB0EC]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#E8EDF9] dark:bg-[#222B4A] text-[#1C2754] dark:text-[#B4C3F5] border border-[#C3CEE9] dark:border-[#39487A] flex items-center justify-center font-bold text-xs tabular-nums flex-shrink-0">
                            {absenLabel}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0F1420] dark:text-white group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] truncate leading-tight transition-micro">
                              {student.nama}
                            </p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-[#3B4459] dark:text-[#C3CCDF]">
                              <span className="font-semibold text-[#0F1420] dark:text-[#F8FAFC] bg-[#ECEFF6] dark:bg-[#1D2333] px-1.5 py-0.5 rounded border border-[#CBD3E4] dark:border-[#2E374E] text-[11px]">
                                {student.panggilan}
                              </span>
                              <span className="text-[11px] font-semibold">
                                {student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4335] dark:text-[#6EE7B7]">
                                <CalendarDays className="w-3 h-3" />
                                <span>Piket {piketDay}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleCopyStudent(student);
                            }}
                            aria-label={`Salin data ${student.nama}`}
                            title={isCopied ? 'Tersalin!' : 'Salin Nama & Absen'}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-micro cursor-pointer border ${
                              isCopied
                                ? 'bg-[#E6F2EC] dark:bg-[#132B21] text-[#1E4335] dark:text-[#6EE7B7] border-[#BBD8C9] dark:border-[#24523E]'
                                : 'bg-[#F4F6FA] dark:bg-[#1D2333] text-[#4A556E] dark:text-[#A5B1CA] hover:text-[#0F1420] dark:hover:text-white border-[#CBD3E4] dark:border-[#2E374E] hover:bg-[#E8EDF9] dark:hover:bg-[#222B4A]'
                            }`}
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <ChevronRight className="w-4 h-4 text-[#4A556E] dark:text-[#A5B1CA] group-hover:text-[#46558F] dark:group-hover:text-[#9FB0EC] transition-micro" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-[#CBD3E4] dark:border-[#2E374E] bg-white dark:bg-[#161B27] flex items-center justify-between gap-2 text-xs text-[#3B4459] dark:text-[#C3CCDF] flex-shrink-0">
              <span className="tabular-nums">
                Menampilkan{' '}
                <strong className="text-[#0F1420] dark:text-white">
                  {filteredStudents.length}
                </strong>{' '}
                dari {totalStudents} siswa
              </span>
              <span className="hidden sm:inline text-[#4A556E] dark:text-[#A5B1CA]">
                Pilih nama siswa untuk membuka profil lengkap
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
