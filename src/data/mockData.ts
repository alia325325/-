import {
  DayConfig,
  PeriodConfig,
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
} from '../types/timetable.ts';

export const primaryGradeLevels = [
  'الأول الابتدائي',
  'الثاني الابتدائي',
  'الثالث الابتدائي',
  'الرابع الابتدائي',
  'الخامس الابتدائي',
  'السادس الابتدائي',
] as const;

export const initialDays: DayConfig[] = [
  { id: 'sunday', name: 'الأحد', shortName: 'أحد', enabled: true },
  { id: 'monday', name: 'الإثنين', shortName: 'إثنين', enabled: true },
  { id: 'tuesday', name: 'الثلاثاء', shortName: 'ثلاثاء', enabled: true },
  { id: 'wednesday', name: 'الأربعاء', shortName: 'أربعاء', enabled: true },
  { id: 'thursday', name: 'الخميس', shortName: 'خميس', enabled: true },
  { id: 'friday', name: 'الجمعة', shortName: 'جمعة', enabled: false },
  { id: 'saturday', name: 'السبت', shortName: 'سبت', enabled: false },
];

export const initialPeriods: PeriodConfig[] = [
  { periodNumber: 1, name: 'الدرس الأول', startTime: '08:10', endTime: '08:50' },
  { periodNumber: 2, name: 'الدرس الثاني', startTime: '08:55', endTime: '09:35' },
  { periodNumber: 3, name: 'الدرس الثالث', startTime: '09:40', endTime: '10:20' },
  { periodNumber: 4, name: 'الدرس الرابع', startTime: '10:25', endTime: '11:05' },
  { periodNumber: 5, name: 'الدرس الخامس', startTime: '11:10', endTime: '11:50' },
  { periodNumber: 6, name: 'الدرس السادس', startTime: '11:55', endTime: '12:35' },
];

export const initialSchoolSettings: SchoolSettings = {
  country: 'iraq',
  ministryName: 'جمهورية العراق · وزارة التربية',
  shiftType: 'dual',
  schoolName: 'مدرسة دجلة الابتدائية للبنين',
  educationDirectorate: 'المديرية العامة لتربية بغداد / الرصافة الأولى',
  academicYear: '2025 - 2026 م',
  semester: 'الفصل الدراسي الأول',
  principalName: 'أ. حامد صادق العبيدي',
  days: initialDays,
  periodsPerDay: 6,
  periodDurationMinutes: 40,
  firstPeriodStartTime: '08:10',
  periods: initialPeriods,
};

export const initialSections: Section[] = [
  { id: 'sec-p1a', gradeLevel: 'الأول الابتدائي', name: 'أ', displayName: 'الأول الابتدائي (أ)', color: '#2563eb', capacity: 32 },
  { id: 'sec-p1b', gradeLevel: 'الأول الابتدائي', name: 'ب', displayName: 'الأول الابتدائي (ب)', color: '#3b82f6', capacity: 30 },
  { id: 'sec-p2a', gradeLevel: 'الثاني الابتدائي', name: 'أ', displayName: 'الثاني الابتدائي (أ)', color: '#0ea5e9', capacity: 34 },
  { id: 'sec-p3a', gradeLevel: 'الثالث الابتدائي', name: 'أ', displayName: 'الثالث الابتدائي (أ)', color: '#059669', capacity: 35 },
  { id: 'sec-p4a', gradeLevel: 'الرابع الابتدائي', name: 'أ', displayName: 'الرابع الابتدائي (أ)', color: '#d97706', capacity: 33 },
  { id: 'sec-p5a', gradeLevel: 'الخامس الابتدائي', name: 'أ', displayName: 'الخامس الابتدائي (أ)', color: '#7c3aed', capacity: 32 },
  { id: 'sec-p6a', gradeLevel: 'السادس الابتدائي', name: 'أ', displayName: 'السادس الابتدائي (أ)', color: '#dc2626', capacity: 31 },
];

