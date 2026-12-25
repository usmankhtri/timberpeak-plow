import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, circuit, clock, coach, newRun } from './firstDrive';
import { parseSave } from './rules';
import { isRoadAt } from './townLayout';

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

test('lanterns must be visited in order on the actual road network', () => {
  const run = newRun();
  assert.equal(advance(run,0,22,0),false);
  for (const [i, stop] of circuit.entries()) {
    assert.ok(isRoadAt(stop.x,stop.z),stop.name);
    run.seconds += 4.25;
    assert.equal(advance(run,stop.x,stop.z,0),true);
    assert.equal(run.lit,i+1);
    assert.equal(advance(run,stop.x,stop.z,0),false);
  }
  assert.equal(run.record,true);
  assert.equal(clock(run.seconds),'0:29.7');
  assert.equal(clock(65.42),'1:05.4');
});

test('practice and slower runs never replace the best time', () => {
  for (const [practice, best] of [[true,0],[false,15],[false,20]] as const) {
    const run = {...newRun(), practice, seconds:20};
    for (const stop of circuit) advance(run,stop.x,stop.z,best);
    assert.equal(run.record,false);
  }
});

test('old saves remain playable and fractional records round-trip', () => {
  const load = (fields: object) => parseSave(JSON.stringify({cash:10,...fields}));
  assert.equal(load({}).guideDone,false);
  assert.equal(load({guideDone:true}).guideDone,true);
  assert.equal(load({lanternBest:21.875}).lanternBest,21.875);
  assert.equal(load({lanternBest:-8}).lanternBest,0);
  assert.equal(load({lanternBest:'12'}).lanternBest,0);
});
