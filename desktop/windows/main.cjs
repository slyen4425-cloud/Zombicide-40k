const { app, BrowserWindow, Menu, dialog } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const publishedUrl = new URL('https://slyen4425-cloud.github.io/Zombicide-40k/');

function isGenSrpGPage(url) {
  const target = new URL(url);
  return target.origin === publishedUrl.origin &&
    target.pathname.startsWith(publishedUrl.pathname);
}

async function loadFullscreenPreference(file) {
  try {
    const saved = JSON.parse(await fs.readFile(file, 'utf8'));
    return typeof saved.fullscreen === 'boolean' ? saved.fullscreen : true;
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return true;
    throw error;
  }
}

async function launch() {
  const preferences = path.join(app.getPath('userData'), 'window-settings.json');
  const fullscreen = await loadFullscreenPreference(preferences);

  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreen,
    title: 'GenSrpG',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  for (const eventName of ['will-navigate', 'will-redirect']) {
    window.webContents.on(eventName, event => {
      if (event.isMainFrame && !isGenSrpGPage(event.url)) event.preventDefault();
    });
  }
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  let saving = Promise.resolve();
  let closing = false;
  function rememberFullscreen(value) {
    saving = saving.then(async () => {
      const temporary = preferences + '.tmp';
      await fs.writeFile(temporary, JSON.stringify({ fullscreen: value }), 'utf8');
      await fs.rename(temporary, preferences);
    }).catch(() => {
      dialog.showErrorBox('GenSrpG', 'Le mode d’affichage n’a pas pu être enregistré.');
    });
  }

  window.on('enter-full-screen', () => rememberFullscreen(true));
  window.on('leave-full-screen', () => rememberFullscreen(false));
  window.on('close', event => {
    if (closing) return;
    event.preventDefault();
    void saving.then(() => {
      if (!window.isDestroyed()) {
        closing = true;
        window.close();
      }
    });
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([{
    label: 'Affichage',
    submenu: [
      {
        label: 'Basculer le plein écran',
        accelerator: 'F11',
        click: () => window.setFullScreen(!window.isFullScreen())
      },
      { type: 'separator' },
      { label: 'Quitter GenSrpG', role: 'quit' }
    ]
  }]));
  await window.loadURL(publishedUrl.href);
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(launch).catch(error => {
    dialog.showErrorBox('GenSrpG', 'Impossible d’ouvrir la PWA GenSrpG.\n\n' + error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
} else {
  app.quit();
}
