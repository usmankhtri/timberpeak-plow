import {
  EAST_MAIN_X,
  HIGHWAY_LOOP_R,
  INNER_LOOP_R,
  NORTH_CROSS_Z,
  WEST_AVE_X,
  mulberry32,
} from './townLayout';

export interface TownOrderStop {
  id: string;
  name: string;
  district: string;
  x: number;
  z: number;
  radius: number;
  baseTip: number;
  needsSnow: boolean;
}

export const ORDER_STOPS: ReadonlyArray<TownOrderStop> = [
  { id: 'bakery', name: 'Bakery Front', district: 'Village Square', x: WEST_AVE_X, z: NORTH_CROSS_Z, radius: 5.5, baseTip: 8, needsSnow: true },
  { id: 'lodge', name: 'Grand Lodge', district: 'Village Square', x: 0.0, z: NORTH_CROSS_Z, radius: 5.5, baseTip: 10, needsSnow: true },
  { id: 'store', name: 'General Store', district: 'Village Square', x: EAST_MAIN_X, z: NORTH_CROSS_Z, radius: 5.5, baseTip: 9, needsSnow: false },
  { id: 'resort', name: 'Ski Resort Lot', district: 'Pine Ridge Resort', x: -37.0, z: -28.0, radius: 7.0, baseTip: 14, needsSnow: true },
  { id: 'sawmill', name: 'Sawmill Yard', district: 'Mountain Sawmill', x: 37.0, z: -28.0, radius: 7.0, baseTip: 16, needsSnow: false },
  { id: 'observatory', name: 'Observatory Rd', district: 'Summit Observatory', x: 0.0, z: -HIGHWAY_LOOP_R, radius: 7.0, baseTip: 20, needsSnow: true },
  { id: 'lake_dock', name: 'South Lake Loop', district: 'Alpine Highway Loop', x: 0.0, z: INNER_LOOP_R, radius: 6.5, baseTip: 12, needsSnow: false },
];

export interface ActiveOrderState {
  stop: TownOrderStop;
  tipReward: number;
  completedCount: number;
  streak: number;
  timer: number;
}

export function computeOrderTip(
  baseTip: number,
  stormLevel: number,
  streak: number,
  globalCashMult: number,
): number {
  const streakMult = 1 + Math.min(0.55, streak * 0.09);
  const stormBonus = 1 + Math.max(0, stormLevel - 1) * 0.12;
  return Math.max(8, Math.round(baseTip * streakMult * stormBonus * globalCashMult));
}

export function pickNextOrderStop(
  currentId: string | null,
  randVal = Math.random(),
): TownOrderStop {
  const candidates = currentId
    ? ORDER_STOPS.filter((s) => s.id !== currentId)
    : ORDER_STOPS;
  const idx = Math.floor(Math.max(0, Math.min(0.9999, randVal)) * candidates.length);
  return candidates[idx] || ORDER_STOPS[0];
}

export function createInitialOrder(
  stormLevel = 1,
  globalCashMult = 1,
  seed = 42,
): ActiveOrderState {
  const rng = mulberry32(seed);
  const stop = pickNextOrderStop(null, rng());
  return {
    stop,
    tipReward: computeOrderTip(stop.baseTip, stormLevel, 0, globalCashMult),
    completedCount: 0,
    streak: 0,
    timer: 55,
  };
}

export function isInsideOrderStop(x: number, z: number, stop: TownOrderStop): boolean {
  const dx = x - stop.x;
  const dz = z - stop.z;
  return dx * dx + dz * dz <= stop.radius * stop.radius;
}

export function formatDistanceMeters(x1: number, z1: number, x2: number, z2: number): number {
  return Math.round(Math.hypot(x2 - x1, z2 - z1));
}
