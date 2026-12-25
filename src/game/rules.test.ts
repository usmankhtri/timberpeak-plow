import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addXp,
  applyUpgradePurchase,
  applyUpgradePurchaseMax,
  canPerformRebirth,
  canPurchaseUpgrade,
  computePlowStats,
  createDefaultSave,
  createDefaultUpgrades,
  createInitialCombo,
  createInitialMarket,
  createInitialTruck,
  cycleBladeHeight,
  cycleBladeMode,
  cycleCameraMode,
  evaluateShiftEnd,
  getBladeHeightOffset,
  getRebirthCost,
  getRebirthMultiplier,
  getUpgradeCost,
  performRebirthReset,
  sellSnowLoad,
  stepComboState,
  stepTruckPhysics,
  trimComboOnBonk,
  UPGRADE_DEFS,
} from './rules';
import {
  createStormEventState,
  STORM_ZONES,
  stepStormEvent,
} from './stormEvents';
import {
  BUILDINGS,
  CIRCLE_COLLIDERS,
  EAST_MAIN_X,
  GOLDEN_DRIFT_SPOTS,
  HIGHWAY_LOOP_R,
  INNER_LOOP_R,
  NORTH_CROSS_Z,
  RECT_COLLIDERS,
  REBIRTH_ZONE,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  SOUTH_MAIN_Z,
  SPAWN_POINT,
  UPGRADE_ZONE,
  WEST_AVE_X,
  getDistrictName,
  isRoadAt,
} from './townLayout';
import {
  clampRadioVolume,
  cycleRadioStation,
  getNextTrackIndex,
  getRadioStation,
  getRadioTrackTitle,
  midiToFreq,
  RADIO_STATIONS,
} from './radio';
import { validateUsernameFormat, nameError } from '../firebase/username';
import {
  createInitialWeather,
  pickNextWeather,
  setWeatherImmediate,
  stepWeather,
  WEATHER_PROFILES,
} from './weather';
import { canUnlockRig, FLEET_RIGS, getRigDef } from './fleet';
import {
  computeDriverBadges,
  computeOfflineEarnings,
  getLeaderboardTierBadge,
  getWeeklySeasonInfo,
} from './missions';
import { CONTRACTS, isContractUnlocked } from './contracts';
import {
  computeOrderTip,
  createInitialOrder,
  formatDistanceMeters,
  isInsideOrderStop,
  ORDER_STOPS,
  pickNextOrderStop,
} from './orders';
import {
  detectInitialInputDevice,
  getFooterControlsHint,
  getResponsiveCameraParams,
  getZonePromptLabel,
} from './device';

test('new players strictly start at $0 cash with 0 rebirths and 18 upgrades', () => {
  const fresh = createDefaultSave();
  assert.equal(fresh.cash, 0);
  assert.equal(fresh.lifetimeCash, 0);
  assert.equal(fresh.totalSnowCleared, 0);
  assert.equal(fresh.rebirths, 0);
  assert.equal(fresh.siloStored, 0);
  assert.equal(UPGRADE_DEFS.length, 18);
  assert.equal(UPGRADE_DEFS.filter((d) => d.tab === 'truck').length, 6);
  assert.equal(UPGRADE_DEFS.filter((d) => d.tab === 'depot').length, 3);
  assert.equal(UPGRADE_DEFS.filter((d) => d.tab === 'towers').length, 4);
  assert.equal(UPGRADE_DEFS.filter((d) => d.tab === 'prestige').length, 5);
});

