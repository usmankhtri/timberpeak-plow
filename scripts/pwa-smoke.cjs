// Run after build:standalone with Chrome and playwright-core available.
// An isolated browser profile keeps the installed game and real player saves untouched.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

async function test(browser, url) {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const start = page.locator('[data-start]');
  const install = page.getByRole('button', { name: 'Install game' });
  await page.goto(url);
  await start.waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const manifest = await page.evaluate(async () => {
    const response = await fetch(document.querySelector('link[rel=manifest]').href);
    const data = await response.json();
    for (const asset of [...data.screenshots, ...data.icons, ...data.shortcuts.flatMap(s => s.icons)]) {
      const image = new Image();
      image.src = asset.src;
      await image.decode();
      if (image.naturalWidth + 'x' + image.naturalHeight !== asset.sizes) throw Error(asset.src);
    }
    return data;
  });
  assert.equal(manifest.name, 'Timberpeak Plow');
  assert.equal(manifest.shortcuts.length, 2);
  console.log('PASS manifest artwork and active service worker');

  // Exercise a one-shot prompt without installing an app on the test machine.
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    window.promptCalls = 0;
    event.prompt = async () => { window.promptCalls++; };
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    dispatchEvent(event);
  });
  await install.waitFor();
  await page.getByLabel('Leaderboard', { exact: true }).click();
  await page.getByLabel('Close leaderboard').click();
  await install.click();
  assert.equal(await page.evaluate(() => window.promptCalls), 1);
  await install.waitFor({ state: 'hidden' });
  console.log('PASS install prompt survives title remount and is consumed once');

  await context.setOffline(true);
  await page.reload();
  await start.waitFor();
  await page.getByText('Offline · Play locally').waitFor();
  for (const shortcut of manifest.shortcuts) {
    await page.goto(new URL(shortcut.url, url).href);
    await page.locator('body[data-state=playing]').waitFor();
    if (shortcut.name === 'Powder Rush') await page.getByText('60s · 0 pts', { exact: true }).waitFor();
    assert.equal(await page.getByText('Offline · Play locally').count(), 0);
    console.log('PASS offline launch', shortcut.name);
  }
  assert.deepEqual(errors, []);
  await context.close();
}

(async () => {
  const live = process.argv.includes('--live');
  const server = live ? null : await (await import('vite')).preview({
    preview: { host: '127.0.0.1', port: 4196, strictPort: true },
  });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
  try {
    await test(browser, live ? 'https://timberpeak.vercel.app/' : 'http://127.0.0.1:4196/');
  } finally {
    await browser.close();
    if (server) await server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
