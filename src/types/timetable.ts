export type DayOfWeek = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

export interface DayConfig {
  id: DayOfWeek;
  name: string; // e.g. "الأحد"
  shortName: string; // e.g. "أحد"
  enabled: boolean;
}

export interface PeriodConfig {
  periodNumber: number; // 1, 2, 3...
  name: string; // "الحصة الأولى"
  startTime: string; // "07:15"
  endTime: string; // "08:00"
  isBreakAfter?: boolean;
  breakName?: string; // "فسحة الإفطار", "صلاة الظهر"
  breakDurationMinutes?: number;
}

export interface SchoolSettings {
  country?: 'iraq' | 'saudi' | 'general';
  ministryName?: string; // e.g. "جمهورية العراق · وزارة التربية"
  shiftType?: 'morning' | 'afternoon' | 'dual' | 'full_day';
  schoolName: string;
  educationDirectorate: string;
  academicYear: string;
  semester: string;
  principalName: string;
  deputyName?: string;
  committeeHeadName?: string;
  days: DayConfig[];
  periodsPerDay: number;
  periodDurationMinutes: number;
  firstPeriodStartTime: string;
  periods: PeriodConfig[];
}

export interface Section {
  id: string;
  gradeLevel: string; // e.g. "الأول الابتدائي", "الأول المتوسط"
  name: string; // e.g. "أ" or "1"
  displayName: string; // e.g. "الأول الابتدائي (أ)"
  color: string;
  capacity?: number;
}

export interface SpecialRoom {
  id: string;
  name: string; // e.g. "مختبر العلوم 1", "معمل الحاسب الآلي"
  code: string; // e.g. "LAB-SCI-1"
  type: 'science_lab' | 'computer_lab' | 'sports_hall' | 'art_room' | 'library' | 'general';
  capacity?: number;
  color: string;
}

export interface Subject {
  id: string;
  name: string; // e.g. "الرياضيات", "اللغة العربية (القراءة)"
  shortCode: string; // e.g. "ريض", "عرب"
  weeklyPeriodsDefault: number; // default e.g. 5
  gradeQuotas?: Record<string, number>; // class-specific quotas: { "الأول الابتدائي": 8, "السادس الابتدائي": 5 }
  requiresSpecialRoom?: boolean;
  specialRoomType?: SpecialRoom['type'];
  color: string;
}

export interface TeacherUnavailableSlot {
  day: DayOfWeek;
  periodNumber: number;
  reason?: string;
}

export interface Teacher {
  id: string;
  name: string; // e.g. "أ. محمد السعيد"
  email?: string;
  phone?: string;
  specialty: string; // e.g. "رياضيات"
  subjectIds: string[]; // subjects they can teach
  teachAllSections?: boolean; // if true, can teach any section in the school (default: true)
  assignedSectionIds?: string[]; // IDs of specific sections the teacher is assigned to (e.g. ['sec-p5a', 'sec-p5b'])
  maxWeeklyPeriods: number; // Quota e.g. 20
  unavailableSlots: TeacherUnavailableSlot[];
  color: string;
}

// Assignment of which teacher teaches which subject to which section
export interface SubjectAssignment {
  id: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  weeklyPeriods: number;
  preferredRoomId?: string;
}

// A single lesson in the timetable
export interface TimetableSlot {
  id: string; // unique ID
  day: DayOfWeek;
  periodNumber: number;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  roomId?: string; // special room if needed
  isManualLocked?: boolean; // locked from auto-generation changes
}

export interface ConflictIssue {
  id: string;
  type: 'teacher_conflict' | 'section_conflict' | 'room_conflict' | 'teacher_unavailable' | 'teacher_overload';
  severity: 'critical' | 'warning';
  title: string;
  description: string;
  day: DayOfWeek;
  periodNumber: number;
  involvedSlotIds: string[];
  involvedTeacherId?: string;
  involvedSectionId?: string;
  involvedRoomId?: string;
}

export interface TimetableGenerationResult {
  success: boolean;
  totalSlotsNeeded: number;
  totalSlotsAssigned: number;
  completionPercentage: number;
  conflicts: ConflictIssue[];
  executionTimeMs: number;
  message: string;
  softScore?: number;
}
