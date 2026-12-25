import { trainingBag } from './hauls';

export type Lesson = 'drive' | 'collect' | 'sell' | 'workshop' | 'steer' | 'done' | null;
export type Trip = 'normal' | 'lesson' | 'rush';

export function coach(step: Lesson, displacement: number, load: number): Lesson {
  if (step === 'drive' && displacement > 1.2) return 'collect';
  if (step === 'collect' && load >= trainingBag) return 'sell';
  if (step === 'sell' && load < trainingBag) return 'collect';
  return step;
}
