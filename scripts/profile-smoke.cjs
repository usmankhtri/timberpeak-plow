// Local Firebase Emulator Suite only. No live account or cloud writes.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const app='http://localhost:3000';
const auth='http://127.0.0.1:9099';
const db='http://127.0.0.1:8080';

(async()=>{
  fs.mkdirSync('build',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
  const blocked=new Set();
  const errors=[];
  const suffix=Date.now().toString(36).slice(-6);
  const original='Drift_'+suffix;
  const renamed='SnowPeakXX'+suffix;
  const field=p=>p.getByRole('textbox',{name:'Username'});
  const status=p=>p.locator('#name-status');
  const driver=p=>p.locator('[data-account]');
  const shot=(p,name)=>p.screenshot({path:'build/user-'+name+'.png'});
  async function open(mobile) {
    const page=await browser.newPage({viewport:mobile?{width:568,height:320}:{width:1024,height:600},
      isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
    page.setDefaultTimeout(20000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const origin=new URL(route.request().url()).origin;
      if([app,auth,db].includes(origin))return route.continue();
      blocked.add(origin);
      return route.abort();
    });
    await page.goto(app);
    await driver(page).click();
    assert.equal(await page.getByRole('textbox').count(),1);
    assert.equal(await page.getByText(/Google/i).count(),0);
    await field(page).fill('invalid name');
    await field(page).press('Enter');
    assert.match(await status(page).innerText(),/underscores/);
    await field(page).fill(mobile?original.toUpperCase():original);
    await shot(page,mobile?'mobile':'desktop');
    return page;
  }
  async function submit(page,value) {
    await field(page).fill(value);
    await field(page).press('Enter');
    await page.locator('#name-status.ok,#name-status.err').first().waitFor();
    return status(page).innerText();
  }
  // Delete just this run's fixtures, using each test driver's own permissions.
  async function removeFixture(page,name) {
    await page.evaluate(async username=>{
      const {db,auth}=await import('/src/firebase/config.ts');
      const sdkUrl=performance.getEntriesByType('resource').find(e=>e.name.includes('/firebase_firestore.js?'))?.name;
      if(!sdkUrl || auth.app.options.projectId!=='demo-timberpeak') throw Error('Expected local profile emulator');
      const {doc,getDocFromServer,writeBatch,deleteDoc}=await import(sdkUrl);
      const uid=auth.currentUser.uid;
      const claim=doc(db,'usernames',username.toLowerCase());
      const player=doc(db,'players',uid);
      if((await getDocFromServer(player)).data()?.username!==username) throw Error('Unexpected test profile');
      // The rules must deny a standalone release while the owner still uses the name.
      const denial=await deleteDoc(claim).then(()=>null, err=>err.code);
      if(denial!=='permission-denied') throw Error('Expected protected username');
      const batch=writeBatch(db);
      batch.delete(player);
      batch.delete(doc(db,'leaderboard',uid));
      batch.delete(claim);
      await batch.commit();
      await auth.currentUser.delete();
    },name);
  }
  try {
    const pages=await Promise.all([open(false),open(true)]);
    const result=await Promise.all(pages.map((p,i)=>submit(p,i?original.toUpperCase():original)));
    console.log(result);
    const index=result.findIndex(v=>v.includes('Username saved'));
    assert.equal(result.filter(v=>v.includes('Username saved')).length,1);
    assert.match(result[1-index],/already taken/);
    const owner=pages[index],other=pages[1-index];
    await shot(other,'taken');
    assert.match(await submit(owner,renamed),/Username saved/);
    assert.match(await submit(other,original),/Username saved/);
    assert.match(await submit(other,renamed.toUpperCase()),/already taken/);
    await owner.reload();
    await driver(owner).filter({hasText:renamed}).waitFor();
    await owner.setViewportSize({width:568,height:320});
    await shot(owner,'title');
    await owner.locator('[data-board]').click();
    await owner.locator('.rankings li.mine').filter({hasText:renamed}).waitFor();
    assert.equal(await owner.locator('.rankings li').filter({hasText:renamed}).count(),1);
    const mine=owner.locator('.rankings li.mine');
    await mine.scrollIntoViewIfNeeded();
    assert.ok(await mine.evaluate(row=>row.querySelector('b').getBoundingClientRect().right<=row.querySelector('strong').getBoundingClientRect().left));
    await shot(owner,'board');
    await owner.getByLabel('Close leaderboard').click();
    await driver(owner).click();
    await owner.getByText('Switch to guest').click();
    await owner.reload();
    await driver(owner).filter({hasText:'Sign In'}).click();
    assert.match(await submit(owner,'Other_'+suffix),/already has a driver/);
    assert.match(await submit(owner,renamed),/Username saved/);
    await Promise.all([removeFixture(owner,renamed),removeFixture(other,original)]);
    assert.deepEqual(errors,[]);
    assert.deepEqual([...blocked],[]);
    console.log('PASS unique claims, rename, release, reload, scoreboard, guest and return');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
