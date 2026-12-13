/**
 * Browser Native Print & PDF Exporter
 * Triggers window.print() with dynamically configured @page size and orientation.
 * Guarantees 100% sharp Arabic text, true vector typography, and native Save-as-PDF without external libraries.
 */
export function triggerBrowserPrint(
  paperFormat: 'a2' | 'a4' = 'a4',
  orientation: 'landscape' | 'portrait' = 'portrait'
): void {
  // 1. Remove any previous dynamic print style
  const existingStyle = document.getElementById('timetable-dynamic-print-page-style');
  if (existingStyle) {
    existingStyle.remove();
  }

  // 2. Inject precise @page rule for this specific document mode
  const styleEl = document.createElement('style');
  styleEl.id = 'timetable-dynamic-print-page-style';

  const sizeRule =
    paperFormat === 'a2'
      ? 'A2 landscape'
      : orientation === 'landscape'
      ? 'A4 landscape'
      : 'A4 portrait';

  const marginRule = paperFormat === 'a2' ? '5mm' : '7mm';

  styleEl.textContent = `
    @page {
      size: ${sizeRule} !important;
      margin: ${marginRule} !important;
    }
    @media print {
      body {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }
  `;
  document.head.appendChild(styleEl);

  // 3. Set body class for additional CSS hooks
  const className =
    paperFormat === 'a2'
      ? 'print-a2'
      : orientation === 'landscape'
      ? 'print-a4-landscape'
      : 'print-a4-portrait';

  document.body.classList.add(className);

  const cleanup = () => {
    document.body.classList.remove('print-a2', 'print-a4-landscape', 'print-a4-portrait');
    const dynamicStyle = document.getElementById('timetable-dynamic-print-page-style');
    if (dynamicStyle) {
      dynamicStyle.remove();
    }
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  // If running inside Electron Windows Standalone App
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const electronDesktop = (window as any).electronDesktop;
  if (electronDesktop && typeof electronDesktop.printNative === 'function') {
    electronDesktop.printNative({
      paperFormat,
      orientation,
    });
  } else {
    // Standard Browser Native Print
    window.print();
  }

  // Fallback cleanup in case afterprint does not fire
  setTimeout(cleanup, 2000);
}

// Backward-compatible alias
export const triggerPrint = triggerBrowserPrint;
