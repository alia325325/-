import React, { useRef } from 'react';
import {
  Clock,
  Download,
  RotateCcw,
  Save,
  School,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  HardDrive,
  Sun,
  Moon,
  Layers,
} from 'lucide-react';
import { DayOfWeek, PeriodConfig, SchoolSettings } from '../../types/timetable.ts';
import { MORNING_SHIFT_PERIODS } from '../../data/dualShiftTimings.ts';
import {
  AppDatabaseState,
  exportDatabaseBackup,
  saveDatabase,
} from '../../services/storageService.ts';
import {
  getIraqiPrimaryPresetState,
  initialAssignments,
  initialSchoolSettings,
  initialSections,
  initialSpecialRooms,
  initialSubjects,
  initialTeachers,
} from '../../data/mockData.ts';

interface Props {
  settings: SchoolSettings;
  fullDbState: AppDatabaseState;
  onUpdateSettings: (settings: SchoolSettings) => void;
  onRestoreState: (state: AppDatabaseState) => void;
}

export const SettingsTab: React.FC<Props> = ({
  settings,
  fullDbState,
  onUpdateSettings,
  onRestoreState,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDayToggle = (dayId: DayOfWeek) => {
    const updatedDays = settings.days.map(d =>
      d.id === dayId ? { ...d, enabled: !d.enabled } : d
    );
    onUpdateSettings({ ...settings, days: updatedDays });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        if (parsed && parsed.settings && parsed.teachers) {
          onRestoreState(parsed);
          alert('تم استعادة النسخة الاحتياطية بنجاح!');
        } else {
          alert('ملف النسخة الاحتياطية غير صالح.');
        }
      } catch (err) {
        alert('حدث خطأ أثناء قراءة ملف النسخة الاحتياطية.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Switch to Iraqi Primary Preset
  const handleLoadIraqiPreset = () => {
    if (
      confirm(
        'هل تريد تهيئة النظام وفق خطة وزارة التربية العراقية المعتمدة للمرحلة الابتدائية (6 حصص يومياً، مواد القراءة، الرياضيات، الإنكليزي، العلوم، الاجتماعيات، الفنية، والرياضة)؟'
      )
    ) {
      const iraqiState = getIraqiPrimaryPresetState();
      onRestoreState(iraqiState);
    }
  };

  const handleShiftChange = (shift: 'morning' | 'afternoon' | 'dual' | 'full_day') => {
    let periodsCount = 6;
    let startTime = '08:10';

    if (shift === 'dual') {
      onUpdateSettings({
        ...settings,
        shiftType: 'dual',
        periodsPerDay: 6,
        firstPeriodStartTime: '08:10',
        periodDurationMinutes: 40,
        periods: MORNING_SHIFT_PERIODS.map(p => ({
          periodNumber: p.periodNumber,
          name: p.periodName,
          startTime: p.startTime,
          endTime: p.endTime,
        })),
      });
      return;
    }

    if (shift === 'morning') {
      periodsCount = 6;
      startTime = '08:10';
    } else if (shift === 'afternoon') {
      periodsCount = 6;
      startTime = '12:40';
    }

    // Generate period timings
    const updatedPeriods: PeriodConfig[] = [];
    let [currHour, currMin] = startTime.split(':').map(Number);

    for (let p = 1; p <= periodsCount; p++) {
      const pStart = `${String(currHour).padStart(2, '0')}:${String(currMin).padStart(2, '0')}`;
      currMin += 40;
      if (currMin >= 60) {
        currHour += Math.floor(currMin / 60);
        currMin %= 60;
      }
      const pEnd = `${String(currHour).padStart(2, '0')}:${String(currMin).padStart(2, '0')}`;

      updatedPeriods.push({
        periodNumber: p,
        name: `الدرس ${p === 1 ? 'الأول' : p === 2 ? 'الثاني' : p === 3 ? 'الثالث' : p === 4 ? 'الرابع' : p === 5 ? 'الخامس' : 'السادس'}`,
        startTime: pStart,
        endTime: pEnd,
      });

      // 5 minutes break between lessons
      currMin += 5;
      if (currMin >= 60) {
        currHour += Math.floor(currMin / 60);
        currMin %= 60;
      }
    }

    onUpdateSettings({
      ...settings,
      shiftType: shift,
      periodsPerDay: periodsCount,
      firstPeriodStartTime: startTime,
      periods: updatedPeriods,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Iraqi Ministry Preset Quick Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-emerald-500/30 text-emerald-300 text-xs font-bold">
              تهيئة خاصة
            </span>
            <span className="text-xs font-medium text-emerald-200">
              وزارة التربية العراقية · التعليم العام والابتدائي
            </span>
          </div>
          <h3 className="text-base font-bold">
            الخطة المعتمدة للمرحلة الابتدائية في العراق
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
            تعيين خطة المواد الرسمية (إسلامية، قراءة، إنكليزي، رياضيات، علوم، اجتماعيات، فنية، رياضة) مع نظام 6 حصص يومياً من الأحد إلى الخميس وأنصبة الصفوف من 1 إلى 6.
          </p>
        </div>

        <button
          onClick={handleLoadIraqiPreset}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-black text-xs transition shadow-md whitespace-nowrap active:scale-95"
        >
          <Sparkles className="w-4 h-4" />
          <span>تفعيل خطة المدارس العراقية</span>
        </button>
      </div>

      {/* School Identity Settings Form */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-6">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
          <School className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            البيانات الرسمية للمدرسة واعتماد الجداول
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">الجهة والوزارة المشرفة:</label>
            <input
              type="text"
              value={settings.ministryName || 'جمهورية العراق · وزارة التربية'}
              onChange={e => onUpdateSettings({ ...settings, ministryName: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-bold"
              placeholder="مثال: جمهورية العراق · وزارة التربية"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">اسم المدرسة:</label>
            <input
              type="text"
              value={settings.schoolName}
              onChange={e => onUpdateSettings({ ...settings, schoolName: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-bold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">المديرية العامة للتربية / الإدارة:</label>
            <input
              type="text"
              value={settings.educationDirectorate}
              onChange={e => onUpdateSettings({ ...settings, educationDirectorate: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
              placeholder="مثال: المديرية العامة لتربية بغداد / الرصافة الأولى"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">العام الدراسي:</label>
            <input
              type="text"
              value={settings.academicYear}
              onChange={e => onUpdateSettings({ ...settings, academicYear: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">الفصل الدراسي:</label>
            <input
              type="text"
              value={settings.semester}
              onChange={e => onUpdateSettings({ ...settings, semester: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">مدير / مديرة المدرسة (للتوقيع والاعتماد الرسمي):</label>
            <input
              type="text"
              value={settings.principalName}
              onChange={e => onUpdateSettings({ ...settings, principalName: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-semibold"
            />
          </div>
        </div>

        {/* School Shift & Daily Periods Selector */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <label className="font-bold text-xs text-slate-900 block">
            نظام دوام المدرسة وتوقيت الحصص اليومية:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => handleShiftChange('morning')}
              className={`p-3 rounded-xl border text-right transition flex items-center justify-between ${
                settings.shiftType === 'morning' || (!settings.shiftType && settings.periodsPerDay === 6)
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>دوام صباحي (6 حصص)</span>
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">تبدأ 08:00 صباحاً (40 دقيقة/حصة)</span>
              </div>
              <span className="text-xs font-mono font-bold">6 حصص</span>
            </button>

            <button
              type="button"
              onClick={() => handleShiftChange('afternoon')}
              className={`p-3 rounded-xl border text-right transition flex items-center justify-between ${
                settings.shiftType === 'afternoon'
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span>دوام مسائي (6 حصص)</span>
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">تبدأ 12:30 ظهراً</span>
              </div>
              <span className="text-xs font-mono font-bold">6 حصص</span>
            </button>

            <button
              type="button"
              onClick={() => handleShiftChange('dual')}
              className={`p-3 rounded-xl border text-right transition flex items-center justify-between ${
                settings.shiftType === 'dual' || !settings.shiftType
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold ring-2 ring-indigo-500/20'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>الدوام المزدوج (صباحي / ظهري)</span>
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  الأحد والإثنين صباحي · الثلاثاء والأربعاء والخميس ظهري
                </span>
              </div>
              <span className="text-xs font-mono font-bold">6 دروس</span>
            </button>
          </div>

          {/* Dual Shift Detailed Timing Note */}
          <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs text-indigo-950 space-y-1">
            <span className="font-bold block">توقيتات الدوام المزدوج المعتمدة:</span>
            <p className="text-[11px] text-indigo-900">
              • <strong>الدوام الصباحي (الأحد والإثنين):</strong> من 8:10 ص إلى 12:35 م (الدروس: 8:10-8:50، 8:55-9:35، 9:40-10:20، 10:25-11:05، 11:10-11:50، 11:55-12:35).
            </p>
            <p className="text-[11px] text-indigo-900">
              • <strong>الدوام الظهري / المسائي (الثلاثاء، الأربعاء، والخميس):</strong> من 12:40 م إلى 5:05 م (الدروس: 12:40-1:20، 1:25-2:05، 2:10-2:50، 2:55-3:35، 3:40-4:20، 4:25-5:05).
            </p>
          </div>
        </div>

        {/* Days of Week Toggles */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <label className="font-bold text-xs text-slate-900 block">أيام الدراسة الأسبوعية:</label>
          <div className="flex flex-wrap gap-2">
            {settings.days.map(day => (
              <button
                key={day.id}
                type="button"
                onClick={() => handleDayToggle(day.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  day.enabled
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                }`}
              >
                {day.name} {day.enabled ? '✓' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Offline Data & Backup Center */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <HardDrive className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              إدارة البيانات والنسخ الاحتياطي المحلي (Offline Local Storage)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              يعمل التطبيق محلياً بالكامل على جهاز الكمبيوتر بدون إنترنت، وتُحفظ كافة البيانات محلياً.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            onClick={() => exportDatabaseBackup(fullDbState)}
            className="flex items-center justify-center gap-2 p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold transition shadow-2xs"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span>حفظ نسخة احتياطية للمدرسة (.JSON)</span>
          </button>

          <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition shadow-2xs">
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>استعادة نسخة احتياطية من ملف</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs flex items-center justify-between">
          <span>آخر تحديث محلي: {new Date(fullDbState.lastUpdated).toLocaleString('ar-SA')}</span>
          <span className="font-semibold text-emerald-700 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" />
            بياناتك آمنة ومحفوظة على هذا الحاسوب
          </span>
        </div>
      </div>
    </div>
  );
};
