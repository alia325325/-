const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronDesktop', {
  isDesktop: true,
  platform: process.platform,
  printNative: (options) => ipcRenderer.invoke('print-to-pdf', options),
});
