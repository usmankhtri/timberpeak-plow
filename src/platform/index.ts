import { PlatformManager } from './PlatformManager';
import { poki, crazyGames, gameDistribution, gamePix } from './adapters';
import { useSaveStore } from '../game/storage';

declare global {
  const __PLATFORM__: 'standalone' | 'portal' | 'poki' | 'crazygames' | 'crazygames-full' | 'gamepix' | 'gamedistribution';
}

export const platform = new PlatformManager(
  __PLATFORM__ === 'poki' && navigator.maxTouchPoints > 1 ? 'tablet' : undefined,
);

export async function initializePlatform() {
  if (__PLATFORM__ === 'poki') await platform.connect(poki);
  if (__PLATFORM__ === 'crazygames' || __PLATFORM__ === 'crazygames-full') {
    await platform.connect(crazyGames);
  }
  if (__PLATFORM__ === 'gamepix') await platform.connect(gamePix);
  if (__PLATFORM__ === 'gamedistribution') {
    await platform.connect(host => gameDistribution(host, import.meta.env.VITE_GD_GAME_ID));
  }
  useSaveStore(platform.store);
}
