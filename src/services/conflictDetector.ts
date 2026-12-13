import {
  ConflictIssue,
  DayOfWeek,
  Section,
  SpecialRoom,
  Subject,
  Teacher,
  TimetableSlot,
} from '../types/timetable.ts';

export function detectConflicts(
  slots: TimetableSlot[],
  teachers: Teacher[],
  sections: Section[],
  rooms: SpecialRoom[],
  subjects: Subject[]
): ConflictIssue[] {
  const conflicts: ConflictIssue[] = [];

  const teacherMap = new Map(teachers.map(t => [t.id, t]));
  const sectionMap = new Map(sections.map(s => [s.id, s]));
  const roomMap = new Map(rooms.map(r => [r.id, r]));
  const subjectMap = new Map(subjects.map(sub => [sub.id, sub]));

  // 1. Group slots by (day, period)
  const timeKeySlots = new Map<string, TimetableSlot[]>();

  slots.forEach(slot => {
    const key = `${slot.day}-${slot.periodNumber}`;
    const list = timeKeySlots.get(key) || [];
    list.push(slot);
    timeKeySlots.set(key, list);
  });

  // Check each time key for overlaps
  timeKeySlots.forEach((slotList, key) => {
    const [day, periodStr] = key.split('-');
    const periodNumber = parseInt(periodStr, 10);
    const dayTyped = day as DayOfWeek;

    // Check teacher overlaps
    const teacherUsage = new Map<string, TimetableSlot[]>();
    // Check section overlaps
    const sectionUsage = new Map<string, TimetableSlot[]>();
    // Check room overlaps
    const roomUsage = new Map<string, TimetableSlot[]>();

    slotList.forEach(slot => {
      // Teacher
      if (slot.teacherId) {
        const tList = teacherUsage.get(slot.teacherId) || [];
        tList.push(slot);
        teacherUsage.set(slot.teacherId, tList);
      }
      // Section
      if (slot.sectionId) {
        const sList = sectionUsage.get(slot.sectionId) || [];
        sList.push(slot);
        sectionUsage.set(slot.sectionId, sList);
      }
      // Room
      if (slot.roomId) {
        const rList = roomUsage.get(slot.roomId) || [];
        rList.push(slot);
        roomUsage.set(slot.roomId, rList);
      }
    });

    // Report teacher overlaps
    teacherUsage.forEach((tSlots, teacherId) => {
      if (tSlots.length > 1) {
        const teacher = teacherMap.get(teacherId);
        const sectionNames = tSlots
          .map(s => sectionMap.get(s.sectionId)?.displayName || s.sectionId)
          .join(' و ');
        conflicts.push({
          id: `conflict-teacher-${teacherId}-${key}`,
          type: 'teacher_conflict',
          severity: 'critical',
          title: `تعارض إسناد للمعلم: ${teacher?.name || teacherId}`,
          description: `المعلم مُسند لأكثر من شعبة (${sectionNames}) في نفس الوقت (الحصة ${periodNumber}).`,
          day: dayTyped,
          periodNumber,
          involvedSlotIds: tSlots.map(s => s.id),
          involvedTeacherId: teacherId,
        });
      }
    });

    // Report section overlaps
    sectionUsage.forEach((sSlots, sectionId) => {
      if (sSlots.length > 1) {
        const section = sectionMap.get(sectionId);
        const subjectNames = sSlots
          .map(s => subjectMap.get(s.subjectId)?.name || s.subjectId)
          .join(' و ');
        conflicts.push({
          id: `conflict-section-${sectionId}-${key}`,
          type: 'section_conflict',
          severity: 'critical',
          title: `تعارض حصص للشعبة: ${section?.displayName || sectionId}`,
          description: `الشعبة مُسند لها مادتين (${subjectNames}) في نفس الوقت (الحصة ${periodNumber}).`,
          day: dayTyped,
          periodNumber,
          involvedSlotIds: sSlots.map(s => s.id),
          involvedSectionId: sectionId,
        });
      }
    });

    // Report room overlaps
    roomUsage.forEach((rSlots, roomId) => {
      if (rSlots.length > 1) {
        const room = roomMap.get(roomId);
        const sectionNames = rSlots
          .map(s => sectionMap.get(s.sectionId)?.displayName || s.sectionId)
          .join(' و ');
        conflicts.push({
          id: `conflict-room-${roomId}-${key}`,
          type: 'room_conflict',
          severity: 'critical',
          title: `تعارض حجز القاعة: ${room?.name || roomId}`,
          description: `القاعة محجوزة لأكثر من شعبة (${sectionNames}) في الحصة ${periodNumber}.`,
          day: dayTyped,
          periodNumber,
          involvedSlotIds: rSlots.map(s => s.id),
          involvedRoomId: roomId,
        });
      }
    });
  });

  // Check Teacher Unavailability
  slots.forEach(slot => {
    const teacher = teacherMap.get(slot.teacherId);
    if (!teacher) return;

    const isBlocked = teacher.unavailableSlots?.some(
      u => u.day === slot.day && u.periodNumber === slot.periodNumber
    );

    if (isBlocked) {
      const blockedSlot = teacher.unavailableSlots.find(
        u => u.day === slot.day && u.periodNumber === slot.periodNumber
      );
      conflicts.push({
        id: `conflict-unavail-${slot.id}`,
        type: 'teacher_unavailable',
        severity: 'critical',
        title: `حصة في وقت محظور للمعلم: ${teacher.name}`,
        description: `المعلم غير متاح في الحصة ${slot.periodNumber} (${blockedSlot?.reason || 'غير متاح'}).`,
        day: slot.day,
        periodNumber: slot.periodNumber,
        involvedSlotIds: [slot.id],
        involvedTeacherId: teacher.id,
      });
    }
  });

  // Check Teacher Weekly Quota Overload
  const teacherTotalPeriods = new Map<string, number>();
  slots.forEach(slot => {
    if (slot.teacherId) {
      const current = teacherTotalPeriods.get(slot.teacherId) || 0;
      teacherTotalPeriods.set(slot.teacherId, current + 1);
    }
  });

  teacherTotalPeriods.forEach((total, teacherId) => {
    const teacher = teacherMap.get(teacherId);
    if (teacher && total > teacher.maxWeeklyPeriods) {
      conflicts.push({
        id: `conflict-overload-${teacherId}`,
        type: 'teacher_overload',
        severity: 'warning',
        title: `تجاوز النصاب الأسبوعي: ${teacher.name}`,
        description: `تم إسناد ${total} حصة للمعلم، بينما الحد الأقصى لنصابه هو ${teacher.maxWeeklyPeriods} حصة.`,
        day: 'sunday',
        periodNumber: 1,
        involvedSlotIds: [],
        involvedTeacherId: teacherId,
      });
    }
  });

  return conflicts;
}