export const initialSpecialRooms: SpecialRoom[] = [
  { id: 'room-sci-1', name: 'مختبر العلوم والوسائل التعليمية', code: 'معمل-علوم', type: 'science_lab', color: '#0284c7', capacity: 35 },
  { id: 'room-comp-1', name: 'مختبر الحاسوب والذكاء الاصطناعي', code: 'معمل-حاسوب', type: 'computer_lab', color: '#6366f1', capacity: 30 },
  { id: 'room-gym', name: 'الساحة والملعب الرياضي', code: 'ملعب-رياضي', type: 'sports_hall', color: '#16a34a', capacity: 60 },
  { id: 'room-art', name: 'مرسم التربية الفنية والنشاط', code: 'مرسم-فني', type: 'art_room', color: '#ea580c', capacity: 35 },
];

// Iraqi Ministry of Education Officially Approved Primary Curriculum Plan
export const initialSubjects: Subject[] = [
  {
    id: 'sub-iq-isl',
    name: 'التربية الإسلامية والقرآن الكريم',
    shortCode: 'إسلامية',
    weeklyPeriodsDefault: 3,
    gradeQuotas: {
      'الأول الابتدائي': 3,
      'الثاني الابتدائي': 3,
      'الثالث الابتدائي': 3,
      'الرابع الابتدائي': 3,
      'الخامس الابتدائي': 3,
      'السادس الابتدائي': 3,
    },
    color: '#059669',
  },
  {
    id: 'sub-iq-arb',
    name: 'اللغة العربية (القراءة وقواعد اللغة)',
    shortCode: 'عربي',
    weeklyPeriodsDefault: 6,
    gradeQuotas: {
      'الأول الابتدائي': 8,
      'الثاني الابتدائي': 8,
      'الثالث الابتدائي': 7,
      'الرابع الابتدائي': 6,
      'الخامس الابتدائي': 6,
      'السادس الابتدائي': 5,
    },
    color: '#0284c7',
  },
  {
    id: 'sub-iq-math',
    name: 'الرياضيات',
    shortCode: 'رياضيات',
    weeklyPeriodsDefault: 5,
    gradeQuotas: {
      'الأول الابتدائي': 5,
      'الثاني الابتدائي': 5,
      'الثالث الابتدائي': 5,
      'الرابع الابتدائي': 5,
      'الخامس الابتدائي': 5,
      'السادس الابتدائي': 5,
    },
    color: '#2563eb',
  },
  {
    id: 'sub-iq-eng',
    name: 'اللغة الإنكليزية',
    shortCode: 'إنكليزي',
    weeklyPeriodsDefault: 3,
    gradeQuotas: {
      'الأول الابتدائي': 2,
      'الثاني الابتدائي': 2,
      'الثالث الابتدائي': 2,
      'الرابع الابتدائي': 4,
      'الخامس الابتدائي': 4,
      'السادس الابتدائي': 4,
    },
    color: '#7c3aed',
  },
  {
    id: 'sub-iq-sci',
    name: 'العلوم',
    shortCode: 'علوم',
    weeklyPeriodsDefault: 3,
    requiresSpecialRoom: true,
    specialRoomType: 'science_lab',
    gradeQuotas: {
      'الأول الابتدائي': 2,
      'الثاني الابتدائي': 2,
      'الثالث الابتدائي': 3,
      'الرابع الابتدائي': 3,
      'الخامس الابتدائي': 4,
      'السادس الابتدائي': 4,
    },
    color: '#0d9488',
  },
  {
    id: 'sub-iq-soc',
    name: 'الاجتماعيات (التاريخ والجغرافية والوطنية)',
    shortCode: 'اجتماعيات',
    weeklyPeriodsDefault: 2,
    gradeQuotas: {
      'الأول الابتدائي': 0, // Not taught in primary 1-3
      'الثاني الابتدائي': 0,
      'الثالث الابتدائي': 0,
      'الرابع الابتدائي': 2,
      'الخامس الابتدائي': 2,
      'السادس الابتدائي': 3,
    },
    color: '#d97706',
  },
  {
    id: 'sub-iq-art',
    name: 'التربية الفنية والنشيد',
    shortCode: 'فنية',
    weeklyPeriodsDefault: 1,
    requiresSpecialRoom: true,
    specialRoomType: 'art_room',
    gradeQuotas: {
      'الأول الابتدائي': 2,
      'الثاني الابتدائي': 2,
      'الثالث الابتدائي': 2,
      'الرابع الابتدائي': 1,
      'الخامس الابتدائي': 1,
      'السادس الابتدائي': 1,
    },
    color: '#ea580c',
  },
  {
    id: 'sub-iq-pe',
    name: 'التربية الرياضية والصحية',
    shortCode: 'رياضة',
    weeklyPeriodsDefault: 2,
    requiresSpecialRoom: true,
    specialRoomType: 'sports_hall',
    gradeQuotas: {
      'الأول الابتدائي': 2,
      'الثاني الابتدائي': 2,
      'الثالث الابتدائي': 2,
      'الرابع الابتدائي': 2,
      'الخامس الابتدائي': 1,
      'السادس الابتدائي': 1,
    },
    color: '#16a34a',
  },
];

