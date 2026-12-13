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
  selectedSectionId?: string | 'all';
}

export const A4ClassSchedulePrint: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  slots,
  selectedSectionId = 'all',
}) => {
  const enabledDays = settings.days.filter(d => d.enabled);
  const periods = settings.periods;

  const teacherMap = new Map(teachers.map(t => [t.id, t]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  const filteredSections =
    selectedSectionId === 'all'
      ? sections
      : sections.filter(s => s.id === selectedSectionId);

  return (
    <div id="a4-classes-print-container" className="space-y-12 print:space-y-0 w-full">
      {filteredSections.map((section, sIdx) => {
        // Find section slots
        const sectionSlots = slots.filter(s => s.sectionId === section.id);

        const slotIndex = new Map<string, TimetableSlot>();
        sectionSlots.forEach(s => {
          slotIndex.set(`${s.day}-${s.periodNumber}`, s);
        });

        return (
          <div
            key={section.id}
            className={`timetable-print-sheet bg-white text-slate-900 p-8 border border-slate-200 rounded-xl shadow-xs print:p-6 print:border-none print:shadow-none print:rounded-none max-w-4xl mx-auto ${
              sIdx < filteredSections.length - 1 ? 'page-break' : ''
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
                <h2 className="text-base font-black text-slate-900">جدول الحصص الأسبوعي للشعبة</h2>
                <p className="text-xs font-bold text-indigo-700 mt-0.5">
                  {section.displayName}
                </p>
                <p className="text-[10px] text-slate-500">
                  {settings.academicYear} · {settings.semester}
                </p>
              </div>

              <div className="text-left text-xs space-y-1">
                <p className="text-slate-500">
                  الصف: <span className="font-semibold text-slate-800">{section.gradeLevel}</span>
                </p>
                <p className="text-slate-500">
                  الحجم: <span className="font-semibold text-slate-800">A4 عمودي</span>
                </p>
                <p className="text-slate-500">
                  التاريخ: <span className="font-semibold text-slate-800">{new Date().toLocaleDateString('ar-SA')}</span>
                </p>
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
                        const slot = slotIndex.get(`${day.id}-${period.periodNumber}`);

                        if (!slot) {
                          return (
                            <td
                              key={`empty-${day.id}-${period.periodNumber}`}
                              className="p-2.5 border border-slate-300 text-slate-400 text-xs"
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
                            className="p-3 border border-slate-300 transition-colors align-middle"
                            style={{ backgroundColor: `${subject?.color || '#3b82f6'}18` }}
                          >
                            <div className="font-black text-slate-900 text-[13px] leading-snug">
                              {subject?.name || 'مادة'}
                            </div>
                            <div className="text-xs text-slate-700 mt-1 font-bold truncate">
                              {teacher?.name || ''}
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

            {/* Student Instructions */}
            <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
              <span className="font-bold text-slate-800 block mb-1">تعليمات للطلاب:</span>
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <span>• الالتزام بالحضور قبل موعد الحصة الأولى بعشر دقائق على الأقل.</span>
                <span>• إحضار الكتب والدفاتر المقررة يومياً بحسب جدول الشعبة.</span>
                <span>• المحافظة على نظافة الصف والتواجد في القاعات المحددة في الوقت المحدد.</span>
              </div>
            </div>

            {/* Footer Signatures */}
            <div className="mt-8 pt-4 border-t border-slate-300 flex items-center justify-between text-xs px-6">
              <div className="space-y-4 text-center">
                <p className="font-bold text-slate-700">رائد الصف / المشرف</p>
                <p className="text-slate-400 font-medium">.............................</p>
              </div>
              <div className="space-y-2 text-center">
                <p className="font-bold text-slate-800">مدير المدرسة / الاعتماد الرسمي</p>
                <p className="font-black text-slate-900 text-sm">{settings.principalName}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
