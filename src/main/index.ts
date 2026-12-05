import { join } from 'node:path'
import { app, BrowserWindow, dialog, shell } from 'electron'
import { openDatabase, type DatabaseHandle } from './db/client'
import { registerImageProtocol, registerImageScheme } from './images/protocol'
import { registerIpcHandlers } from './ipc/register'

let database: DatabaseHandle | undefined

registerImageScheme()

function migrationsFolder(): string {
  return app.isPackaged ? join(process.resourcesPath, 'drizzle') : join(app.getAppPath(), 'drizzle')
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'numisMate',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })

  window.once('ready-to-show', () => window.show())

  // Open external links in the default browser, never inside the app.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      shell.openExternal(url).catch((error: unknown) => console.error('Unable to open link', error))
    }
    return { action: 'deny' }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']

  // The app is a single page: block any navigation (e.g. a file dropped outside a drop zone
  // would otherwise replace the UI with the file). Dev server reloads stay allowed.
  window.webContents.on('will-navigate', (event, url) => {
    if (!devServerUrl || new URL(url).origin !== new URL(devServerUrl).origin) event.preventDefault()
  })

  const load = devServerUrl
    ? window.loadURL(devServerUrl)
    : window.loadFile(join(__dirname, '../renderer/index.html'))
  load.catch((error: unknown) => console.error('Unable to load renderer', error))
}

app
  .whenReady()
  .then(() => {
    database = openDatabase({
      filename: join(app.getPath('userData'), 'numismate.db'),
      migrationsFolder: migrationsFolder()
    })
    registerIpcHandlers(database.db)
    registerImageProtocol(database.db)
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    dialog.showErrorBox('numisMate', `Impossible de démarrer l'application :\n${message}`)
    app.quit()
  })

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  database?.close()
})
