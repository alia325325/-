import React from 'react';
import { MessageCircle } from 'lucide-react';
import {
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  Teacher,
  TimetableSlot,
} from '../../types/timetable.ts';
import {
  getArabicPeriodName,
  getDayShiftLabel,
  getDayShiftType,
} from '../../data/dualShiftTimings.ts';
import { generateTeacherWhatsAppLink } from '../../services/whatsappService.ts';
import { DualShiftTimingFooter } from './DualShiftTimingFooter.tsx';

interface Props {
  settings: SchoolSettings;
  teachers: Teacher[];
  sections: Section[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  slots: TimetableSlot[];
  selectedTeacherId?: string | 'all';
}

export const A4TeacherSchedulePrint: React.FC<Props> = ({
  settings,
  teachers,
  sections,
  subjects,
  slots,
  selectedTeacherId = 'all',
}) => {
  const enabledDays = settings.days.filter(d => d.enabled);
  const periods = settings.periods;

  const sectionMap = new Map(sections.map(s => [s.id, s]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  const filteredTeachers =
    selectedTeacherId === 'all'
      ? teachers
      : teachers.filter(t => t.id === selectedTeacherId);

  return (
    <div id="a4-teachers-print-container" className="space-y-12 print:space-y-0 w-full">
      {filteredTeachers.map((teacher, tIdx) => {
        // Find teacher's assigned slots
        const teacherSlots = slots.filter(s => s.teacherId === teacher.id);
        const totalAssigned = teacherSlots.length;

        // Group slots by `${day}-${periodNumber}`
        const teacherSlotIndex = new Map<string, TimetableSlot>();
        teacherSlots.forEach(s => {
          teacherSlotIndex.set(`${s.day}-${s.periodNumber}`, s);
        });

        // Summary of classes taught
        const classesTaught = Array.from(
          new Set(
            teacherSlots.map(s => sectionMap.get(s.sectionId)?.displayName || s.sectionId)
          )
        );

        return (
          <div key={teacher.id} className="space-y-3">
            {/* WhatsApp Direct Send Banner (Visible on Screen, Hidden in Print) */}
            <div className="no-print max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 text-white shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <MessageCircle className="w-5 h-5 text-white fill-white" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-2 flex-wrap">
                    <span>إرسال جدول {teacher.name} عبر الواتساب</span>
                    {teacher.phone ? (
                      <span className="bg-emerald-950/40 text-emerald-100 text-xs px-2 py-0.5 rounded-md font-mono font-bold dir-ltr border border-emerald-400/30">
                        {teacher.phone}
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-100 bg-white/15 px-2 py-0.5 rounded">
                        (بدون رقم هاتف مسبق - سيفتح لاختيار المعلم في WhatsApp)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-100 mt-0.5">
                    توليد رسالة تفصيلية منظمة تتضمن أيام الدوام الصباحي والظهري ومواعيد كافة الحصص بضغطة واحدة.
                  </p>
                </div>
              </div>

              <a
                href={generateTeacherWhatsAppLink(teacher, slots, sections, subjects, settings)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 active:scale-95 text-emerald-800 font-black text-xs transition shadow-sm hover:shadow-md cursor-pointer shrink-0"
                title={`إرسال جدول ${teacher.name} عبر الواتساب`}
              >
                <MessageCircle className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                <span>إرسال الجدول عبر الواتساب 💬</span>
              </a>
            </div>

            <div
              className={`timetable-print-sheet bg-white text-slate-900 p-8 border border-slate-200 rounded-xl shadow-xs print:p-6 print:border-none print:shadow-none print:rounded-none max-w-4xl mx-auto ${
                tIdx < filteredTeachers.length - 1 ? 'page-break' : ''
              }`}
              style={{ minHeight: '270mm' }}
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900 mb-6">
                <div className="text-right">
                  <p className="text-xs text-slate-500 font-bold">{settings.ministryName || 'جمهورية العراق · وزارة التربية'}</p>
                  <p className="text-xs font-bold text-slate-700">{settings.educationDirectorate}</p>
                  <p className="text-base font-black text-slate-900">{settings.schoolName}</p>
                </div>

                <div className="text-center px-4 py-1.5 border border-slate-800 rounded-lg bg-slate-50">
                  <h2 className="text-base font-black text-slate-900">جدول الحصص الأسبوعي للمعلم</h2>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                    {settings.academicYear} · {settings.semester}
                  </p>
                </div>

                <div className="text-left text-xs space-y-1">
                  <p className="text-slate-500">
                    الحجم: <span className="font-semibold text-slate-800">A4 عمودي</span>
                  </p>
                  <p className="text-slate-500">
                    التاريخ: <span className="font-semibold text-slate-800">{new Date().toLocaleDateString('ar-SA')}</span>
                  </p>
                </div>
              </div>

              {/* Teacher Details Card */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 mb-6 text-xs">
                <div>
                  <span className="text-slate-500 block">اسم المعلم:</span>
                  <span className="font-bold text-slate-900 text-sm block">{teacher.name}</span>
                  {teacher.phone && (
                    <span className="text-[10px] text-emerald-800 font-mono font-bold dir-ltr mt-0.5 inline-block">
                      📱 {teacher.phone}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">المواد المسندة والتخصص:</span>
                  <span className="font-semibold text-slate-800 block truncate" title={teacher.specialty}>
                    {teacher.subjectIds && teacher.subjectIds.length > 1
                      ? teacher.subjectIds.map(id => subjectMap.get(id)?.name).filter(Boolean).join(' + ')
                      : teacher.specialty}
                  </span>
                  {teacher.subjectIds && teacher.subjectIds.length > 1 && (
                    <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800 text-[9px] font-bold">
                      تخصصات متعددة ({teacher.subjectIds.length})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">النصاب / الحصص الفعلية:</span>
                  <span className="font-bold text-indigo-700">
                    {totalAssigned} من {teacher.maxWeeklyPeriods} حصة
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">الشعب والصفوف المكلف بها:</span>
                  <span className="font-semibold text-slate-800 truncate block" title={classesTaught.join('، ')}>
                    {classesTaught.length > 0
                      ? classesTaught.join('، ')
                      : (teacher.teachAllSections !== false
                          ? 'كافة شعب المدرسة'
                          : (teacher.assignedSectionIds?.map(id => sectionMap.get(id)?.displayName).filter(Boolean).join('، ') || 'لم تُحدد شعب'))}
                  </span>
                </div>
              </div>

              {/* Timetable Table */}
              <div className="overflow-x-auto border border-slate-400 rounded-lg">
                <table className="w-full text-center border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white font-bold text-xs">
                      <th className="p-3 border border-slate-400 w-28">اليوم والدوام</th>
                      {periods.map(p => (
                        <th key={p.periodNumber} className="p-3 border border-slate-400 min-w-[90px]">
                          <div className="font-bold text-sm text-white">
                            {getArabicPeriodName(p.periodNumber)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {enabledDays.map((day, dIdx) => (
                      <tr
                        key={day.id}
                        className={dIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}
                      >
                        <td className="p-2.5 border border-slate-300 font-bold bg-slate-100 text-slate-800 text-center">
                          <div className="font-black text-slate-900 text-sm">{day.name}</div>
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold mt-1 ${
                              getDayShiftType(day.id) === 'morning'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                            }`}
                          >
                            {getDayShiftLabel(day.id)}
                          </span>
                        </td>

                        {periods.map(period => {
                          const slot = teacherSlotIndex.get(`${day.id}-${period.periodNumber}`);
                          const isUnavailable = teacher.unavailableSlots?.some(
                            u => u.day === day.id && u.periodNumber === period.periodNumber
                          );

                          if (isUnavailable) {
                            const unavailReason = teacher.unavailableSlots.find(
                              u => u.day === day.id && u.periodNumber === period.periodNumber
                            )?.reason;
                            return (
                              <td
                                key={`unavail-${day.id}-${period.periodNumber}`}
                                className="p-2.5 border border-slate-300 bg-amber-50 text-amber-800 text-[11px]"
                              >
                                <span className="font-bold block">غير متاح</span>
                                <span className="text-[10px] text-amber-700">{unavailReason || 'ارتباط مسبق'}</span>
                              </td>
                            );
                          }

                          if (!slot) {
                            return (
                              <td
                                key={`empty-${day.id}-${period.periodNumber}`}
                                className="p-2.5 border border-slate-300 text-slate-400 text-xs font-medium"
                              >
                                فراغ
                              </td>
                            );
                          }

                          const subject = subjectMap.get(slot.subjectId);
                          const section = sectionMap.get(slot.sectionId);

                          return (
                            <td
                              key={slot.id}
                              className="p-3 border border-slate-300 font-medium align-middle"
                              style={{ backgroundColor: `${subject?.color || '#3b82f6'}15` }}
                            >
                              <div className="font-black text-slate-900 text-[13px] leading-snug">
                                {section?.displayName || slot.sectionId}
                              </div>
                              <div className="text-xs text-slate-800 mt-1 font-bold leading-snug">
                                {subject?.name || 'مادة'}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Organized Dual Shift Timings Footer Section */}
              <DualShiftTimingFooter />

              {/* Footer Signatures */}
              <div className="mt-8 pt-4 border-t border-slate-300 flex items-center justify-between text-xs px-6">
                <div className="space-y-4 text-center">
                  <p className="font-bold text-slate-700">توقيع المعلم بالعلم</p>
                  <p className="text-slate-400 font-medium">.............................</p>
                </div>
                <div className="space-y-2 text-center">
                  <p className="font-bold text-slate-800">مدير المدرسة / الاعتماد الرسمي</p>
                  <p className="font-black text-slate-900 text-sm">{settings.principalName}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
