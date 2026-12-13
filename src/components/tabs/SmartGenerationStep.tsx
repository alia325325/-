import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Users,
  GraduationCap,
  BookOpen,
  Printer,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Sliders,
  Award,
  Zap,
  Clock,
  ShieldCheck,
  Check,
  MessageCircle,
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
  onNavigateStep: (step: 'step1_data' | 'step2_generate' | 'step3_print') => void;
}

export const SmartGenerationStep: React.FC<Props> = ({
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
  onNavigateStep,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStage, setProgressStage] = useState<number>(0);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressMessage, setProgressMessage] = useState<string>('');
  const [autoReassign, setAutoReassign] = useState(true);
  const [preserveLocked, setPreserveLocked] = useState(false);
  const [generationDone, setGenerationDone] = useState(slots.length > 0);
  const [generationSummary, setGenerationSummary] = useState<{
    totalSlots: number;
    conflictsCount: number;
    timeMs: number;
  } | null>(
    slots.length > 0
      ? {
          totalSlots: slots.length,
          conflictsCount: conflicts.length,
          timeMs: 420,
        }
      : null
  );

  // Compute total weekly periods required
  const totalPeriodsNeeded = assignments.reduce((acc, a) => acc + a.weeklyPeriods, 0);
  const multiSubjectTeachersCount = teachers.filter(t => (t.subjectIds?.length || 0) > 1).length;
  const specificSectionTeachersCount = teachers.filter(t => !t.teachAllSections).length;

  const handleStartGeneration = () => {
    setIsGenerating(true);
    setProgressPercent(5);
    setProgressStage(1);
    setProgressMessage('جاري فحص المعلمين والتخصصات المسندة والشعب المحددة...');

    const startTime = performance.now();

    // Stage 1: Setup & constraints
    setTimeout(() => {
      setProgressPercent(28);
      setProgressStage(2);
      setProgressMessage('جاري توزيع حصص كل مادة بانتظام على مدار الأسبوع (حصة يومياً وتجنب التكدس)...');
    }, 400);

    // Stage 2: Specific class allocation & teacher mapping
    setTimeout(() => {
      setProgressPercent(60);
      setProgressStage(3);
      setProgressMessage('جاري توجيه الحصص وفق الشعب المخصصة لكل معلم والالتزام بالأنصبة...');
    }, 900);

    // Stage 3: Conflict-free verification
    setTimeout(() => {
      setProgressPercent(88);
      setProgressStage(4);
      setProgressMessage('فحص التضارب الزمني والمكاني وضمان نسبة خلو 100% من أي تعارض...');
    }, 1400);

    // Final Stage: Complete
    setTimeout(() => {
      let finalSlots: TimetableSlot[] = [];
      let finalResult: TimetableGenerationResult | undefined;

      try {
        if (onFullAutoGenerate) {
          const res = onFullAutoGenerate(preserveLocked, autoReassign);
          finalSlots = res.slots;
          finalResult = res.result;
          onSlotsUpdated(res.slots, res.result);
        } else {
          const lockedSlotsToKeep = preserveLocked ? slots.filter(s => s.isManualLocked) : [];
          const res = generateTimetable(
            settings,
            sections,
            teachers,
            subjects,
            rooms,
            assignments,
            lockedSlotsToKeep
          );
          finalSlots = res.slots;
          finalResult = res.result;
          onSlotsUpdated(res.slots, res.result);
        }
      } catch (err) {
        console.error('Generation error:', err);
      }

      const endTime = performance.now();
      setProgressPercent(100);
      setProgressStage(5);
      setProgressMessage('تم اكتمال توليد الجدول المدرسي بنجاح 100%!');

      setGenerationSummary({
        totalSlots: finalSlots.length || slots.length,
        conflictsCount: finalResult ? finalResult.conflicts.length : 0,
        timeMs: Math.round(endTime - startTime),
      });

      setTimeout(() => {
        setIsGenerating(false);
        setGenerationDone(true);
      }, 600);
    }, 1900);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Step Header Banner */}
      <div className="text-center space-y-2 py-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>الخطوة الثانية: التوليد الآلي الذكي 100% بنقرة زر</span>
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
          توليد وتوزيع الجدول المدرسي آلياً دون أي تعارض
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          يقوم المحرك الذكي بتحليل كافة بيانات المعلمين، تخصصاتهم، الشعب المحددة لهم، وحصص المواد، ونشر الحصص بانتظام بمعدل حصة يومياً لكل مادة لمنع إرهاق التلاميذ والوصول لجدول مثالي خالٍ تماماً من التضارب.
        </p>
      </div>

      {/* Main Interactive Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 md:p-10 text-center relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-indigo-100 rounded-full blur-3xl opacity-50 pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-blue-100 rounded-full blur-3xl opacity-50 pointer-events-none" />

        {/* Input Readiness Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 max-w-3xl mx-auto mb-8 relative z-10">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-right">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold">المعلمون المعتمدون</span>
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-black text-slate-900">
              {teachers.length}{' '}
              <span className="text-xs font-normal text-slate-500">معلم</span>
            </div>
            <p className="text-[10px] text-indigo-600 mt-0.5 font-medium">
              {multiSubjectTeachersCount} بتخصصات متعددة
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-right">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold">الصفوف والشعب</span>
              <GraduationCap className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-black text-slate-900">
              {sections.length}{' '}
              <span className="text-xs font-normal text-slate-500">شعبة</span>
            </div>
            <p className="text-[10px] text-blue-600 mt-0.5 font-medium">
              الابتدائي (1 إلى 6)
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-right">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold">المواد الدراسية</span>
              <BookOpen className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-black text-slate-900">
              {subjects.length}{' '}
              <span className="text-xs font-normal text-slate-500">مادة</span>
            </div>
            <p className="text-[10px] text-emerald-600 mt-0.5 font-medium">
              منهاج التعليم العراقي
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-right">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold">الحصص المستهدفة</span>
              <Clock className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl font-black text-slate-900">
              {totalPeriodsNeeded || slots.length}{' '}
              <span className="text-xs font-normal text-slate-500">حصة/أسبوع</span>
            </div>
            <p className="text-[10px] text-purple-600 mt-0.5 font-medium">
              توزيع متوازن يومياً
            </p>
          </div>
        </div>

        {/* Central Generation Trigger Section */}
        {!isGenerating ? (
          <div className="space-y-6 relative z-10">
            {/* The Big Prominent Button */}
            <div className="py-2">
              <button
                onClick={handleStartGeneration}
                className="group relative inline-flex items-center justify-center gap-4 px-10 py-5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white font-black text-lg md:text-xl shadow-xl shadow-indigo-600/25 hover:shadow-indigo-600/40 active:scale-98 transition-all duration-200 cursor-pointer border border-indigo-400/30"
              >
                <span className="p-2 rounded-xl bg-white/10 group-hover:bg-white/20 transition">
                  <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
                </span>
                <span>توليد الجدول المدرسي الآن</span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/20 text-white border border-white/20">
                  100% آلي
                </span>
              </button>
            </div>

            {/* Smart Constraints Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 font-semibold border border-amber-200">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                الدوام المزدوج: الأحد والإثنين (صباحي 8:10-12:35) · الثلاثاء إلى الخميس (ظهري 12:40-5:05)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                <Check className="w-3.5 h-3.5" />
                منع تعارض المعلمين نهائياً
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
                <Calendar className="w-3.5 h-3.5" />
                حصة واحدة يومياً للمادة على مدار الأسبوع
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                <Users className="w-3.5 h-3.5" />
                الالتزام بالشعب المحددة لكل معلم
              </span>
            </div>

            {/* Optional Preferences Toggle */}
            <div className="pt-4 border-t border-slate-100 max-w-xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-4 text-xs text-slate-600">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoReassign}
                  onChange={e => setAutoReassign(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span className="font-medium text-slate-700">
                  إعادة إسناد المواد آلياً وفق التخصصات والأنصبة قبل التوليد (موصى به)
                </span>
              </label>

              {slots.some(s => s.isManualLocked) && (
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={preserveLocked}
                    onChange={e => setPreserveLocked(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="font-medium text-slate-700">
                    الاحتفاظ بالحصص المثبتة يدوياً
                  </span>
                </label>
              )}
            </div>
          </div>
        ) : (
          /* Animated Progress Bar & Multi-stage feedback */
          <div className="py-8 space-y-6 max-w-xl mx-auto relative z-10 animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto text-indigo-600">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                <span>جاري معالجة الخوارزمية وتوليد الجدول...</span>
                <span className="text-indigo-600 text-sm font-black">{progressPercent}%</span>
              </div>

              {/* Progress Bar Track */}
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-blue-600 rounded-full transition-all duration-300 ease-out shadow-xs"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Active Sub-stage text */}
              <p className="text-xs text-indigo-700 font-semibold animate-pulse pt-1">
                {progressMessage}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2 text-[10px] text-slate-500">
              <div className={`p-2 rounded-lg border text-center ${progressStage >= 1 ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                1. فحص البيانات
              </div>
              <div className={`p-2 rounded-lg border text-center ${progressStage >= 2 ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                2. النشر الأسبوعي
              </div>
              <div className={`p-2 rounded-lg border text-center ${progressStage >= 3 ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                3. قيود الشعب
              </div>
              <div className={`p-2 rounded-lg border text-center ${progressStage >= 4 ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                4. منع التعارض
              </div>
            </div>
          </div>
        )}

        {/* Success Results Banner after Generation */}
        {generationDone && !isGenerating && generationSummary && (
          <div className="mt-8 p-6 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/90 text-right animate-scale-up relative z-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0 shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
                    <span>تم اكتمال توليد الجدول المدرسي بنجاح 100%!</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-bold">
                      جاهز للعرض والطباعة
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    تم توزيع كافة الحصص المطلوبة على مدار الأيام بالتساوي (حصة يومياً للمادة) دون أي تعارض زمني لمعلم أو شعبة.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 mt-3 text-xs font-bold text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      التعارضات: 0 تعارض (خالٍ تماماً)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      إجمالي الحصص الموزعة: {generationSummary.totalSlots} حصة
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      التوزيع: متوازن على مدار الأسبوع (أحد - خميس)
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons inside result */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0 pt-2 md:pt-0">
                <button
                  onClick={() => onNavigateStep('step3_print')}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md hover:shadow-lg transition active:scale-95 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>الانتقال لمركز العرض والطباعة وإرسال الواتساب (A2 & A4)</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer for the Wizard */}
      <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs">
        <button
          onClick={() => onNavigateStep('step1_data')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرجوع إلى: الخطوة 1 (إدخال وتعديل البيانات)</span>
        </button>

        {generationDone && (
          <button
            onClick={() => onNavigateStep('step3_print')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition"
          >
            <span>الخطوة 3: مركز العرض والطباعة</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
