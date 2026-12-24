import { WeatherKind } from './types';

export interface WeatherProfile {
  kind: WeatherKind;
  label: string;
  shortDesc: string;
  durationMin: number;
  durationMax: number;
  gripMult: number;       // >1 = firmer traction, <1 = slippery ice/slush
  dragMult: number;       // snow resistance multiplier
  visibilityPct: number;  // 0..100
  fogMult: number;        // multiplies base mood fog density
  sunMult: number;        // multiplies base sun intensity
  hemiMult: number;       // multiplies base hemisphere intensity
  skyTintHex: number;     // blended onto mood sky color
  skyTintMix: number;     // 0..1 how strongly weather tints the sky/fog
  beamBoost: number;      // extra headlight beam opacity in storms
  snowFallRatio: number;  // 0..1 fraction of ambient flakes actively visible
  snowFallSpeed: number;  // fall speed multiplier
  snowWindX: number;      // horizontal wind drift (m/s)
  snowWindZ: number;      // lateral wind drift (m/s)
  snowSize: number;       // point sprite size
  snowOpacity: number;    // flake opacity
  redustRate: number;     // cleared cells gently re-dusted per second during heavy storms
  cashBonusMult: number;  // bonus payout multiplier during severe weather
  toastWarning: string;
}

export const WEATHER_PROFILES: Record<WeatherKind, WeatherProfile> = {
  sunny: {
    kind: 'sunny',
    label: 'Sunny Interval',
    shortDesc: 'Crisp view · Firm grip',
    durationMin: 26,
    durationMax: 38,
    gripMult: 1.05,
    dragMult: 0.92,
    visibilityPct: 100,
    fogMult: 0.52,
    sunMult: 1.24,
    hemiMult: 1.12,
    skyTintHex: 0xdcf0ff,
    skyTintMix: 0.25,
    beamBoost: -0.06,
    snowFallRatio: 0.42,
    snowFallSpeed: 0.85,
    snowWindX: 1.1,
    snowWindZ: 0.45,
    snowSize: 0.21,
    snowOpacity: 0.68,
    redustRate: 1.8,
    cashBonusMult: 1.0,
    toastWarning: 'Light Dusting — crisp visibility & steady light flurries.',
  },
  light_snow: {
    kind: 'light_snow',
    label: 'Steady Snowfall',
    shortDesc: 'Balanced traction',
    durationMin: 28,
    durationMax: 42,
    gripMult: 0.88,
    dragMult: 1.12,
    visibilityPct: 84,
    fogMult: 1.05,
    sunMult: 1.0,
    hemiMult: 1.0,
    skyTintHex: 0xc8d9ea,
    skyTintMix: 0.14,
    beamBoost: 0.0,
    snowFallRatio: 0.68,
    snowFallSpeed: 1.25,
    snowWindX: 2.2,
    snowWindZ: 0.85,
    snowSize: 0.25,
    snowOpacity: 0.86,
    redustRate: 3.8,
    cashBonusMult: 1.0,
    toastWarning: 'Steady Snowfall — heavy powder re-covering plowed roads.',
  },
  overcast: {
    kind: 'overcast',
    label: 'Alpine Squall',
    shortDesc: 'Slick roads · Low haze',
    durationMin: 22,
    durationMax: 32,
    gripMult: 0.68,
    dragMult: 1.38,
    visibilityPct: 60,
    fogMult: 1.95,
    sunMult: 0.64,
    hemiMult: 0.86,
    skyTintHex: 0x9ab0c4,
    skyTintMix: 0.5,
    beamBoost: 0.16,
    snowFallRatio: 0.88,
    snowFallSpeed: 2.15,
    snowWindX: 6.8,
    snowWindZ: 2.6,
    snowSize: 0.31,
    snowOpacity: 0.94,
    redustRate: 7.5,
    cashBonusMult: 1.1,
    toastWarning: 'Alpine Squall — thick drifting snow, +10% storm pay.',
  },
  blizzard: {
    kind: 'blizzard',
    label: 'Heavy Blizzard',
    shortDesc: 'Icy grip · Whiteout',
    durationMin: 20,
    durationMax: 30,
    gripMult: 0.48,
    dragMult: 1.65,
    visibilityPct: 34,
    fogMult: 3.3,
    sunMult: 0.4,
    hemiMult: 0.74,
    skyTintHex: 0xb7c6d4,
    skyTintMix: 0.74,
    beamBoost: 0.3,
    snowFallRatio: 1.0,
    snowFallSpeed: 3.3,
    snowWindX: 13.0,
    snowWindZ: 5.2,
    snowSize: 0.39,
    snowOpacity: 0.98,
    redustRate: 14.0,
    cashBonusMult: 1.2,
    toastWarning: 'Heavy Blizzard! Whiteout drifts burying roads — +20% Cash.',
  },
};

export interface WeatherState {
  current: WeatherKind;
  target: WeatherKind;
  timer: number;
  // Smoothly interpolated live metrics (zero-GC plain numbers)
  gripMult: number;
  dragMult: number;
  visibilityPct: number;
  fogMult: number;
  sunMult: number;
  hemiMult: number;
  skyTintMix: number;
  beamBoost: number;
  snowFallRatio: number;
  snowFallSpeed: number;
  snowWindX: number;
  snowWindZ: number;
  snowSize: number;
  snowOpacity: number;
  redustRate: number;
  cashBonusMult: number;
  windGustPhase: number;
}

