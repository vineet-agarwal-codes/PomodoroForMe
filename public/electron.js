const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');

const DEV_URL = 'http://localhost:3000/PomodoroForMe';
const isDev = process.env.ELECTRON_IS_DEV === '1';

let mainWindow;

// Keyed by display.id so we never create two windows for the same screen.
const overlayMap = new Map();

function buildOverlayURL(timeLeft, maxFocus) {
  const base = isDev
    ? `${DEV_URL}/`
    : `file://${path.join(__dirname, '../build/index.html')}`;
  return `${base}?overlay=1&timeLeft=${timeLeft}&maxFocus=${maxFocus}`;
}

function createSingleOverlay(display, timeLeft, maxFocus) {
  const { x, y, width, height } = display.bounds;
  const win = new BrowserWindow({
    x, y, width, height,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    backgroundColor: '#07070d',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadURL(buildOverlayURL(timeLeft, maxFocus));
  return win;
}

function createOverlayWindows(timeLeft, maxFocus) {
  const displays = screen.getAllDisplays();
  for (const display of displays) {
    const existing = overlayMap.get(display.id);
    if (!existing || existing.isDestroyed()) {
      overlayMap.set(display.id, createSingleOverlay(display, timeLeft, maxFocus));
    }
  }
}

function closeOverlayWindows() {
  for (const win of overlayMap.values()) {
    if (!win.isDestroyed()) win.close();
  }
  overlayMap.clear();
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 640,
    height: 820,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#111111',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
  });
  mainWindow.loadURL(isDev ? DEV_URL : `file://${path.join(__dirname, '../build/index.html')}`);
}

ipcMain.on('phase-changed', (_event, { phase, timeLeft, maxFocus }) => {
  if (phase === 'break') {
    createOverlayWindows(timeLeft, maxFocus);
  } else {
    closeOverlayWindows();
  }
});

ipcMain.on('skip-break', (_event, data) => {
  closeOverlayWindows();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('skip-break', data);
  }
});

app.whenReady().then(createMainWindow);
app.on('window-all-closed', () => app.quit());
