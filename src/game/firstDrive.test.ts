import test from 'node:test';
import assert from 'node:assert/strict';
import { coach } from './firstDrive';
import { parseSave } from './rules';

test('a lesson needs movement and collected snow before asking for a sale', () => {
  assert.equal(coach('drive',0,0),'drive');
  assert.equal(coach('drive',3,1),'collect');
  assert.equal(coach('collect',12,0),'collect');
  assert.equal(coach('collect',10,3),'collect');
  assert.equal(coach('collect',18,4.99),'collect');
  assert.equal(coach('collect',19,5),'sell');
  assert.equal(coach('sell',12,0),'collect');
  assert.equal(coach('done',12,3),'done');
  assert.equal(coach(null,12,3),null);
});

test('old saves remain playable and fractional records round-trip', () => {
  const load = (fields: object) => parseSave(JSON.stringify({cash:10,...fields}));
  assert.equal(load({}).guideDone,false);
  assert.equal(load({guideDone:true}).guideDone,true);
  assert.equal(load({lanternBest:21.875}).lanternBest,21.875);
  assert.equal(load({lanternBest:-8}).lanternBest,0);
  assert.equal(load({lanternBest:'12'}).lanternBest,0);
});