test('spawn point and all depot pads sit on drivable roads clear of colliders', () => {
  assert.equal(isRoadAt(SPAWN_POINT.x, SPAWN_POINT.z), true);
  assert.equal(isRoadAt(SELL_ZONE.x, SELL_ZONE.z), true);
  assert.equal(isRoadAt(SILO_ZONE.x, SILO_ZONE.z), true);
  assert.equal(isRoadAt(UPGRADE_ZONE.x, UPGRADE_ZONE.z), true);
  assert.equal(isRoadAt(SHOP_ZONE.x, SHOP_ZONE.z), true);
  assert.equal(isRoadAt(REBIRTH_ZONE.x, REBIRTH_ZONE.z), true);

  // Distinct station pads do not overlap each other
  assert.ok(Math.hypot(UPGRADE_ZONE.x - SELL_ZONE.x, UPGRADE_ZONE.z - SELL_ZONE.z) > 8);
  assert.ok(Math.hypot(REBIRTH_ZONE.x - SELL_ZONE.x, REBIRTH_ZONE.z - SELL_ZONE.z) > 20);
  const maxRes = applyUpgradePurchaseMax('blade', 1000, createDefaultUpgrades());
  assert.equal(maxRes.ok, true);
  assert.ok(maxRes.levelsBought >= 2);
  assert.equal(maxRes.upgrades.blade, maxRes.levelsBought);
  assert.equal(maxRes.cash, 1000 - maxRes.totalCost);

  // Outer highway loop, inner loop & resort/sawmill parking yards are drivable
  assert.equal(isRoadAt(0, HIGHWAY_LOOP_R), true);
  assert.equal(isRoadAt(0, INNER_LOOP_R), true);
  assert.equal(isRoadAt(-37, -28), true);
  assert.equal(isRoadAt(37, -28), true);

  // Measure continuous drivable width to prove big plow trucks fit comfortably everywhere
  const measureWidth = (cx: number, cz: number, dx: number, dz: number): number => {
    let neg = 0;
    let pos = 0;
    while (neg < 12 && isRoadAt(cx - dx * (neg + 0.2), cz - dz * (neg + 0.2))) neg += 0.2;
    while (pos < 12 && isRoadAt(cx + dx * (pos + 0.2), cz + dz * (pos + 0.2))) pos += 0.2;
    return neg + pos;
  };
  assert.ok(measureWidth(0, HIGHWAY_LOOP_R, 0, 1) >= 12.0, 'outer highway should be >= 12m wide');
  assert.ok(measureWidth(HIGHWAY_LOOP_R, 0, 1, 0) >= 12.0, 'east highway should be >= 12m wide');
  assert.ok(measureWidth(0, INNER_LOOP_R, 0, 1) >= 9.0, 'inner loop should be >= 9m wide');
  assert.ok(measureWidth(0, SOUTH_MAIN_Z, 0, 1) >= 9.0, 'south main should be >= 9m wide');
  assert.ok(measureWidth(0, NORTH_CROSS_Z, 0, 1) >= 9.0, 'north cross should be >= 9m wide');
  assert.ok(measureWidth(EAST_MAIN_X, 0, 1, 0) >= 9.0, 'east main should be >= 9m wide');
  assert.ok(measureWidth(WEST_AVE_X, -2, 1, 0) >= 9.0, 'west ave should be >= 9m wide');

  // Verify every order stop and golden drift sits cleanly on a drivable road
  for (const s of ORDER_STOPS) {
    assert.equal(isRoadAt(s.x, s.z), true, `order stop ${s.id} must be on a drivable road`);
  }
  for (const g of GOLDEN_DRIFT_SPOTS) {
    assert.equal(isRoadAt(g.x, g.z), true, `golden drift (${g.x},${g.z}) must be on a drivable road`);
  }

  // Verify no building center or non-gazebo circular obstacle intrudes onto a road
  for (const b of BUILDINGS) {
    assert.equal(isRoadAt(b.x, b.z), false, `building ${b.id} must not sit on road`);
  }
  for (const c of CIRCLE_COLLIDERS) {
    if (c.kind === 'gazebo') continue;
    assert.equal(isRoadAt(c.x, c.z), false, `collider ${c.id} must sit off the drivable road`);
  }

  for (const c of CIRCLE_COLLIDERS) {
    assert.ok(Math.hypot(SPAWN_POINT.x - c.x, SPAWN_POINT.z - c.z) > c.radius + 1.5);
  }
  for (const r of RECT_COLLIDERS) {
    const dx = Math.max(0, Math.abs(SPAWN_POINT.x - r.x) - r.halfW);
    const dz = Math.max(0, Math.abs(SPAWN_POINT.z - r.z) - r.halfD);
    assert.ok(Math.hypot(dx, dz) > 1.5);
  }
});

