// Optional local QA only. Supply playwright-core via NODE_PATH and installed Chrome.
const { chromium } = require('playwright-core');
const { strict: assert } = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const key = 'timberpeak_plow_save_v3';
const types = {
  '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};
let root;
const server = http.createServer((req, res) => {
  const file = path.resolve(root, new URL(req.url, 'http://localhost').pathname.slice(6) || 'index.html');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return res.writeHead(404).end();
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});

async function run(browser, target) {
  const banner = target === 'banner';
  const lesson = target === 'lesson';
  const career = target === 'career';
  const fleet = target === 'fleet';
  const rush = target === 'rush';
  const build = banner ? 'crazygames-full' : lesson || career || fleet || rush ? 'portal' : target;
  root = path.resolve(build === 'standalone' ? 'dist' : 'build/' + build);
  const url = 'http://127.0.0.1:' + server.address().port + '/game/';
  const mobile = target === 'gamepix' || career || rush;
  const context = await browser.newContext({
    viewport: banner ? {width:1500,height:700} : mobile ? { width: 390, height: 844 } : { width: 960, height: 540 },
    hasTouch: mobile, isMobile: mobile, serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [], hosts = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status()); });
  await page.route('**/*', route => {
    const request = route.request().url();
    if (request.startsWith(url)) return route.continue();
    if (banner && request === 'https://sdk.crazygames.com/crazygames-sdk-v3.js') {
      return route.fulfill({contentType:'text/javascript', body:`
        window.requests = [];
        window.clears = [];
        window.CrazyGames = {SDK:{
          init:async()=>{}, environment:'local',
          game:{settings:{},addSettingsChangeListener(){},loadingStart(){},loadingStop(){},gameplayStart(){},gameplayStop(){}},
          banner:{
            async requestBanner(o){ window.requests.push(o); document.getElementById(o.id).textContent = 'QA'; },
            clearBanner(id){ window.clears.push(id); document.getElementById(id).textContent = ''; }
          }
        }};`});
    }
    hosts.add(new URL(request).hostname);
    return route.abort();
  });
  await page.addInitScript(({ key, target }) => {
    if (target === 'poki') {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } });
      navigator.getGamepads = () => { throw new DOMException('Denied', 'SecurityError'); };
      // Keep Web Audio unavailable in this deliberately restricted frame.
      window.AudioContext = undefined;
    } else if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({
        ...(target === 'career' ? {level:2,questDay:new Date().toISOString().slice(0,10),
          quests:[{id:'golden_hits',progress:3,claimed:false}],totalSnowCleared:140} : {}),
        guideDone: target !== 'lesson', cash: target === 'lesson' ? 0 : target === 'career' ? 1500 : target === 'fleet' ? 2000000 : 1000,
        ...(target === 'fleet' ? {level:30,rebirths:4} : {}), radioPlaying: false, muted: true, settings: { graphicsPreset: 'low' },
      }));
    }
  }, { key, target });
  const state = name => page.waitForSelector('body[data-state=' + name + ']');
  const wait = ms => page.waitForTimeout(ms);
  try {
    await page.goto(url);
    await page.waitForSelector('[data-start]');
    if (target === 'standalone') {
      await page.getByText('Sign In', { exact: true }).click();
      const field=page.getByRole('textbox',{name:'Username'});
      await field.waitFor();
      assert.equal(await page.getByText(/Google/i).count(),0);
      await field.fill(' bad name ');
      await field.press('Enter');
      await page.getByText('Use letters, numbers and underscores only.').waitFor();
      await field.fill('Valley_123');
      await context.setOffline(true);
      await field.press('Enter');
      await page.getByText(/offline.*guest/).waitFor();
      await context.setOffline(false);
      await page.getByText('Continue as guest').click();
      assert.ok(await page.locator('[data-account]').evaluate(b=>b===document.activeElement));
      await page.getByLabel('Leaderboard',{exact:true}).click();
      await page.getByText('Snow',{exact:true}).click();
      await page.getByText('Rankings unavailable.',{exact:false}).waitFor();
      await page.keyboard.press('Escape');
      await page.locator('[data-start]').waitFor();
    }
    else assert.equal(await page.getByText('Sign In', { exact: true }).count(), 0);
    if (rush) await page.getByText('Powder Rush',{exact:true}).tap();
    else if (career) await page.getByText('Timed Shift',{exact:true}).tap();
    else if (lesson) {
      await page.getByText('How to play').click();
      await page.getByText('Start guided drive').click();
    } else if (mobile) await page.locator('[data-start]').tap();
    else await page.locator('[data-start]').click();
    await state('playing');
    if (rush) {
      const touch=await context.newCDPSession(page);
      const gas=await page.getByLabel('Drive Forward').boundingBox();
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]});
      await page.getByText(/Triple points/).first().waitFor({timeout:26000});
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.getByLabel('Pause Game').tap();
      const before=await page.locator('body').innerText();
      await wait(1100);
      assert.equal(await page.locator('body').innerText(),before);
      await page.getByText('Resume',{exact:true}).tap();
      await page.getByRole('dialog',{name:'Powder Rush results'}).waitFor({timeout:75000});
      const first=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      assert.ok(first.rushBest>=700);
      assert.equal(first.cash,1000+Math.floor(first.rushBest/22));
      await page.getByText('Retry',{exact:true}).tap();
      await page.getByText('60s · 0 pts',{exact:true}).waitFor();
      await page.reload();
      await page.getByText('Best '+first.rushBest.toLocaleString('en-US'),{exact:true}).waitFor({state:'attached'});
    } else if (fleet) {
      const read = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      const tap = text => page.getByText(text,{exact:true}).first().click();
      const label = text => page.getByLabel(text,{exact:true}).click();
      await tap('Shop');
      for(let i=0;i<7;i++) await label('Next truck');
      const buy=page.locator('.rig-action button');
      assert.equal(await buy.isDisabled(),true);
      assert.match(await buy.innerText(),/Rebirth 5/i);
      await label('Previous truck');
      await buy.click();
      assert.equal((await read()).activeRig,'tempest');
      await page.locator('.truck-kit button').click();
      assert.equal((await read()).cash,1745000);
      assert.deepEqual((await read()).fittedKits,['tempest']);
      await label('Close Truck Shop');
      await tap('Rebirth');
      await page.locator('.rebirth-truck').getByText('Apex Sovereign').waitFor();
      await page.getByRole('button',{name:/Rebirth Now/}).click();
      await tap('Confirm Rebirth');
      await label('Close Rebirth Shrine');
      await page.reload();
      await page.locator('[data-start]').click();
      await tap('Shop');
      const reborn=await read();
      assert.equal(reborn.rebirths,5);
      assert.equal(reborn.cash,0);
      assert.equal(reborn.activeRig,'tempest');
      assert.deepEqual(reborn.fittedKits,['tempest']);
      assert.ok(await page.locator('.truck-kit button').isDisabled());
      await label('Next truck');
      assert.match(await buy.innerText(),/Save .*490,000/i);
    } else if (career) {
      const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
      const tap = text => page.getByText(text,{exact:true}).first().tap();
      const label = text => page.getByLabel(text,{exact:true}).tap();
      const pause = async () => { await label('Pause Game'); await state('paused'); };
      await page.getByLabel('Job progress').waitFor();
      await pause();
      await tap('Driver log');
      await tap('Claim');
      await page.getByText('Claimed',{exact:true}).waitFor();
      assert.equal((await read()).cash,1562);
      await page.getByRole('button',{name:/Badges/}).tap();
      await page.getByText('Trailblazer').waitFor();
      await tap('Garage');
      await tap('Trucks');
      await tap('ranger');
      await page.getByRole('button',{name:/^Buy/}).tap();
      assert.equal((await read()).activeRig,'ranger');
      await label('Close Truck Shop');
      await tap('Upgrades');
      await tap('Depot');
      await page.locator('article').filter({hasText:'Contract Heater'}).getByRole('button',{name:/^Buy/}).tap();
      assert.equal((await read()).cash,97);
      await label('Close Upgrades');
      await tap('Resume');
      await state('playing');
      assert.ok(parseInt(await page.locator('.job time').innerText(),10)>180);
      await label('Valley map');
      await page.getByRole('button',{name:/Show job/}).tap();
      await label('Reset View');
      await label('Close Map');
      await pause();
      await tap('Settings');
      await tap('Accessibility');
      await tap('Reduce motion');
      await label('Close settings');
      await tap('Main menu');
      await page.reload();
      await page.waitForSelector('[data-start]');
      const restored = await read();
      assert.equal(restored.upgrades.heater,1);
      assert.equal(restored.activeRig,'ranger');
      assert.equal(restored.quests.find(q=>q.id==='golden_hits').claimed,true);
      assert.equal(restored.settings.reducedMotion,true);
      await page.locator('[data-start]').tap();
      await pause();
      await tap('Driver log');
      assert.equal(await page.getByText('Claim',{exact:true}).count(),0);
      await page.getByText('Claimed',{exact:true}).waitFor();
    } else if (banner) {
      await wait(600);
      // Accelerate only the elapsed play clock. Wait out the real menu dwell time.
      await page.evaluate(() => {
        const now = performance.now.bind(performance);
        performance.now = () => now() + 46000;
      });
      await wait(800);
      await page.keyboard.press('p');
      await state('paused');
      await wait(600);
      assert.deepEqual(await page.evaluate(() => window.requests), []);
      await page.waitForFunction(() => window.requests.length === 1);
      const id = 'timberpeak-menu-banner';
      assert.deepEqual(await page.evaluate(() => window.requests), [{id,width:300,height:250}]);
      const rect = await page.locator('#' + id).boundingBox();
      const panel = await page.locator('.panel').boundingBox();
      assert.ok(rect.x - panel.x - panel.width >= 24);
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(() => window.clears.length > 0);
      assert.deepEqual(await page.evaluate(() => window.clears), [id]);
      await page.getByText('Resume', {exact:true}).click();
      await state('playing');
      assert.equal(await page.locator('#' + id).count(),0);
    } else if (lesson) {
      const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
      const sell = page.getByRole('button',{name:'Sell',exact:true});
      await page.waitForSelector('[data-lesson=drive]');
      assert.equal(await sell.count(),0);
      await page.keyboard.down('w');
      await page.waitForSelector('[data-lesson=collect]');
      assert.equal(await sell.count(),0);
      await sell.waitFor();
      await page.keyboard.up('w');
      const dollars = Number((await sell.innerText()).match(/\$([\d,]+)/)[1].replace(/,/g,''));
      assert.ok(dollars > 145);
      await sell.click();
      await page.waitForSelector('[data-lesson=workshop]');
      assert.equal(await sell.count(),0);
      assert.equal((await save()).cash,dollars);
      assert.equal((await save()).hauls,1);
      await page.getByText('Upgrades',{exact:true}).click();
      await page.getByText('Show current blade').click();
      await page.getByText('Preview wider blade').click();
      await page.getByLabel('Rotate truck left').click();
      assert.equal((await save()).upgrades.blade,0);
      await page.getByText(/Fit blade/).click();
      await page.getByText('Practice steering').click();
      await page.waitForSelector('[data-lesson=steer]');
      assert.equal((await save()).upgrades.blade,1);
      assert.equal((await save()).cash,dollars-145);
      assert.equal((await save()).guideDone,false);
      await page.keyboard.down('w');
      await page.keyboard.down('a');
      await page.waitForSelector('[data-lesson=done]');
      await page.keyboard.up('a');
      await page.keyboard.up('w');
      await page.getByText('Drive',{exact:true}).click();
      assert.equal((await save()).guideDone,true);
      for (const [shortcut,dialog] of [['Shop','Truck Shop'],['Rebirth','Rebirth Shrine'],['Upgrades','Upgrades']]) {
        await page.getByText(shortcut,{exact:true}).click();
        await page.getByLabel('Close '+dialog,{exact:true}).click();
      }
      await page.getByText('Quests',{exact:true}).click();
      await page.getByRole('button',{name:/Daily quests/}).waitFor();
      await page.getByText('Resume',{exact:true}).click();
      await page.reload();
      await page.getByText('Replay tutorial').click();
      await page.getByText('Start guided drive').click();
      await page.getByText('Skip',{exact:true}).click();
      await state('playing');
      assert.equal(await page.locator('[data-lesson]').count(),0);
    } else if (mobile) {
      const layout = await page.locator('canvas').boundingBox();
      assert.ok(layout.height > layout.width);
      assert.ok(await page.locator('canvas').evaluate(c => c.clientWidth > c.clientHeight), 'landscape scene');
      const forward = page.getByLabel('Drive Forward');
      await forward.waitFor();
      const box = await forward.boundingBox();
      const session = await context.newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', {type: 'touchStart',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]});
      await wait(1600);
      assert.match(await page.locator('body').innerText(), /[1-9]\d*\s*km\/h/i);
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByLabel('Valley map', {exact:true}).tap();
      const map = page.getByLabel('Interactive Timberpeak Valley Map');
      await map.tap();
      await page.getByText('Custom Pin Set').waitFor();
      await page.getByLabel('Close Map').tap();
      await page.setViewportSize({ width: 844, height: 390 });
      await wait(500);
      await page.getByLabel('Pause Game').tap();
      await state('paused');
    } else {
      await page.keyboard.down('w');
      await wait(1350);
      const speed = await page.locator('[aria-label^="Speed "]').first().getAttribute('aria-label');
      assert.match(speed, /Speed [1-9]/);
      await page.keyboard.down('a');
      await wait(400);
      await page.keyboard.up('a');
      await page.keyboard.up('w');
      await page.keyboard.down('s');
      await wait(250);
      await page.keyboard.up('s');
      await page.keyboard.press('p');
      await state('paused');
      await page.getByText('Resume', { exact: true }).click();
      await state('playing');
    }
    if (target === 'portal') {
      await page.keyboard.press('b');
      await page.getByRole('button', { name: /^Buy ·/ }).first().click();
      const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
      const bought = await saved();
      assert.equal(bought.upgrades.blade, 1);
      assert.ok(bought.cash < 1000 && bought.totalSnowCleared > 0);
      await page.keyboard.press('Escape');
      await state('playing');
      for (const key of ['m', 'g', 'o', 'k']) {
        await page.keyboard.press(key);
        await state('paused');
        await page.keyboard.press('Escape');
        await state('playing');
      }
      await page.keyboard.press('n');
      assert.equal((await saved()).radioStationIndex, 1);
      await page.keyboard.press('r');
      await state('playing');
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await state('paused');
      await page.reload();
      await page.waitForSelector('[data-start]');
      assert.equal((await saved()).upgrades.blade, 1);
      await page.getByText('Timed Shift', { exact: true }).click();
      await state('playing');
      await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2');
        const recovery = gl.getExtension('WEBGL_lose_context');
        recovery.loseContext();
        setTimeout(() => recovery.restoreContext(), 700);
      });
      await page.getByText('3D Graphics Unavailable').waitFor();
      await page.getByText('Resume', { exact: true }).click();
      await state('playing');
      await page.waitForFunction(() => /^17[0-9]s$/.test(document.querySelector('.objective time')?.textContent ?? ''));
      await page.evaluate(() => {
        window.controller = { connected: true, axes: [0, 0], buttons: [] };
        navigator.getGamepads = () => [window.controller];
        window.controller.buttons[9] = { pressed: true };
      });
      await state('paused');
      await page.evaluate(() => { window.controller.buttons[9].pressed = false; });
      await wait(350);
      await page.evaluate(() => { window.controller.buttons[9].pressed = true; });
      await state('playing');
    }
    assert.deepEqual(errors, []);
    console.log('PASS', target, 'blocked hosts', [...hosts]);
  } finally {
    await context.close();
  }
}

