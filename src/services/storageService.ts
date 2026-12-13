import {
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
  TimetableSlot,
} from '../types/timetable.ts';
import {
  initialAssignments,
  initialSchoolSettings,
  initialSections,
  initialSpecialRooms,
  initialSubjects,
  initialTeachers,
} from '../data/mockData.ts';

const STORAGE_KEY = 'school_timetable_master_db_v1';

export interface AppDatabaseState {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  assignments: SubjectAssignment[];
  slots: TimetableSlot[];
  lastUpdated: string;
}

export function loadDatabase(): AppDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.settings && parsed.teachers) {
        return parsed as AppDatabaseState;
      }
    }
  } catch (err) {
    console.error('Error loading database from localStorage:', err);
  }

  // Fallback to default initial data
  return {
    settings: initialSchoolSettings,
    sections: initialSections,
    teachers: initialTeachers,
    subjects: initialSubjects,
    rooms: initialSpecialRooms,
    assignments: initialAssignments,
    slots: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function saveDatabase(state: AppDatabaseState): void {
  try {
    const dataToSave = {
      ...state,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  } catch (err) {
    console.error('Error saving database to localStorage:', err);
  }
}

// Download state as a JSON backup file
export function exportDatabaseBackup(state: AppDatabaseState): void {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
    JSON.stringify(state, null, 2)
  )}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', jsonString);
  const cleanSchoolName = state.settings.schoolName.replace(/\s+/g, '_');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadAnchor.setAttribute(
    'download',
    `نسخة_احتياطية_${cleanSchoolName}_${dateStr}.json`
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// Export timetable to CSV
export function exportTimetableToCSV(
  slots: TimetableSlot[],
  sections: Section[],
  teachers: Teacher[],
  subjects: Subject[],
  settings: SchoolSettings
): void {
  const teacherMap = new Map(teachers.map(t => [t.id, t.name]));
  const sectionMap = new Map(sections.map(s => [s.id, s.displayName]));
  const subjectMap = new Map(subjects.map(s => [s.id, s.name]));
  const dayMap = new Map(settings.days.map(d => [d.id, d.name]));

  const headers = ['اليوم', 'رقم الحصة', 'الصف والشعبة', 'المادة', 'المعلم'];
  const rows = slots.map(slot => [
    dayMap.get(slot.day) || slot.day,
    `الحصة ${slot.periodNumber}`,
    sectionMap.get(slot.sectionId) || slot.sectionId,
    subjectMap.get(slot.subjectId) || slot.subjectId,
    teacherMap.get(slot.teacherId) || slot.teacherId,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `جدول_الحصص_المدرسي_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