test('district names reflect all regions of the expanded 192m valley', () => {
  assert.equal(getDistrictName(0, 0), 'Village Square');
  assert.equal(getDistrictName(SELL_ZONE.x, SELL_ZONE.z), 'Timberpeak Depot');
  assert.equal(getDistrictName(-37, -28), 'Pine Ridge Resort');
  assert.equal(getDistrictName(37, -28), 'Mountain Sawmill');
  assert.equal(getDistrictName(0, HIGHWAY_LOOP_R), 'Alpine Highway Loop');
  assert.equal(getDistrictName(0, -HIGHWAY_LOOP_R), 'Summit Observatory');
});

test('physics supports boost acceleration, drifting, load weight, and anti-stuck recovery', () => {
  const stats = computePlowStats(createDefaultUpgrades());
  const emptyTruck = createInitialTruck(stats);
  const fullTruck = createInitialTruck(stats);
  fullTruck.snowLoad = stats.hopperCapacity;

  for (let i = 0; i < 45; i++) {
    stepTruckPhysics(
      emptyTruck,
      { forward: true, backward: false, left: false, right: false, drift: false, boost: true },
      stats,
      1 / 60,
      0.3,
    );
    stepTruckPhysics(
      fullTruck,
      { forward: true, backward: false, left: false, right: false, drift: false, boost: false },
      stats,
      1 / 60,
      0.3,
    );
  }

  assert.ok(emptyTruck.speed > fullTruck.speed, 'boosted empty truck should outrun loaded unboosted truck');
  assert.ok(emptyTruck.boostMeter < 70, 'boost should consume boost meter');

  let sawDrift = false;
  for (let i = 0; i < 32; i++) {
    stepTruckPhysics(
      emptyTruck,
      { forward: true, backward: false, left: true, right: false, drift: true, boost: false },
      stats,
      1 / 60,
      0.2,
    );
    if (emptyTruck.isDrifting) sawDrift = true;
  }
  assert.equal(sawDrift, true);

  // Test automatic anti-stuck nudge when wedged against outer embankment
  const stuckTruck = createInitialTruck(stats);
  stuckTruck.x = 92.0;
  stuckTruck.z = 0;
  stuckTruck.heading = Math.PI / 2; // facing straight into +X boundary
  let unstuck = false;
  for (let i = 0; i < 110; i++) {
    const res = stepTruckPhysics(
      stuckTruck,
      { forward: true, backward: false, left: false, right: false, drift: false, boost: false },
      stats,
      1 / 60,
      0,
      1.0,
      false,
      true,
    );
    if (res.unstuckTriggered) unstuck = true;
  }
  assert.equal(unstuck, true, 'truck wedged against boundary with throttle should auto-unstuck');
});

test('snow selling, onboard auto-melter, XP leveling, blade & camera cycling work accurately', () => {
  const baseStats = computePlowStats(createDefaultUpgrades(), 0);
  assert.equal(baseStats.melterRatePerSec, 0, 'new players must NOT have a free auto-melter');
  assert.equal(baseStats.autoCashPerUnit, 0, 'new players must haul snow manually to earn cash');
  const upMelter = { ...createDefaultUpgrades(), melter: 3, taxbreak: 2 };
  const melterStats = computePlowStats(upMelter, 1);
  assert.ok(melterStats.melterRatePerSec > 0);
  assert.ok(melterStats.autoCashPerUnit > 0);
  assert.ok(melterStats.globalCashMult > baseStats.globalCashMult);

  const baseSale = sellSnowLoad(50, 2.0, 1.0, 1, 1);
  const boostedSale = sellSnowLoad(50, 2.0, 1.24, 3, melterStats.globalCashMult);
  assert.equal(baseSale, 100);
  assert.ok(boostedSale > baseSale);

  const lvlRes = addXp(1, 100, 150);
  assert.equal(lvlRes.leveledUp, true);
  assert.equal(lvlRes.level, 2);

  assert.equal(cycleBladeMode('left'), 'center');
  assert.equal(cycleBladeMode('center'), 'right');
  assert.equal(cycleBladeMode('right'), 'left');
  assert.equal(cycleBladeHeight('down'), 'skim');
  assert.equal(cycleBladeHeight('skim'), 'up');
  assert.equal(cycleBladeHeight('up'), 'down');
  assert.ok(getBladeHeightOffset('up').y > getBladeHeightOffset('skim').y);
  assert.ok(getBladeHeightOffset('skim').y > getBladeHeightOffset('down').y);

  assert.equal(cycleCameraMode('iso'), 'chase');
  assert.equal(cycleCameraMode('chase'), 'hood');
  assert.equal(cycleCameraMode('hood'), 'drone');
  assert.equal(cycleCameraMode('drone'), 'iso');
});

