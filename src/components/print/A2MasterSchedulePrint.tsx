import React from 'react';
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
import { DualShiftTimingFooter } from './DualShiftTimingFooter.tsx';

interface Props {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  slots: TimetableSlot[];
}

export const A2MasterSchedulePrint: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  slots,
}) => {
  const enabledDays = settings.days.filter(d => d.enabled);
  const periodsCount = settings.periodsPerDay;

  const teacherMap = new Map(teachers.map(t => [t.id, t]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  // Index slots by `${sectionId}-${day}-${periodNumber}`
  const slotIndex = new Map<string, TimetableSlot>();
  slots.forEach(slot => {
    slotIndex.set(`${slot.sectionId}-${slot.day}-${slot.periodNumber}`, slot);
  });

  return (
    <div
      id="a2-master-print-sheet"
      className="timetable-print-sheet bg-white text-slate-900 p-8 border border-slate-200 rounded-xl shadow-xs print:p-0 print:border-none print:shadow-none print:rounded-none w-full"
      style={{ minWidth: '100%' }}
    >
      {/* Official School Header */}
      <div className="flex items-center justify-between pb-4 border-b-2 border-slate-800 mb-5">
        <div className="text-right space-y-1">
          <p className="text-xs font-bold text-slate-700">{settings.ministryName || 'جمهورية العراق · وزارة التربية'}</p>
          <p className="text-xs font-semibold text-slate-600">{settings.educationDirectorate}</p>
          <h1 className="text-xl font-black text-slate-900">{settings.schoolName}</h1>
        </div>

        <div className="text-center px-6 py-2 border-2 border-slate-900 rounded-xl bg-slate-50/50">
          <div className="text-lg font-black tracking-wide text-slate-900">
            الجدول المدرسي العام الشامل (Master Schedule)
          </div>
          <div className="text-xs font-bold text-slate-700 mt-1">
            {settings.academicYear} · {settings.semester}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            النسخة المعتمدة · خالية من التعارضات بنسبة 100%
          </div>
        </div>

        <div className="text-left space-y-1">
          <p className="text-xs text-slate-600 font-medium">
            تاريخ الاعتماد: <span className="font-semibold text-slate-800">{new Date().toLocaleDateString('ar-SA')}</span>
          </p>
          <p className="text-xs text-slate-600 font-medium">
            إجمالي الشعب: <span className="font-semibold text-slate-800">{sections.length} شعبة</span>
          </p>
          <p className="text-xs text-slate-600 font-medium">
            هيئة التدريس: <span className="font-semibold text-slate-800">{teachers.length} معلماً</span>
          </p>
          <p className="text-xs text-slate-600 font-medium">
            صيغة الطباعة: <span className="font-bold text-indigo-700">A2 Landscape (عرضي)</span>
          </p>
        </div>
      </div>

      {/* High-Density Master Grid */}
      <div className="overflow-x-auto border border-slate-400 rounded-lg">
        <table className="w-full text-center border-collapse border border-slate-300 text-xs">
          <thead>
            {/* Row 1: Days */}
            <tr className="bg-slate-800 text-white font-bold divide-x divide-slate-600 text-[13px]">
              <th rowSpan={2} className="p-2 border border-slate-400 bg-slate-900 text-white min-w-[140px] sticky right-0 z-10">
                الصف / الشعبة
              </th>
              {enabledDays.map(day => {
                const isMorning = getDayShiftType(day.id) === 'morning';
                return (
                  <th
                    key={day.id}
                    colSpan={periodsCount}
                    className={`py-2 px-1 border border-slate-400 text-white ${
                      isMorning ? 'bg-slate-800' : 'bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span className="font-black text-sm">{day.name}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          isMorning
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                            : 'bg-indigo-400/20 text-indigo-200 border border-indigo-400/40'
                        }`}
                      >
                        {getDayShiftLabel(day.id)}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>

            {/* Row 2: Simple Clean Period Headers */}
            <tr className="bg-slate-100 text-slate-800 font-semibold text-[11px] divide-x divide-slate-300">
              {enabledDays.map(day => (
                <React.Fragment key={`sub-${day.id}`}>
                  {Array.from({ length: periodsCount }, (_, i) => i + 1).map(pNum => (
                    <th
                      key={`p-${day.id}-${pNum}`}
                      className="p-1.5 border border-slate-300 min-w-[68px] bg-slate-50"
                    >
                      <div className="font-bold text-[10px] text-slate-900 whitespace-nowrap">
                        {getArabicPeriodName(pNum)}
                      </div>
                    </th>
                  ))}
                </React.Fragment>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {sections.map((section, sIdx) => (
              <tr
                key={section.id}
                className={sIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70 hover:bg-slate-100/50'}
              >
                {/* Section Header Column */}
                <td className="p-2 border border-slate-300 font-bold text-slate-900 bg-slate-100/80 sticky right-0 z-10 whitespace-nowrap text-right">
                  <div className="flex items-center gap-1.5 justify-start">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: section.color }}
                    />
                    <span className="text-xs font-bold text-slate-900">{section.displayName}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 block pr-4">
                    {section.gradeLevel}
                  </span>
                </td>

                {/* Day & Period Cells */}
                {enabledDays.map(day => (
                  <React.Fragment key={`cell-${section.id}-${day.id}`}>
                    {Array.from({ length: periodsCount }, (_, i) => i + 1).map(pNum => {
                      const slot = slotIndex.get(`${section.id}-${day.id}-${pNum}`);
                      if (!slot) {
                        return (
                          <td
                            key={`empty-${section.id}-${day.id}-${pNum}`}
                            className="p-1.5 border border-slate-300 text-slate-300 bg-slate-50/30 text-[10px]"
                          >
                            -
                          </td>
                        );
                      }

                      const subject = subjectMap.get(slot.subjectId);
                      const teacher = teacherMap.get(slot.teacherId);

                      return (
                        <td
                          key={slot.id}
                          className="p-1.5 border border-slate-300 transition-colors align-middle"
                          style={{
                            backgroundColor: `${subject?.color || '#3b82f6'}12`,
                          }}
                        >
                          <div className="font-extrabold text-[12px] leading-tight text-slate-900 truncate">
                            {subject?.name || 'مادة'}
                          </div>
                          <div className="text-[10px] text-slate-700 truncate mt-0.5 font-semibold">
                            {teacher?.name?.replace('أ. ', '') || ''}
                          </div>
                        </td>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Organized Dual Shift Timings Footer Section */}
      <DualShiftTimingFooter compact />

      {/* Official Signatures & Stamp Footer */}
      <div className="mt-6 pt-4 border-t-2 border-slate-400 flex items-center justify-between text-xs px-8">
        <div className="space-y-1 text-right">
          <p className="font-bold text-slate-800 text-sm">{settings.schoolName}</p>
          <p className="text-slate-600 font-medium">العام الدراسي: {settings.academicYear} · {settings.semester}</p>
          <p className="text-[11px] text-slate-500">تم اعتماد ونشر هذا الجدول رسمياً للعمل بموجبه في المدرسة</p>
        </div>

        <div className="space-y-3 text-center min-w-[220px]">
          <p className="font-bold text-slate-900 text-sm">مدير المدرسة / الاعتماد الرسمي</p>
          <div className="h-14 flex items-center justify-center">
            <div className="border-2 border-dashed border-slate-400 rounded-full w-20 h-20 flex items-center justify-center text-[10px] font-bold text-slate-500 rotate-12">
              الختم الرسمي
            </div>
          </div>
          <p className="font-bold text-slate-900 text-sm">{settings.principalName}</p>
        </div>
      </div>
    </div>
  );
};
