import test from 'node:test';
import assert from 'node:assert/strict';
import { standaloneBanner } from './standaloneBanner';

test('the standalone slot needs a unit and permission, handles delayed load and releases on exit', () => {
  const queued: Array<() => void> = [];
  const events: unknown[] = [];
  const el = { addService() { return el; } };
  const host = {
    timberpeakAdsAllowed: false,
    googletag: {
      cmd: queued,
      defineSlot(...args:unknown[]) { events.push(args); return el; },
      pubads() {}, enableServices() {},
      display(id:string) { events.push(id); },
      destroySlots(slots:unknown[]) { assert.deepEqual(slots,[el]); events.push('destroy'); }
    },
  };
  const doc = { querySelector: () => true, getElementById: () => true };
  Object.assign(globalThis, {window:host,document:doc});
  try {
    const request = () => standaloneBanner('summary','/123/test');
    assert.equal(request(),undefined);
    host.timberpeakAdsAllowed = true;
    assert.equal(standaloneBanner('summary',''),undefined);
    assert.equal(queued.length,0);
    request()?.();
    queued.shift()!();
    const revoke = request();
    host.timberpeakAdsAllowed = false;
    queued.shift()!();
    revoke?.();
    assert.deepEqual(events,[]);
    host.timberpeakAdsAllowed = true;
    const release = request();
    queued.shift()!();
    release?.();
    assert.deepEqual(events,[['/123/test',[300,250],'summary'],'summary','destroy']);
  } finally {
    Reflect.deleteProperty(globalThis,'window');
    Reflect.deleteProperty(globalThis,'document');
  }
});
