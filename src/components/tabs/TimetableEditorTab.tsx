import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Filter,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ConflictIssue,
  DayOfWeek,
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
import { DualShiftTimingFooter } from '../print/DualShiftTimingFooter.tsx';
import { testSlotPlacement } from '../../services/conflictDetector.ts';

type ViewMode = 'section' | 'teacher' | 'room' | 'master';

interface Props {
  settings: SchoolSettings;
  sections: Section[];
  teachers: Teacher[];
  subjects: Subject[];
  rooms: SpecialRoom[];
  slots: TimetableSlot[];
  conflicts: ConflictIssue[];
  onUpdateSlots: (slots: TimetableSlot[]) => void;
}

export const TimetableEditorTab: React.FC<Props> = ({
  settings,
  sections,
  teachers,
  subjects,
  rooms,
  slots,
  conflicts,
  onUpdateSlots,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('section');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(sections[0]?.id || '');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || '');

  // Drag & drop state
  const [draggedSlot, setDraggedSlot] = useState<TimetableSlot | null>(null);
  const [dragOverCell, setDragOverCell] = useState<{ day: DayOfWeek; period: number } | null>(null);
  const [conflictHoverReason, setConflictHoverReason] = useState<string | null>(null);

  // Quick edit / add modal state
  const [activeModalCell, setActiveModalCell] = useState<{
    day: DayOfWeek;
    period: number;
    sectionId: string;
    existingSlot?: TimetableSlot;
  } | null>(null);

  // Undo history
  const [history, setHistory] = useState<TimetableSlot[][]>([]);

  const saveToHistory = (newSlots: TimetableSlot[]) => {
    setHistory(prev => [slots, ...prev.slice(0, 10)]);
    onUpdateSlots(newSlots);
  };

  const handleUndo = () => {
    if (history.length > 0) {
      const [previous, ...rest] = history;
      onUpdateSlots(previous);
      setHistory(rest);
    }
  };

  const enabledDays = settings.days.filter(d => d.enabled);
  const periods = settings.periods;

  const teacherMap = new Map(teachers.map(t => [t.id, t]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));
  const sectionMap = new Map(sections.map(s => [s.id, s]));
  const roomMap = new Map(rooms.map(r => [r.id, r]));

  // Drag handlers
  const handleDragStart = (slot: TimetableSlot, e: React.DragEvent) => {
    setDraggedSlot(slot);
    e.dataTransfer.setData('text/plain', slot.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (day: DayOfWeek, period: number, targetSectionId: string, e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedSlot) return;

    setDragOverCell({ day, period });

    // Test conflict for this placement
    const testResult = testSlotPlacement(
      day,
      period,
      targetSectionId,
      draggedSlot.teacherId,
      draggedSlot.roomId,
      draggedSlot.id,
      slots,
      teachers
    );

    if (testResult.hasConflict) {
      setConflictHoverReason(testResult.reason || 'تعارض في الوقت أو المعلم');
    } else {
      setConflictHoverReason(null);
    }
  };

  const handleDragLeave = () => {
    setDragOverCell(null);
    setConflictHoverReason(null);
  };

  const handleDrop = (targetDay: DayOfWeek, targetPeriod: number, targetSectionId: string, e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedSlot) return;

    // Check if slot in target exists (swap)
    const existingAtTarget = slots.find(
      s => s.sectionId === targetSectionId && s.day === targetDay && s.periodNumber === targetPeriod
    );

    let updatedSlots: TimetableSlot[];

    if (existingAtTarget) {
      // Swap places
      updatedSlots = slots.map(s => {
        if (s.id === draggedSlot.id) {
          return { ...s, day: targetDay, periodNumber: targetPeriod, sectionId: targetSectionId };
        }
        if (s.id === existingAtTarget.id) {
          return { ...s, day: draggedSlot.day, periodNumber: draggedSlot.periodNumber };
        }
        return s;
      });
    } else {
      // Move to empty slot
      updatedSlots = slots.map(s => {
        if (s.id === draggedSlot.id) {
          return { ...s, day: targetDay, periodNumber: targetPeriod, sectionId: targetSectionId };
        }
        return s;
      });
    }

    saveToHistory(updatedSlots);
    setDraggedSlot(null);
    setDragOverCell(null);
    setConflictHoverReason(null);
  };

  const handleToggleLock = (slotId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = slots.map(s =>
      s.id === slotId ? { ...s, isManualLocked: !s.isManualLocked } : s
    );
    saveToHistory(updated);
  };

  const handleDeleteSlot = (slotId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = slots.filter(s => s.id !== slotId);
    saveToHistory(updated);
  };

  return (
    <div className="space-y-5">
      {/* View Switcher and Controls Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        {/* View Mode Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setViewMode('section')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'section'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            حسب الشعبة
          </button>
          <button
            onClick={() => setViewMode('teacher')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'teacher'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            حسب المعلم
          </button>
          <button
            onClick={() => setViewMode('room')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'room'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            حسب القاعة / المعمل
          </button>
          <button
            onClick={() => setViewMode('master')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'master'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            الجدول العام المجمع
          </button>
        </div>

        {/* Dynamic Selector Based on View Mode */}
        <div className="flex items-center gap-3">
          {viewMode === 'section' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">الشعبة:</span>
              <select
                value={selectedSectionId}
                onChange={e => setSelectedSectionId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-indigo-500"
              >
                {sections.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.displayName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {viewMode === 'teacher' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">المعلم:</span>
              <select
                value={selectedTeacherId}
                onChange={e => setSelectedTeacherId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-indigo-500"
              >
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.specialty})
                  </option>
                ))}
              </select>
            </div>
          )}

          {viewMode === 'room' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">القاعة:</span>
              <select
                value={selectedRoomId}
                onChange={e => setSelectedRoomId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-indigo-500"
              >
                {rooms.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Undo Action */}
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
              history.length > 0
                ? 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-50/50 border-slate-200 text-slate-300 cursor-not-allowed'
            }`}
            title="تراجع عن آخر تعديل"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>تراجع ({history.length})</span>
          </button>
        </div>
      </div>

      {/* Floating Conflict Warning Tooltip during Drag */}
      {draggedSlot && conflictHoverReason && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2 animate-pulse">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>تنبيه تعارض فوري: {conflictHoverReason}</span>
        </div>
      )}

      {/* Drag & Drop Instructions */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <div className="flex items-center gap-2">
          <span>💡 اسحب الحصة وأفلتها في أي خلية لنقلها أو تبديلها. سيظهر تنبيه أحمر فوري إذا نتج عن النقل أي تعارض للمعلم أو الشعبة.</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-400" /> مقفل
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> مناسب
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> تعارض
          </span>
        </div>
      </div>

      {/* VIEW: SECTION TIMETABLE (Standard Detailed Grid) */}
      {viewMode === 'section' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: sectionMap.get(selectedSectionId)?.color || '#3b82f6' }}
              />
              <h3 className="font-bold text-slate-900 text-sm">
                جدول حصص: {sectionMap.get(selectedSectionId)?.displayName}
              </h3>
            </div>
            <div className="text-xs text-slate-500">
              إجمالي الحصص المجدولة للشعبة:{' '}
              <strong className="text-slate-800 tabular-nums">
                {slots.filter(s => s.sectionId === selectedSectionId).length}
              </strong>{' '}
              حصة
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3 w-32 border-l border-slate-200">اليوم والدوام</th>
                  {periods.map(p => (
                    <th key={p.periodNumber} className="p-3 border-l border-slate-200 min-w-[130px]">
                      <div className="font-bold text-slate-900 text-xs">
                        {getArabicPeriodName(p.periodNumber)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {enabledDays.map(day => (
                  <tr key={day.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold bg-slate-50 border-l border-slate-200 text-slate-800 text-center">
                      <div className="font-black text-slate-900 text-xs">{day.name}</div>
                      <span
                        className={`inline-block text-[10px] px-1.5 py-0.2 rounded font-bold mt-1 ${
                          getDayShiftType(day.id) === 'morning'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                        }`}
                      >
                        {getDayShiftLabel(day.id)}
                      </span>
                    </td>

                    {periods.map(period => {
                      const slot = slots.find(
                        s =>
                          s.sectionId === selectedSectionId &&
                          s.day === day.id &&
                          s.periodNumber === period.periodNumber
                      );

                      const isDragOver =
                        dragOverCell?.day === day.id && dragOverCell?.period === period.periodNumber;

                      const isConflictTarget = isDragOver && conflictHoverReason !== null;

                      const subject = slot ? subjectMap.get(slot.subjectId) : null;
                      const teacher = slot ? teacherMap.get(slot.teacherId) : null;
                      const room = slot?.roomId ? roomMap.get(slot.roomId) : null;

                      // Check if slot has existing conflict
                      const hasConflict = conflicts.some(c =>
                        c.involvedSlotIds.includes(slot?.id || '')
                      );

                      return (
                        <td
                          key={period.periodNumber}
                          onDragOver={e => handleDragOver(day.id, period.periodNumber, selectedSectionId, e)}
                          onDragLeave={handleDragLeave}
                          onDrop={e => handleDrop(day.id, period.periodNumber, selectedSectionId, e)}
                          className={`p-2 border-l border-slate-200 transition-all min-h-[90px] h-[90px] align-top relative ${
                            isConflictTarget
                              ? 'bg-rose-100 border-2 border-dashed border-rose-500'
                              : isDragOver
                              ? 'bg-indigo-50 border-2 border-dashed border-indigo-500'
                              : ''
                          }`}
                        >
                          {slot ? (
                            <div
                              draggable
                              onDragStart={e => handleDragStart(slot, e)}
                              className={`h-full p-2.5 rounded-xl border flex flex-col justify-between cursor-grab active:cursor-grabbing text-right transition shadow-2xs group relative ${
                                hasConflict
                                  ? 'border-rose-400 bg-rose-50 text-rose-900 slot-has-conflict'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                              style={{
                                borderRightWidth: '4px',
                                borderRightColor: subject?.color || '#3b82f6',
                              }}
                            >
                              <div>
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-900 text-xs truncate">
                                    {subject?.name || 'مادة'}
                                  </span>
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                                    <button
                                      onClick={e => handleToggleLock(slot.id, e)}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                                      title={slot.isManualLocked ? 'إلغاء قفل الحصة' : 'قفل الحصة (تثبيتها)'}
                                    >
                                      {slot.isManualLocked ? (
                                        <Lock className="w-3 h-3 text-indigo-600" />
                                      ) : (
                                        <Unlock className="w-3 h-3 text-slate-400" />
                                      )}
                                    </button>
                                    <button
                                      onClick={e => handleDeleteSlot(slot.id, e)}
                                      className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600"
                                      title="حذف الحصة"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <div className="text-[11px] text-slate-600 mt-1 truncate">
                                  {teacher?.name || ''}
                                </div>
                              </div>

                              {(room || slot.isManualLocked) && (
                                <div className="flex items-center justify-between mt-1 text-[10px]">
                                  {room ? (
                                    <span className="text-indigo-600 font-semibold truncate bg-indigo-50 px-1 py-0.5 rounded">
                                      📍 {room.name.replace('معمل ', '').replace('مختبر ', '')}
                                    </span>
                                  ) : (
                                    <span />
                                  )}
                                  {slot.isManualLocked && (
                                    <span className="text-indigo-600 font-medium flex items-center gap-0.5">
                                      <Lock className="w-2.5 h-2.5" /> مثبتة
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                setActiveModalCell({
                                  day: day.id,
                                  period: period.periodNumber,
                                  sectionId: selectedSectionId,
                                })
                              }
                              className="w-full h-full rounded-xl border border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center justify-center text-slate-400 hover:text-indigo-600 transition group"
                            >
                              <Plus className="w-4 h-4 opacity-40 group-hover:opacity-100 transition" />
                              <span className="text-[10px] mt-0.5 opacity-60">إسناد حصة</span>
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW: TEACHER TIMETABLE */}
      {viewMode === 'teacher' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: teacherMap.get(selectedTeacherId)?.color || '#1d4ed8' }}
              />
              <h3 className="font-bold text-slate-900 text-sm">
                جدول المعلم: {teacherMap.get(selectedTeacherId)?.name} (
                {teacherMap.get(selectedTeacherId)?.specialty})
              </h3>
            </div>
            <div className="text-xs text-slate-500">
              النصاب:{' '}
              <strong className="text-slate-800 tabular-nums">
                {slots.filter(s => s.teacherId === selectedTeacherId).length}
              </strong>{' '}
              من {teacherMap.get(selectedTeacherId)?.maxWeeklyPeriods} حصة
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3 w-28 border-l border-slate-200">اليوم والدوام</th>
                  {periods.map(p => (
                    <th key={p.periodNumber} className="p-3 border-l border-slate-200 min-w-[130px]">
                      <div className="font-bold text-slate-900">{getArabicPeriodName(p.periodNumber)}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {enabledDays.map(day => (
                  <tr key={day.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold bg-slate-50 border-l border-slate-200 text-slate-800">
                      {day.name}
                    </td>

                    {periods.map(period => {
                      const slot = slots.find(
                        s =>
                          s.teacherId === selectedTeacherId &&
                          s.day === day.id &&
                          s.periodNumber === period.periodNumber
                      );

                      const teacher = teacherMap.get(selectedTeacherId);
                      const isUnavailable = teacher?.unavailableSlots?.some(
                        u => u.day === day.id && u.periodNumber === period.periodNumber
                      );

                      const subject = slot ? subjectMap.get(slot.subjectId) : null;
                      const section = slot ? sectionMap.get(slot.sectionId) : null;
                      const room = slot?.roomId ? roomMap.get(slot.roomId) : null;

                      if (isUnavailable) {
                        return (
                          <td
                            key={period.periodNumber}
                            className="p-2 border-l border-slate-200 bg-amber-50/60 text-amber-800 text-[11px] align-middle"
                          >
                            <span className="font-bold block">غير متاح</span>
                            <span className="text-[9px] text-amber-700">ارتباط مسبق للمعلم</span>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={period.periodNumber}
                          className="p-2 border-l border-slate-200 h-[90px] align-top"
                        >
                          {slot ? (
                            <div
                              className="h-full p-2.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between text-right shadow-2xs"
                              style={{
                                borderRightWidth: '4px',
                                borderRightColor: section?.color || '#3b82f6',
                              }}
                            >
                              <div>
                                <div className="font-bold text-slate-900 text-xs">
                                  {section?.displayName || slot.sectionId}
                                </div>
                                <div className="text-[11px] text-slate-600 mt-0.5">
                                  {subject?.name || 'مادة'}
                                </div>
                              </div>
                              {room && (
                                <div className="text-[9px] text-indigo-600 font-semibold truncate bg-indigo-50 px-1 py-0.5 rounded mt-1">
                                  📍 {room.name}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="h-full rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-slate-400 text-xs">
                              فراغ
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW: SPECIAL ROOM TIMETABLE */}
      {viewMode === 'room' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: roomMap.get(selectedRoomId)?.color || '#6366f1' }}
              />
              <h3 className="font-bold text-slate-900 text-sm">
                جدول حجز واستخدام: {roomMap.get(selectedRoomId)?.name}
              </h3>
            </div>
            <div className="text-xs text-slate-500">
              إجمالي الحصص المحجوزة:{' '}
              <strong className="text-slate-800 tabular-nums">
                {slots.filter(s => s.roomId === selectedRoomId).length}
              </strong>{' '}
              حصة
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3 w-28 border-l border-slate-200">اليوم والدوام</th>
                  {periods.map(p => (
                    <th key={p.periodNumber} className="p-3 border-l border-slate-200 min-w-[130px]">
                      <div className="font-bold text-slate-900">{getArabicPeriodName(p.periodNumber)}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {enabledDays.map(day => (
                  <tr key={day.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold bg-slate-50 border-l border-slate-200 text-slate-800">
                      {day.name}
                    </td>

                    {periods.map(period => {
                      const slot = slots.find(
                        s =>
                          s.roomId === selectedRoomId &&
                          s.day === day.id &&
                          s.periodNumber === period.periodNumber
                      );

                      const subject = slot ? subjectMap.get(slot.subjectId) : null;
                      const section = slot ? sectionMap.get(slot.sectionId) : null;
                      const teacher = slot ? teacherMap.get(slot.teacherId) : null;

                      return (
                        <td
                          key={period.periodNumber}
                          className="p-2 border-l border-slate-200 h-[90px] align-top"
                        >
                          {slot ? (
                            <div className="h-full p-2.5 rounded-xl border border-slate-200 bg-indigo-50/30 text-right flex flex-col justify-between">
                              <div>
                                <span className="font-bold text-indigo-950 text-xs block">
                                  {section?.displayName || slot.sectionId}
                                </span>
                                <span className="text-[11px] text-slate-700 block mt-0.5">
                                  {subject?.name}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 block">
                                المعلم: {teacher?.name}
                              </span>
                            </div>
                          ) : (
                            <div className="h-full rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-slate-400 text-xs">
                              متاح للحجز
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW: MASTER COMPACT GRID */}
      {viewMode === 'master' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-bold text-slate-900 text-sm">
              الجدول العام المجمع لكافة الشعب (Master Overview)
            </h3>
            <span className="text-xs text-slate-500">
              {sections.length} شعبة · خالية من التعارضات
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-800 text-white font-bold">
                  <th rowSpan={2} className="p-2 border border-slate-400 bg-slate-900 sticky right-0 z-10 w-32">
                    الشعبة
                  </th>
                  {enabledDays.map(d => (
                    <th key={d.id} colSpan={periods.length} className="p-1 border border-slate-400">
                      {d.name}
                    </th>
                  ))}
                </tr>
                <tr className="bg-slate-100 text-slate-700 font-semibold text-[10px]">
                  {enabledDays.map(d => (
                    <React.Fragment key={d.id}>
                      {periods.map(p => (
                        <th key={`mh-${d.id}-${p.periodNumber}`} className="p-1 border border-slate-300 min-w-[50px]">
                          ح{p.periodNumber}
                        </th>
                      ))}
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {sections.map(section => (
                  <tr key={section.id} className="hover:bg-slate-50">
                    <td className="p-2 border border-slate-300 font-bold bg-slate-100 sticky right-0 z-10 text-right whitespace-nowrap">
                      {section.displayName}
                    </td>

                    {enabledDays.map(d => (
                      <React.Fragment key={`mc-${section.id}-${d.id}`}>
                        {periods.map(p => {
                          const slot = slots.find(
                            s =>
                              s.sectionId === section.id &&
                              s.day === d.id &&
                              s.periodNumber === p.periodNumber
                          );

                          const subject = slot ? subjectMap.get(slot.subjectId) : null;
                          const teacher = slot ? teacherMap.get(slot.teacherId) : null;

                          return (
                            <td
                              key={`slot-${section.id}-${d.id}-${p.periodNumber}`}
                              className="p-1 border border-slate-300 text-[10px]"
                              style={{
                                backgroundColor: slot ? `${subject?.color || '#3b82f6'}15` : undefined,
                              }}
                            >
                              {slot ? (
                                <div className="truncate font-semibold text-slate-900">
                                  {subject?.shortCode || subject?.name}
                                </div>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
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
        </div>
      )}

      {/* Organized Dual Shift Timings Footer Section */}
      <DualShiftTimingFooter />

      {/* Manual Slot Assignment Modal */}
      {activeModalCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-right space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">
                إسناد حصة يدوياً: {sectionMap.get(activeModalCell.sectionId)?.displayName}
              </h3>
              <button
                onClick={() => setActiveModalCell(null)}
                className="text-slate-400 hover:text-slate-600 text-base"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              اختر المادة والمعلم لإسنادهما في الحصة {activeModalCell.period} يوم{' '}
              {settings.days.find(d => d.id === activeModalCell.day)?.name}.
            </p>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const subjectId = (form.elements.namedItem('subjectId') as HTMLSelectElement).value;
                const teacherId = (form.elements.namedItem('teacherId') as HTMLSelectElement).value;
                const roomId = (form.elements.namedItem('roomId') as HTMLSelectElement).value;

                const newSlot: TimetableSlot = {
                  id: `slot-manual-${Math.random().toString(36).substring(2, 8)}`,
                  day: activeModalCell.day,
                  periodNumber: activeModalCell.period,
                  sectionId: activeModalCell.sectionId,
                  subjectId,
                  teacherId,
                  roomId: roomId || undefined,
                  isManualLocked: true,
                };

                // Remove existing if any
                const filtered = slots.filter(
                  s =>
                    !(
                      s.sectionId === activeModalCell.sectionId &&
                      s.day === activeModalCell.day &&
                      s.periodNumber === activeModalCell.period
                    )
                );

                saveToHistory([...filtered, newSlot]);
                setActiveModalCell(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-semibold text-slate-700 block mb-1">المادة الدراسية:</label>
                <select
                  name="subjectId"
                  required
                  defaultValue={subjects[0]?.id}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden focus:border-indigo-500"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">المعلم:</label>
                <select
                  name="teacherId"
                  required
                  defaultValue={teachers[0]?.id}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden focus:border-indigo-500"
                >
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">القاعة أو المعمل (اختياري):</label>
                <select
                  name="roomId"
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden focus:border-indigo-500"
                >
                  <option value="">فصل عادي (بدون قاعة خاصة)</option>
                  {rooms.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
                >
                  تأكيد الإسناد وقفل الحصة
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModalCell(null)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
