import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const sdk = {
  poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
  crazygames: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
  gamepix: 'https://integration.gamepix.com/sdk/v3/gamepix.sdk.js',
  gamedistribution: 'https://html5.api.gamedistribution.com/main.min.js',
};
const args = process.argv.slice(2);
const targets = args.length ? args : ['standalone', 'portal', 'poki', 'crazygames', 'crazygames-full', 'gamepix'];

for (const target of targets) {
  const standalone = target === 'standalone';
  const dir = resolve(standalone ? 'dist' : join('build', target));
  const files = readdirSync(dir, { recursive: true }).filter(f => statSync(join(dir, f)).isFile());
  const read = file => readFileSync(join(dir, file), 'utf8');
  const check = (url, base = dir) => {
    if (url.startsWith('data:')) return;
    const file = relative(dir, resolve(base, url.split(/[?#]/)[0]));
    assert.ok(!url.startsWith('/') && files.includes(file), target + ' missing ' + file);
  };
  const html = read('index.html');
  for (const [, url] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
    if (standalone && url === 'https://timberpeak.vercel.app/') continue;
    check(url);
  }
  const js = files.filter(f => f.endsWith('.js')).map(read).join('\n');
  for (const [, url] of js.matchAll(/import\(["'`](\.\/[^"'`]+\.js)["'`]\)/g)) check(url, join(dir, 'assets'));
  for (const name of files.filter(f => f.endsWith('.css'))) {
    for (const [, url] of read(name).matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(url, join(dir, 'assets'));
  }
  const expected = target === 'crazygames-full' ? 'crazygames' : target === 'qa-gd' ? 'gamedistribution' : target;
  for (const [name, url] of Object.entries(sdk)) {
    assert.equal(js.includes(url), expected === name, target + ' SDK mismatch ' + name);
  }
  assert.equal(js.includes('requestAd('), target === 'crazygames-full', target + ' midgame mismatch');
  assert.equal(js.includes('requestBanner('), target === 'crazygames-full', target + ' banner mismatch');
  if (!standalone) assert.doesNotMatch(js, /securepubads|googletag|doubleclick\.net/i);
  if (standalone) {
    assert.ok(js.includes('firebase'));
    const client = JSON.parse(readFileSync('firebase-applet-config.json', 'utf8'));
    const deployment = JSON.parse(readFileSync('firebase.json', 'utf8'));
    assert.ok(js.includes(client.projectId) && js.includes(client.appId), 'Firebase web app mismatch');
    assert.equal(client.firestoreDatabaseId, deployment.firestore.database);
    assert.equal(deployment.auth.providers.anonymous, true);
    const { indexes } = JSON.parse(readFileSync(deployment.firestore.indexes, 'utf8'));
    for (const metric of ['lifetimeCash', 'rebirths', 'bestScore', 'totalSnowCleared']) {
      assert.ok(indexes.some(({collectionGroup, queryScope, fields}) =>
        collectionGroup === 'leaderboard' && queryScope === 'COLLECTION' && fields.length === 2 &&
        fields[0].fieldPath === 'isPublic' && fields[0].order === 'ASCENDING' &&
        fields[1].fieldPath === metric && fields[1].order === 'DESCENDING'), 'Missing ranking index for ' + metric);
    }
    assert.doesNotMatch(js, /Sign in with Google|Verified Google account required|demo-timberpeak/i);
    assert.match(html, /rel="canonical" href="https:\/\/timberpeak\.vercel\.app\/"/);
    const schema = JSON.parse(html.match(/application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema['@type'], 'VideoGame');
    check(new URL(schema.image).pathname.slice(1));
    assert.ok(html.includes('property="og:image" content="'+schema.image+'"'));
    assert.ok(html.includes('name="twitter:image" content="'+schema.image+'"'));
    assert.ok(html.includes('content="'+schema.description+'"'));
    assert.match(schema.description,/Powder Rush/);
    assert.ok(read('robots.txt').includes('Sitemap: '+schema.url+'sitemap.xml'));
    assert.ok(read('sitemap.xml').includes('<loc>'+schema.url+'</loc>'));
    const manifest = JSON.parse(read('manifest.webmanifest'));
    assert.equal(manifest.orientation, 'landscape');
    for (const purpose of ['any', 'maskable']) {
      for (const size of ['192x192', '512x512']) {
        assert.ok(manifest.icons.some(i => i.purpose === purpose && i.sizes === size));
      }
    }
    for (const shape of ['wide', 'narrow']) assert.ok(manifest.screenshots.some(s => s.form_factor === shape));
    for (const image of [...manifest.icons, ...manifest.screenshots, ...manifest.shortcuts.flatMap(s => s.icons)]) check(image.src);
    for (const shortcut of manifest.shortcuts) assert.equal(new URL(shortcut.url, schema.url).origin, new URL(schema.url).origin);
    for (const name of ['apple-touch-icon.png', 'favicon-32x32.png', 'icon.svg', 'game-notices.txt', 'web-notices.txt']) check(name);
    assert.doesNotMatch(read('sw.js'), /install-(desktop|touch)\.jpg",revision/);
    for (const [, url] of read('sw.js').matchAll(/url:"([^"]+)"/g)) check(url);
  } else {
    assert.ok(!files.some(f=>/robots\.txt|sitemap\.xml|g-logo|timberpeak-plow\.jpg/.test(f)));
    assert.doesNotMatch(html, /canonical|og:|ld\+json|webmanifest|registerSW/);
    assert.ok(!/firebase|googleapis|serviceWorker\s*\.\s*register|beforeinstallprompt/i.test(js), target + ' standalone code');
    assert.ok(!files.some(f => /sw\.js|workbox|webmanifest|registerSW|\.map$/i.test(f)));
    if (target !== 'qa-gd') assert.ok(!js.includes('offline-qa-only'));
  }
  const bytes = files.reduce((sum, f) => sum + statSync(join(dir, f)).size, 0);
  console.log(target, files.length, 'files', bytes, 'bytes OK');
}
