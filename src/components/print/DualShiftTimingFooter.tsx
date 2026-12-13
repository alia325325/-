import React from 'react';
import {
  AFTERNOON_SHIFT_PERIODS,
  MORNING_SHIFT_PERIODS,
} from '../../data/dualShiftTimings.ts';

interface Props {
  compact?: boolean;
}

export const DualShiftTimingFooter: React.FC<Props> = ({ compact = false }) => {
  return (
    <div
      className={`mt-4 rounded-xl border border-slate-300 bg-slate-50/90 overflow-hidden ${
        compact ? 'text-[10px]' : 'text-[11px]'
      }`}
    >
      {/* Title strip */}
      <div className="px-3.5 py-1.5 bg-slate-800 text-white flex items-center justify-between">
        <span className="font-bold text-xs">
          ⏰ دليل توقيتات الحصص اليومية (نظام الدوام المزدوج)
        </span>
        <span className="text-[10px] text-slate-300 font-medium">
          زمن كل حصة 40 دقيقة · الاستراحة الفرقية 5 دقائق
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Morning Shift Row */}
        <div className="p-2.5 bg-amber-50/40 flex flex-col lg:flex-row lg:items-center gap-2">
          <div className="shrink-0 min-w-[195px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-100 text-amber-950 border border-amber-300 font-bold text-[11px]">
              <span>☀️ الدوام الصباحي (الأحد والإثنين)</span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5 flex-1">
            {MORNING_SHIFT_PERIODS.map(p => (
              <div
                key={`m-${p.periodNumber}`}
                className="px-2 py-1 rounded-md bg-white border border-amber-200/80 text-center"
              >
                <div className="font-bold text-slate-800 text-[10px]">{p.periodName}</div>
                <div className="font-bold text-amber-900 text-[10px] dir-ltr tabular-nums mt-0.5">
                  {p.formattedTime}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Afternoon Shift Row */}
        <div className="p-2.5 bg-indigo-50/30 flex flex-col lg:flex-row lg:items-center gap-2">
          <div className="shrink-0 min-w-[195px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-950 border border-indigo-300 font-bold text-[11px]">
              <span>🌙 الدوام الظهري (الثلاثاء - الخميس)</span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5 flex-1">
            {AFTERNOON_SHIFT_PERIODS.map(p => (
              <div
                key={`a-${p.periodNumber}`}
                className="px-2 py-1 rounded-md bg-white border border-indigo-200/80 text-center"
              >
                <div className="font-bold text-slate-800 text-[10px]">{p.periodName}</div>
                <div className="font-bold text-indigo-900 text-[10px] dir-ltr tabular-nums mt-0.5">
                  {p.formattedTime}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