export const initialTeachers: Teacher[] = [
  {
    id: 'tch-iq-arb-1',
    name: 'أ. حيدر كاظم الربيعي',
    phone: '07701234561',
    specialty: 'اللغة العربية والقراءة',
    subjectIds: ['sub-iq-arb', 'sub-iq-isl'],
    teachAllSections: false,
    assignedSectionIds: ['sec-p3a', 'sec-p4a', 'sec-p5a', 'sec-p6a'],
    maxWeeklyPeriods: 24,
    unavailableSlots: [{ day: 'sunday', periodNumber: 1, reason: 'إشراف طابور الصباح' }],
    color: '#0284c7',
  },
  {
    id: 'tch-iq-arb-2',
    name: 'الست نور الهدى صالح الجميلي',
    phone: '07701234562',
    specialty: 'معلمة الصفوف الأولى (القراءة والإسلامية)',
    subjectIds: ['sub-iq-arb', 'sub-iq-isl'],
    teachAllSections: false,
    assignedSectionIds: ['sec-p1a', 'sec-p1b', 'sec-p2a'],
    maxWeeklyPeriods: 22,
    unavailableSlots: [],
    color: '#0369a1',
  },
  {
    id: 'tch-iq-math-1',
    name: 'أ. علي جاسم العامري',
    phone: '07801234563',
    specialty: 'الرياضيات',
    subjectIds: ['sub-iq-math'],
    teachAllSections: false,
    assignedSectionIds: ['sec-p4a', 'sec-p5a', 'sec-p6a'],
    maxWeeklyPeriods: 22,
    unavailableSlots: [{ day: 'thursday', periodNumber: 6, reason: 'مناوب نهاية الدوام' }],
    color: '#1d4ed8',
  },
  {
    id: 'tch-iq-math-2',
    name: 'أ. وسام صباح الفتلاوي',
    phone: '07801234564',
    specialty: 'الرياضيات',
    subjectIds: ['sub-iq-math'],
    teachAllSections: false,
    assignedSectionIds: ['sec-p1a', 'sec-p1b', 'sec-p2a', 'sec-p3a'],
    maxWeeklyPeriods: 20,
    unavailableSlots: [],
    color: '#2563eb',
  },
  {
    id: 'tch-iq-eng-1',
    name: 'الست زينب مهدي الكعبي',
    phone: '07501234565',
    specialty: 'اللغة الإنكليزية',
    subjectIds: ['sub-iq-eng'],
    teachAllSections: true,
    assignedSectionIds: [],
    maxWeeklyPeriods: 22,
    unavailableSlots: [],
    color: '#7c3aed',
  },
  {
    id: 'tch-iq-sci-1',
    name: 'أ. مصطفى حميد الساعدي',
    phone: '07701234566',
    specialty: 'العلوم العامة',
    subjectIds: ['sub-iq-sci'],
    teachAllSections: true,
    assignedSectionIds: [],
    maxWeeklyPeriods: 20,
    unavailableSlots: [],
    color: '#0d9488',
  },
  {
    id: 'tch-iq-isl-1',
    name: 'الشيخ عمار عبد الحسين الموسوي',
    phone: '07801234567',
    specialty: 'التربية الإسلامية والقرآن',
    subjectIds: ['sub-iq-isl'],
    teachAllSections: true,
    assignedSectionIds: [],
    maxWeeklyPeriods: 20,
    unavailableSlots: [{ day: 'wednesday', periodNumber: 5, reason: 'نشاط الإرشاد التربوي' }],
    color: '#059669',
  },
  {
    id: 'tch-iq-soc-1',
    name: 'الست هدى فاضل التميمي',
    phone: '07701234568',
    specialty: 'الاجتماعيات واللغة العربية',
    subjectIds: ['sub-iq-soc', 'sub-iq-arb'],
    teachAllSections: false,
    assignedSectionIds: ['sec-p4a', 'sec-p5a', 'sec-p6a'],
    maxWeeklyPeriods: 20,
    unavailableSlots: [],
    color: '#b45309',
  },
  {
    id: 'tch-iq-pe-1',
    name: 'كابتن كرار عبد الرضا الشمري',
    phone: '07801234569',
    specialty: 'التربية الرياضية',
    subjectIds: ['sub-iq-pe'],
    teachAllSections: true,
    assignedSectionIds: [],
    maxWeeklyPeriods: 18,
    unavailableSlots: [],
    color: '#15803d',
  },
  {
    id: 'tch-iq-art-1',
    name: 'الست فاطمة نزار الخفاجي',
    phone: '07501234570',
    specialty: 'التربية الفنية والنشيد',
    subjectIds: ['sub-iq-art'],
    teachAllSections: true,
    assignedSectionIds: [],
    maxWeeklyPeriods: 16,
    unavailableSlots: [],
    color: '#ea580c',
  },
];

