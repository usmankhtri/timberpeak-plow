import { trainingBag } from './hauls';
import { EAST_MAIN_X, NORTH_CROSS_Z, SOUTH_MAIN_Z, WEST_AVE_X } from './townLayout';

export type Lesson = 'drive' | 'collect' | 'sell' | 'workshop' | 'steer' | 'done' | null;
export type Trip = 'normal' | 'lesson' | 'lantern';

export function coach(step: Lesson, displacement: number, load: number): Lesson {
  if (step === 'drive' && displacement > 1.2) return 'collect';
  if (step === 'collect' && load >= trainingBag) return 'sell';
  if (step === 'sell' && load < trainingBag) return 'collect';
  return step;
}

export const circuit = [
  { x: 15, z: SOUTH_MAIN_Z, name: 'South Main' },
  { x: EAST_MAIN_X, z: 6, name: 'East Avenue' },
  { x: EAST_MAIN_X, z: NORTH_CROSS_Z, name: 'Mill Turn' },
  { x: 0, z: NORTH_CROSS_Z, name: 'Town Square' },
  { x: WEST_AVE_X, z: NORTH_CROSS_Z, name: 'Resort Bend' },
  { x: WEST_AVE_X, z: SOUTH_MAIN_Z, name: 'Lake Road' },
  { x: 0, z: SOUTH_MAIN_Z, name: 'Home Stretch' },
];
export const radius = 5.5;

export function newRun() {
  return { lit: 0, seconds: 0, record: false, practice: false, splits: [] as number[], previousBest: 0 };
}
export type Run = ReturnType<typeof newRun>;

export function advance(run: Run, x: number, z: number, best: number) {
  const target = circuit[run.lit];
  if (!target) return false;
  if (Math.hypot(target.x - x, target.z - z) > radius) return false;
  run.lit++;
  run.previousBest = best;
  run.splits.push(run.seconds);
  if (run.lit === circuit.length) run.record = !run.practice && (!best || run.seconds < best);
  return true;
}

export function clock(seconds: number) {
  const tenths = Math.floor(seconds * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}
