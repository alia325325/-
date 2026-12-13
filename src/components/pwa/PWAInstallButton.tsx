import React, { useState } from 'react';
import {
  Monitor,
  Download,
  CheckCircle2,
  Package,
  Terminal,
  Printer,
  HardDrive,
  Sparkles,
  ExternalLink,
  Laptop,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showDesktopHub, setShowDesktopHub] = useState(false);
  const [activeTab, setActiveTab] = useState<'instant' | 'exe' | 'offline'>('instant');

  // Trigger download of the ready-to-run Windows batch launcher
  const downloadBatchScript = (type: 'build' | 'run') => {
    const filename = type === 'build' ? 'build-windows-exe.bat' : 'run-desktop-dev.bat';
    const content =
      type === 'build'
        ? `@echo off\r\nchcp 65001 > nul\r\necho =======================================================\r\necho    بناء تطبيق الجداول المدرسية - ملف تنفيذي لويندوز (EXE)\r\necho =======================================================\r\necho.\r\necho [1/3] جاري فحص الحزم وتثبيت المتطلبات...\r\ncall npm install\r\necho.\r\necho [2/3] جاري تجميع ملفات واجهة البرنامج...\r\ncall npm run build\r\necho.\r\necho [3/3] جاري إنشاء حزمة التثبيت (Setup.exe) والنسخة المحمولة (Portable.exe)...\r\ncall npm run electron:build\r\necho.\r\necho =======================================================\r\necho    تم إنشاء ملفات الـ EXE بنجاح داخل مجلد: release\r\necho =======================================================\r\npause\r\n`
        : `@echo off\r\nchcp 65001 > nul\r\necho =======================================================\r\necho    تشغيل تطبيق الجداول المدرسية في نافذة ويندوز مستقلة\r\necho =======================================================\r\necho.\r\ncall npm run build\r\ncall npx electron .\r\n`;

    const blob = new Blob([content], { type: 'application/x-bat;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* Top Navbar Desktop Button */}
      <div className="flex items-center gap-1.5">
        {isInstalled ? (
          <button
            onClick={() => setShowDesktopHub(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
            title="التطبيق يعمل كنافذة مكتبية مستقلة - انقر لإدارة حزمة ويندوز"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>تطبيق مكتبي مفعّل (Desktop App)</span>
          </button>
        ) : (
          <button
            onClick={() => {
              if (isInstallable) {
                install();
              } else {
                setShowDesktopHub(true);
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition active:scale-95 whitespace-nowrap shrink-0 group"
            title="تثبيت التطبيق وتشغيله في نافذة ويندوز مستقلة دون متصفح"
          >
            <Monitor className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span>تطبيق سطح المكتب (Windows EXE)</span>
          </button>
        )}
      </div>

      {/* Comprehensive Windows Desktop Hub Modal */}
      {showDesktopHub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-100 text-right overflow-hidden my-6 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-wide text-white">
                    مركز تطبيق ويندوز لسطح المكتب (Windows Desktop EXE)
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    تشغيل مستقل في نافذة خاصة، تخزين محلي 100% بدون إنترنت، وطباعة ويندوز المباشرة
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDesktopHub(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2 text-xs font-bold">
              <button
                onClick={() => setActiveTab('instant')}
                className={`pb-3 px-3 border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'instant'
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>1. التثبيت الفوري (بضغطة زر)</span>
              </button>
              <button
                onClick={() => setActiveTab('exe')}
                className={`pb-3 px-3 border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'exe'
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>2. حزمة Electron و ملف EXE</span>
              </button>
              <button
                onClick={() => setActiveTab('offline')}
                className={`pb-3 px-3 border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'offline'
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <HardDrive className="w-4 h-4" />
                <span>3. التخزين المحلي والطباعة</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-6 text-xs text-slate-700 space-y-4">
              {/* Tab 1: Instant 1-Click Desktop Setup */}
              {activeTab === 'instant' && (
                <div className="space-y-4 leading-relaxed">
                  <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                    <div className="flex items-center gap-2 text-indigo-950 font-bold">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>تثبيت فوري كتطبيق ويندوز رسمي (Native Windows Standalone App)</span>
                    </div>
                    <p className="text-[11px] text-indigo-800 leading-relaxed">
                      يعمل التطبيق بضغطة زر واحدة بدون الحاجة لتثبيت برامج إضافية أو سيرفرات أو إعدادات معقدة. يفتح التطبيق في نافذة مستقلة كاملة الشاشة (Desktop Window) مع أيقونة على سطح المكتب وقائمة ابدأ ويعمل بدون اتصال بالإنترنت.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold text-slate-900">طريقة التثبيت المباشرة بضغطة واحدة:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">1</span>
                        <p className="font-bold text-slate-800">انقر زر التثبيت</p>
                        <p className="text-[11px] text-slate-500">اضغط على زر "بدء التثبيت الآن" أدناه أو أيقونة ⊕ في شريط عنوان المتصفح.</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">2</span>
                        <p className="font-bold text-slate-800">تأكيد التثبيت</p>
                        <p className="text-[11px] text-slate-500">اختر "تثبيت" (Install) من نافذة نظام ويندوز المنبثقة.</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">3</span>
                        <p className="font-bold text-slate-800">أيقونة سطح المكتب</p>
                        <p className="text-[11px] text-slate-500">ستضاف أيقونة البرنامج تلقائياً على سطح المكتب مع دعم العمل بدون إنترنت.</p>
                      </div>
                    </div>
                  </div>

                  {isInstallable && (
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          install();
                          setShowDesktopHub(false);
                        }}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition active:scale-95 flex items-center justify-center gap-2"
                      >
                        <Monitor className="w-5 h-5" />
                        <span>بدء تثبيت التطبيق على جهاز الكمبيوتر الآن</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Electron Standalone EXE Builder */}
              {activeTab === 'exe' && (
                <div className="space-y-4 leading-relaxed">
                  <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-indigo-400 font-bold">
                        <Package className="w-4 h-4" />
                        <span>تجميع ملف تنفيذي مستقل (Setup.exe / Portable.exe)</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                        Electron.js + electron-builder
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      تم تهيئة حزمة <strong>Electron</strong> وإعدادات <strong>electron-builder</strong> داخل المشروع بشكل كامل مع ملفات الدخول (<code>electron/main.cjs</code> و <code>electron/preload.cjs</code>). يمكنك تجميع البرنامج في ملف <code>.exe</code> واحد يعمل على أي جهاز ويندوز دون الحاجة لمتصفح خارجي.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold text-slate-800">أوامر التجميع المباشرة في التيرمينال (Terminal):</p>
                    <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-[11px] space-y-1.5 text-slate-800">
                      <div className="flex items-center justify-between">
                        <span># لبناء برنامج التثبيت (Setup.exe) والنسخة المحمولة:</span>
                      </div>
                      <p className="font-bold text-indigo-700 bg-white p-1.5 rounded border border-slate-200">
                        npm run electron:build
                      </p>
                      <div className="text-slate-500 text-[10px] pt-1">
                        * ستجد ملفات الـ EXE الجاهزة مباشرة داخل مجلد: <strong>release/</strong>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <p className="font-bold text-slate-800">ملفات التشغيل السريعة لويندوز (بنقرة واحدة):</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => downloadBatchScript('build')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>تحميل سكريبت التجميع (build-windows-exe.bat)</span>
                      </button>
                      <button
                        onClick={() => downloadBatchScript('run')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold transition"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        <span>تحميل سكريبت التشغيل المكتبي (run-desktop-dev.bat)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Local Storage & Native Printing */}
              {activeTab === 'offline' && (
                <div className="space-y-4 leading-relaxed">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-950 font-bold">
                        <HardDrive className="w-4 h-4 text-emerald-700" />
                        <span>تخزين محلي 100% بدون إنترنت</span>
                      </div>
                      <p className="text-[11px] text-emerald-800 leading-relaxed">
                        يتم حفظ كافة المعلمين، والصفوف، والأنصبة، وجدول الحصص على القرص الصلب بجهازك تلقائياً وبشكل فوري عبر تقنيات التخزين المحلي الآمن، وتظل بياناتك محفوظة حتى بعد إعادة تشغيل الجهاز.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                      <div className="flex items-center gap-2 text-blue-950 font-bold">
                        <Printer className="w-4 h-4 text-blue-700" />
                        <span>طباعة ويندوز المباشرة (Native Print)</span>
                      </div>
                      <p className="text-[11px] text-blue-800 leading-relaxed">
                        يستدعي زر "طباعة / حفظ PDF" نافذة طباعة نظام ويندوز مباشرة مع ضبط تلقائي لمقاس A2 Landscape للجدول العام، و A4 Portrait لجداول المعلمين والشعب، وبخط عربي نقي 100%.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="font-bold text-slate-900">ميزات النسخة المكتبية المستقلة:</p>
                    <ul className="space-y-1 text-slate-600 list-disc list-inside text-[11px]">
                      <li>نافذة سطح مكتب مستقلة كاملة الشاشة خالية من أشرطة التصفح ومربعات العناوين.</li>
                      <li>إمكانية تصدير نسخة احتياطية كاملة واسترجاعها في أي وقت بملف JSON.</li>
                      <li>تصدير الجداول إلى ملفات Excel / CSV وطباعة بجودة المتجهات دون الحاجة لشبكة الإنترنت.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500 text-[11px]">
                نظام الجداول المدرسية المتكامل · إصدار سطح المكتب المستقل v1.0
              </span>
              <button
                onClick={() => setShowDesktopHub(false)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
