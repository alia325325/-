import React from 'react';
import {
  Users,
  Sparkles,
  Printer,
  CalendarDays,
  Settings,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
} from 'lucide-react';
import { PWAInstallButton } from './pwa/PWAInstallButton.tsx';
import { OfflineIndicator } from './pwa/OfflineIndicator.tsx';

export type ActiveTab =
  | 'step1_data'
  | 'step2_generate'
  | 'step3_print'
  | 'editor'
  | 'settings'
  | 'dashboard'
  | 'export_hub'
  | 'school_data';

interface Props {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  conflictCount: number;
  totalSlots: number;
  schoolName: string;
}

export const Navigation: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  conflictCount,
  totalSlots,
  schoolName,
}) => {
  // Normalize alias tabs to the 3 wizard steps
  const normalizedStep =
    activeTab === 'school_data' || activeTab === 'step1_data'
      ? 'step1_data'
      : activeTab === 'dashboard' || activeTab === 'step2_generate'
      ? 'step2_generate'
      : activeTab === 'export_hub' || activeTab === 'step3_print'
      ? 'step3_print'
      : activeTab;

  const wizardSteps: {
    id: 'step1_data' | 'step2_generate' | 'step3_print';
    stepNumber: number;
    title: string;
    sub: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'step1_data',
      stepNumber: 1,
      title: 'إدخال البيانات الأساسية',
      sub: 'المعلمين، الصفوف، الحصص',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'step2_generate',
      stepNumber: 2,
      title: 'التوليد الذكي',
      sub: 'توليد آلي 100% دون تعارض',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'step3_print',
      stepNumber: 3,
      title: 'مركز العرض والطباعة',
      sub: 'A2 الشامل & A4 الحصص',
      icon: <Printer className="w-4 h-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 no-print shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-700 flex items-center justify-center text-white shadow-sm font-black text-lg">
              جد
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight leading-none">
                  نظام الجداول المدرسية
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold">
                  3 خطوات بسيطة
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-none truncate max-w-[180px] sm:max-w-xs">
                {schoolName || 'المرحلة الابتدائية'}
              </p>
            </div>
          </div>

          {/* Desktop 3-Step Stepper Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/80">
            {wizardSteps.map((step, idx) => {
              const isActive = normalizedStep === step.id;
              const isPast =
                (normalizedStep === 'step2_generate' && step.stepNumber === 1) ||
                (normalizedStep === 'step3_print' && step.stepNumber <= 2);

              return (
                <React.Fragment key={step.id}>
                  <button
                    onClick={() => setActiveTab(step.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl text-right transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60 font-black'
                        : isPast
                        ? 'text-slate-700 hover:text-slate-900 hover:bg-white/60 font-bold'
                        : 'text-slate-500 hover:text-slate-800 font-medium'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : isPast
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isPast ? '✓' : step.stepNumber}
                    </span>
                    <div className="leading-tight">
                      <div className="text-xs">{step.title}</div>
                      <div className="text-[10px] text-slate-400 font-normal">
                        {step.sub}
                      </div>
                    </div>
                  </button>

                  {idx < wizardSteps.length - 1 && (
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-300 shrink-0 mx-0.5" />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Right Action Icons: Status, Settings & Desktop PWA */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Conflict Status Badge */}
            {conflictCount > 0 ? (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>{conflictCount} تعارض</span>
              </span>
            ) : totalSlots > 0 ? (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>0 تعارض</span>
              </span>
            ) : null}

            {/* General Settings Button */}
            <button
              onClick={() => setActiveTab('settings')}
              className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                normalizedStep === 'settings'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title="إعدادات المدرسة وحفظ النسخ الاحتياطية"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden xl:inline">الإعدادات</span>
            </button>

            <OfflineIndicator />
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Mobile Stepper Navigation */}
      <div className="md:hidden flex items-center justify-around px-2 py-2 bg-slate-100 border-t border-slate-200 text-xs">
        {wizardSteps.map(step => {
          const isActive = normalizedStep === step.id;
          return (
            <button
              key={step.id}
              onClick={() => setActiveTab(step.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>{step.stepNumber}.</span>
              <span>{step.title}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
