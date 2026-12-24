import { RigId } from './types';

export interface RigDef {
  id: RigId;
  name: string;
  tagline: string;
  cost: number;
  minRebirths: number;
  bodyHex: number;
  trimHex: number;
  bladeScaleX: number;
  speedMult: number;
  gripMult: number;
  hopperMult: number;
  melterMult: number;
  boostMult: number;
}

export const FLEET_RIGS: ReadonlyArray<RigDef> = [
  {
    id: 'pickup',
    name: 'Timberpeak Pickup',
    tagline: 'Balanced classic mountain rig',
    cost: 0,
    minRebirths: 0,
    bodyHex: 0xa41e18,
    trimHex: 0xf4ece0,
    bladeScaleX: 1.0,
    speedMult: 1.0,
    gripMult: 1.0,
    hopperMult: 1.0,
    melterMult: 1.0,
    boostMult: 1.0,
  },
  {
    id: 'ranger',
    name: 'Alpine Ranger 4×4',
    tagline: 'Nimble drift handling & faster turbo',
    cost: 750,
    minRebirths: 0,
    bodyHex: 0x1e6b4f,
    trimHex: 0xf5d27a,
    bladeScaleX: 1.08,
    speedMult: 1.12,
    gripMult: 1.14,
    hopperMult: 1.05,
    melterMult: 1.18,
    boostMult: 1.25,
  },
  {
    id: 'titan',
    name: 'Summit Titan Dump',
    tagline: 'Wide steel swath & massive snow bed',
    cost: 2600,
    minRebirths: 0,
    bodyHex: 0xd97706,
    trimHex: 0x1e293b,
    bladeScaleX: 1.26,
    speedMult: 1.04,
    gripMult: 1.08,
    hopperMult: 1.55,
    melterMult: 1.45,
    boostMult: 1.1,
  },
  {
    id: 'aurora',
    name: 'Aurora Glacier Hauler',
    tagline: 'Elite storm-breaker with turbo melter',
    cost: 7500,
    minRebirths: 1,
    bodyHex: 0x0ea5e9,
    trimHex: 0xe0f2fe,
    bladeScaleX: 1.38,
    speedMult: 1.22,
    gripMult: 1.2,
    hopperMult: 1.85,
    melterMult: 2.0,
    boostMult: 1.4,
  },
];

export function getRigDef(id: RigId): RigDef {
  return FLEET_RIGS.find((r) => r.id === id) || FLEET_RIGS[0];
}

export function canUnlockRig(
  rig: RigDef,
  cash: number,
  rebirths: number,
  unlocked: ReadonlyArray<RigId>,
): boolean {
  if (unlocked.includes(rig.id)) return false;
  if (rebirths < rig.minRebirths && cash < rig.cost * 1.15) return false;
  return cash >= rig.cost;
}