test('rebirth prestige math resets cash/upgrades and grants permanent multiplier', () => {
  const cost0 = getRebirthCost(0);
  const cost1 = getRebirthCost(1);
  assert.equal(cost0, 12000);
  assert.ok(cost1 > cost0);
  assert.equal(getRebirthMultiplier(0), 1);
  assert.equal(getRebirthMultiplier(1), 1.75);
  assert.equal(getRebirthMultiplier(2), 2.5);

  assert.equal(canPerformRebirth(cost0 - 1, 0), false);
  assert.equal(canPerformRebirth(cost0, 0), true);

  const save = createDefaultSave();
  save.cash = cost0 + 50;
  save.lifetimeCash = cost0 + 50;
  save.upgrades.blade = 4;
  save.stormLevel = 3;

  const res = performRebirthReset(save);
  assert.equal(res.ok, true);
  assert.equal(res.save.rebirths, 1);
  assert.equal(res.save.cash, 0);
  assert.equal(res.save.upgrades.blade, 0);
  assert.equal(res.save.stormLevel, 1);
  assert.equal(res.save.lifetimeCash, cost0 + 50, 'lifetimeCash should persist across rebirths');
});

test('drift combo climbs and upgrade shop covers hopper and prestige upgrades', () => {
  const combo = createInitialCombo();
  for (let i = 0; i < 35; i++) {
    stepComboState(combo, 4, true, 12, 2, 1.2, 0.12);
  }
  assert.ok(combo.multiplier >= 3);

  const up = createDefaultUpgrades();
  const cost = getUpgradeCost('hopper', 0);
  assert.equal(canPurchaseUpgrade('hopper', cost - 1, up), false);
  const res = applyUpgradePurchase('hopper', cost, up);
  assert.equal(res.ok, true);
  assert.ok(computePlowStats(res.upgrades).hopperCapacity > computePlowStats(up).hopperCapacity);

  const magCost = getUpgradeCost('magnet', 0);
  const magRes = applyUpgradePurchase('magnet', magCost, up);
  assert.equal(magRes.ok, true);
  assert.ok(computePlowStats(magRes.upgrades).magnetRadius > computePlowStats(up).magnetRadius);

  const win = evaluateShiftEnd(0.86, 40, 180, 2, 500, 120, 4, 200, 400, 2, 300, 1);
  assert.ok(win);
  assert.equal(win.victory, true);
  assert.equal(win.snowSold, 120);
  assert.equal(win.rebirths, 1);
});

test('username keys ignore spaces at the edges and case, and reject reserved IDs',()=>{
  assert.equal(validateUsernameFormat(' SnowFox ').lower,validateUsernameFormat('sNOwfOX').lower);
  assert.equal(validateUsernameFormat('__driver__').ok,false);
  assert.equal(validateUsernameFormat('1234567890123456').ok,true);
  assert.equal(validateUsernameFormat('12345678901234567').ok,false);
  assert.equal(validateUsernameFormat('foo/bar').ok,false);
  assert.match(nameError({code:'auth/network-request-failed'}),/connection/);
  assert.match(nameError({code:'auth/too-many-requests'}),/attempts/);
  assert.doesNotMatch(nameError(new Error('private')),/private/);
});

test('unique username validator enforces length and safe character rules', () => {
  assert.equal(validateUsernameFormat('ab').ok, false);
  assert.equal(validateUsernameFormat('this_username_is_way_too_long').ok, false);
  assert.equal(validateUsernameFormat('bad name!').ok, false);
  const ok = validateUsernameFormat('  Alpine_Plow99 ');
  assert.equal(ok.ok, true);
  assert.equal(ok.clean, 'Alpine_Plow99');
  assert.equal(ok.lower, 'alpine_plow99');
});

