import {
  DayOfWeek,
  SchoolSettings,
  Section,
  Subject,
  Teacher,
  TimetableSlot,
} from '../types/timetable.ts';
import {
  getDayShiftLabel,
  getDayShiftType,
  getDayOverallTimeRange,
  getPeriodTimingForDay,
} from '../data/dualShiftTimings.ts';

/**
 * Normalizes Iraqi phone numbers for international WhatsApp links
 * Examples:
 * - "07701234567" -> "9647701234567"
 * - "+964 770 123 4567" -> "9647701234567"
 * - "009647701234567" -> "9647701234567"
 * - "7701234567" -> "9647701234567"
 */
export function formatIraqiPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  // Remove non-digit characters
  let cleaned = phone.replace(/[^0-9]/g, '');

  if (!cleaned) return '';

  // Starts with double zero
  if (cleaned.startsWith('00964')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('07')) {
    cleaned = '964' + cleaned.substring(1);
  } else if (cleaned.startsWith('7') && cleaned.length === 10) {
    cleaned = '964' + cleaned;
  } else if (!cleaned.startsWith('964') && cleaned.length >= 9) {
    // If entered local number without 0
    cleaned = '964' + cleaned;
  }

  return cleaned;
}

/**
 * Builds a clean, beautifully formatted Arabic weekly schedule message for WhatsApp
 */
export function buildTeacherWhatsAppMessage(
  teacher: Teacher,
  slots: TimetableSlot[],
  sections: Section[],
  subjects: Subject[],
  settings: SchoolSettings
): string {
  const sectionMap = new Map(sections.map(s => [s.id, s]));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  const teacherSlots = slots.filter(s => s.teacherId === teacher.id);
  const totalAssigned = teacherSlots.length;

  const slotMap = new Map<string, TimetableSlot>();
  teacherSlots.forEach(s => {
    slotMap.set(`${s.day}-${s.periodNumber}`, s);
  });

  const enabledDays = settings.days.filter(d => d.enabled);

  let message = `السلام عليكم ورحمة الله وبركاته 🌹\n`;
  message += `الأستاذ/ة الفاضل/ة: *${teacher.name}*\n`;
  message += `مدرسة: *${settings.schoolName}*\n`;
  message += `العام الدراسي: ${settings.academicYear} · ${settings.semester}\n\n`;

  message += `📋 *جدول الحصص الأسبوعي المعتمد:*\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `⏰ *نظام الدوام المزدوج:*\n`;
  message += `☀️ الأحد والإثنين: دوام صباحي (8:10 ص - 12:35 م)\n`;
  message += `🌙 الثلاثاء والأربعاء والخميس: دوام ظهري (12:40 م - 5:05 م)\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━\n\n`;

  enabledDays.forEach(day => {
    const shiftType = getDayShiftType(day.id);
    const shiftLabel = getDayShiftLabel(day.id);
    const overallTime = getDayOverallTimeRange(day.id);
    const shiftIcon = shiftType === 'morning' ? '☀️' : '🌙';

    message += `📌 *${day.name}* (${shiftIcon} ${shiftLabel} | ${overallTime}):\n`;

    const daySlots: { periodNumber: number; text: string }[] = [];

    settings.periods.forEach(period => {
      const slot = slotMap.get(`${day.id}-${period.periodNumber}`);
      if (slot) {
        const sub = subjectMap.get(slot.subjectId)?.name || 'مادة';
        const sec = sectionMap.get(slot.sectionId)?.displayName || slot.sectionId;
        const timing = getPeriodTimingForDay(day.id, period.periodNumber);
        daySlots.push({
          periodNumber: period.periodNumber,
          text: `  • الدرس ${period.periodNumber} (${timing.formattedTime}): ${sec} - ${sub}`,
        });
      }
    });

    if (daySlots.length === 0) {
      message += `  ✨ (لا توجد حصص - يوم تفرغ)\n`;
    } else {
      daySlots.forEach(ds => {
        message += `${ds.text}\n`;
      });
    }

    message += `\n`;
  });

  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `📊 *إجمالي النصاب الأسبوعي:* ${totalAssigned} حصة (من أصل ${teacher.maxWeeklyPeriods})\n`;
  if (teacher.phone) {
    message += `📞 رقم الهاتف المسجل: ${teacher.phone}\n`;
  }
  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `مع تمنياتنا لكم بعام دراسي حافل بالتميز والنجاح 🌟\n`;
  message += `إدارة المدرسة: *${settings.principalName}*`;

  return message;
}

/**
 * Generates direct WhatsApp URL
 */
export function generateTeacherWhatsAppLink(
  teacher: Teacher,
  slots: TimetableSlot[],
  sections: Section[],
  subjects: Subject[],
  settings: SchoolSettings
): string {
  const message = buildTeacherWhatsAppMessage(teacher, slots, sections, subjects, settings);
  const formattedPhone = formatIraqiPhoneForWhatsApp(teacher.phone);

  if (formattedPhone) {
    return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
  }

  // Opens WhatsApp share dialog without prefilled contact so user can select any teacher
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}
