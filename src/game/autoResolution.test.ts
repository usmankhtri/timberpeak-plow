import test from 'node:test';
import assert from 'node:assert/strict';
import { AutoResolution } from './autoResolution';

test('Auto ignores long stalls, reduces high DPR under sustained load and recovers slowly', () => {
  const auto = new AutoResolution();
  auto.reset(1.5);
  let ratio = 1.5;
  const simulate = (frames: number, dt: number) => {
    for (let i = 0; i < frames; i++) ratio = auto.sample(dt, ratio) ?? ratio;
  };
  simulate(80, 1);
  simulate(120, 1 / 60);
  assert.equal(ratio, 1.5);
  auto.clearSample();
  simulate(125, 1 / 20);
  assert.equal(ratio, 1.25);
  simulate(250, 1 / 20);
  assert.equal(ratio, 1);
  auto.clearSample();
  simulate(800, 1 / 60);
  assert.equal(ratio, 1);
  simulate(2000, 1 / 60);
  assert.equal(ratio, 1.5);
});