test('lofi radio station cycling, track rotation, volume clamp, and midi pitch math', () => {
  assert.equal(RADIO_STATIONS.length, 3);
  assert.equal(cycleRadioStation(0, 1), 1);
  assert.equal(cycleRadioStation(0, -1), 2);
  assert.equal(cycleRadioStation(2, 1), 0);

  const st0 = getRadioStation(0);
  assert.equal(st0.freq, '94.7');
  assert.equal(getNextTrackIndex(0, 0), 1);
  assert.equal(getNextTrackIndex(0, st0.tracks.length - 1), 0);
  assert.equal(getRadioTrackTitle(0, 0), 'Snow on Cedar Eaves');
  assert.equal(getRadioTrackTitle(1, 2), 'Bluebird Horizon');

  assert.equal(clampRadioVolume(-0.4), 0);
  assert.equal(clampRadioVolume(1.8), 1);
  assert.equal(clampRadioVolume(0.65), 0.65);
  assert.ok(Math.abs(midiToFreq(69) - 440) < 0.001);
});

test('dynamic weather transitions smoothly and heavy blizzards lower grip and visibility with bonus pay', () => {
  assert.ok(WEATHER_PROFILES.blizzard.gripMult < WEATHER_PROFILES.sunny.gripMult);
  assert.ok(WEATHER_PROFILES.blizzard.visibilityPct < WEATHER_PROFILES.sunny.visibilityPct);
  assert.ok(WEATHER_PROFILES.blizzard.fogMult > WEATHER_PROFILES.sunny.fogMult);
  assert.ok(WEATHER_PROFILES.blizzard.cashBonusMult > 1.0);
  for (const profile of Object.values(WEATHER_PROFILES)) {
    assert.ok(profile.snowFallRatio > 0.4, `${profile.kind} must keep visible snow falling`);
    assert.ok(profile.redustRate >= 1.5, `${profile.kind} must aggressively re-accumulate road snow`);
  }
  assert.ok(createInitialMarket().pricePerUnit >= 0.18 && createInitialMarket().pricePerUnit <= 0.26, 'starting snow rate must give steady realistic progress');
  const crashCombo = createInitialCombo();
  crashCombo.bankedPool = 50;
  crashCombo.multiplier = 3;
  assert.equal(trimComboOnBonk(crashCombo), 0, 'crashing must forfeit combo instead of paying cash');
  assert.equal(crashCombo.bankedPool, 0);

  const w = createInitialWeather();
  setWeatherImmediate(w, 'sunny');
  assert.equal(w.current, 'sunny');
  assert.equal(w.gripMult, WEATHER_PROFILES.sunny.gripMult);

  // Force transition to next weather
  w.timer = 0.05;
  const changed = stepWeather(w, 0.1, true, () => 0.1);
  assert.ok(changed !== null);
  assert.equal(changed, pickNextWeather('sunny', 0.1));

  // Verify weather physics: icy blizzard yields lower grip & higher drag than sunny interval
  const stats = computePlowStats(createDefaultUpgrades());
  const sunnyTruck = createInitialTruck(stats);
  const blizzardTruck = createInitialTruck(stats);
  for (let i = 0; i < 40; i++) {
    stepTruckPhysics(sunnyTruck, { forward: true, backward: false, left: false, right: false, drift: false, boost: false }, stats, 1 / 60, 0.8, 1.0, false, true, WEATHER_PROFILES.sunny.gripMult, WEATHER_PROFILES.sunny.dragMult);
    stepTruckPhysics(blizzardTruck, { forward: true, backward: false, left: false, right: false, drift: false, boost: false }, stats, 1 / 60, 0.8, 1.0, false, true, WEATHER_PROFILES.blizzard.gripMult, WEATHER_PROFILES.blizzard.dragMult);
  }
  assert.ok(sunnyTruck.speed > blizzardTruck.speed, 'sunny road drag should outperform heavy blizzard drag');
});

