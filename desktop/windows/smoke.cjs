const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require(process.env.GENSRPG_TEST_PLAYWRIGHT);
const target = 'https://slyen4425-cloud.github.io/Zombicide-40k/';
const executablePath = path.resolve(process.argv[2]);

async function checkWindow(profile, expectedFullscreen, changeMode) {
  const instance = await _electron.launch({
    executablePath,
    args: ['--user-data-dir=' + profile],
    timeout: 30000
  });
  try {
    const page = await instance.firstWindow({ timeout: 25000 });
    await page.waitForURL(target, { timeout: 45000 });
    await page.waitForLoadState('domcontentloaded', { timeout: 45000 });
    assert.match(await page.title(), /GenSrpG/i);

    const state = await instance.evaluate(({ app, BrowserWindow, screen }) => {
      const window = BrowserWindow.getAllWindows()[0];
      return {
        profile: app.getPath('userData'),
        fullscreen: window.isFullScreen(),
        windowBounds: window.getBounds(),
        displayBounds: screen.getDisplayMatching(window.getBounds()).bounds
      };
    });
    assert.equal(state.profile, profile);
    assert.equal(state.fullscreen, expectedFullscreen);
    if (expectedFullscreen) assert.deepEqual(state.windowBounds, state.displayBounds);
    if (!changeMode) return;

    const accelerator = await instance.evaluate(({ Menu, BrowserWindow }) => {
      const item = Menu.getApplicationMenu().items[0].submenu.items[0];
      item.click(item, BrowserWindow.getAllWindows()[0], {});
      return item.accelerator;
    });
    assert.equal(accelerator, 'F11');
    assert.equal(await instance.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].isFullScreen()), false);
  } finally {
    await instance.close();
  }
}

async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-smoke-'));
  try {
    await checkWindow(profile, true, true);
    await checkWindow(profile, false, false);
    console.log('PWA HTTPS, fenêtre plein écran et préférence après relance : OK');
  } finally {
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