// Function to check if a specific move/placement would cause a conflict
export function testSlotPlacement(
  targetDay: DayOfWeek,
  targetPeriod: number,
  sectionId: string,
  teacherId: string,
  roomId: string | undefined,
  currentSlotId: string | null,
  allSlots: TimetableSlot[],
  teachers: Teacher[]
): { hasConflict: boolean; reason?: string } {
  const teacher = teachers.find(t => t.id === teacherId);

  // 1. Check teacher unavailable
  if (teacher?.unavailableSlots?.some(u => u.day === targetDay && u.periodNumber === targetPeriod)) {
    const reason = teacher.unavailableSlots.find(u => u.day === targetDay && u.periodNumber === targetPeriod)?.reason;
    return {
      hasConflict: true,
      reason: `المعلم ${teacher.name} غير متاح في هذا الوقت${reason ? ` (${reason})` : ''}`,
    };
  }

  // 2. Check other slots at same (targetDay, targetPeriod)
  const existingAtTarget = allSlots.filter(
    s => s.day === targetDay && s.periodNumber === targetPeriod && s.id !== currentSlotId
  );

  // Teacher overlap
  const teacherOccupied = existingAtTarget.find(s => s.teacherId === teacherId);
  if (teacherOccupied) {
    return {
      hasConflict: true,
      reason: `المعلم ${teacher?.name || ''} لديه حصة أخرى في نفس الوقت`,
    };
  }

  // Section overlap
  const sectionOccupied = existingAtTarget.find(s => s.sectionId === sectionId);
  if (sectionOccupied) {
    return {
      hasConflict: true,
      reason: 'هذه الشعبة لديها مادة أخرى مجدولة في نفس التوقيت',
    };
  }

  // Room overlap
  if (roomId) {
    const roomOccupied = existingAtTarget.find(s => s.roomId === roomId);
    if (roomOccupied) {
      return {
        hasConflict: true,
        reason: 'هذه القاعة محجوزة لشعبة أخرى في نفس التوقيت',
      };
    }
  }

  return { hasConflict: false };
}