test('fleet rigs unlock correctly and scale truck stats', () => {
  const pickup = getRigDef('pickup');
  const titan = getRigDef('titan');
  const aurora = getRigDef('aurora');
  assert.equal(FLEET_RIGS.length, 8);
  assert.equal(canUnlockRig(titan, titan.cost - 1, 0, ['pickup'], 10), false);
  assert.equal(canUnlockRig(titan, titan.cost, 0, ['pickup'], 10), true);
  assert.equal(canUnlockRig(aurora, aurora.cost, 0, ['pickup'], 10), false);
  assert.equal(canUnlockRig(aurora, aurora.cost, 1, ['pickup'], 10), true);

  const baseStats = computePlowStats(createDefaultUpgrades(), 0, pickup.id);
  const titanStats = computePlowStats(createDefaultUpgrades(), 0, titan.id);
  assert.ok(titanStats.bladeHalfWidth > baseStats.bladeHalfWidth);
  assert.ok(titanStats.hopperCapacity > baseStats.hopperCapacity);
  assert.equal(baseStats.melterRatePerSec, 0);
  assert.equal(titanStats.melterRatePerSec, 0);

  const melterOn = { ...createDefaultUpgrades(), melter: 1 };
  const baseMelter = computePlowStats(melterOn, 0, pickup.id);
  const titanMelter = computePlowStats(melterOn, 0, titan.id);
  assert.ok(titanMelter.melterRatePerSec > baseMelter.melterRatePerSec);
});

test('weekly season info, driver badges, leaderboard tiers, and offline earnings cap properly', () => {
  const fixedDate = new Date('2026-12-22T12:00:00Z');
  const season = getWeeklySeasonInfo(fixedDate);
  assert.match(season.seasonId, /^\d{4}-W\d{2}$/);
  assert.match(season.label, /^Season \d+$/);
  assert.ok(season.timeLeftLabel.includes('left'));

  const badges = computeDriverBadges({
    lifetimeCash: 3000,
    rebirths: 1,
    level: 6,
    totalSnowCleared: 2600,
    bestScore: 700,
  });
  assert.equal(badges.length, 6);
  assert.equal(getLeaderboardTierBadge(3, 5000).label, 'Glacier King');
  assert.equal(getLeaderboardTierBadge(1, 500).label, 'Storm Ace');
  assert.equal(getLeaderboardTierBadge(0, 1200).label, 'Ridge Pro');
  assert.equal(getLeaderboardTierBadge(0, 50).label, 'Rookie');

  const save = createDefaultSave();
  save.lifetimeCash = 500;
  save.lastSeenAt = 1_000_000;
  assert.equal(computeOfflineEarnings(save, 1_000_000 + 30_000).earned, 0, 'ignore short <90s absences');
  const twoHours = computeOfflineEarnings(save, 1_000_000 + 2 * 3600 * 1000);
  const tenHours = computeOfflineEarnings(save, 1_000_000 + 10 * 3600 * 1000);
  assert.ok(twoHours.earned > 0);
  assert.equal(tenHours.minutesAway, 240, 'offline earnings must cap at 4 hours');
});

test('exponential pricing, 4 valley towers, contract unlocking, and hardcore mode physics', () => {
  // Exponential upgrade cost growth
  const blade1 = getUpgradeCost('blade', 1);
  const blade2 = getUpgradeCost('blade', 2);
  assert.ok(blade2 > blade1 * 1.5, 'upgrade costs must scale exponentially');

  // Valley towers meaningfully boost stats
  const base = computePlowStats(createDefaultUpgrades(), 0);
  const towered = computePlowStats({
    ...createDefaultUpgrades(),
    tower_thermal: 2,
    tower_salt: 2,
    tower_radar: 2,
    tower_silo: 2,
  }, 0);
  assert.ok(towered.snowValueMult > base.snowValueMult);
  assert.ok(towered.towerSaltPower > base.towerSaltPower);
  assert.ok(towered.towerGoldenBonusMult > base.towerGoldenBonusMult);
  assert.ok(towered.siloPassivePerMin > base.siloPassivePerMin);

  // Contracts unlocking
  assert.equal(CONTRACTS.length, 5);
  const village = CONTRACTS.find((c) => c.id === 'village_rush')!;
  const freeRoam = CONTRACTS.find((c) => c.id === 'free_roam')!;
  const summit = CONTRACTS.find((c) => c.id === 'summit_marathon')!;
  assert.equal(isContractUnlocked(village, 1, 0), true);
  assert.equal(isContractUnlocked(freeRoam, 1, 0), true);
  assert.equal(isContractUnlocked(summit, 1, 0), false);
  assert.equal(isContractUnlocked(summit, 5, 0), true);

  // Hardcore difficulty increases drag & reduces loaded speed compared to standard
  const stdTruck = createInitialTruck(base);
  const hcTruck = createInitialTruck(base);
  stdTruck.snowLoad = base.hopperCapacity;
  hcTruck.snowLoad = base.hopperCapacity;
  for (let i = 0; i < 45; i++) {
    stepTruckPhysics(stdTruck, { forward: true, backward: false, left: false, right: false, drift: false, boost: false }, base, 1 / 60, 0.9, 1.0, false, true, 1.0, 1.2, false);
    stepTruckPhysics(hcTruck, { forward: true, backward: false, left: false, right: false, drift: false, boost: false }, base, 1 / 60, 0.9, 1.0, false, true, 1.0, 1.2, true);
  }
  assert.ok(stdTruck.speed > hcTruck.speed, 'hardcore mode should impose tougher load/snow drag');
});

