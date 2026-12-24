import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_PLAYABLE_RADIUS } from './types';
import { computePlowStats, createDefaultUpgrades, createInitialTruck, stepTruckPhysics, evaluateShiftEnd } from './rules';
import { CONTRACTS } from './contracts';
import { SnowField } from './snowField';
import { SPAWN_POINT } from './townLayout';

test('timed contracts use the displayed target and duration', () => {
  for (const c of CONTRACTS.filter(c => c.durationSec)) {
    const check = (pct: number, time = 12) =>
      evaluateShiftEnd(pct / 100, time, c.durationSec, 1, 0, 0, 1, 0, 0, 1, 0, 0, c.clearTargetPct / 100);
    assert.equal(check(c.clearTargetPct - 1), null);
    assert.equal(check(c.clearTargetPct)?.victory, true);
    assert.equal(check(c.clearTargetPct)?.elapsedTime, c.durationSec - 12);
    assert.equal(check(0, 0)?.victory, false);
  }
});

test('blade removes road snow and storm burial restores it', () => {
  const field = new SnowField(1);
  field.reset(1);
  const { x, z } = SPAWN_POINT;
  const before = field.sampleSnowDepthAt(x, z);
  const result = { cellsCleared: 0, snowVolume: 0, goldenHit: null };
  for (let i = 0; i < 60; ++i) field.clearUnderBlade(x, z, 0, 3, x, z, 0, result);
  field.flushTexture();
  assert.ok(before > field.sampleSnowDepthAt(x, z));
  assert.ok(field.getClearRatio() > 0);
  field.buryStormZone(x, z, 12);
  field.flushTexture();
  assert.equal(field.sampleSnowDepthAt(x, z), 1);
  field.dispose();
});

test('braking slows forward motion and a boundary collision rebounds', () => {
  const stats = computePlowStats(createDefaultUpgrades());
  const truck = createInitialTruck(stats);
  const input = { forward: false, backward: true, left: false, right: false, boost: false, drift: false };
  truck.heading = Math.PI / 2;
  truck.vx = 10;
  stepTruckPhysics(truck, input, stats, 1 / 60, 0);
  assert.ok(truck.isBraking && truck.vx < 10);
  truck.x = WORLD_PLAYABLE_RADIUS - 4.41;
  truck.z = 0;
  input.backward = false;
  const impact = stepTruckPhysics(truck, input, stats, 1 / 60, 0);
  assert.ok(impact.bonked && truck.vx < 0 && truck.x < WORLD_PLAYABLE_RADIUS - 4.4);
});
