import { LightingMood, WeatherKind } from './types';

export interface WorkArea { x: number; z: number; radius: number }

export interface ContractDef {
  area?: WorkArea;
  id: string;
  name: string;
  zone: string;
  desc: string;
  clearTargetPct: number;
  durationSec: number; // 0 = endless free roam
  snowDepthMult: number;
  cashMult: number;
  mood: LightingMood;
  weather: WeatherKind;
  minLevel: number;
  minLifetimeCash: number;
  accentHex: string;
}

export const CONTRACTS: ReadonlyArray<ContractDef> = [
  {
    id: 'village_rush',
    name: 'Village Square Rush',
    zone: 'Village Square',
    area: { x: 8, z: 22, radius: 7.5 },
    desc: 'Clear the gold dots on South Main. Turn around and plow the next lane.',
    clearTargetPct: 80,
    durationSec: 180,
    snowDepthMult: 1.0,
    cashMult: 1.0,
    mood: 'golden',
    weather: 'light_snow',
    minLevel: 1,
    minLifetimeCash: 0,
    accentHex: '#38bdf8',
  },
  {
    id: 'night_resort',
    name: 'Twilight Resort Haul',
    zone: 'Pine Ridge Resort',
    area: { x: -37, z: -28, radius: 11 },
    desc: 'Clear the resort parking lot. Start along the edge and work inward.',
    clearTargetPct: 85,
    durationSec: 210,
    snowDepthMult: 1.3,
    cashMult: 1.2,
    mood: 'dusk',
    weather: 'light_snow',
    minLevel: 2,
    minLifetimeCash: 300,
    accentHex: '#f59e0b',
  },
  {
    id: 'sawmill_blizzard',
    name: 'Sawmill Blizzard Run',
    zone: 'Mountain Sawmill',
    area: { x: 37, z: -28, radius: 14 },
    desc: 'Plow the sawmill yard and approach roads before the snow returns.',
    clearTargetPct: 88,
    durationSec: 240,
    snowDepthMult: 1.45,
    cashMult: 1.45,
    mood: 'noon',
    weather: 'overcast',
    minLevel: 3,
    minLifetimeCash: 1000,
    accentHex: '#60a5fa',
  },
  {
    id: 'summit_marathon',
    name: 'Summit Peak Marathon',
    zone: 'Summit Observatory',
    area: { x: 0, z: -72, radius: 19 },
    desc: 'Clear the summit highway in a blizzard. A wider blade helps.',
    clearTargetPct: 92,
    durationSec: 300,
    snowDepthMult: 1.65,
    cashMult: 1.85,
    mood: 'dusk',
    weather: 'blizzard',
    minLevel: 5,
    minLifetimeCash: 2800,
    accentHex: '#c084fc',
  },
  {
    id: 'free_roam',
    name: 'Endless Free Roam',
    zone: 'All Timberpeak',
    desc: 'Explore the valley, deliver orders and upgrade your fleet at your own pace.',
    clearTargetPct: 100,
    durationSec: 0,
    snowDepthMult: 1.15,
    cashMult: 1.0,
    mood: 'golden',
    weather: 'sunny',
    minLevel: 1,
    minLifetimeCash: 0,
    accentHex: '#34d399',
  },
];

export function getContractDef(id: string): ContractDef {
  return CONTRACTS.find((c) => c.id === id) || CONTRACTS[0];
}

export function isContractUnlocked(
  c: ContractDef,
  level: number,
  lifetimeCash: number,
): boolean {
  return level >= c.minLevel || lifetimeCash >= c.minLifetimeCash;
}