test('multi-drop town orders never repeat consecutively and scale tips with streak', () => {
  assert.ok(ORDER_STOPS.length >= 6);
  const first = createInitialOrder(1, 1, 77);
  const next = pickNextOrderStop(first.stop.id, 0.35);
  assert.notEqual(next.id, first.stop.id);
  assert.equal(isInsideOrderStop(first.stop.x, first.stop.z, first.stop), true);
  assert.equal(isInsideOrderStop(first.stop.x + 25, first.stop.z, first.stop), false);
  assert.ok(computeOrderTip(50, 2, 3, 1.5) > computeOrderTip(50, 1, 0, 1.0));
  assert.equal(formatDistanceMeters(0, 0, 3, 4), 5);
});

test('dynamic storm surge events start, reward clearing, and expire calmly without penalties', () => {
  assert.ok(STORM_ZONES.length >= 6);
  const st = createStormEventState(5);
  assert.equal(st.active, false);

  const started = stepStormEvent(st, 6, 2, 1.2, true, 0, 0.25);
  assert.ok(started.started !== null);
  assert.equal(st.active, true);
  assert.ok(st.rewardCash >= 20);

  const partial = stepStormEvent(st, 1, 2, 1.2, true, 40, 0.25);
  assert.equal(partial.completedReward, 0);
  assert.equal(st.progressPct, 40);

  const done = stepStormEvent(st, 1, 2, 1.2, true, 75, 0.25);
  assert.ok(done.completedReward > 0);
  assert.equal(st.active, false);
  assert.equal(st.completedCount, 1);

  stepStormEvent(st, 60, 1, 1.0, true, 0, 0.6);
  assert.equal(st.active, true);
  const expired = stepStormEvent(st, 120, 1, 1.0, true, 10, 0.6);
  assert.equal(expired.expired, true);
  assert.equal(st.active, false);
});

test('cross-device input detection gates keyboard hints and tunes camera for mobile, desktop, controller, and TV', () => {
  assert.equal(detectInitialInputDevice({ coarsePointerNoHover: false, hasConnectedGamepad: false }), 'keyboard');
  assert.equal(detectInitialInputDevice({ coarsePointerNoHover: true, hasConnectedGamepad: false }), 'touch');
  assert.equal(detectInitialInputDevice({ coarsePointerNoHover: true, hasConnectedGamepad: true }), 'gamepad');

  assert.equal(getFooterControlsHint('keyboard'), 'WASD Drive · Space Drift · E Interact · M Map');
  assert.equal(getFooterControlsHint('gamepad'), 'RT/LT Drive · LS Steer · X Drift · Start Pause');
  assert.equal(getFooterControlsHint('touch'), null);

  assert.equal(getZonePromptLabel('sell', 'keyboard', 24.4), '[E] Sell 24 m³');
  assert.equal(getZonePromptLabel('sell', 'gamepad', 24.4), '[A] Sell 24 m³');
  assert.equal(getZonePromptLabel('sell', 'touch', 24.4), 'Sell 24 m³');
  assert.equal(getZonePromptLabel('upgrade', 'touch', 0, true), 'UPGRADES');

  const portraitChase = getResponsiveCameraParams('chase', 390 / 844, 1.0);
  const desktopChase = getResponsiveCameraParams('chase', 1440 / 900, 1.0);
  const ultrawideChase = getResponsiveCameraParams('chase', 2560 / 1080, 1.0);
  assert.ok(portraitChase.baseFov > desktopChase.baseFov);
  assert.ok(portraitChase.distScale > desktopChase.distScale);
  assert.ok(ultrawideChase.baseFov < desktopChase.baseFov);
});

