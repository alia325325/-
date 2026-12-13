import {
  DayConfig,
  DayOfWeek,
  SchoolSettings,
  Section,
  SpecialRoom,
  Subject,
  SubjectAssignment,
  Teacher,
  TimetableGenerationResult,
  TimetableSlot,
} from '../types/timetable.ts';
import { detectConflicts } from './conflictDetector.ts';

interface LessonToSchedule {
  id: string;
  assignmentId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  roomId?: string;
  weeklyTotalForSubject: number;
}

export function generateTimetable(
  settings: SchoolSettings,
  sections: Section[],
  teachers: Teacher[],
  subjects: Subject[],
  rooms: SpecialRoom[],
  assignments: SubjectAssignment[],
  existingLockedSlots: TimetableSlot[] = []
): { slots: TimetableSlot[]; result: TimetableGenerationResult } {
  const startTime = performance.now();

  const enabledDays = settings.days.filter(d => d.enabled);
  const totalDays = enabledDays.length;
  const periodsPerDay = settings.periodsPerDay;
  const totalSlotsPerWeek = totalDays * periodsPerDay;

  const teacherMap = new Map(teachers.map(t => [t.id, t]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  // 1. Expand assignments into individual lesson units
  const lessonsToSchedule: LessonToSchedule[] = [];
  let totalSlotsNeeded = 0;

  assignments.forEach(asg => {
    const subject = subjectMap.get(asg.subjectId);
    const count = asg.weeklyPeriods;
    totalSlotsNeeded += count;

    for (let i = 0; i < count; i++) {
      lessonsToSchedule.push({
        id: `gen-${asg.sectionId}-${asg.subjectId}-${i}`,
        assignmentId: asg.id,
        sectionId: asg.sectionId,
        subjectId: asg.subjectId,
        teacherId: asg.teacherId,
        roomId: asg.preferredRoomId || (subject?.requiresSpecialRoom && rooms.length > 0
          ? rooms.find(r => r.type === subject.specialRoomType)?.id
          : undefined),
        weeklyTotalForSubject: count,
      });
    }
  });

  // Track state in fast lookup structures
  // key: `${day}-${periodNumber}`
  const teacherTimeBookings = new Set<string>(); // `${teacherId}-${day}-${period}`
  const sectionTimeBookings = new Set<string>(); // `${sectionId}-${day}-${period}`
  const roomTimeBookings = new Set<string>(); // `${roomId}-${day}-${period}`
  const sectionSubjectDayCount = new Map<string, number>(); // `${sectionId}-${subjectId}-${day}` -> count
  const teacherDayCount = new Map<string, number>(); // `${teacherId}-${day}` -> count

  const finalSlots: TimetableSlot[] = [];

  // 2. Place existing locked slots first
  existingLockedSlots.forEach(slot => {
    finalSlots.push(slot);
    const timeSuffix = `${slot.day}-${slot.periodNumber}`;
    teacherTimeBookings.add(`${slot.teacherId}-${timeSuffix}`);
    sectionTimeBookings.add(`${slot.sectionId}-${timeSuffix}`);
    if (slot.roomId) {
      roomTimeBookings.add(`${slot.roomId}-${timeSuffix}`);
    }

    const secSubDayKey = `${slot.sectionId}-${slot.subjectId}-${slot.day}`;
    sectionSubjectDayCount.set(secSubDayKey, (sectionSubjectDayCount.get(secSubDayKey) || 0) + 1);

    const tchDayKey = `${slot.teacherId}-${slot.day}`;
    teacherDayCount.set(tchDayKey, (teacherDayCount.get(tchDayKey) || 0) + 1);
  });

  // Remove lessons that are already accounted for in locked slots
  const remainingLessons: LessonToSchedule[] = [];
  const lockedCountByAsg = new Map<string, number>();
  existingLockedSlots.forEach(s => {
    const key = `${s.sectionId}-${s.subjectId}`;
    lockedCountByAsg.set(key, (lockedCountByAsg.get(key) || 0) + 1);
  });

  const accountedPerAsg = new Map<string, number>();
  lessonsToSchedule.forEach(lesson => {
    const key = `${lesson.sectionId}-${lesson.subjectId}`;
    const lockedTarget = lockedCountByAsg.get(key) || 0;
    const currentAccounted = accountedPerAsg.get(key) || 0;
    if (currentAccounted < lockedTarget) {
      accountedPerAsg.set(key, currentAccounted + 1);
      // skip since it's already in lockedSlots
    } else {
      remainingLessons.push(lesson);
    }
  });

  // 3. Pre-index teacher unavailability
  const teacherUnavailSet = new Set<string>();
  teachers.forEach(t => {
    t.unavailableSlots?.forEach(u => {
      teacherUnavailSet.add(`${t.id}-${u.day}-${u.periodNumber}`);
    });
  });

  // 4. Sort remaining lessons by constraint hardness (MRV heuristic)
  // Hardest first: special room > teacher with unavailable slots > subjects with more weekly periods
  remainingLessons.sort((a, b) => {
    const aHasRoom = a.roomId ? 2 : 0;
    const bHasRoom = b.roomId ? 2 : 0;
    const aTeacherUnavail = (teacherMap.get(a.teacherId)?.unavailableSlots?.length || 0) > 0 ? 1 : 0;
    const bTeacherUnavail = (teacherMap.get(b.teacherId)?.unavailableSlots?.length || 0) > 0 ? 1 : 0;
    const aWeight = aHasRoom + aTeacherUnavail + (a.weeklyTotalForSubject / 10);
    const bWeight = bHasRoom + bTeacherUnavail + (b.weeklyTotalForSubject / 10);
    return bWeight - aWeight;
  });

  // Helper to test if a slot satisfies hard constraints
  function isHardConstraintValid(
    lesson: LessonToSchedule,
    day: DayOfWeek,
    period: number,
    enforceDailySubjectCap: boolean = true
  ): boolean {
    const timeSuffix = `${day}-${period}`;

    // 1. Section free?
    if (sectionTimeBookings.has(`${lesson.sectionId}-${timeSuffix}`)) return false;

    // 2. Teacher free?
    if (teacherTimeBookings.has(`${lesson.teacherId}-${timeSuffix}`)) return false;

    // 3. Teacher not unavailable?
    if (teacherUnavailSet.has(`${lesson.teacherId}-${timeSuffix}`)) return false;

    // 4. Room free?
    if (lesson.roomId && roomTimeBookings.has(`${lesson.roomId}-${timeSuffix}`)) return false;

    // 5. Strict Automatic Weekly Distribution (معدل حصة واحدة يومياً للمادة وعدم تجميع الحصص)
    // If weeklyPeriods <= totalDays (e.g. 5 periods across 5 days), max 1 lesson per day!
    // If weeklyPeriods > totalDays (e.g. 8 periods across 5 days), max ceil(8/5) = 2 per day!
    if (enforceDailySubjectCap) {
      const secSubDayKey = `${lesson.sectionId}-${lesson.subjectId}-${day}`;
      const countOnThisDay = sectionSubjectDayCount.get(secSubDayKey) || 0;
      const maxDailyCap = Math.max(1, Math.ceil(lesson.weeklyTotalForSubject / totalDays));
      if (countOnThisDay >= maxDailyCap) {
        return false;
      }
    }

    return true;
  }

  // Soft constraint score (lower is better penalty)
  function computeSoftPenalty(lesson: LessonToSchedule, day: DayOfWeek, period: number): number {
    let penalty = 0;

    // 1. High priority: Even distribution of subject periods across the week
    const secSubDayKey = `${lesson.sectionId}-${lesson.subjectId}-${day}`;
    const countOnThisDay = sectionSubjectDayCount.get(secSubDayKey) || 0;
    const maxEvenDailyQuota = Math.max(1, Math.ceil(lesson.weeklyTotalForSubject / totalDays));

    // Prefer days that currently have 0 lessons of this subject so every day gets 1 before any gets 2
    if (countOnThisDay >= maxEvenDailyQuota) {
      penalty += 1500 * (countOnThisDay - maxEvenDailyQuota + 1);
    } else if (countOnThisDay > 0) {
      penalty += 350 * countOnThisDay;
    }

    // 2. Spacing out lessons for low-frequency subjects (e.g. 1-3 periods a week)
    if (lesson.weeklyTotalForSubject <= 3) {
      const dayIndex = enabledDays.findIndex(d => d.id === day);
      if (dayIndex > 0) {
        const prevDay = enabledDays[dayIndex - 1].id;
        const prevCount = sectionSubjectDayCount.get(`${lesson.sectionId}-${lesson.subjectId}-${prevDay}`) || 0;
        if (prevCount > 0) penalty += 50;
      }
      if (dayIndex < enabledDays.length - 1) {
        const nextDay = enabledDays[dayIndex + 1].id;
        const nextCount = sectionSubjectDayCount.get(`${lesson.sectionId}-${lesson.subjectId}-${nextDay}`) || 0;
        if (nextCount > 0) penalty += 50;
      }
    }

    // 3. Teacher daily workload balance (avoid overload on a single day)
    const tchDayKey = `${lesson.teacherId}-${day}`;
    const teacherLessonsToday = teacherDayCount.get(tchDayKey) || 0;
    if (teacherLessonsToday >= 4) {
      penalty += (teacherLessonsToday - 3) * 75;
    }

    // 4. Prefer earlier periods for heavy subjects (Math, Science, Arabic, English)
    const isHeavy = ['sub-iq-math', 'sub-iq-science', 'sub-iq-arabic', 'sub-iq-english', 'sub-math', 'sub-science', 'sub-arabic', 'sub-english'].some(
      s => lesson.subjectId.includes(s) || subjectMap.get(lesson.subjectId)?.name.includes('رياضيات') || subjectMap.get(lesson.subjectId)?.name.includes('علوم') || subjectMap.get(lesson.subjectId)?.name.includes('قراءة')
    );
    if (isHeavy && period >= 5) {
      penalty += 20 * (period - 4);
    }

    // 5. Physical Education / Art prefer middle to late periods (3 to 6)
    const isActivity = ['sub-iq-art', 'sub-iq-pe', 'sub-art', 'sub-pe'].some(
      s => lesson.subjectId.includes(s) || subjectMap.get(lesson.subjectId)?.name.includes('فنية') || subjectMap.get(lesson.subjectId)?.name.includes('رياضة')
    );
    if (isActivity && period <= 2) {
      penalty += 15;
    }

    return penalty;
  }

  // 5. Backtracking / Greedy assignment with restarts
  let unplaced: LessonToSchedule[] = [];

  function attemptPlacement(lessons: LessonToSchedule[]): boolean {
    // Clear dynamic bookings (keep locked)
    teacherTimeBookings.clear();
    sectionTimeBookings.clear();
    roomTimeBookings.clear();
    sectionSubjectDayCount.clear();
    teacherDayCount.clear();
    finalSlots.length = 0;

    // Re-apply locked
    existingLockedSlots.forEach(slot => {
      finalSlots.push(slot);
      const timeSuffix = `${slot.day}-${slot.periodNumber}`;
      teacherTimeBookings.add(`${slot.teacherId}-${timeSuffix}`);
      sectionTimeBookings.add(`${slot.sectionId}-${timeSuffix}`);
      if (slot.roomId) roomTimeBookings.add(`${slot.roomId}-${timeSuffix}`);

      const secSubDayKey = `${slot.sectionId}-${slot.subjectId}-${slot.day}`;
      sectionSubjectDayCount.set(secSubDayKey, (sectionSubjectDayCount.get(secSubDayKey) || 0) + 1);

      const tchDayKey = `${slot.teacherId}-${slot.day}`;
      teacherDayCount.set(tchDayKey, (teacherDayCount.get(tchDayKey) || 0) + 1);
    });

    unplaced = [];

    // Iterate through lessons and find candidate slots
    for (const lesson of lessons) {
      let candidates: { day: DayOfWeek; period: number; penalty: number }[] = [];

      // Pass A: Strict even daily distribution
      for (const dayObj of enabledDays) {
        const day = dayObj.id;
        for (let p = 1; p <= periodsPerDay; p++) {
          if (isHardConstraintValid(lesson, day, p, true)) {
            const penalty = computeSoftPenalty(lesson, day, p);
            candidates.push({ day, period: p, penalty });
          }
        }
      }

      // Pass B: Relax daily subject cap if and only if no slot was available under strict cap
      if (candidates.length === 0) {
        for (const dayObj of enabledDays) {
          const day = dayObj.id;
          for (let p = 1; p <= periodsPerDay; p++) {
            if (isHardConstraintValid(lesson, day, p, false)) {
              const penalty = computeSoftPenalty(lesson, day, p) + 500;
              candidates.push({ day, period: p, penalty });
            }
          }
        }
      }

      if (candidates.length === 0) {
        unplaced.push(lesson);
        continue;
      }

      // Sort by least penalty, with slight randomized tie-breaking for natural distribution
      candidates.sort((a, b) => a.penalty - b.penalty || Math.random() - 0.5);

      const chosen = candidates[0];
      const timeSuffix = `${chosen.day}-${chosen.period}`;

      teacherTimeBookings.add(`${lesson.teacherId}-${timeSuffix}`);
      sectionTimeBookings.add(`${lesson.sectionId}-${timeSuffix}`);
      if (lesson.roomId) roomTimeBookings.add(`${lesson.roomId}-${timeSuffix}`);

      const secSubDayKey = `${lesson.sectionId}-${lesson.subjectId}-${chosen.day}`;
      sectionSubjectDayCount.set(secSubDayKey, (sectionSubjectDayCount.get(secSubDayKey) || 0) + 1);

      const tchDayKey = `${lesson.teacherId}-${chosen.day}`;
      teacherDayCount.set(tchDayKey, (teacherDayCount.get(tchDayKey) || 0) + 1);

      finalSlots.push({
        id: `slot-${lesson.sectionId}-${chosen.day}-${chosen.period}-${Math.random().toString(36).substring(2, 7)}`,
        day: chosen.day,
        periodNumber: chosen.period,
        sectionId: lesson.sectionId,
        subjectId: lesson.subjectId,
        teacherId: lesson.teacherId,
        roomId: lesson.roomId,
      });
    }

    return unplaced.length === 0;
  }

  // Attempt 1: Direct MRV order
  let success = attemptPlacement(remainingLessons);

  // If initial placement had any unplaced items due to tight ordering bottlenecks, try multi-pass heuristic
  if (!success && unplaced.length > 0) {
    for (let attempt = 0; attempt < 8 && !success; attempt++) {
      // Re-order by prioritizing the previously unplaced items
      const unplacedIds = new Set(unplaced.map(u => u.id));
      const reshuffled = [
        ...remainingLessons.filter(l => unplacedIds.has(l.id)),
        ...remainingLessons.filter(l => !unplacedIds.has(l.id)).sort(() => Math.random() - 0.5),
      ];
      success = attemptPlacement(reshuffled);
    }
  }

  // 6. Local Search / Min-Conflicts optimization if a couple of unplaced lessons remain
  if (unplaced.length > 0) {
    // Attempt to displace a non-locked lesson into a vacant slot to make room for unplaced
    for (const orphan of [...unplaced]) {
      let resolved = false;

      // Find any day/period for this section where hard constraints could be resolved by 1 swap
      for (const dayObj of enabledDays) {
        if (resolved) break;
        const day = dayObj.id;

        for (let p = 1; p <= periodsPerDay; p++) {
          const timeSuffix = `${day}-${p}`;
          // Section must have an existing slot (otherwise it would have been picked)
          const existingSlotIndex = finalSlots.findIndex(
            s => s.sectionId === orphan.sectionId && s.day === day && s.periodNumber === p && !s.isManualLocked
          );

          if (existingSlotIndex >= 0) {
            const existingSlot = finalSlots[existingSlotIndex];

            // Can orphan fit if existingSlot is moved?
            // Test if teacher of orphan and room of orphan are free at (day, p)
            const teacherBusy = teacherTimeBookings.has(`${orphan.teacherId}-${timeSuffix}`) &&
              existingSlot.teacherId !== orphan.teacherId;
            const teacherUnavailable = teacherUnavailSet.has(`${orphan.teacherId}-${timeSuffix}`);
            const roomBusy = orphan.roomId ? (roomTimeBookings.has(`${orphan.roomId}-${timeSuffix}`) && existingSlot.roomId !== orphan.roomId) : false;

            if (!teacherBusy && !teacherUnavailable && !roomBusy) {
              // Try to find another vacant slot for existingSlot in this section
              for (const dayObj2 of enabledDays) {
                if (resolved) break;
                const day2 = dayObj2.id;
                for (let p2 = 1; p2 <= periodsPerDay; p2++) {
                  if (day2 === day && p2 === p) continue;

                  const lessonObj: LessonToSchedule = {
                    id: existingSlot.id,
                    assignmentId: '',
                    sectionId: existingSlot.sectionId,
                    subjectId: existingSlot.subjectId,
                    teacherId: existingSlot.teacherId,
                    roomId: existingSlot.roomId,
                    weeklyTotalForSubject: 4,
                  };

                  if (isHardConstraintValid(lessonObj, day2, p2)) {
                    // We can move existingSlot to (day2, p2) and place orphan in (day, p)!
                    // 1. Move existingSlot
                    finalSlots[existingSlotIndex] = {
                      ...existingSlot,
                      day: day2,
                      periodNumber: p2,
                    };
                    const timeSuffix2 = `${day2}-${p2}`;
                    teacherTimeBookings.add(`${existingSlot.teacherId}-${timeSuffix2}`);
                    sectionTimeBookings.add(`${existingSlot.sectionId}-${timeSuffix2}`);
                    if (existingSlot.roomId) roomTimeBookings.add(`${existingSlot.roomId}-${timeSuffix2}`);

                    // 2. Insert orphan in (day, p)
                    finalSlots.push({
                      id: `slot-${orphan.sectionId}-${day}-${p}-${Math.random().toString(36).substring(2, 7)}`,
                      day,
                      periodNumber: p,
                      sectionId: orphan.sectionId,
                      subjectId: orphan.subjectId,
                      teacherId: orphan.teacherId,
                      roomId: orphan.roomId,
                    });
                    teacherTimeBookings.add(`${orphan.teacherId}-${timeSuffix}`);
                    sectionTimeBookings.add(`${orphan.sectionId}-${timeSuffix}`);
                    if (orphan.roomId) roomTimeBookings.add(`${orphan.roomId}-${timeSuffix}`);

                    unplaced = unplaced.filter(u => u.id !== orphan.id);
                    resolved = true;
                    break;
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  // Final verification with conflict detector
  const conflicts = detectConflicts(finalSlots, teachers, sections, rooms, subjects);
  const endTime = performance.now();
  const executionTimeMs = Math.round(endTime - startTime);

  const totalAssigned = finalSlots.length;
  const completionPercentage = totalSlotsNeeded > 0
    ? Math.min(100, Math.round((totalAssigned / totalSlotsNeeded) * 100))
    : 100;

  const isSuccess = conflicts.length === 0 && unplaced.length === 0;

  return {
    slots: finalSlots,
    result: {
      success: isSuccess,
      totalSlotsNeeded,
      totalSlotsAssigned: totalAssigned,
      completionPercentage,
      conflicts,
      executionTimeMs,
      message: isSuccess
        ? 'تم توليد الجدول بنجاح تام بنسبة 100% دون أي تعارضات (Conflict-Free) وفق كافة القيود الصارمة والمرنة.'
        : `تم توليد الجدول بـ ${totalAssigned} حصة من أصل ${totalSlotsNeeded} (${completionPercentage}%). ${unplaced.length > 0 ? `تبقى ${unplaced.length} حصة بحاجة لمراجعة توزيع الأنصبة.` : ''} ${conflicts.length > 0 ? `يوجد ${conflicts.length} تنبيه تعارض.` : ''}`,
    },
  };
}
