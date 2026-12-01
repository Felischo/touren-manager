const { app, BrowserWindow, ipcMain, dialog, session, shell } = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')

let backendServer = null
let desktopUrl = null
const desktopPort = 43127

function openExternalUrl(url) {
  if (!url.startsWith('https://') && !url.startsWith('http://')) return
  shell.openExternal(url).catch((error) => {
    console.error('Externer Link konnte nicht geöffnet werden:', error)
  })
}

function createWindow(url) {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: 'Touren Manager',
    backgroundColor: '#0d1011',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    openExternalUrl(targetUrl)
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const internalOrigin = app.isPackaged ? desktopUrl : 'http://127.0.0.1:5173'
    if (
      internalOrigin &&
      (targetUrl === internalOrigin ||
        targetUrl.startsWith(`${internalOrigin}/`) ||
        targetUrl.startsWith(`${internalOrigin}?`))
    ) return

    event.preventDefault()
    openExternalUrl(targetUrl)
  })

  return mainWindow.loadURL(url)
}

ipcMain.handle('mission-brief:save-pdf', async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender)

  if (!window) {
    throw new Error('Das Anwendungsfenster wurde nicht gefunden.')
  }

  const result = await dialog.showSaveDialog(window, {
    title: 'Mission Brief als PDF speichern',
    defaultPath: 'Mission-Brief.pdf',
    buttonLabel: 'PDF speichern',
    filters: [{ name: 'PDF-Dateien', extensions: ['pdf'] }],
  })

  if (result.canceled || !result.filePath) {
    return { success: false, canceled: true }
  }

  await window.webContents.executeJavaScript('document.fonts.ready.then(() => true)')

  const pdf = await window.webContents.printToPDF({
    printBackground: true,
    pageSize: 'A4',
    preferCSSPageSize: true,
  })

  await fs.writeFile(result.filePath, pdf)

  return {
    success: true,
    filePath: result.filePath,
  }
})

async function startDesktopBackend() {
  const { startServer } = await import('../server/index.js')

  backendServer = startServer({
    host: '127.0.0.1',
    port: desktopPort,
  })

  await new Promise((resolve, reject) => {
    backendServer.once('listening', resolve)
    backendServer.once('error', reject)
  })

  return `http://127.0.0.1:${desktopPort}`
}

app.whenReady().then(async () => {
  try {
    if (process.env.TOUR_MANAGER_RESET_ELECTRON_STORAGE === '1') {
      if (app.isPackaged) {
        throw new Error('Der Entwicklungs-Reset darf nicht in der installierten App laufen.')
      }

      await session.defaultSession.clearStorageData({
        origin: 'http://127.0.0.1:5173',
        storages: [
          'cookies',
          'filesystem',
          'indexdb',
          'localstorage',
          'serviceworkers',
          'cachestorage',
        ],
      })

      delete process.env.TOUR_MANAGER_RESET_ELECTRON_STORAGE
      console.log('Electron-Entwicklungsspeicher wurde zurückgesetzt.')
    }

    desktopUrl = app.isPackaged
      ? await startDesktopBackend()
      : 'http://127.0.0.1:5173'

    await createWindow(desktopUrl)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(desktopUrl)
      }
    })
  } catch (error) {
    console.error('Fehler beim Starten des Touren Managers:', error)
    dialog.showErrorBox(
      'Touren Manager konnte nicht gestartet werden',
      error instanceof Error ? error.message : String(error),
    )
    app.quit()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', (event) => {
  if (backendServer) {
    event.preventDefault()

    const server = backendServer
    backendServer = null

    server.close(() => {
      app.quit()
    })
  }
})
