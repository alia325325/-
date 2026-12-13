import { DayOfWeek } from '../types/timetable.ts';

export interface LessonPeriodTiming {
  periodNumber: number;
  periodName: string;
  startTime: string;
  endTime: string;
  formattedTime: string;
}

/**
 * Iraqi Dual Shift Schedule Configuration
 * - Sunday & Monday: Morning Shift (الدوام الصباحي)
 * - Tuesday, Wednesday, Thursday: Afternoon / Evening Shift (الدوام الظهري / المسائي)
 */

export const ARABIC_PERIOD_NAMES: Record<number, string> = {
  1: 'الحصة الأولى',
  2: 'الحصة الثانية',
  3: 'الحصة الثالثة',
  4: 'الحصة الرابعة',
  5: 'الحصة الخامسة',
  6: 'الحصة السادسة',
  7: 'الحصة السابعة',
  8: 'الحصة الثامنة',
};

export function getArabicPeriodName(periodNumber: number): string {
  return ARABIC_PERIOD_NAMES[periodNumber] || `الحصة ${periodNumber}`;
}

export const MORNING_SHIFT_PERIODS: LessonPeriodTiming[] = [
  { periodNumber: 1, periodName: 'الحصة الأولى', startTime: '8:10', endTime: '8:50', formattedTime: '8:10 - 8:50' },
  { periodNumber: 2, periodName: 'الحصة الثانية', startTime: '8:55', endTime: '9:35', formattedTime: '8:55 - 9:35' },
  { periodNumber: 3, periodName: 'الحصة الثالثة', startTime: '9:40', endTime: '10:20', formattedTime: '9:40 - 10:20' },
  { periodNumber: 4, periodName: 'الحصة الرابعة', startTime: '10:25', endTime: '11:05', formattedTime: '10:25 - 11:05' },
  { periodNumber: 5, periodName: 'الحصة الخامسة', startTime: '11:10', endTime: '11:50', formattedTime: '11:10 - 11:50' },
  { periodNumber: 6, periodName: 'الحصة السادسة', startTime: '11:55', endTime: '12:35', formattedTime: '11:55 - 12:35' },
];

export const AFTERNOON_SHIFT_PERIODS: LessonPeriodTiming[] = [
  { periodNumber: 1, periodName: 'الحصة الأولى', startTime: '12:40', endTime: '1:20', formattedTime: '12:40 - 1:20' },
  { periodNumber: 2, periodName: 'الحصة الثانية', startTime: '1:25', endTime: '2:05', formattedTime: '1:25 - 2:05' },
  { periodNumber: 3, periodName: 'الحصة الثالثة', startTime: '2:10', endTime: '2:50', formattedTime: '2:10 - 2:50' },
  { periodNumber: 4, periodName: 'الحصة الرابعة', startTime: '2:55', endTime: '3:35', formattedTime: '2:55 - 3:35' },
  { periodNumber: 5, periodName: 'الحصة الخامسة', startTime: '3:40', endTime: '4:20', formattedTime: '3:40 - 4:20' },
  { periodNumber: 6, periodName: 'الحصة السادسة', startTime: '4:25', endTime: '5:05', formattedTime: '4:25 - 5:05' },
];

/**
 * Returns whether a given day is a morning shift day or an afternoon shift day.
 * Sunday & Monday -> 'morning'
 * Tuesday, Wednesday, Thursday -> 'afternoon'
 */
export function getDayShiftType(day: DayOfWeek): 'morning' | 'afternoon' {
  if (day === 'sunday' || day === 'monday') {
    return 'morning';
  }
  return 'afternoon';
}

/**
 * Returns the Arabic shift label for a day
 */
export function getDayShiftLabel(day: DayOfWeek): string {
  return getDayShiftType(day) === 'morning' ? 'دوام صباحي' : 'دوام ظهري';
}

/**
 * Returns short badge text for the day's shift
 */
export function getDayShiftShortBadge(day: DayOfWeek): string {
  return getDayShiftType(day) === 'morning' ? 'صباحي' : 'ظهري';
}

/**
 * Returns the full timing range for the school day
 */
export function getDayOverallTimeRange(day: DayOfWeek): string {
  return getDayShiftType(day) === 'morning' ? '8:10 ص - 12:35 م' : '12:40 م - 5:05 م';
}

/**
 * Returns the timing for a specific period on a specific day
 */
export function getPeriodTimingForDay(day: DayOfWeek, periodNumber: number): LessonPeriodTiming {
  const isMorning = getDayShiftType(day) === 'morning';
  const list = isMorning ? MORNING_SHIFT_PERIODS : AFTERNOON_SHIFT_PERIODS;
  const match = list.find(p => p.periodNumber === periodNumber);
  if (match) return match;
  return {
    periodNumber,
    periodName: `الدرس ${periodNumber}`,
    startTime: '',
    endTime: '',
    formattedTime: '',
  };
}

/**
 * Combined dual timing display for a period number across both shifts
 * e.g. "ص: 8:10-8:50 | ظ: 12:40-1:20"
 */
export function getDualShiftPeriodSummary(periodNumber: number): {
  morningTime: string;
  afternoonTime: string;
  compactLabel: string;
} {
  const m = MORNING_SHIFT_PERIODS.find(p => p.periodNumber === periodNumber);
  const a = AFTERNOON_SHIFT_PERIODS.find(p => p.periodNumber === periodNumber);
  const morningTime = m ? m.formattedTime : '';
  const afternoonTime = a ? a.formattedTime : '';
  return {
    morningTime,
    afternoonTime,
    compactLabel: `ص: ${morningTime} | ظ: ${afternoonTime}`,
  };
}
