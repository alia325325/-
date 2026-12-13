import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  GraduationCap,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  TableProperties,
  Trash2,
  Users,
  Wand2,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  DayOfWeek,
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
  TeacherUnavailableSlot,
  TimetableSlot,
} from '../../types/timetable.ts';
import {
  generateDefaultAssignments,
  getSubjectWeeklyPeriodsForSection,
  initialSubjects,
  primaryGradeLevels,
} from '../../data/mockData.ts';
import { generateTeacherWhatsAppLink } from '../../services/whatsappService.ts';

type SubDataTab = 'teachers' | 'sections' | 'quotas' | 'subjects' | 'rooms' | 'assignments';

interface Props {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  assignments: SubjectAssignment[];
  slots: TimetableSlot[];
  onUpdateSections: (sections: Section[]) => void;
  onUpdateTeachers: (teachers: Teacher[]) => void;
  onUpdateSubjects: (subjects: Subject[]) => void;
  onUpdateRooms: (rooms: SpecialRoom[]) => void;
  onUpdateAssignments: (assignments: SubjectAssignment[]) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onDeleteSubject: (subjectId: string) => void;
  onDeleteRoom: (roomId: string) => void;
  onFullAutoGenerate?: (preserveLocked?: boolean, reassign?: boolean) => void;
  onNavigateTab?: (tab: 'dashboard' | 'editor' | 'export_hub' | 'school_data' | 'settings') => void;
}

