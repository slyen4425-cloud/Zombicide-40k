const { app, BrowserWindow, Menu, dialog, session, net } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { readInventory, createLocalSite } = require('./local-site.cjs');
const source = require('./release-source.json');

const publishedUrl = new URL(source.basePath, source.origin);
// Preserve the existing launcher's app name, profile and HTTPS storage origin.
// Only its transport changes; Core storage and import/export stay authoritative.
app.setName('GenSrpG');

function isGenSrpGPage(url) {
  try {
    const target = new URL(url);
    return target.origin === publishedUrl.origin &&
      target.pathname.startsWith(publishedUrl.pathname);
  } catch { return false; }
}

function protectNavigation(window) {
  for (const eventName of ['will-navigate', 'will-redirect']) {
    window.webContents.on(eventName, (event, url) => {
      if (!isGenSrpGPage(url || event.url)) event.preventDefault();
    });
  }
  window.webContents.setWindowOpenHandler(({ url }) => isGenSrpGPage(url) ? {
    action: 'allow', overrideBrowserWindowOptions: {
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    }
  } : { action: 'deny' });
  window.webContents.on('did-create-window', protectNavigation);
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
  const root = path.join(app.isPackaged ? process.resourcesPath : __dirname, 'site');
  const digest = require('./site-digest.json');
  const inventory = readInventory(root, digest.sha256);
  if (inventory.manifest.publisherCommit !== source.publisherCommit)
    throw Error('Le contenu local ne correspond pas à cette version de GenSrpG.');
  const localSite = createLocalSite({ root, source, inventory,
    networkFetch: request => net.fetch(request, { bypassCustomProtocolHandlers: true }) });
  session.defaultSession.protocol.handle('https', localSite);
  const preferences = path.join(app.getPath('userData'), 'window-settings.json');
  const fullscreen = await loadFullscreenPreference(preferences);

  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreen,
    title: 'GenSrpG',
    icon: path.join(root, 'icon-512.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  protectNavigation(window);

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
    void saving.then(async () => {
      await window.webContents.session.flushStorageData();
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
    console.error(error);
    dialog.showErrorBox('GenSrpG', 'Impossible d’ouvrir GenSrpG.\n\n' + error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
} else {
  app.quit();
}
