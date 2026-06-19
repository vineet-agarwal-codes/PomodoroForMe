const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  notifyPhase: (phase, timeLeft, maxFocus) =>
    ipcRenderer.send('phase-changed', { phase, timeLeft, maxFocus }),
  skipBreak: (data) =>
    ipcRenderer.send('skip-break', data),
  onSkipBreak: (cb) =>
    ipcRenderer.on('skip-break', (_event, data) => cb(data)),
});
