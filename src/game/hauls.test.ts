import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bagCapacity, deliveryReward, fullQuote } from './hauls';
import { createDefaultSave, parseSave } from './rules';
import { refreshDailyQuests } from './missions';
import { CONTRACTS } from './contracts';
import { SnowField } from './snowField';
import { workCells } from './workArea';

test('the training bag stays small through checkout and normal capacity resumes afterwards',()=>{
  for (const step of ['drive','collect','sell'] as const) assert.equal(bagCapacity(step,70),5);
  for (const step of [null,'workshop','steer','done'] as const) assert.equal(bagCapacity(step,70),70);
});

test('an almost full bag is not sellable, and a full load combines all rewards',()=>{
  for (const capacity of [5,45,79,204]) {
    assert.equal(fullQuote(capacity-.01,capacity,16,15,145),0);
    assert.equal(fullQuote(capacity,capacity,16,15,145),176);
    assert.equal(fullQuote(0,capacity,0,15,145),0);
  }
});

test('the introductory payout is unique and delivery progress survives reload',()=>{
  assert.equal(deliveryReward(0,true),145);
  assert.equal(deliveryReward(0,false),145);
  assert.equal(deliveryReward(1,true),0);
  assert.deepEqual([1,2,3,4,5].map(n=>deliveryReward(n,false)),[40,80,20,40,80]);
  const restore = (hauls:unknown)=>parseSave(JSON.stringify({cash:20,hauls})).hauls;
  assert.equal(restore(5),5);
  assert.equal(restore(-3),0);
  assert.equal(restore(undefined),0);
});

test('auto-melting stays enabled for older saves and remembers a manual opt-out',()=>{
  const save=createDefaultSave();
  assert.equal(parseSave(JSON.stringify({cash:1,settings:{}})).settings.autoMelt,true);
  save.settings.autoMelt=false;
  assert.equal(parseSave(JSON.stringify(save)).settings.autoMelt,false);
});

test('daily quests reset once across midnight and preserve lifetime deliveries',()=>{
  const save={...createDefaultSave(),hauls:4,questDay:'2025-01-04'};
  save.quests[0].claimed=true;
  assert.equal(refreshDailyQuests(save,new Date('2025-01-04T23:59:59Z')),false);
  assert.equal(save.quests[0].claimed,true);
  assert.equal(refreshDailyQuests(save,new Date('2025-01-05T00:00:00Z')),true);
  assert.equal(save.quests[0].claimed,false);
  assert.equal(save.hauls,4);
});

test('every timed contract has reachable scoring cells and the marked area can reach 100%',()=>{
  const field=new SnowField(1);
  try {
    for(const c of CONTRACTS) {
      if (!c.durationSec) { assert.equal(c.area,undefined); continue; }
      assert.ok(c.area);
      const {x,z,radius}=c.area;
      field.reset(1,c.snowDepthMult);
      const cells=workCells(c.area,field);
      assert.ok(cells.length>0 && cells.length<=512);
      assert.equal(field.getZoneClearPct(x,z,radius),0);
      const result={cellsCleared:0,snowVolume:0,goldenHit:null};
      for(const p of cells) field.clearUnderBlade(p.x,p.z,0,1.36,0,0,0,result,1.1,1);
      assert.equal(field.getZoneClearPct(x,z,radius),100);
      assert.ok(field.getClearRatio()<.2);
      field.buryStormZone(x,z,radius);
      assert.equal(field.getZoneClearPct(x,z,radius),0);
    }
  } finally {field.dispose();}
});