// Helper to determine the weekly periods of a subject for a specific section
export function getSubjectWeeklyPeriodsForSection(
  subject: Subject,
  section: Section
): number {
  if (subject.gradeQuotas && section.gradeLevel in subject.gradeQuotas) {
    return subject.gradeQuotas[section.gradeLevel];
  }
  return subject.weeklyPeriodsDefault;
}

// Generate balanced assignments matching class-specific subject quotas, multi-subject teachers, and teacher-class mapping
export function generateDefaultAssignments(
  sections: Section[],
  subjects: Subject[],
  teachers: Teacher[]
): SubjectAssignment[] {
  const assignments: SubjectAssignment[] = [];
  if (teachers.length === 0 || sections.length === 0 || subjects.length === 0) {
    return assignments;
  }

  // Track assigned periods per teacher to avoid overload and balance load
  const teacherLoadMap = new Map<string, number>();
  teachers.forEach(t => teacherLoadMap.set(t.id, 0));

  sections.forEach((section) => {
    subjects.forEach((subject) => {
      // Calculate grade-specific periods
      const weeklyCount = getSubjectWeeklyPeriodsForSection(subject, section);

      // If quota is 0 for this grade (e.g. Social Studies for 1st-3rd grade), do NOT create an assignment!
      if (weeklyCount <= 0) {
        return;
      }

      // 1. Find teachers capable of teaching this subject (by subjectIds or specialty)
      const subjectTeachers = teachers.filter(t =>
        t.subjectIds?.includes(subject.id) ||
        t.specialty?.includes(subject.name) ||
        subject.name.includes(t.specialty)
      );

      // 2. Strict Teacher-Class Mapping Filter:
      // A teacher is eligible for this section if:
      // - They are assigned to this specific section (t.assignedSectionIds includes section.id)
      // - OR they teach all sections (t.teachAllSections !== false AND (!t.assignedSectionIds || t.assignedSectionIds.length === 0))
      let eligibleTeachers = subjectTeachers.filter(t => {
        if (t.teachAllSections === false) {
          return Boolean(t.assignedSectionIds && t.assignedSectionIds.includes(section.id));
        }
        if (t.assignedSectionIds && t.assignedSectionIds.length > 0) {
          return t.assignedSectionIds.includes(section.id);
        }
        return true;
      });

      // Fallback 1: Teachers with teachAllSections !== false
      if (eligibleTeachers.length === 0) {
        eligibleTeachers = subjectTeachers.filter(t => t.teachAllSections !== false);
      }

      // Fallback 2: Any subject teachers
      if (eligibleTeachers.length === 0) {
        eligibleTeachers = subjectTeachers;
      }

      // Fallback 3: Any teachers in system
      if (eligibleTeachers.length === 0) {
        eligibleTeachers = teachers;
      }

      // 3. Sort eligible teachers:
      // Priority 1: Teachers explicitly assigned to this section
      // Priority 2: Teachers with enough remaining quota
      // Priority 3: Lowest current load percentage
      eligibleTeachers.sort((a, b) => {
        const aExplicit = (a.assignedSectionIds && a.assignedSectionIds.includes(section.id)) ? 1 : 0;
        const bExplicit = (b.assignedSectionIds && b.assignedSectionIds.includes(section.id)) ? 1 : 0;
        if (aExplicit !== bExplicit) {
          return bExplicit - aExplicit; // explicit section assignment takes top priority
        }

        const loadA = teacherLoadMap.get(a.id) || 0;
        const loadB = teacherLoadMap.get(b.id) || 0;
        const remainingQuotaA = a.maxWeeklyPeriods - loadA;
        const remainingQuotaB = b.maxWeeklyPeriods - loadB;

        // If one has enough quota and the other doesn't
        if (remainingQuotaA >= weeklyCount && remainingQuotaB < weeklyCount) return -1;
        if (remainingQuotaB >= weeklyCount && remainingQuotaA < weeklyCount) return 1;

        // Otherwise pick the one with lower load percentage
        const ratioA = a.maxWeeklyPeriods > 0 ? loadA / a.maxWeeklyPeriods : 1;
        const ratioB = b.maxWeeklyPeriods > 0 ? loadB / b.maxWeeklyPeriods : 1;
        return ratioA - ratioB;
      });

      const assignedTeacher = eligibleTeachers[0] || teachers[0];

      // Update running load
      const currentLoad = teacherLoadMap.get(assignedTeacher.id) || 0;
      teacherLoadMap.set(assignedTeacher.id, currentLoad + weeklyCount);

      assignments.push({
        id: `asg-${section.id}-${subject.id}`,
        sectionId: section.id,
        subjectId: subject.id,
        teacherId: assignedTeacher.id,
        weeklyPeriods: weeklyCount,
        preferredRoomId: subject.requiresSpecialRoom
          ? (subject.specialRoomType === 'science_lab' ? 'room-sci-1' : subject.specialRoomType === 'art_room' ? 'room-art' : subject.specialRoomType === 'sports_hall' ? 'room-gym' : undefined)
          : undefined,
      });
    });
  });

  return assignments;
}

export const initialAssignments = generateDefaultAssignments(
  initialSections,
  initialSubjects,
  initialTeachers
);

export function getIraqiPrimaryPresetState() {
  const assignments = generateDefaultAssignments(
    initialSections,
    initialSubjects,
    initialTeachers
  );
  return {
    settings: initialSchoolSettings,
    sections: initialSections,
    teachers: initialTeachers,
    subjects: initialSubjects,
    rooms: initialSpecialRooms,
    assignments,
    slots: [],
    lastUpdated: new Date().toISOString(),
  };
}
