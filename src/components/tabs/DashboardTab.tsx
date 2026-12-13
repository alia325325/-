import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Play,
  Printer,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ConflictIssue,
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
  TimetableGenerationResult,
  TimetableSlot,
} from '../../types/timetable.ts';
import { generateTimetable } from '../../services/timetableSolver.ts';
import { exportDatabaseBackup, exportTimetableToCSV } from '../../services/storageService.ts';

interface Props {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  assignments: SubjectAssignment[];
  slots: TimetableSlot[];
  conflicts: ConflictIssue[];
  onSlotsUpdated: (newSlots: TimetableSlot[], result?: TimetableGenerationResult) => void;
  onFullAutoGenerate?: (preserveLocked?: boolean, reassign?: boolean) => { slots: TimetableSlot[]; result: TimetableGenerationResult };
  onNavigateTab: (tab: 'editor' | 'export_hub' | 'school_data' | 'settings') => void;
}

export const DashboardTab: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  rooms,
  assignments,
  slots,
  conflicts,
  onSlotsUpdated,
  onFullAutoGenerate,
  onNavigateTab,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [preserveLocked, setPreserveLocked] = useState(false);
  const [autoReassign, setAutoReassign] = useState(true);
  const [lastResult, setLastResult] = useState<TimetableGenerationResult | null>(null);

  // Compute total periods needed
  const totalPeriodsNeeded = assignments.reduce((acc, a) => acc + a.weeklyPeriods, 0);
  const totalAssignedPeriods = slots.length;
  const completionPercentage = totalPeriodsNeeded > 0
    ? Math.min(100, Math.round((totalAssignedPeriods / totalPeriodsNeeded) * 100))
    : 0;

  const lockedCount = slots.filter(s => s.isManualLocked).length;
  const multiSubjectTeachersCount = teachers.filter(t => (t.subjectIds?.length || 0) > 1).length;

  const handleGenerate = () => {
    setIsGenerating(true);

    // Run solver with microtask to allow loading state rendering
    setTimeout(() => {
      try {
        if (onFullAutoGenerate) {
          const { slots: newSlots, result } = onFullAutoGenerate(preserveLocked, autoReassign);
          onSlotsUpdated(newSlots, result);
          setLastResult(result);
        } else {
          const lockedSlotsToKeep = preserveLocked ? slots.filter(s => s.isManualLocked) : [];
          const { slots: newSlots, result } = generateTimetable(
            settings,
            sections,
            teachers,
            subjects,
            rooms,
            assignments,
            lockedSlotsToKeep
          );
          onSlotsUpdated(newSlots, result);
          setLastResult(result);
        }
      } catch (err) {
        console.error('Error generating timetable:', err);
      } finally {
        setIsGenerating(false);
      }
    }, 150);
  };

  // Compute teacher workload breakdown
  const teacherWorkloads = teachers.map(teacher => {
    const assignedCount = slots.filter(s => s.teacherId === teacher.id).length;
    const percentage = teacher.maxWeeklyPeriods > 0
      ? Math.round((assignedCount / teacher.maxWeeklyPeriods) * 100)
      : 0;
    return {
      teacher,
      assignedCount,
      percentage,
      isOverload: assignedCount > teacher.maxWeeklyPeriods,
    };
  });

  return (
    <div className="space-y-6">
      {/* Hero Action Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 md:p-8 shadow-sm border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5" />
                محرك التوليد الآلي الكامل (100% بدون أي تعارض)
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-500/30">
                <Calendar className="w-3.5 h-3.5" />
                توزيع أسبوعي متوازن (حصة يومياً للمادة وتجنب التكدس)
              </span>
              {multiSubjectTeachersCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-medium border border-emerald-500/30">
                  <Award className="w-3 h-3" />
                  {multiSubjectTeachersCount} معلمين بتخصصات متعددة
                </span>
              )}
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              {settings.schoolName}
            </h2>
            <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
              لا داعي لكتابة الجدول يدوياً مطلقاً! تقوم الإدارة فقط بتحديد المعلمين والشعب وأنصبة المواد. وبنقرة واحدة يقوم المحرك بنشر وتوزيع حصص المواد بانتظام على مدار الأسبوع (الأحد إلى الخميس) بمعدل حصة يومياً لكل مادة دون تجميع تجنباً لإرهاق الطلاب، مع الالتزام التام بكافة التخصصات المتعددة والشعب المحددة بدون أي تعارض.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoReassign}
                  onChange={e => setAutoReassign(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-indigo-500 w-4 h-4"
                />
                <span className="font-medium text-indigo-200">
                  إسناد المواد آلياً وفق التخصصات المتعددة والأنصبة قبل التوليد (موصى به)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={preserveLocked}
                  onChange={e => setPreserveLocked(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-indigo-500 w-4 h-4"
                />
                <span>تثبيت الحصص المقفلة يدوياً ({lockedCount})</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className={`flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-black shadow-lg transition-all active:scale-95 whitespace-nowrap ${
                isGenerating
                  ? 'bg-indigo-400 text-white cursor-wait'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/50 hover:shadow-indigo-700/50'
              }`}
            >
              {isGenerating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>جاري حل القيود وبناء الجدول كاملاً...</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-white" />
                  <span>توليد الجدول آلياً 100% بنقرة واحدة</span>
                </>
              )}
            </button>

            <button
              onClick={() => onNavigateTab('export_hub')}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition border border-white/15 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>مركز الطباعة والتصدير (A2 / A4)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Solver Result or Conflicts Notification */}
      {lastResult && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            lastResult.success
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}
        >
          {lastResult.success ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 text-xs">
            <div className="font-bold text-sm">
              {lastResult.success ? 'ضمان خلو الجدول من التعارضات بنسبة 100%' : 'تقرير توليد الجدول'}
            </div>
            <p className="leading-relaxed">{lastResult.message}</p>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
              <span>زمن المعالجة: <strong className="tabular-nums font-mono text-slate-800">{lastResult.executionTimeMs}ms</strong></span>
              <span>·</span>
              <span>الحصص المسندة: <strong className="tabular-nums font-mono text-slate-800">{lastResult.totalSlotsAssigned}</strong> من <strong className="tabular-nums font-mono text-slate-800">{lastResult.totalSlotsNeeded}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Critical Conflicts Warning if any manual edit caused conflicts */}
      {conflicts.length > 0 && !lastResult?.success && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>يوجد {conflicts.length} تنبيه تعارض بحاجة إلى معالجة:</span>
            </div>
            <button
              onClick={() => onNavigateTab('editor')}
              className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition"
            >
              فتح المحرر التفاعلي للحل
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs pr-2">
            {conflicts.map(c => (
              <div key={c.id} className="p-2 rounded-lg bg-white/80 border border-rose-100 flex items-center justify-between">
                <div>
                  <span className="font-bold text-rose-950">{c.title}:</span>{' '}
                  <span className="text-rose-800">{c.description}</span>
                </div>
                <span className="text-[10px] text-rose-600 font-mono">حصة {c.periodNumber}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">هيئة التدريس</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            {teachers.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">معلماً معتمداً</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">الشعب والصفوف</span>
            <GraduationCap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            {sections.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">شعبة دراسية</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">المواد الدراسية</span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            {subjects.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">مادة ومقرر</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">المعامل والقاعات</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            {rooms.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">قاعة ومختبر خاص</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">إجمالي الحصص</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 tabular-nums">
            {totalAssignedPeriods} / {totalPeriodsNeeded}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">حصة أسبوعياً</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">نسبة الإنجاز</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 tabular-nums">
            {completionPercentage}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {conflicts.length === 0 ? 'بدون تعارضات' : `${conflicts.length} تعارض`}
          </p>
        </div>
      </div>

      {/* Main Grid: Teacher Workloads & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Teacher Workload Balance */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                موازنة وتوزيع أنصبة المعلمين (Teacher Quota Distribution)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة الحصص المسندة لكل معلم مقارنة بالحد الأقصى لنصابه الأسبوعي
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('school_data')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>تعديل الأنصبة</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
            {teacherWorkloads.map(({ teacher, assignedCount, percentage, isOverload }) => (
              <div
                key={teacher.id}
                className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: teacher.color }}
                    />
                    <span className="font-bold text-xs text-slate-900 truncate max-w-[140px]">
                      {teacher.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {teacher.specialty}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">الحصص المسندة:</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isOverload ? 'text-rose-600' : 'text-slate-800'
                      }`}
                    >
                      {assignedCount} / {teacher.maxWeeklyPeriods} حصة
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOverload
                          ? 'bg-rose-500'
                          : percentage >= 90
                          ? 'bg-emerald-500'
                          : 'bg-indigo-600'
                      }`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>

                {teacher.unavailableSlots?.length > 0 && (
                  <div className="text-[10px] text-amber-700 font-medium">
                    لديه {teacher.unavailableSlots.length} أوقات محظورة مجدولة
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Quick Links & Local Offline Tools */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
              إجراءات سريعة وتصدير محلي
            </h3>

            <div className="space-y-2.5 text-xs">
              <button
                onClick={() => onNavigateTab('editor')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold transition"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span>المحرر التفاعلي وتعديل الحصص</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 text-slate-400" />
              </button>

              <button
                onClick={() => onNavigateTab('export_hub')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-200 text-indigo-900 font-semibold transition"
              >
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-indigo-700" />
                  <span>طباعة الجدول العام الشامل (A2)</span>
                </div>
                <span className="text-[10px] bg-indigo-200/80 px-1.5 py-0.5 rounded text-indigo-800">
                  لوحة المدرسة
                </span>
              </button>

              <button
                onClick={() => exportTimetableToCSV(slots, sections, teachers, subjects, settings)}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold transition"
              >
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>تصدير الحصص بصيغة Excel / CSV</span>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() =>
                  exportDatabaseBackup({
                    settings,
                    sections,
                    teachers,
                    subjects,
                    rooms,
                    assignments,
                    slots,
                    lastUpdated: new Date().toISOString(),
                  })
                }
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold transition"
              >
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-600" />
                  <span>حفظ نسخة احتياطية محلية (JSON)</span>
                </div>
                <span className="text-[10px] text-slate-500">حفظ محلي</span>
              </button>
            </div>
          </div>

          {/* Desktop & Offline Guarantee Box */}
          <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>جاهز للاستخدام بدون إنترنت 100%</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              كافة بياناتك، الجداول، والمعلمين محفوظة داخل جهازك محلياً. يمكنك استخدامه يومياً كبرنامج حاسوبي مكتبي وطباعة الجداول في أي وقت دون الحاجة لشبكة الإنترنت.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
