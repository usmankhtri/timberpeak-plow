import type { Lesson } from './firstDrive';

const rewards = [20,40,80] as const;
export const trainingBag = 5;

export function inTraining(step: Lesson) {
  return step === 'drive' || step === 'collect' || step === 'sell';
}

export function bagCapacity(step: Lesson, normal: number) {
  return inTraining(step) ? trainingBag : normal;
}

// The first load funds the beginner blade. A tutorial replay cannot farm
// express bonuses with the small introductory bag.
export function deliveryReward(completed: number, training: boolean) {
  if (!completed) return 145;
  if (training) return 0;
  return rewards[completed % rewards.length];
}

export function fullQuote(load: number, capacity: number, base: number, pending: number, bonus: number) {
  return load >= capacity ? base + Math.round(pending) + bonus : 0;
}
