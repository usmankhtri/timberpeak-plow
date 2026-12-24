// Optional, chill Dynamic Storm Surge events for Endless Snow sandbox play.
// Pure logic module — zero Three.js dependencies, zero fail-state stress.

export interface StormZoneDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  baseReward: number;
}

export const STORM_ZONES: ReadonlyArray<StormZoneDef> = [
  { id: 'resort_pass', name: 'Resort Pass', x: -34, z: -26, radius: 13, baseReward: 42 },
  { id: 'sawmill_bend', name: 'Sawmill Bend', x: 34, z: -26, radius: 13, baseReward: 40 },
  { id: 'north_highway', name: 'North Ridge Hwy', x: 0, z: -56, radius: 14, baseReward: 48 },
  { id: 'west_avenue', name: 'West Pines Ave', x: -56, z: 0, radius: 13, baseReward: 44 },
  { id: 'east_main', name: 'East Valley Main', x: 56, z: 0, radius: 13, baseReward: 44 },
  { id: 'south_loop', name: 'South Crossing', x: 0, z: 56, radius: 14, baseReward: 46 },
  { id: 'plaza_circle', name: 'Village Plaza', x: 0, z: 16, radius: 11, baseReward: 34 },
];

export interface StormEventState {
  active: boolean;
  zone: StormZoneDef | null;
  lastZoneId: string | null;
  cooldownTimer: number;
  activeTimer: number;
  maxActiveTime: number;
  progressPct: number;
  rewardCash: number;
  completedCount: number;
}

export function createStormEventState(initialDelay = 16): StormEventState {
  return {
    active: false,
    zone: null,
    lastZoneId: null,
    cooldownTimer: initialDelay,
    activeTimer: 0,
    maxActiveTime: 95,
    progressPct: 0,
    rewardCash: 0,
    completedCount: 0,
  };
}

export function pickStormZone(lastId: string | null, rng = Math.random()): StormZoneDef {
  const pool = STORM_ZONES.filter((z) => z.id !== lastId);
  const idx = Math.min(pool.length - 1, Math.floor(rng * pool.length));
  return pool[idx] ?? STORM_ZONES[0];
}

export interface StormStepResult {
  started: StormZoneDef | null;
  expired: boolean;
  completedReward: number;
  completedName: string;
}

export function stepStormEvent(
  state: StormEventState,
  dt: number,
  stormLevel: number,
  cashMult: number,
  enabled: boolean,
  zoneClearedPct: number,
  rng = Math.random(),
): StormStepResult {
  const out: StormStepResult = {
    started: null,
    expired: false,
    completedReward: 0,
    completedName: '',
  };
  if (!enabled) return out;

  if (!state.active) {
    state.cooldownTimer -= dt;
    if (state.cooldownTimer <= 0) {
      const zone = pickStormZone(state.lastZoneId, rng);
      state.active = true;
      state.zone = zone;
      state.lastZoneId = zone.id;
      state.activeTimer = state.maxActiveTime;
      state.progressPct = 0;
      const lvlScale = 1 + (Math.max(1, stormLevel) - 1) * 0.25;
      state.rewardCash = Math.max(20, Math.round(zone.baseReward * lvlScale * cashMult));
      out.started = zone;
    }
    return out;
  }

  state.progressPct = Math.max(0, Math.min(100, Math.round(zoneClearedPct)));
  state.activeTimer -= dt;

  if (zoneClearedPct >= 72) {
    out.completedReward = state.rewardCash;
    out.completedName = state.zone?.name ?? 'Storm Zone';
    state.completedCount += 1;
    state.active = false;
    state.zone = null;
    state.progressPct = 0;
    state.cooldownTimer = 30 + rng * 16;
    return out;
  }

  // Chill endless design: if player ignores it, it calmly moves on with zero penalty.
  if (state.activeTimer <= 0) {
    out.expired = true;
    state.active = false;
    state.zone = null;
    state.progressPct = 0;
    state.cooldownTimer = 28 + rng * 14;
  }
  return out;
}
