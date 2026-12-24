import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSave, loadSaveData, parseSave, persistSaveData, restoreBackup } from './rules';
import { saveUnavailable, useSaveStore } from './storage';

test('partial legacy save keeps fractional progress and reconstructs trusted quests', () => {
  const save = createDefaultSave();
  const result = parseSave(JSON.stringify({
    cash: 15.75, siloStored: 1.25, upgrades: { blade: 99 }, activeRig: 'unknown',
    quests: [null, { ...save.quests[0], progress: 2.5, rewardXp: 999999 }], questDay: save.questDay,
  }));
  assert.equal(result.cash, 15.75);
  assert.equal(result.siloStored, 1.25);
  assert.equal(result.upgrades.blade, 5);
  assert.equal(result.activeRig, 'pickup');
  assert.deepEqual(result.quests[0], { ...save.quests[0], progress: 2.5 });
});

test('blocked reads and quota failures do not crash or overwrite progress', () => {
  let writes = 0;
  useSaveStore({ getItem() { throw Error(); }, setItem() { writes++; } });
  assert.equal(persistSaveData(loadSaveData()), false);
  assert.equal(writes, 0);
  useSaveStore({ getItem: () => null, setItem() { throw Error(); } });
  assert.equal(persistSaveData(loadSaveData()), false);
  assert.ok(saveUnavailable());
});

test('corrupt and future data survive autosave, invalid import and unload after restore', () => {
  for (const raw of ['{', 'null', '{}', '{"cash":"bad"}', '{"cash":55,"saveVersion":999}']) {
    let stored = raw;
    useSaveStore({ getItem: () => stored, setItem: (_, value) => { stored = value; } });
    const fresh = loadSaveData();
    assert.equal(persistSaveData(fresh), false);
    assert.throws(() => restoreBackup(raw));
    assert.equal(stored, raw);
    assert.ok(restoreBackup(JSON.stringify({ ...fresh, cash: 57 })));
    persistSaveData(fresh);
    assert.equal(JSON.parse(stored).cash, 57);
  }
});
