import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Users,
  GraduationCap,
  LayoutGrid,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  Clock,
  Layers,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  Teacher,
  TimetableSlot,
} from '../../types/timetable.ts';
import { A2MasterSchedulePrint } from '../print/A2MasterSchedulePrint.tsx';
import { A4TeacherSchedulePrint } from '../print/A4TeacherSchedulePrint.tsx';
import { A4ClassSchedulePrint } from '../print/A4ClassSchedulePrint.tsx';
import { triggerBrowserPrint } from '../../services/pdfExporter.ts';
import { exportTimetableToCSV } from '../../services/storageService.ts';
import { generateTeacherWhatsAppLink } from '../../services/whatsappService.ts';

type PrintMode = 'a2_master' | 'a4_teacher' | 'a4_class';

interface Props {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  slots: TimetableSlot[];
  onNavigateStep?: (step: 'step1_data' | 'step2_generate' | 'step3_print' | 'editor') => void;
}

export const ExportPrintHubTab: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  rooms,
  slots,
  onNavigateStep,
}) => {
  const [activeMode, setActiveMode] = useState<PrintMode>('a2_master');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');

  // Direct Browser Native Print / Save as PDF (Guaranteed 100% crisp Arabic text)
  const handlePrint = () => {
    const format = activeMode === 'a2_master' ? 'a2' : 'a4';
    const orientation = activeMode === 'a2_master' ? 'landscape' : 'portrait';
    triggerBrowserPrint(format, orientation);
  };

  return (
    <div className="space-y-6">
      {/* Control Panel (Hidden during Print) */}
      <div className="no-print space-y-4">
        {/* Step 3 Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-indigo-50 text-indigo-600">
                <Printer className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-black text-slate-900">
                الخطوة الثالثة: مركز العرض والطباعة والتصدير
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                {slots.length} حصة مجدولة
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              عرض وطباعة الجدول العام للمدرسة أو جداول المعلمين والشعب مباشرة بجودة عالية عبر نظام طباعة المتصفح لحفظها بصيغة PDF بالخط العربي النقي.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onNavigateStep && (
              <button
                onClick={() => onNavigateStep('editor')}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                title="فتح محرر الحصص التفاعلي للتعديل اليدوي إن رغبت"
              >
                <CalendarDays className="w-4 h-4 text-indigo-600" />
                <span>المحرر التفاعلي (سحب وإفلات)</span>
              </button>
            )}

            <button
              onClick={() => exportTimetableToCSV(slots, sections, teachers, subjects, settings)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
              title="تصدير جدول الحصص إلى Excel بصيغة CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>تصدير Excel / CSV</span>
            </button>

            {/* Direct Native Print / Save PDF Button */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-2.5 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-md hover:shadow-indigo-500/25 active:scale-95 cursor-pointer"
              title="طباعة الجدول فوراً أو حفظه كـ PDF عبر المتصفح"
            >
              <Printer className="w-4 h-4 text-amber-300" />
              <span className="font-bold text-sm">طباعة / حفظ PDF</span>
            </button>
          </div>
        </div>

        {/* 3 Main Action Buttons Requested */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Button 1: Master Schedule A2 */}
          <button
            onClick={() => setActiveMode('a2_master')}
            className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
              activeMode === 'a2_master'
                ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                  activeMode === 'a2_master' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  A2 Landscape (عرضي)
                </span>
                <LayoutGrid className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                عرض الجدول الشامل للمدرسة (A2)
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                شبكة كاملة شاملة لكافة صفوف وشعب المدرسة عمودياً، والأيام والحصص أفقياً، مناسب للتعليق على لوحة الإعلانات وغرفة الإدارة.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
              <span>أبعاد: 420mm × 594mm</span>
              <span className="text-indigo-600 font-bold">
                {activeMode === 'a2_master' ? '● معروض حالياً' : 'انقر للعرض'}
              </span>
            </div>
          </button>

          {/* Button 2: Teacher Schedules A4 */}
          <button
            onClick={() => setActiveMode('a4_teacher')}
            className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
              activeMode === 'a4_teacher'
                ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                  activeMode === 'a4_teacher' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  A4 Portrait (عمودي)
                </span>
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                عرض وطباعة جداول المعلمين (A4)
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                جدول فردي خاص بكل معلم، يوضح حصصه اليومية والأسبوعية والمواد والشعب المسندة له. يدعم طباعة معلم واحد أو كافة المعلمين دفعة واحدة.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
              <span>أبعاد: 210mm × 297mm</span>
              <span className="text-emerald-600 font-bold">
                {activeMode === 'a4_teacher' ? '● معروض حالياً' : 'انقر للعرض'}
              </span>
            </div>
          </button>

          {/* Button 3: Section Schedules A4 */}
          <button
            onClick={() => setActiveMode('a4_class')}
            className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
              activeMode === 'a4_class'
                ? 'bg-purple-50/80 border-purple-500 ring-2 ring-purple-500/20 shadow-sm'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                  activeMode === 'a4_class' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-800'
                }`}>
                  A4 Portrait (عمودي)
                </span>
                <GraduationCap className="w-5 h-5 text-purple-600" />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                عرض وطباعة جداول الشعب (A4)
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                جدول فصلي مخصص للطلاب في كل شعبة، يوضح المواد وأسماء المعلمين وتواقيت الحصص. يدعم طباعة شعبة محددة أو جميع شعب المدرسة.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
              <span>أبعاد: 210mm × 297mm</span>
              <span className="text-purple-600 font-bold">
                {activeMode === 'a4_class' ? '● معروض حالياً' : 'انقر للعرض'}
              </span>
            </div>
          </button>
        </div>

        {/* Detailed Filters & Hints */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          {activeMode === 'a2_master' && (
            <div className="flex items-center gap-2 text-slate-700">
              <span className="font-bold">خيارات الجدول العام الشامل:</span>
              <span>يعرض كافة الصفوف الستة والشعب دفعة واحدة على ورقة A2 بالعرض.</span>
            </div>
          )}

          {activeMode === 'a4_teacher' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-slate-700">تحديد المعلم المراد طباعته:</span>
              <select
                value={selectedTeacherId}
                onChange={e => setSelectedTeacherId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 cursor-pointer text-xs"
              >
                <option value="all">كافة المعلمين ({teachers.length} معلم - صفحة مستقلة لكل معلم)</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.specialty}) {t.phone ? `· ${t.phone}` : ''}
                  </option>
                ))}
              </select>

              {selectedTeacherId !== 'all' ? (
                (() => {
                  const currentTeacher = teachers.find(t => t.id === selectedTeacherId);
                  if (!currentTeacher) return null;
                  return (
                    <a
                      href={generateTeacherWhatsAppLink(currentTeacher, slots, sections, subjects, settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs transition shadow-xs cursor-pointer"
                      title={`إرسال جدول ${currentTeacher.name} عبر الواتساب`}
                    >
                      <MessageCircle className="w-3.5 h-3.5 fill-white" />
                      <span>إرسال لـ {currentTeacher.name} عبر الواتساب</span>
                      {currentTeacher.phone && (
                        <span className="font-mono text-[10px] bg-emerald-800/80 px-1.5 py-0.2 rounded dir-ltr font-bold">
                          {currentTeacher.phone}
                        </span>
                      )}
                    </a>
                  );
                })()
              ) : (
                <span className="text-emerald-700 font-semibold text-xs flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>زر الواتساب متاح أيضاً أعلى جدول كل معلم بالأسفل</span>
                </span>
              )}
            </div>
          )}

          {activeMode === 'a4_class' && (
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-700">تحديد الشعبة المراد طباعتها:</span>
              <select
                value={selectedSectionId}
                onChange={e => setSelectedSectionId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 cursor-pointer text-xs"
              >
                <option value="all">كافة الشعب الدراسية ({sections.length} شعبة - صفحة مستقلة لكل شعبة)</option>
                {sections.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.displayName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Direct Print Guidance Hint */}
          <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              لحفظ الجدول كملف PDF: انقر <strong>"طباعة / حفظ PDF"</strong> واختر الوجهة <strong>"حفظ كـ PDF"</strong> لضمان نقاء الخط العربي 100%.
            </span>
          </div>
        </div>
      </div>

      {/* Printable Preview Sheet Container */}
      <div className="overflow-x-auto rounded-2xl bg-slate-100/60 p-2 sm:p-6 border border-slate-200">
        {activeMode === 'a2_master' && (
          <A2MasterSchedulePrint
            settings={settings}
            sections={sections}
            teachers={teachers}
            subjects={subjects}
            rooms={rooms}
            slots={slots}
          />
        )}

        {activeMode === 'a4_teacher' && (
          <A4TeacherSchedulePrint
            settings={settings}
            teachers={teachers}
            sections={sections}
            subjects={subjects}
            rooms={rooms}
            slots={slots}
            selectedTeacherId={selectedTeacherId}
          />
        )}

        {activeMode === 'a4_class' && (
          <A4ClassSchedulePrint
            settings={settings}
            sections={sections}
            teachers={teachers}
            subjects={subjects}
            rooms={rooms}
            slots={slots}
            selectedSectionId={selectedSectionId}
          />
        )}
      </div>

      {/* Wizard Step 3 Navigation Footer */}
      {onNavigateStep && (
        <div className="no-print flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => onNavigateStep('step2_generate')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <ArrowRight className="w-4 h-4" />
            <span>الرجوع إلى: الخطوة 2 (التوليد الذكي)</span>
          </button>

          <button
            onClick={() => onNavigateStep('step1_data')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 transition"
          >
            <span>الرجوع إلى: الخطوة 1 (تعديل البيانات الأساسية)</span>
          </button>
        </div>
      )}
    </div>
  );
};
