import test from 'node:test';
import assert from 'node:assert/strict';
import { PlatformManager, bounded, type HostControls } from './PlatformManager';

test('loading completes once before gameplay, including deferred readiness', async () => {
  const p = new PlatformManager();
  const events: unknown[] = [];
  let done!: () => void;
  await p.connect(async () => ({
    loading(pct) { events.push(pct); },
    ready: () => new Promise<void>(resolve => { done = resolve; }),
    gameplay(active) { events.push(active); },
  }));
  p.loading(25);
  p.loading(100);
  p.loading(100);
  p.playing(true);
  assert.deepEqual(events, [25, 100]);
  done();
  await new Promise(resolve => setTimeout(resolve, 0));
  p.playing(true);
  p.playing(false);
  assert.deepEqual(events, [25, 100, true, false]);
});

test('host mute, pause and failed break compose without duplicates or rewards', async () => {
  const p = new PlatformManager();
  let host!: HostControls;
  const events: boolean[] = [];
  let attempts = 0;
  await p.connect(async controls => {
    host = controls;
    return {
      gameplay(active) { events.push(active); },
      breaks: { restart: async () => {
        attempts++;
        assert.ok(p.blocked && p.muted);
        host.pause(true);
        throw Error('no fill');
      } },
    };
  });
  p.loading(100);
  p.playing(true);
  host.mute(true);
  const pending = p.transition('restart', () => p.playing(true));
  await p.transition('restart', () => assert.fail('duplicate'));
  await pending;
  assert.equal(attempts, 1);
  assert.ok(p.blocked);
  host.pause(false);
  assert.ok(!p.blocked && p.muted);
  host.mute(false);
  assert.equal(p.muted, false);
  assert.deepEqual(events, [true, false, true]);
});

test('SDK rejection or timeout leaves local play available', async () => {
  const p = new PlatformManager();
  await p.connect(async host => { host.pause(true); throw Error('offline'); });
  assert.ok(!p.blocked);
  let resumed = false;
  await p.transition('first', () => { resumed = true; });
  assert.ok(resumed);
  await assert.rejects(bounded(new Promise(() => {}), 5));
});

test('a menu placement can release before an ad break or host suspension', async () => {
  const p = new PlatformManager();
  let host!: HostControls;
  const events: string[] = [];
  await p.connect(async h => {
    host = h;
    return {breaks: {summary: async () => { events.push('break'); }}};
  });
  const unsubscribe = p.onSuspend(() => events.push('release'));
  host.pause(true);
  host.pause(false);
  await p.transition('summary', () => events.push('continue'));
  unsubscribe();
  host.pause(true);
  assert.deepEqual(events, ['release','release','break','continue']);
});