const TRANSITION_ORDER: ReadonlyArray<WeatherKind> = [
  'light_snow',
  'sunny',
  'light_snow',
  'overcast',
  'blizzard',
  'overcast',
  'sunny',
];

export function createInitialWeather(): WeatherState {
  const p = WEATHER_PROFILES.light_snow;
  return {
    current: 'light_snow',
    target: 'light_snow',
    timer: 20,
    gripMult: p.gripMult,
    dragMult: p.dragMult,
    visibilityPct: p.visibilityPct,
    fogMult: p.fogMult,
    sunMult: p.sunMult,
    hemiMult: p.hemiMult,
    skyTintMix: p.skyTintMix,
    beamBoost: p.beamBoost,
    snowFallRatio: p.snowFallRatio,
    snowFallSpeed: p.snowFallSpeed,
    snowWindX: p.snowWindX,
    snowWindZ: p.snowWindZ,
    snowSize: p.snowSize,
    snowOpacity: p.snowOpacity,
    redustRate: p.redustRate,
    cashBonusMult: p.cashBonusMult,
    windGustPhase: 0,
  };
}

export function pickNextWeather(current: WeatherKind, rng = Math.random()): WeatherKind {
  if (current === 'sunny') return rng < 0.72 ? 'light_snow' : 'overcast';
  if (current === 'light_snow') {
    if (rng < 0.42) return 'sunny';
    if (rng < 0.8) return 'overcast';
    return 'blizzard';
  }
  if (current === 'overcast') {
    if (rng < 0.5) return 'blizzard';
    if (rng < 0.82) return 'light_snow';
    return 'sunny';
  }
  // Coming out of blizzard eases via squall or breaks into a sunny interval!
  return rng < 0.7 ? 'overcast' : 'sunny';
}

export function setWeatherImmediate(state: WeatherState, kind: WeatherKind): void {
  const p = WEATHER_PROFILES[kind];
  state.current = kind;
  state.target = kind;
  state.timer = p.durationMin + Math.random() * (p.durationMax - p.durationMin);
  state.gripMult = p.gripMult;
  state.dragMult = p.dragMult;
  state.visibilityPct = p.visibilityPct;
  state.fogMult = p.fogMult;
  state.sunMult = p.sunMult;
  state.hemiMult = p.hemiMult;
  state.skyTintMix = p.skyTintMix;
  state.beamBoost = p.beamBoost;
  state.snowFallRatio = p.snowFallRatio;
  state.snowFallSpeed = p.snowFallSpeed;
  state.snowWindX = p.snowWindX;
  state.snowWindZ = p.snowWindZ;
  state.snowSize = p.snowSize;
  state.snowOpacity = p.snowOpacity;
  state.redustRate = p.redustRate;
  state.cashBonusMult = p.cashBonusMult;
}

export function getWeatherCyclePreview(): ReadonlyArray<WeatherKind> {
  return TRANSITION_ORDER;
}

export function stepWeather(
  state: WeatherState,
  dt: number,
  allowCycle = true,
  rng?: () => number,
): WeatherKind | null {
  let changedTo: WeatherKind | null = null;
  state.windGustPhase += dt;

  if (allowCycle) {
    state.timer -= dt;
    if (state.timer <= 0) {
      const next = pickNextWeather(state.target, rng ? rng() : Math.random());
      const np = WEATHER_PROFILES[next];
      state.target = next;
      state.current = next;
      const r = rng ? rng() : Math.random();
      state.timer = np.durationMin + r * (np.durationMax - np.durationMin);
      changedTo = next;
    }
  }

  const p = WEATHER_PROFILES[state.target];
  const k = 1 - Math.exp(-0.55 * dt); // silky ~4-5s atmospheric transition
  state.gripMult += (p.gripMult - state.gripMult) * k;
  state.dragMult += (p.dragMult - state.dragMult) * k;
  state.visibilityPct += (p.visibilityPct - state.visibilityPct) * k;
  state.fogMult += (p.fogMult - state.fogMult) * k;
  state.sunMult += (p.sunMult - state.sunMult) * k;
  state.hemiMult += (p.hemiMult - state.hemiMult) * k;
  state.skyTintMix += (p.skyTintMix - state.skyTintMix) * k;
  state.beamBoost += (p.beamBoost - state.beamBoost) * k;
  state.snowFallRatio += (p.snowFallRatio - state.snowFallRatio) * k;
  state.snowFallSpeed += (p.snowFallSpeed - state.snowFallSpeed) * k;
  state.snowWindX += (p.snowWindX - state.snowWindX) * k;
  state.snowWindZ += (p.snowWindZ - state.snowWindZ) * k;
  state.snowSize += (p.snowSize - state.snowSize) * k;
  state.snowOpacity += (p.snowOpacity - state.snowOpacity) * k;
  state.redustRate += (p.redustRate - state.redustRate) * k;
  state.cashBonusMult += (p.cashBonusMult - state.cashBonusMult) * k;

  return changedTo;
}

export function getWeatherWindGust(state: WeatherState): number {
  const base = state.target === 'blizzard' ? 1.0 : state.target === 'overcast' ? 0.45 : 0.12;
  return base * (0.75 + 0.25 * Math.sin(state.windGustPhase * 1.15) * Math.cos(state.windGustPhase * 0.47));
}