export const SchoolDataTab: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  rooms,
  assignments,
  slots,
  onUpdateSections,
  onUpdateTeachers,
  onUpdateSubjects,
  onUpdateRooms,
  onUpdateAssignments,
  onDeleteTeacher,
  onDeleteSection,
  onDeleteSubject,
  onDeleteRoom,
  onFullAutoGenerate,
  onNavigateTab,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubDataTab>('teachers');

  // Teacher modal / edit state
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherSelectedSubjectIds, setTeacherSelectedSubjectIds] = useState<string[]>([]);
  const [teacherTeachAllSections, setTeacherTeachAllSections] = useState<boolean>(true);
  const [teacherSelectedSectionIds, setTeacherSelectedSectionIds] = useState<string[]>([]);

  // Section modal state
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);

  // Subject modal state
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);

  // Room modal state
  const [editingRoom, setEditingRoom] = useState<SpecialRoom | null>(null);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);

  // Deletion Confirmation Dialog States
  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);
  const [sectionToDelete, setSectionToDelete] = useState<Section | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<SpecialRoom | null>(null);

  // Interactive Availability Matrix Modal for a teacher
  const [managingUnavailTeacher, setManagingUnavailTeacher] = useState<Teacher | null>(null);

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const enabledDays = settings.days.filter(d => d.enabled);
  const periods = settings.periods;

  // Extract distinct grade levels from existing sections and primaryGradeLevels
  const activeGradeLevels = Array.from(
    new Set([...primaryGradeLevels, ...sections.map(s => s.gradeLevel)])
  );

  // Handler for saving teacher
  const handleSaveTeacher = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value;
    const specialtyInput = (form.elements.namedItem('specialty') as HTMLInputElement).value;
    const maxWeeklyPeriods = parseInt(
      (form.elements.namedItem('maxWeeklyPeriods') as HTMLInputElement).value,
      10
    );
    const color = (form.elements.namedItem('color') as HTMLInputElement).value;

    const selectedSubjectNames = subjects
      .filter(s => teacherSelectedSubjectIds.includes(s.id))
      .map(s => s.name);

    const finalSpecialty =
      specialtyInput.trim() ||
      (selectedSubjectNames.length > 0 ? selectedSubjectNames.join(' + ') : 'عام');

    const finalTeachAllSections = teacherTeachAllSections;
    const finalAssignedSectionIds = teacherTeachAllSections ? [] : teacherSelectedSectionIds;

    const phoneInput = (form.elements.namedItem('phone') as HTMLInputElement)?.value?.trim() || '';

    if (editingTeacher) {
      onUpdateTeachers(
        teachers.map(t =>
          t.id === editingTeacher.id
            ? {
                ...t,
                name,
                phone: phoneInput || undefined,
                specialty: finalSpecialty,
                subjectIds: teacherSelectedSubjectIds,
                teachAllSections: finalTeachAllSections,
                assignedSectionIds: finalAssignedSectionIds,
                maxWeeklyPeriods,
                color,
              }
            : t
        )
      );
      showToast(`تم تحديث بيانات وتخصصات المعلم ${name} بنجاح`);
    } else {
      const newTeacher: Teacher = {
        id: `tch-${Math.random().toString(36).substring(2, 8)}`,
        name,
        phone: phoneInput || undefined,
        specialty: finalSpecialty,
        subjectIds: teacherSelectedSubjectIds,
        teachAllSections: finalTeachAllSections,
        assignedSectionIds: finalAssignedSectionIds,
        maxWeeklyPeriods,
        unavailableSlots: [],
        color,
      };
      onUpdateTeachers([...teachers, newTeacher]);
      showToast(`تمت إضافة المعلم الجديد ${name}`);
    }

    setIsTeacherModalOpen(false);
    setEditingTeacher(null);
  };

  // Handler for saving section
  const handleSaveSection = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const gradeLevel = (form.elements.namedItem('gradeLevel') as HTMLInputElement).value;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value;
    const color = (form.elements.namedItem('color') as HTMLInputElement).value;

    const displayName = `${gradeLevel} (${name})`;

    if (editingSection) {
      onUpdateSections(
        sections.map(s =>
          s.id === editingSection.id
            ? { ...s, gradeLevel, name, displayName, color }
            : s
        )
      );
      showToast(`تم تعديل بيانات الشعبة ${displayName}`);
    } else {
      const newSection: Section = {
        id: `sec-${Math.random().toString(36).substring(2, 8)}`,
        gradeLevel,
        name,
        displayName,
        color,
      };
      onUpdateSections([...sections, newSection]);

      // Automatically create subject assignments for new section using subject quotas!
      const newAssignmentsForSection: SubjectAssignment[] = [];
      subjects.forEach(sub => {
        const weekly = getSubjectWeeklyPeriodsForSection(sub, newSection);
        if (weekly > 0) {
          const teacher = teachers.find(t => t.subjectIds.includes(sub.id)) || teachers[0];
          newAssignmentsForSection.push({
            id: `asg-${newSection.id}-${sub.id}`,
            sectionId: newSection.id,
            subjectId: sub.id,
            teacherId: teacher?.id || teachers[0]?.id || '',
            weeklyPeriods: weekly,
            preferredRoomId: sub.requiresSpecialRoom ? rooms.find(r => r.type === sub.specialRoomType)?.id : undefined,
          });
        }
      });
      onUpdateAssignments([...assignments, ...newAssignmentsForSection]);
      showToast(`تمت إضافة الشعبة ${displayName} وتوليد خطة حصصها آلياً`);
    }

    setIsSectionModalOpen(false);
    setEditingSection(null);
  };

  // Handler for saving subject
  const handleSaveSubject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value;
    const shortCode = (form.elements.namedItem('shortCode') as HTMLInputElement).value;
    const weeklyPeriodsDefault = parseInt(
      (form.elements.namedItem('weeklyPeriods') as HTMLInputElement).value,
      10
    );
    const requiresSpecialRoom = (form.elements.namedItem('requiresRoom') as HTMLInputElement).checked;
    const specialRoomType = (form.elements.namedItem('roomType') as HTMLSelectElement)
      .value as SpecialRoom['type'];
    const color = (form.elements.namedItem('color') as HTMLInputElement).value;

    if (editingSubject) {
      onUpdateSubjects(
        subjects.map(s =>
          s.id === editingSubject.id
            ? {
                ...s,
                name,
                shortCode,
                weeklyPeriodsDefault,
                requiresSpecialRoom,
                specialRoomType: requiresSpecialRoom ? specialRoomType : undefined,
                color,
              }
            : s
        )
      );
      showToast(`تم تحديث المادة ${name}`);
    } else {
      const newSubject: Subject = {
        id: `sub-${Math.random().toString(36).substring(2, 8)}`,
        name,
        shortCode,
        weeklyPeriodsDefault,
        requiresSpecialRoom,
        specialRoomType: requiresSpecialRoom ? specialRoomType : undefined,
        color,
        gradeQuotas: {},
      };
      onUpdateSubjects([...subjects, newSubject]);
      showToast(`تمت إضافة المادة الجديدة ${name}`);
    }

    setIsSubjectModalOpen(false);
    setEditingSubject(null);
  };

  // Handler for updating class-specific quota in the matrix
  const handleUpdateGradeQuota = (subjectId: string, gradeLevel: string, periods: number) => {
    const updated = subjects.map(s => {
      if (s.id === subjectId) {
        return {
          ...s,
          gradeQuotas: {
            ...(s.gradeQuotas || {}),
            [gradeLevel]: Math.max(0, periods),
          },
        };
      }
      return s;
    });
    onUpdateSubjects(updated);
  };

  // Handler to sync grade quotas into actual section assignments
  const handleSyncQuotasToAssignments = () => {
    const newAssignments: SubjectAssignment[] = [];

    sections.forEach(sec => {
      subjects.forEach(sub => {
        const weekly = getSubjectWeeklyPeriodsForSection(sub, sec);
        if (weekly > 0) {
          // Check if existing assignment exists to preserve assigned teacher
          const existing = assignments.find(
            a => a.sectionId === sec.id && a.subjectId === sub.id
          );
          const teacherId =
            existing?.teacherId ||
            teachers.find(t => t.subjectIds.includes(sub.id))?.id ||
            teachers[0]?.id ||
            '';

          newAssignments.push({
            id: existing?.id || `asg-${sec.id}-${sub.id}`,
            sectionId: sec.id,
            subjectId: sub.id,
            teacherId,
            weeklyPeriods: weekly,
            preferredRoomId: existing?.preferredRoomId || (sub.requiresSpecialRoom ? rooms.find(r => r.type === sub.specialRoomType)?.id : undefined),
          });
        }
      });
    });

    onUpdateAssignments(newAssignments);
    showToast('تمت مزامنة خطة الحصص وتحديث كافة شعب المدرسة بنجاح');
  };

  // Reset to official Iraqi primary school curriculum plan
  const handleResetToIraqiCurriculum = () => {
    if (confirm('هل تريد استعادة خطة المواد المعتمدة لوزارة التربية العراقية (المرحلة الابتدائية)؟')) {
      onUpdateSubjects(initialSubjects);
      handleSyncQuotasToAssignments();
      showToast('تم تعيين الخطة المعتمدة لوزارة التربية العراقية بنجاح');
    }
  };

  // Handler for saving special room
  const handleSaveRoom = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value;
    const code = (form.elements.namedItem('code') as HTMLInputElement).value;
    const type = (form.elements.namedItem('type') as HTMLSelectElement).value as SpecialRoom['type'];
    const color = (form.elements.namedItem('color') as HTMLInputElement).value;

    if (editingRoom) {
      onUpdateRooms(
        rooms.map(r =>
          r.id === editingRoom.id ? { ...r, name, code, type, color } : r
        )
      );
    } else {
      const newRoom: SpecialRoom = {
        id: `room-${Math.random().toString(36).substring(2, 8)}`,
        name,
        code,
        type,
        color,
      };
      onUpdateRooms([...rooms, newRoom]);
    }

    setIsRoomModalOpen(false);
    setEditingRoom(null);
  };

  // Toggle teacher unavailable slot
  const toggleTeacherSlot = (day: DayOfWeek, periodNumber: number) => {
    if (!managingUnavailTeacher) return;

    const exists = managingUnavailTeacher.unavailableSlots?.some(
      u => u.day === day && u.periodNumber === periodNumber
    );

    let updatedSlots: TeacherUnavailableSlot[];
    if (exists) {
      updatedSlots = managingUnavailTeacher.unavailableSlots.filter(
        u => !(u.day === day && u.periodNumber === periodNumber)
      );
    } else {
      updatedSlots = [
        ...(managingUnavailTeacher.unavailableSlots || []),
        { day, periodNumber, reason: 'محظور مسبقاً' },
      ];
    }

    const updatedTeacher = { ...managingUnavailTeacher, unavailableSlots: updatedSlots };
    setManagingUnavailTeacher(updatedTeacher);
    onUpdateTeachers(
      teachers.map(t => (t.id === updatedTeacher.id ? updatedTeacher : t))
    );
  };

  // Auto assign helper
  const handleAutoAssign = () => {
    const generated = generateDefaultAssignments(sections, subjects, teachers);
    onUpdateAssignments(generated);
    showToast('تم الإسناد التلقائي لكافة المواد والمعلمين بنجاح');
  };

  return (
    <div className="space-y-6">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="p-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Action Bar for Step 1 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="w-5 h-5" />
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              الخطوة الأولى: إدخال البيانات الأساسية (Data Input Hub)
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-200">
              المرحلة الابتدائية (العراق)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            أدخل أو عدّل المعلمين والشعب المسندة لهم، صفوف وشعب المدرسة، والحصص الأسبوعية لكل مادة.
          </p>
        </div>

        {onNavigateTab && (
          <button
            onClick={() => onNavigateTab('dashboard')}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <span>الانتقال إلى الخطوة 2: التوليد الذكي</span>
            <Sparkles className="w-4 h-4 text-amber-300" />
          </button>
        )}
      </div>

      {/* 3 Prominent Primary Tabs requested for Step 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          onClick={() => setActiveSubTab('teachers')}
          className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between cursor-pointer ${
            activeSubTab === 'teachers'
              ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${activeSubTab === 'teachers' ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-700'}`}>
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900">1. إدخال المعلمين والشعب المحددة</div>
              <div className="text-[11px] text-slate-500">الاسم، المواد المسندة، الشعب المحددة ({teachers.length})</div>
            </div>
          </div>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${activeSubTab === 'teachers' ? 'bg-indigo-200 text-indigo-900' : 'bg-slate-100 text-slate-600'}`}>
            {teachers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('sections')}
          className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between cursor-pointer ${
            activeSubTab === 'sections'
              ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${activeSubTab === 'sections' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700'}`}>
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900">2. إدخال الصفوف والشعب</div>
              <div className="text-[11px] text-slate-500">الصفوف (الأول إلى السادس) ({sections.length} شعبة)</div>
            </div>
          </div>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${activeSubTab === 'sections' ? 'bg-blue-200 text-blue-900' : 'bg-slate-100 text-slate-600'}`}>
            {sections.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('quotas')}
          className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between cursor-pointer ${
            activeSubTab === 'quotas'
              ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${activeSubTab === 'quotas' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'}`}>
              <TableProperties className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900">3. تحديد الحصص الأسبوعية للمواد</div>
              <div className="text-[11px] text-slate-500">أنصبة الحصص لكل مادة ولكل صف</div>
            </div>
          </div>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${activeSubTab === 'quotas' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-100 text-slate-600'}`}>
            {subjects.length} مادة
          </span>
        </button>
      </div>

      {/* Secondary Tools: Additional advanced options */}
      <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
        <span>خيارات إضافية:</span>
        <button
          onClick={() => setActiveSubTab('subjects')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeSubTab === 'subjects' ? 'bg-slate-800 text-white' : 'hover:bg-slate-200 text-slate-600'}`}
        >
          المواد الدراسية ({subjects.length})
        </button>
        <button
          onClick={() => setActiveSubTab('rooms')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeSubTab === 'rooms' ? 'bg-slate-800 text-white' : 'hover:bg-slate-200 text-slate-600'}`}
        >
          القاعات والمعامل ({rooms.length})
        </button>
        <button
          onClick={() => setActiveSubTab('assignments')}
          className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeSubTab === 'assignments' ? 'bg-slate-800 text-white' : 'hover:bg-slate-200 text-slate-600'}`}
        >
          مصفوفة الإسناد اليدوي ({assignments.length})
        </button>
      </div>

      {/* SUB-TAB 1: TEACHERS */}
      {activeSubTab === 'teachers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">قائمة المعلمين والأنصبة</h3>
              <p className="text-xs text-slate-500">
                إدارة أسماء المعلمين، التخصصات، الأنصبة الأسبوعية، الأوقات المحظورة، وحذف المعلمين بأمان.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingTeacher(null);
                setTeacherSelectedSubjectIds(subjects.length > 0 ? [subjects[0].id] : []);
                setTeacherTeachAllSections(true);
                setTeacherSelectedSectionIds([]);
                setIsTeacherModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة معلم جديد</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teachers.map(teacher => {
              const assignedCount = assignments
                .filter(a => a.teacherId === teacher.id)
                .reduce((acc, a) => acc + a.weeklyPeriods, 0);

              const scheduledSlotsCount = slots.filter(s => s.teacherId === teacher.id).length;
              const unavailCount = teacher.unavailableSlots?.length || 0;

              return (
                <div
                  key={teacher.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-sm shrink-0"
                        style={{ backgroundColor: teacher.color }}
                      >
                        {teacher.name.substring(0, 2)}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 leading-tight">
                          {teacher.name}
                        </h4>
                        <span className="text-xs text-slate-500 font-medium">
                          {teacher.specialty}
                        </span>
                        {/* Multi-subject badges */}
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          {teacher.subjectIds && teacher.subjectIds.length > 1 && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                              تخصص متعدد ({teacher.subjectIds.length} مواد)
                            </span>
                          )}
                          {teacher.subjectIds?.map(subId => {
                            const sub = subjects.find(s => s.id === subId);
                            if (!sub) return null;
                            return (
                              <span
                                key={subId}
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-800"
                                style={{
                                  backgroundColor: `${sub.color}20`,
                                  borderColor: sub.color,
                                  borderWidth: '1px',
                                }}
                              >
                                {sub.name}
                              </span>
                            );
                          })}
                          {(!teacher.subjectIds || teacher.subjectIds.length === 0) && (
                            <span className="text-[10px] text-amber-600 font-medium">
                              لم تُحدد مواد بعد
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setEditingTeacher(teacher);
                          setTeacherSelectedSubjectIds(teacher.subjectIds || []);
                          setTeacherTeachAllSections(teacher.teachAllSections !== false);
                          setTeacherSelectedSectionIds(teacher.assignedSectionIds || []);
                          setIsTeacherModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                        title="تعديل بيانات وتخصصات وشعب المعلم"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setTeacherToDelete(teacher)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                        title="حذف المعلم مع تأكيد أمني"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 text-xs space-y-1.5 border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">النصاب الأسبوعي:</span>
                      <span className="font-bold text-slate-800">{teacher.maxWeeklyPeriods} حصة</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">الحصص المسندة في الخطة:</span>
                      <span className="font-semibold text-indigo-700">{assignedCount} حصة</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">الحصص الفعلية بالجدول:</span>
                      <span className="font-mono text-slate-700 font-bold">{scheduledSlotsCount} حصة</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">الأوقات المحظورة:</span>
                      <span className="font-medium text-amber-700">
                        {unavailCount > 0 ? `${unavailCount} حصص محظورة` : 'متاح طوال الأسبوع'}
                      </span>
                    </div>
                    {teacher.phone && (
                      <div className="flex justify-between items-center text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded-md border border-emerald-200">
                        <span className="text-[11px] font-semibold flex items-center gap-1 text-emerald-700">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>رقم الهاتف:</span>
                        </span>
                        <span className="font-mono font-bold text-xs dir-ltr">{teacher.phone}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/60">
                      <span className="text-slate-500">الشعب المكلف بها:</span>
                      {teacher.teachAllSections !== false && (!teacher.assignedSectionIds || teacher.assignedSectionIds.length === 0) ? (
                        <span className="text-slate-700 font-semibold text-[11px]">كافة شعب المدرسة (عام)</span>
                      ) : (
                        <span
                          className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[10px] truncate max-w-[170px]"
                          title={teacher.assignedSectionIds?.map(id => sections.find(s => s.id === id)?.displayName).filter(Boolean).join('، ')}
                        >
                          {teacher.assignedSectionIds?.map(id => sections.find(s => s.id === id)?.displayName).filter(Boolean).join('، ') || 'لم تُحدد شعب'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {scheduledSlotsCount > 0 && (
                      <a
                        href={generateTeacherWhatsAppLink(teacher, slots, sections, subjects, settings)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                        title={`إرسال جدول ${teacher.name} الأسبوعي وتواقيت الحصص مباشرة عبر الواتساب`}
                      >
                        <MessageCircle className="w-3.5 h-3.5 fill-white" />
                        <span>إرسال الجدول عبر الواتساب</span>
                      </a>
                    )}

                    <button
                      onClick={() => setManagingUnavailTeacher(teacher)}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>تحديد الأوقات المحظورة للمعلم</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SECTIONS */}
      {activeSubTab === 'sections' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">قائمة الصفوف والشعب المدرسية</h3>
              <p className="text-xs text-slate-500">
                إضافة وحذف الشعب مع المسح التلقائي الآمن لكافة الحصص المرتبطة بها في الجدول.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingSection(null);
                setIsSectionModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة شعبة جديدة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sections.map(sec => {
              const secSlotsCount = slots.filter(s => s.sectionId === sec.id).length;
              const secAssignmentsCount = assignments.filter(a => a.sectionId === sec.id).length;

              return (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: sec.color }}
                      />
                      <h4 className="font-bold text-sm text-slate-900">{sec.displayName}</h4>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingSection(sec);
                          setIsSectionModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                        title="تعديل بيانات الشعبة"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setSectionToDelete(sec)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                        title="حذف الشعبة ومسح حصصها"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 space-y-1.5 p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <div>المرحلة: <strong className="text-slate-800">{sec.gradeLevel}</strong></div>
                    <div>اسم الشعبة: <strong className="text-slate-800">{sec.name}</strong></div>
                    <div>الحصص المجدولة: <strong className="text-indigo-700 font-bold">{secSlotsCount} حصة</strong></div>
                    <div>المواد المسندة: <strong className="text-slate-700">{secAssignmentsCount} مادة</strong></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CLASS-SPECIFIC SUBJECT QUOTAS (NEW FEATURE) */}
      {activeSubTab === 'quotas' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-md bg-indigo-600 text-white">
                  <TableProperties className="w-4 h-4" />
                </span>
                <h3 className="text-base font-bold text-indigo-950">
                  خطة توزيع الحصص الأسبوعية المعتمدة لكل صف دراسي (من الأول حتى السادس الابتدائي)
                </h3>
              </div>
              <p className="text-xs text-indigo-800 mt-1">
                تخصيص عدد الحصص الأسبوعية لكل مادة دراسية على حدة لكل صف (مثال: القراءة 8 حصص للأول و 5 حصص للسادس، الإنكليزي 2 للأول و 4 للرابع، والاجتماعيات من الرابع فقط).
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleResetToIraqiCurriculum}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-indigo-900 border border-indigo-200 text-xs font-bold transition shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>الخطة الرسمية لوزارة التربية العراقية</span>
              </button>

              <button
                onClick={handleSyncQuotasToAssignments}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تطبيق وتحديث كافة الشعب</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-800 text-white font-bold text-xs">
                    <th className="p-3 text-right pr-4 border-l border-slate-700 min-w-[200px]">
                      المادة الدراسية / المقرر
                    </th>
                    {primaryGradeLevels.map(grade => (
                      <th key={grade} className="p-3 border-l border-slate-700 min-w-[110px]">
                        {grade}
                      </th>
                    ))}
                    <th className="p-3 border-l border-slate-700 w-24">المعدل العام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {subjects.map(subject => {
                    return (
                      <tr key={subject.id} className="hover:bg-slate-50/70">
                        {/* Subject info */}
                        <td className="p-3 text-right pr-4 font-bold text-slate-900 border-l border-slate-200 bg-slate-50/50">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: subject.color }}
                            />
                            <span>{subject.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({subject.shortCode})
                            </span>
                          </div>
                        </td>

                        {/* Grade Quotas Cells */}
                        {primaryGradeLevels.map(grade => {
                          const periodsCount =
                            subject.gradeQuotas && grade in subject.gradeQuotas
                              ? subject.gradeQuotas[grade]
                              : subject.weeklyPeriodsDefault;

                          const isZero = periodsCount === 0;

                          return (
                            <td
                              key={grade}
                              className={`p-2 border-l border-slate-200 transition ${
                                isZero ? 'bg-slate-50/70' : ''
                              }`}
                            >
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateGradeQuota(subject.id, grade, periodsCount - 1)
                                  }
                                  className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center"
                                  title="إنقاص حصة"
                                >
                                  -
                                </button>

                                <input
                                  type="number"
                                  min="0"
                                  max="12"
                                  value={periodsCount}
                                  onChange={e =>
                                    handleUpdateGradeQuota(
                                      subject.id,
                                      grade,
                                      parseInt(e.target.value, 10) || 0
                                    )
                                  }
                                  className={`w-10 h-7 text-center rounded-md font-bold font-mono text-xs border ${
                                    isZero
                                      ? 'bg-slate-100 text-slate-400 border-slate-200'
                                      : 'bg-white text-indigo-700 border-indigo-200 shadow-2xs'
                                  }`}
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateGradeQuota(subject.id, grade, periodsCount + 1)
                                  }
                                  className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center"
                                  title="زيادة حصة"
                                >
                                  +
                                </button>
                              </div>

                              {isZero && (
                                <span className="text-[9px] text-slate-400 block mt-0.5">
                                  غير مقررة
                                </span>
                              )}
                            </td>
                          );
                        })}

                        {/* Average / Default */}
                        <td className="p-3 border-l border-slate-200 text-slate-500 font-bold font-mono">
                          {subject.weeklyPeriodsDefault} حصص
                        </td>
                      </tr>
                    );
                  })}

                  {/* Summary Row: Total periods per grade */}
                  <tr className="bg-indigo-900 text-white font-bold text-xs">
                    <td className="p-3 text-right pr-4 border-l border-indigo-800">
                      مجموع الحصص الأسبوعية للصف:
                    </td>
                    {primaryGradeLevels.map(grade => {
                      const totalGradePeriods = subjects.reduce((sum, sub) => {
                        const count =
                          sub.gradeQuotas && grade in sub.gradeQuotas
                            ? sub.gradeQuotas[grade]
                            : sub.weeklyPeriodsDefault;
                        return sum + count;
                      }, 0);

                      return (
                        <td key={`total-${grade}`} className="p-3 border-l border-indigo-800 font-mono text-sm">
                          {totalGradePeriods} حصة
                        </td>
                      );
                    })}
                    <td className="p-3 border-l border-indigo-800 text-[11px] font-normal text-indigo-200">
                      30 كحد أقصى (6 يومياً)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              💡 <strong>ملاحظة هامة:</strong> بعد تعديل أنصبة المواد لأي صف، اضغط على زر <strong>"تطبيق وتحديث كافة الشعب"</strong> لتنعكس التعديلات فوراً على كافة فصول المدرسة ومصفوفة الإسناد.
            </span>
            <span className="font-bold text-indigo-700">الدوام الرسمي: 6 حصص يومياً</span>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: SUBJECTS */}
      {activeSubTab === 'subjects' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">قائمة المواد والمقررات الدراسية</h3>
              <p className="text-xs text-slate-500">
                إدارة المقررات، الحصص الأسبوعية، واحتياجات القاعات الخاصة (معامل علوم، حاسوب، صالات).
              </p>
            </div>
            <button
              onClick={() => {
                setEditingSubject(null);
                setIsSubjectModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مادة جديدة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {subjects.map(subject => (
              <div
                key={subject.id}
                className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-md"
                      style={{ backgroundColor: subject.color }}
                    />
                    <h4 className="font-bold text-sm text-slate-900">{subject.name}</h4>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingSubject(subject);
                        setIsSubjectModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setSubjectToDelete(subject)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="حذف المقرر ومسح حصصه بأمان"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-500 space-y-1">
                  <div>الرمز المختصر: <strong className="text-slate-800 font-mono">{subject.shortCode}</strong></div>
                  <div>الحصص الأسبوعية الافتراضية: <strong className="text-slate-800">{subject.weeklyPeriodsDefault} حصة</strong></div>
                  <div>
                    تخصيص الصفوف:{' '}
                    {subject.gradeQuotas ? (
                      <span className="text-emerald-700 font-medium">
                        مخصصة لكل صف (من 1 إلى 6)
                      </span>
                    ) : (
                      <span className="text-slate-400">موحدة لكافة الصفوف</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: ROOMS */}
      {activeSubTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">القاعات الخاصة والمختبرات</h3>
              <p className="text-xs text-slate-500">
                القاعات المشتركة الخاضعة لشرط منع التعارض (معامل العلوم، معامل الحاسوب، الصالات).
              </p>
            </div>
            <button
              onClick={() => {
                setEditingRoom(null);
                setIsRoomModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة قاعة خاصة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {rooms.map(room => (
              <div
                key={room.id}
                className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{room.name}</h4>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingRoom(room);
                        setIsRoomModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setRoomToDelete(room)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-500 space-y-1">
                  <div>الرمز: <strong className="font-mono text-slate-700">{room.code}</strong></div>
                  <div>النوع: <strong className="text-slate-700">{room.type}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 6: TEACHING ASSIGNMENTS MATRIX */}
      {activeSubTab === 'assignments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">مصفوفة إسناد المواد للمعلمين للشعب</h3>
              <p className="text-xs text-slate-500">
                تحديد المعلم المسؤول وعدد الحصص الأسبوعية لكل مادة في كل شعبة.
              </p>
            </div>
            <button
              onClick={handleAutoAssign}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs"
            >
              <Wand2 className="w-4 h-4" />
              <span>إسناد تلقائي ذكي وفق التخصصات والأنصبة</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">الشعبة</th>
                    <th className="p-3">المادة</th>
                    <th className="p-3">المعلم المسند</th>
                    <th className="p-3 text-center">الحصص أسبوعياً</th>
                    <th className="p-3">القاعة المفضلة</th>
                    <th className="p-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {assignments.map(asg => {
                    const section = sections.find(s => s.id === asg.sectionId);
                    const subject = subjects.find(s => s.id === asg.subjectId);

                    return (
                      <tr key={asg.id} className="hover:bg-slate-50/70">
                        <td className="p-3 font-bold text-slate-900">
                          {section?.displayName || asg.sectionId}
                        </td>
                        <td className="p-3 font-medium text-slate-800">
                          <span
                            className="inline-block w-2 h-2 rounded-full ml-1.5"
                            style={{ backgroundColor: subject?.color }}
                          />
                          {subject?.name || asg.subjectId}
                        </td>
                        <td className="p-3">
                          <select
                            value={asg.teacherId}
                            onChange={e => {
                              const newTeacherId = e.target.value;
                              onUpdateAssignments(
                                assignments.map(a =>
                                  a.id === asg.id ? { ...a, teacherId: newTeacherId } : a
                                )
                              );
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-indigo-500"
                          >
                            {teachers.map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({t.specialty})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="number"
                            min="1"
                            max="12"
                            value={asg.weeklyPeriods}
                            onChange={e => {
                              const val = parseInt(e.target.value, 10) || 1;
                              onUpdateAssignments(
                                assignments.map(a =>
                                  a.id === asg.id ? { ...a, weeklyPeriods: val } : a
                                )
                              );
                            }}
                            className="w-16 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-xs text-center font-bold font-mono"
                          />
                        </td>
                        <td className="p-3 text-slate-600">
                          {asg.preferredRoomId
                            ? rooms.find(r => r.id === asg.preferredRoomId)?.name
                            : 'فصل عادي'}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => {
                              onUpdateAssignments(assignments.filter(a => a.id !== asg.id));
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="حذف هذا الإسناد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE TEACHER */}
      {teacherToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">تأكيد حذف المعلم</h3>
                <p className="text-xs text-slate-500">عملية غير قابلة للتراجع</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 text-xs text-rose-950 space-y-2">
              <p>
                أنت على وشك حذف المعلم: <strong>{teacherToDelete.name}</strong> ({teacherToDelete.specialty})
              </p>
              <div className="text-[11px] text-rose-800 space-y-1">
                <p>• سيتم مسح كافة الحصص المسندة له في الجدول تلقائياً ({slots.filter(s => s.teacherId === teacherToDelete.id).length} حصة مجدولة).</p>
                <p>• سيتم إزالة كافة إسنادات المواد المرتبطة به في مصفوفة الإسناد.</p>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteTeacher(teacherToDelete.id);
                  setTeacherToDelete(null);
                  showToast(`تم حذف المعلم ${teacherToDelete.name} وإزالة كافة حصصه`);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition"
              >
                نعم، احذف المعلم ومسح حصصه
              </button>
              <button
                type="button"
                onClick={() => setTeacherToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE SECTION */}
      {sectionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">تأكيد مسح الشعبة الدراسية</h3>
                <p className="text-xs text-slate-500">حذف الشعبة وحصصها تلقائياً</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 text-xs text-rose-950 space-y-2">
              <p>
                أنت على وشك حذف الشعبة: <strong>{sectionToDelete.displayName}</strong>
              </p>
              <div className="text-[11px] text-rose-800 space-y-1">
                <p>• سيتم مسح كافة الحصص الخاصة بهذه الشعبة من الجدول المدرسي العام ({slots.filter(s => s.sectionId === sectionToDelete.id).length} حصة).</p>
                <p>• سيتم حذف كافة إسنادات المواد لهذه الشعبة ومسحها من سجلات المدرسة.</p>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteSection(sectionToDelete.id);
                  setSectionToDelete(null);
                  showToast(`تم مسح الشعبة ${sectionToDelete.displayName} وحصصها`);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition"
              >
                نعم، احذف الشعبة ومسح حصصها
              </button>
              <button
                type="button"
                onClick={() => setSectionToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE ROOM */}
      {roomToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">تأكيد حذف القاعة الخاصة</h3>
                <p className="text-xs text-slate-500">حذف القاعة ومسح ارتباطاتها بالحصص</p>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              هل أنت متأكد من حذف القاعة: <strong>{roomToDelete.name}</strong>؟ سيتم تحويل الحصص المقامة بها إلى قاعات عادية.
            </p>
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteRoom(roomToDelete.id);
                  setRoomToDelete(null);
                  showToast(`تم حذف القاعة ${roomToDelete.name}`);
                }}
                className="flex-1 py-2.5 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 transition"
              >
                نعم، احذف القاعة
              </button>
              <button
                type="button"
                onClick={() => setRoomToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-200 transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE SUBJECT */}
      {subjectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">تأكيد حذف المادة الدراسية</h3>
                <p className="text-xs text-slate-500">مسح المادة وحصصها من كافة الشعب</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 text-xs text-rose-950 space-y-2">
              <p>
                أنت على وشك حذف المقرر: <strong>{subjectToDelete.name}</strong>
              </p>
              <div className="text-[11px] text-rose-800 space-y-1">
                <p>• سيتم مسح كافة الحصص المقامة لهذه المادة في جدول المدرسة ({slots.filter(s => s.subjectId === subjectToDelete.id).length} حصة مجدولة).</p>
                <p>• سيتم إزالة إسناد هذه المادة من كافة المعلمين والشعب ومصفوفة الحصص.</p>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteSubject(subjectToDelete.id);
                  setSubjectToDelete(null);
                  showToast(`تم حذف مادة ${subjectToDelete.name} ومسح كافة حصصها`);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition"
              >
                نعم، احذف المادة ومسح حصصها
              </button>
              <button
                type="button"
                onClick={() => setSubjectToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEACHER MODAL (MULTI-SUBJECT ASSIGNMENT ENABLED) */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {editingTeacher ? 'تعديل بيانات وتخصصات المعلم' : 'إضافة معلم جديد وتحديد مواده'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  يدعم تحديد أكثر من مادة وتخصص للمعلم الواحد مع حساب النصاب الإجمالي آلياً
                </p>
              </div>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Users className="w-5 h-5" />
              </span>
            </div>

            <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">اسم المعلم الثلاثي / اللقب:</label>
                <input
                  name="name"
                  required
                  defaultValue={editingTeacher?.name || ''}
                  placeholder="مثال: أ. حيدر كاظم الربيعي"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  رقم الهاتف / الواتساب (اختياري - يدعم صيغة أرقام الهواتف العراقية 07xxxxxxxxx):
                </label>
                <div className="relative">
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={editingTeacher?.phone || ''}
                    placeholder="مثال: 07701234561 أو 07801234562"
                    dir="ltr"
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 font-mono text-right"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  يُستخدم لإرسال جدول الحصص الأسبوعي مباشرة للمعلم عبر الواتساب بنقرة واحدة.
                </span>
              </div>

              {/* Multi-Subject Interactive Selection */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>المواد والتخصصات المسندة (تخصصات متعددة):</span>
                  </label>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                    {teacherSelectedSubjectIds.length} مواد محددة
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  انقر على المواد التي يمكن للمعلم تدريسها. يتعامل محرك الجدول مع المعلم بناءً على كافة المواد المسندة إليه بنصابه الإجمالي بدون أي تعارض:
                </p>

                {/* Quick Multi-Subject Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-medium">خيارات شائعة:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const targets = subjects
                        .filter(s => s.name.includes('عربي') || s.name.includes('قراءة') || s.name.includes('إسلامية'))
                        .map(s => s.id);
                      setTeacherSelectedSubjectIds(targets);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'اللغة العربية والتربية الإسلامية';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                  >
                    عربي + إسلامية
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targets = subjects
                        .filter(s => s.name.includes('علوم') || s.name.includes('رياضيات'))
                        .map(s => s.id);
                      setTeacherSelectedSubjectIds(targets);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'الرياضيات والعلوم العامة';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                  >
                    علوم + رياضيات
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targets = subjects.filter(s => s.name.includes('إنكليزي')).map(s => s.id);
                      setTeacherSelectedSubjectIds(targets);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'اللغة الإنكليزية';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                  >
                    إنكليزي فقط
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targets = subjects
                        .filter(s => s.name.includes('اجتماعيات') || s.name.includes('عربي'))
                        .map(s => s.id);
                      setTeacherSelectedSubjectIds(targets);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'الاجتماعيات واللغة العربية';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                  >
                    اجتماعيات + عربي
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targets = subjects
                        .filter(s => s.name.includes('فنية') || s.name.includes('رياضة'))
                        .map(s => s.id);
                      setTeacherSelectedSubjectIds(targets);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'التربية الفنية والرياضية';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                  >
                    فنية + رياضة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTeacherSelectedSubjectIds(subjects.map(s => s.id));
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) input.value = 'معلم شامل (معلم الصف)';
                    }}
                    className="px-2 py-1 rounded-md text-[10px] bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 transition"
                  >
                    تحديد كافة المواد
                  </button>
                  {teacherSelectedSubjectIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTeacherSelectedSubjectIds([])}
                      className="px-2 py-1 rounded-md text-[10px] text-rose-600 hover:bg-rose-50 transition"
                    >
                      إلغاء التحديد
                    </button>
                  )}
                </div>

                {/* Grid of Subjects with checkboxes */}
                <div className="grid grid-cols-2 gap-2 pt-2 max-h-52 overflow-y-auto pr-1">
                  {subjects.map(sub => {
                    const isSelected = teacherSelectedSubjectIds.includes(sub.id);
                    return (
                      <button
                        type="button"
                        key={sub.id}
                        onClick={() => {
                          const next = isSelected
                            ? teacherSelectedSubjectIds.filter(id => id !== sub.id)
                            : [...teacherSelectedSubjectIds, sub.id];
                          setTeacherSelectedSubjectIds(next);
                          // Suggest specialty update
                          const names = subjects.filter(s => next.includes(s.id)).map(s => s.name);
                          const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                          if (input && names.length > 0) {
                            input.value = names.join(' + ');
                          }
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-xl text-right transition border ${
                          isSelected
                            ? 'bg-white border-indigo-600 shadow-xs ring-2 ring-indigo-500/20 text-slate-900 font-bold'
                            : 'bg-white/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span
                            className="w-3 h-3 rounded-md shrink-0"
                            style={{ backgroundColor: sub.color }}
                          />
                          <span className="truncate text-xs">{sub.name}</span>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {teacherSelectedSubjectIds.length === 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>تنبيه: يرجى تحديد مادة واحدة على الأقل لكي يتمكن محرك التوليد الآلي من إسناد الحصص للمعلم.</span>
                  </div>
                )}
              </div>

              {/* Specific Class & Section Assignment (Teacher-Class Mapping) */}
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <GraduationCap className="w-4 h-4 text-blue-600" />
                    <span>تحديد الصفوف والشعب المخصصة للمعلم:</span>
                  </label>
                  {!teacherTeachAllSections && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {teacherSelectedSectionIds.length} شعبة محددة
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  يمكنك حصر تدريس المعلم في صفوف وشعب دقيقة (مثال: أستاذ علي يدرس الرياضيات والعلوم للصفين [الخامس أ] و [الخامس ب] فقط). سيلتزم محرك التوليد الآلي بهذا التحديد بدقة.
                </p>

                {/* Scope Selection Radios */}
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                      teacherTeachAllSections
                        ? 'bg-white border-indigo-600 text-slate-900 shadow-2xs ring-1 ring-indigo-500/20'
                        : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="teachScope"
                      checked={teacherTeachAllSections}
                      onChange={() => setTeacherTeachAllSections(true)}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <span className="font-bold block text-xs">تدريس كل الشعب (عام)</span>
                      <span className="text-[10px] text-slate-400">متاح لكافة صفوف وشعب المدرسة</span>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                      !teacherTeachAllSections
                        ? 'bg-white border-blue-600 text-slate-900 shadow-2xs ring-1 ring-blue-500/20'
                        : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="teachScope"
                      checked={!teacherTeachAllSections}
                      onChange={() => setTeacherTeachAllSections(false)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-bold block text-xs">تحديد شعب مخصصة فقط</span>
                      <span className="text-[10px] text-slate-400">حصر المعلم في شعب معينة</span>
                    </div>
                  </label>
                </div>

                {/* Specific Section Checkboxes Grouped by Grade Level */}
                {!teacherTeachAllSections && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">اختر الشعب المكلف بتدريسها:</span>
                      <div className="flex gap-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setTeacherSelectedSectionIds(sections.map(s => s.id))}
                          className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition"
                        >
                          تحديد كافة الشعب
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeacherSelectedSectionIds([])}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                        >
                          إلغاء التحديد
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {primaryGradeLevels.map(grade => {
                        const gradeSections = sections.filter(s => s.gradeLevel === grade);
                        if (gradeSections.length === 0) return null;
                        const allGradeSelected = gradeSections.every(s => teacherSelectedSectionIds.includes(s.id));

                        return (
                          <div key={grade} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                              <span className="font-bold text-slate-800 text-[11px] flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                {grade}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (allGradeSelected) {
                                    setTeacherSelectedSectionIds(prev =>
                                      prev.filter(id => !gradeSections.some(gs => gs.id === id))
                                    );
                                  } else {
                                    const missing = gradeSections.map(gs => gs.id).filter(id => !teacherSelectedSectionIds.includes(id));
                                    setTeacherSelectedSectionIds(prev => [...prev, ...missing]);
                                  }
                                }}
                                className="text-[10px] font-semibold text-blue-600 hover:underline"
                              >
                                {allGradeSelected ? 'إلغاء شعب هذا الصف' : 'تحديد كل شعب الصف'}
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              {gradeSections.map(sec => {
                                const isChecked = teacherSelectedSectionIds.includes(sec.id);
                                return (
                                  <button
                                    type="button"
                                    key={sec.id}
                                    onClick={() => {
                                      setTeacherSelectedSectionIds(prev =>
                                        isChecked ? prev.filter(id => id !== sec.id) : [...prev, sec.id]
                                      );
                                    }}
                                    className={`flex items-center justify-between p-2 rounded-md text-right transition border text-[11px] ${
                                      isChecked
                                        ? 'bg-blue-50 border-blue-500 font-bold text-blue-950 shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 truncate">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: sec.color }}
                                      />
                                      <span className="truncate">{sec.displayName}</span>
                                    </div>
                                    <div
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                        isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                                      }`}
                                    >
                                      {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {teacherSelectedSectionIds.length === 0 && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>تنبيه: لم تحدد أي شعبة لهذا المعلم. يرجى اختيار شعبة واحدة على الأقل أو تفعيل "تدريس كل الشعب".</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700 block">
                    المسمى التخصصي (يظهر في الجدول والمطبوعات):
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const names = subjects
                        .filter(s => teacherSelectedSubjectIds.includes(s.id))
                        .map(s => s.name);
                      const input = document.getElementById('teacher-specialty-field') as HTMLInputElement;
                      if (input) {
                        input.value = names.length > 0 ? names.join(' + ') : 'عام';
                      }
                    }}
                    className="text-[10px] text-indigo-600 font-bold hover:underline"
                  >
                    مزامنة مع المواد المحددة ↻
                  </button>
                </div>
                <input
                  id="teacher-specialty-field"
                  name="specialty"
                  required
                  defaultValue={
                    editingTeacher?.specialty ||
                    (teacherSelectedSubjectIds.length > 0
                      ? subjects.filter(s => teacherSelectedSubjectIds.includes(s.id)).map(s => s.name).join(' + ')
                      : 'اللغة العربية والتربية الإسلامية')
                  }
                  placeholder="مثال: اللغة العربية والتربية الإسلامية"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">الحد الأقصى للنصاب الأسبوعي (حصص):</label>
                  <input
                    type="number"
                    name="maxWeeklyPeriods"
                    required
                    min="1"
                    max="35"
                    defaultValue={editingTeacher?.maxWeeklyPeriods || 24}
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">يشمل كافة المواد المسندة</span>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">اللون المميز في الجدول:</label>
                  <input
                    type="color"
                    name="color"
                    defaultValue={editingTeacher?.color || '#0284c7'}
                    className="w-full h-10 rounded-lg cursor-pointer border border-slate-200 p-1 bg-slate-50"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2 border-t border-slate-100">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition shadow-sm"
                >
                  حفظ بيانات وتخصصات المعلم
                </button>
                <button
                  type="button"
                  onClick={() => setIsTeacherModalOpen(false)}
                  className="px-5 py-3 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-200 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SECTION MODAL */}
      {isSectionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              {editingSection ? 'تعديل الشعبة' : 'إضافة شعبة جديدة'}
            </h3>
            <form onSubmit={handleSaveSection} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">المرحلة الدراسية / الصف:</label>
                <input
                  name="gradeLevel"
                  required
                  defaultValue={editingSection?.gradeLevel || 'الأول الابتدائي'}
                  placeholder="مثال: الأول الابتدائي أو السادس الابتدائي"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">اسم / رمز الشعبة:</label>
                <input
                  name="name"
                  required
                  defaultValue={editingSection?.name || 'أ'}
                  placeholder="مثال: أ أو ب أو 1"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">لون الشعبة:</label>
                <input
                  type="color"
                  name="color"
                  defaultValue={editingSection?.color || '#2563eb'}
                  className="w-16 h-9 rounded cursor-pointer border border-slate-200"
                />
              </div>
              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
                >
                  حفظ الشعبة
                </button>
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBJECT MODAL */}
      {isSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              {editingSubject ? 'تعديل المادة' : 'إضافة مادة جديدة'}
            </h3>
            <form onSubmit={handleSaveSubject} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">اسم المادة:</label>
                <input
                  name="name"
                  required
                  defaultValue={editingSubject?.name || ''}
                  placeholder="مثال: اللغة العربية (القراءة)"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">الرمز المختصر:</label>
                <input
                  name="shortCode"
                  required
                  defaultValue={editingSubject?.shortCode || ''}
                  placeholder="مثال: عربي"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">عدد الحصص الأسبوعية الافتراضي:</label>
                <input
                  type="number"
                  name="weeklyPeriods"
                  required
                  min="1"
                  max="12"
                  defaultValue={editingSubject?.weeklyPeriodsDefault || 5}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    name="requiresRoom"
                    defaultChecked={editingSubject?.requiresSpecialRoom || false}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span>تتطلب قاعة خاصة (معمل علوم / مرسم / ملعب)</span>
                </label>
                <div>
                  <label className="text-slate-600 block mb-1">نوع القاعة المطلوبة:</label>
                  <select
                    name="roomType"
                    defaultValue={editingSubject?.specialRoomType || 'science_lab'}
                    className="w-full p-2 rounded border border-slate-200 bg-slate-50 text-slate-800"
                  >
                    <option value="science_lab">معمل علوم</option>
                    <option value="computer_lab">مختبر حاسب آلي</option>
                    <option value="sports_hall">صالة / ملعب رياضي</option>
                    <option value="art_room">مرسم فنون</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">لون المادة:</label>
                <input
                  type="color"
                  name="color"
                  defaultValue={editingSubject?.color || '#0284c7'}
                  className="w-16 h-9 rounded cursor-pointer border border-slate-200"
                />
              </div>
              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
                >
                  حفظ المادة
                </button>
                <button
                  type="button"
                  onClick={() => setIsSubjectModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPECIAL ROOM MODAL */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              {editingRoom ? 'تعديل القاعة الخاصة' : 'إضافة قاعة خاصة'}
            </h3>
            <form onSubmit={handleSaveRoom} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">اسم القاعة / المعمل:</label>
                <input
                  name="name"
                  required
                  defaultValue={editingRoom?.name || ''}
                  placeholder="مثال: مختبر العلوم والوسائل"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">كود القاعة:</label>
                <input
                  name="code"
                  required
                  defaultValue={editingRoom?.code || ''}
                  placeholder="مثال: معمل-علوم"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">نوع القاعة:</label>
                <select
                  name="type"
                  defaultValue={editingRoom?.type || 'science_lab'}
                  className="w-full p-2 rounded border border-slate-200 bg-slate-50 text-slate-800"
                >
                  <option value="science_lab">معمل علوم</option>
                  <option value="computer_lab">مختبر حاسوب</option>
                  <option value="sports_hall">ساحة / ملعب رياضي</option>
                  <option value="art_room">مرسم فنون ونشاط</option>
                  <option value="general">قاعة عامة</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">لون القاعة:</label>
                <input
                  type="color"
                  name="color"
                  defaultValue={editingRoom?.color || '#0284c7'}
                  className="w-16 h-9 rounded cursor-pointer border border-slate-200"
                />
              </div>
              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
                >
                  حفظ القاعة
                </button>
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEACHER UNAVAILABLE SLOTS INTERACTIVE MATRIX MODAL */}
      {managingUnavailTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  الأوقات والحصص المحظورة للمعلم: {managingUnavailTeacher.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  انقر على أي حصة لحظرها أو إتاحتها للمعلم. لن يقوم النظام بإسناد أي حصة له في الأوقات المحظورة.
                </p>
              </div>
              <button
                onClick={() => setManagingUnavailTeacher(null)}
                className="text-slate-400 hover:text-slate-600 text-base"
              >
                ✕
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-2.5 border-l border-slate-200">اليوم</th>
                    {periods.map(p => (
                      <th key={p.periodNumber} className="p-2.5 border-l border-slate-200">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {enabledDays.map(day => (
                    <tr key={day.id} className="hover:bg-slate-50">
                      <td className="p-2 font-bold bg-slate-50 border-l border-slate-200 text-slate-800">
                        {day.name}
                      </td>

                      {periods.map(period => {
                        const isBlocked = managingUnavailTeacher.unavailableSlots?.some(
                          u => u.day === day.id && u.periodNumber === period.periodNumber
                        );

                        return (
                          <td
                            key={period.periodNumber}
                            onClick={() => toggleTeacherSlot(day.id, period.periodNumber)}
                            className={`p-2 border-l border-slate-200 cursor-pointer select-none transition ${
                              isBlocked
                                ? 'bg-rose-100 text-rose-800 font-bold hover:bg-rose-200'
                                : 'bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {isBlocked ? (
                              <span className="block text-[11px] font-bold">🚫 محظور</span>
                            ) : (
                              <span className="block text-[10px] text-slate-400">متاح</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                الحصص المحظورة حالياً:{' '}
                <strong className="text-rose-600">
                  {managingUnavailTeacher.unavailableSlots?.length || 0}
                </strong>
              </span>
              <button
                onClick={() => setManagingUnavailTeacher(null)}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition"
              >
                حفظ وإغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
