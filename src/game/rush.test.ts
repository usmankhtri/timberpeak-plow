import test from 'node:test';
import assert from 'node:assert/strict';
import { crystals,newRun,tickRush,collectRush,rushMedal } from './rush';
import { parseSave } from './rules';
import { isRoadAt } from './townLayout';

test('every crystal is on a road, with a starter chain on South Main',()=>{
  for(const gem of crystals) assert.ok(isRoadAt(gem.x,gem.z));
  const r=newRun();
  assert.ok(crystals[r.target].x>0);
  assert.equal(tickRush(r,10,false),false);
  assert.equal(r.remaining,60);
  assert.equal(collectRush(r,14,22,0,false),0);
  for(const x of [14,23,32,41,50]) {
    tickRush(r,1,true);
    assert.equal(collectRush(r,x,22,Math.PI/2,false),x===50?300:100);
  }
  assert.equal(r.fever,8);
  assert.equal(r.bursts,1);
  assert.equal(collectRush(r,59,22,0,true),450);
  assert.equal(r.drifts,1);
  assert.equal(rushMedal(r.score),'Bronze');
  tickRush(r,8,false);
  assert.equal(r.fever,0);
  assert.equal(r.chain,0);
  assert.equal(r.bestChain,6);
});
test('a parked driver cannot farm respawns and an expired chain loses its charge',()=>{
  const r=newRun();
  tickRush(r,1,true);
  assert.equal(collectRush(r,14,22,0,false),100);
  tickRush(r,17,false);
  assert.equal(r.charge,0);
  assert.equal(collectRush(r,14,22,0,false),0);
  collectRush(r,5,22,0,false);
  assert.equal(collectRush(r,14,22,0,true),150);
  assert.equal(r.bursts,0);
});
test('only the first timeout settles the score and old time trials stay separate',()=>{
  const r=newRun(900);
  tickRush(r,1,true);
  collectRush(r,14,22,0,false);
  assert.equal(tickRush(r,100,false),true);
  assert.equal(tickRush(r,1,true),false);
  assert.equal(r.remaining,0);
  assert.equal(r.record,false);
  assert.equal(r.earned,4);
  assert.equal(collectRush(r,23,22,0,false),0);
  assert.equal(parseSave(JSON.stringify({cash:0,lanternBest:17})).rushBest,0);
  assert.equal(parseSave(JSON.stringify({cash:0,rushBest:3150})).rushBest,3150);
  assert.equal(rushMedal(6000),'Gold');
});