async function embedded(browser) {
  for(const [build,sizes] of [['gamepix',[[640,480]]],['poki',[[640,360],[836,470],[1031,580]]]]) {
    root=path.resolve('build/'+build);
    const page=await browser.newPage({viewport:{width:1150,height:700},hasTouch:true,isMobile:true});
    try {
      const url='http://127.0.0.1:'+server.address().port+'/game/';
      await page.route('**/*',r=>r.request().url().startsWith(url) ? r.continue() : r.abort());
      const [w,h]=sizes[0];
      await page.setContent('<iframe width="'+w+'" height="'+h+'" src="'+url+'"></iframe>');
      const frame=page.frameLocator('iframe');
      await frame.getByText('Powder Rush',{exact:true}).tap();
      await frame.getByLabel('Drive Forward').waitFor();
      for(const [width,height] of sizes) {
        await page.locator('iframe').evaluate((el,[w,h])=>{el.width=w;el.height=h},[width,height]);
        await page.waitForTimeout(500);
        const check=await frame.locator('.game-shell').evaluate(shell=>{
          const {innerWidth:w,innerHeight:h}=shell.ownerDocument.defaultView;
          const buttons=[...shell.querySelectorAll('button')].map(el=>el.getBoundingClientRect()).filter(r=>r.width);
          const canvas=shell.querySelector('canvas').getBoundingClientRect();
          return {w,h,fits:Math.abs(canvas.width-w)<2 && Math.abs(canvas.height-h)<2,
            accessible:buttons.length>=6 && buttons.every(r=>r.left>=0 && r.top>=0 && r.right<=w && r.bottom<=h)};
        });
        assert.deepEqual(check,{w:width,h:height,fits:true,accessible:true});
        console.log('PASS iframe',build,width,height);
      }
    } finally {await page.close()}
  }
}

server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
    for (const target of process.argv.slice(2)) {
      try { if(target==='embedded') await embedded(browser); else await run(browser,target); }
      catch (error) { console.error('FAIL', target, error); process.exitCode = 1; }
    }
  } finally {
    await browser?.close();
    server.close();
  }
});
