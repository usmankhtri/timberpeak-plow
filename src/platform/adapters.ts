import type { HostControls, PlatformAdapter } from './PlatformManager';
import type { SaveStore } from '../game/storage';
import { SAVE_STORAGE_KEY } from '../game/types';

type Settings = { muteAudio: boolean };
type Lifecycle = { gameplayStart(): void; gameplayStop(): void };
type Crazy = {
  init(): Promise<void>;
  environment: string;
  user?: { systemInfo?: { device?: { type: PlatformAdapter['device'] } } };
  game: Lifecycle & {
    loadingStart(): void;
    loadingStop(): void;
    settings: Settings;
    addSettingsChangeListener(listener: (settings: Settings) => void): void;
  };
  data: SaveStore;
  banner?: PlatformAdapter['banner'];
  ad: { requestAd(type: 'midgame', callbacks: {
    adStarted(): void; adFinished(): void; adError(error: unknown): void;
  }): void };
};

declare global {
  interface Window {
    PokiSDK: Lifecycle & {
      init(): Promise<void>;
      gameLoadingFinished(): void;
      commercialBreak(): Promise<unknown>;
    };
    CrazyGames?: { SDK: Crazy };
    GamePixConfig?: { lifecycle: 'manual' };
    GamePix: {
      events: { on(name: 'pause' | 'resume', handler: () => void): void };
      lifecycle: { loading(value: number): void; loaded(): Promise<unknown>; gameStart(): void };
      ads: { interstitial(): Promise<unknown> };
    };
    GD_OPTIONS?: { gameId: string; onEvent(event: { name: string }): void };
    gdsdk?: { showAd(): Promise<unknown> };
  }
}

function script(src: string, id?: string) {
  return new Promise<void>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = src;
    if (id) element.id = id;
    element.onload = () => resolve();
    element.onerror = reject;
    document.head.appendChild(element);
  });
}

function gameplay(sdk: Lifecycle) {
  return (active: boolean) => active ? sdk.gameplayStart() : sdk.gameplayStop();
}

export async function poki(): Promise<PlatformAdapter> {
  await script('https://game-cdn.poki.com/scripts/v2/poki-sdk.js');
  const sdk = window.PokiSDK;
  await sdk.init();
  const commercial = () => sdk.commercialBreak();
  return {
    ready: () => sdk.gameLoadingFinished(),
    gameplay: gameplay(sdk),
    breaks: { restart: commercial, summary: commercial, resume: commercial },
  };
}

export async function crazyGames(host: HostControls): Promise<PlatformAdapter> {
  await script('https://sdk.crazygames.com/crazygames-sdk-v3.js');
  const sdk = window.CrazyGames?.SDK;
  if (!sdk) return {};
  await sdk.init();
  if (sdk.environment !== 'local' && sdk.environment !== 'crazygames') return {};
  const game = sdk.game;
  const settings = (value: Settings) => host.mute(value.muteAudio === true);
  settings(game.settings);
  game.addSettingsChangeListener(settings);
  game.loadingStart();
  const adapter: PlatformAdapter = {
    device: sdk.user?.systemInfo?.device?.type,
    ready: () => game.loadingStop(),
    gameplay: gameplay(game),
  };
  try {
    sdk.data.getItem(SAVE_STORAGE_KEY);
    adapter.store = sdk.data;
  } catch { /* Progress Save disabled. Keep the default local store. */ }
  if (__PLATFORM__ === 'crazygames-full') {
    adapter.banner = sdk.banner;
    adapter.breaks = {
      summary: () => new Promise<void>((resolve, reject) => {
        sdk.ad.requestAd('midgame', {
          adStarted() { /* Already suspended before requesting. */ },
          adFinished: resolve,
          adError: reject,
        });
      }),
    };
  }
  return adapter;
}

export async function gamePix(host: HostControls): Promise<PlatformAdapter> {
  window.GamePixConfig = { lifecycle: 'manual' };
  await script('https://integration.gamepix.com/sdk/v3/gamepix.sdk.js');
  const sdk = window.GamePix;
  sdk.events.on('pause', () => host.pause(true));
  sdk.events.on('resume', () => host.pause(false));
  sdk.lifecycle.loading(0);
  let started = false;
  return {
    loading: percent => sdk.lifecycle.loading(percent),
    ready: () => sdk.lifecycle.loaded(),
    gameplay(active) {
      if (!active || started) return;
      sdk.lifecycle.gameStart();
      started = true;
    },
    breaks: { summary: () => sdk.ads.interstitial() },
  };
}

export async function gameDistribution(host: HostControls, gameId: string): Promise<PlatformAdapter> {
  if (!gameId) return {};
  window.GD_OPTIONS = {
    gameId,
    onEvent({ name }) {
      if (name === 'SDK_GAME_PAUSE') host.pause(true);
      if (name === 'SDK_GAME_START' || name === 'SDK_ERROR') host.pause(false);
    },
  };
  await script('https://html5.api.gamedistribution.com/main.min.js', 'gamedistribution-jssdk');
  const show = async () => { await window.gdsdk?.showAd(); };
  return { breaks: { first: show, summary: show } };
}
