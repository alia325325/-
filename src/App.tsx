import React, { useEffect, useMemo, useState } from 'react';
import {
  ConflictIssue,
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
  TimetableSlot,
} from './types/timetable.ts';
import {
  AppDatabaseState,
  loadDatabase,
  saveDatabase,
} from './services/storageService.ts';
import { generateTimetable } from './services/timetableSolver.ts';
import { detectConflicts } from './services/conflictDetector.ts';
import { generateDefaultAssignments, getIraqiPrimaryPresetState } from './data/mockData.ts';
import { ActiveTab, Navigation } from './components/Navigation.tsx';
import { SmartGenerationStep } from './components/tabs/SmartGenerationStep.tsx';
import { DashboardTab } from './components/tabs/DashboardTab.tsx';
import { TimetableEditorTab } from './components/tabs/TimetableEditorTab.tsx';
import { ExportPrintHubTab } from './components/tabs/ExportPrintHubTab.tsx';
import { SchoolDataTab } from './components/tabs/SchoolDataTab.tsx';
import { SettingsTab } from './components/tabs/SettingsTab.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('step1_data');

  // Load persistent local state
  const [dbState, setDbState] = useState<AppDatabaseState>(() => {
    const loaded = loadDatabase();
    // If previous intermediate mock data is detected, upgrade to Iraqi primary school preset
    if (loaded.settings.schoolName.includes('المتوسطة') || !loaded.settings.country) {
      const iraqi = getIraqiPrimaryPresetState();
      return iraqi;
    }
    return loaded;
  });

  const settings = dbState.settings;
  const sections = dbState.sections;
  const teachers = dbState.teachers;
  const subjects = dbState.subjects;
  const rooms = dbState.rooms;
  const assignments = dbState.assignments;
  const slots = dbState.slots;

  // Persist to localStorage on change
  useEffect(() => {
    saveDatabase(dbState);
  }, [dbState]);

  // Initial auto-generation if fresh install with 0 slots
  useEffect(() => {
    if (slots.length === 0 && assignments.length > 0) {
      try {
        const { slots: generatedSlots } = generateTimetable(
          settings,
          sections,
          teachers,
          subjects,
          rooms,
          assignments,
          []
        );
        setDbState(prev => ({
          ...prev,
          slots: generatedSlots,
          lastUpdated: new Date().toISOString(),
        }));
      } catch (err) {
        console.error('Initial auto-generation error:', err);
      }
    }
  }, []);

  // Real-time conflict detection across the entire schedule
  const conflicts = useMemo<ConflictIssue[]>(() => {
    return detectConflicts(slots, teachers, sections, rooms, subjects);
  }, [slots, teachers, sections, rooms, subjects]);

  // Updaters
  const handleUpdateSlots = (newSlots: TimetableSlot[]) => {
    setDbState(prev => ({
      ...prev,
      slots: newSlots,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateSettings = (newSettings: SchoolSettings) => {
    setDbState(prev => ({
      ...prev,
      settings: newSettings,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateSections = (newSections: Section[]) => {
    setDbState(prev => ({
      ...prev,
      sections: newSections,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateTeachers = (newTeachers: Teacher[]) => {
    setDbState(prev => ({
      ...prev,
      teachers: newTeachers,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateSubjects = (newSubjects: Subject[]) => {
    setDbState(prev => ({
      ...prev,
      subjects: newSubjects,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateRooms = (newRooms: SpecialRoom[]) => {
    setDbState(prev => ({
      ...prev,
      rooms: newRooms,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateAssignments = (newAssignments: SubjectAssignment[]) => {
    setDbState(prev => ({
      ...prev,
      assignments: newAssignments,
      lastUpdated: new Date().toISOString(),
    }));
  };

  // Safe Cascading Delete Teacher
  const handleDeleteTeacher = (teacherId: string) => {
    setDbState(prev => ({
      ...prev,
      teachers: prev.teachers.filter(t => t.id !== teacherId),
      assignments: prev.assignments.filter(a => a.teacherId !== teacherId),
      slots: prev.slots.filter(s => s.teacherId !== teacherId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  // Safe Cascading Delete Section
  const handleDeleteSection = (sectionId: string) => {
    setDbState(prev => ({
      ...prev,
      sections: prev.sections.filter(s => s.id !== sectionId),
      teachers: prev.teachers.map(t => ({
        ...t,
        assignedSectionIds: t.assignedSectionIds
          ? t.assignedSectionIds.filter(id => id !== sectionId)
          : undefined,
      })),
      assignments: prev.assignments.filter(a => a.sectionId !== sectionId),
      slots: prev.slots.filter(s => s.sectionId !== sectionId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  // Safe Cascading Delete Subject
  const handleDeleteSubject = (subjectId: string) => {
    setDbState(prev => ({
      ...prev,
      subjects: prev.subjects.filter(s => s.id !== subjectId),
      teachers: prev.teachers.map(t => ({
        ...t,
        subjectIds: t.subjectIds ? t.subjectIds.filter(id => id !== subjectId) : [],
      })),
      assignments: prev.assignments.filter(a => a.subjectId !== subjectId),
      slots: prev.slots.filter(s => s.subjectId !== subjectId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  // Safe Cascading Delete Room
  const handleDeleteRoom = (roomId: string) => {
    setDbState(prev => ({
      ...prev,
      rooms: prev.rooms.filter(r => r.id !== roomId),
      assignments: prev.assignments.map(a =>
        a.preferredRoomId === roomId ? { ...a, preferredRoomId: undefined } : a
      ),
      slots: prev.slots.map(s =>
        s.roomId === roomId ? { ...s, roomId: undefined } : s
      ),
      lastUpdated: new Date().toISOString(),
    }));
  };

  // 100% Fully Automated Timetable Generation
  const handleFullAutoGenerate = (preserveLocked: boolean = false, reassign: boolean = true) => {
    let targetAssignments = assignments;
    if (reassign || assignments.length === 0) {
      targetAssignments = generateDefaultAssignments(sections, subjects, teachers);
    }
    const lockedSlotsToKeep = preserveLocked ? slots.filter(s => s.isManualLocked) : [];
    const { slots: newSlots, result } = generateTimetable(
      settings,
      sections,
      teachers,
      subjects,
      rooms,
      targetAssignments,
      lockedSlotsToKeep
    );

    setDbState(prev => ({
      ...prev,
      assignments: targetAssignments,
      slots: newSlots,
      lastUpdated: new Date().toISOString(),
    }));

    return { slots: newSlots, result };
  };

  const handleRestoreState = (restored: AppDatabaseState) => {
    setDbState(restored);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Top 3-Step Wizard Navigation */}
      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        conflictCount={conflicts.length}
        totalSlots={slots.length}
        schoolName={settings.schoolName}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0 print:m-0 print:w-full">
        {/* Step 1: Data Input Hub */}
        {(activeTab === 'step1_data' || activeTab === 'school_data') && (
          <SchoolDataTab
            settings={settings}
            sections={sections}
            teachers={teachers}
            subjects={subjects}
            rooms={rooms}
            assignments={assignments}
            slots={slots}
            onUpdateSections={handleUpdateSections}
            onUpdateTeachers={handleUpdateTeachers}
            onUpdateSubjects={handleUpdateSubjects}
            onUpdateRooms={handleUpdateRooms}
            onUpdateAssignments={handleUpdateAssignments}
            onDeleteTeacher={handleDeleteTeacher}
            onDeleteSection={handleDeleteSection}
            onDeleteSubject={handleDeleteSubject}
            onDeleteRoom={handleDeleteRoom}
            onFullAutoGenerate={handleFullAutoGenerate}
            onNavigateTab={tab => {
              if (tab === 'dashboard') setActiveTab('step2_generate');
              else if (tab === 'export_hub') setActiveTab('step3_print');
              else setActiveTab(tab);
            }}
          />
        )}

        {/* Step 2: One-Click Smart Generation */}
        {(activeTab === 'step2_generate' || activeTab === 'dashboard') && (
          <SmartGenerationStep
            settings={settings}
            sections={sections}
            teachers={teachers}
            subjects={subjects}
            rooms={rooms}
            assignments={assignments}
            slots={slots}
            conflicts={conflicts}
            onSlotsUpdated={handleUpdateSlots}
            onFullAutoGenerate={handleFullAutoGenerate}
            onNavigateStep={setActiveTab}
          />
        )}

        {/* Step 3: View, Print & Export */}
        {(activeTab === 'step3_print' || activeTab === 'export_hub') && (
          <ExportPrintHubTab
            settings={settings}
            sections={sections}
            teachers={teachers}
            subjects={subjects}
            rooms={rooms}
            slots={slots}
            onNavigateStep={setActiveTab}
          />
        )}

        {/* Optional Interactive Editor */}
        {activeTab === 'editor' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-700">
                المحرر التفاعلي للجداول المدرسية (سحب وإفلات وتعديل الحصص يدوياً)
              </span>
              <button
                onClick={() => setActiveTab('step3_print')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                ← العودة لمركز الطباعة والتصدير
              </button>
            </div>
            <TimetableEditorTab
              settings={settings}
              sections={sections}
              teachers={teachers}
              subjects={subjects}
              rooms={rooms}
              slots={slots}
              conflicts={conflicts}
              onUpdateSlots={handleUpdateSlots}
            />
          </div>
        )}

        {/* School Settings & Backups */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-700">
                إعدادات المدرسة العامة وتصدير النسخ الاحتياطية
              </span>
              <button
                onClick={() => setActiveTab('step1_data')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                ← العودة إلى الخطوة 1 (البيانات)
              </button>
            </div>
            <SettingsTab
              settings={settings}
              fullDbState={dbState}
              onUpdateSettings={handleUpdateSettings}
              onRestoreState={handleRestoreState}
            />
          </div>
        )}
      </main>

      {/* Discreet Human-Designed Footer */}
      <footer className="no-print mt-auto border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            {settings.ministryName || 'جمهورية العراق · وزارة التربية'} · {settings.schoolName}
          </p>
          <p className="text-[11px] text-slate-400">
            نظام توليد وإدارة الجداول المدرسية للمرحلة الابتدائية · يعمل محلياً بالكامل (Desktop App)
          </p>
        </div>
      </footer>
    </div>
  );
}
