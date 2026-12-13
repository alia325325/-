const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Ensure single instance of the school timetable application
const gotTheLock = app.requestSingleInstanceLock();
let mainWindow = null;

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  function createWindow() {
    mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1024,
      minHeight: 720,
      backgroundColor: '#f8fafc',
      title: 'نظام الجداول المدرسية المتكامل | Standalone Desktop',
      autoHideMenuBar: true,
      icon: path.join(__dirname, '../public/pwa-512x512.png'),
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
      },
    });

    // Start maximized for desktop screen workspace
    mainWindow.maximize();

    const devServerUrl = process.env.VITE_DEV_SERVER_URL || process.env.ELECTRON_START_URL;
    const distIndexPath = path.join(__dirname, '../dist/index.html');

    if (devServerUrl) {
      mainWindow.loadURL(devServerUrl);
    } else if (fs.existsSync(distIndexPath)) {
      mainWindow.loadFile(distIndexPath);
    } else {
      // Fallback to dev port or dist
      mainWindow.loadURL('http://localhost:3000').catch(() => {
        mainWindow.loadFile(distIndexPath);
      });
    }

    // Handle Native Windows Print directly through webContents
    mainWindow.webContents.on('page-title-updated', (e) => {
      e.preventDefault();
    });

    // Prevent external window popups, keep everything in standalone window
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      shell.openExternal(url);
      return { action: 'deny' };
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  }

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

// IPC handler for native Windows printing trigger if needed
ipcMain.handle('print-to-pdf', async (event, options) => {
  if (!mainWindow) return { success: false };
  try {
    mainWindow.webContents.print({
      silent: false,
      printBackground: true,
      color: true,
      pageSize: options?.paperFormat === 'a2' ? 'A2' : 'A4',
      landscape: options?.orientation === 'landscape',
    });
    return { success: true };
  } catch (error) {
    console.error('Electron print error:', error);
    return { success: false, error: error.message };
  }
});
