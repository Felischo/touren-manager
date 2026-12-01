const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('tourenManager', {
  saveMissionBriefPdf: () => ipcRenderer.invoke('mission-brief:save-pdf'),
})
