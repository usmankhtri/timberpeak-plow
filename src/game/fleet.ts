import type { RigId } from './types';

const effects = {
  bladeScaleX: 'blade width', speedMult: 'speed', hopperMult: 'bag capacity',
  boostMult: 'boost', valueMult: 'snow value', gripMult: 'grip',
};

export interface RigDef {
  id: RigId;
  name: string;
  tagline: string;
  cost: number;
  minRebirths: number;
  minLevel: number;
  bodyHex: number;
  trimHex: number;
  bladeScaleX: number;
  speedMult: number;
  gripMult: number;
  hopperMult: number;
  melterMult: number;
  boostMult: number;
  valueMult: number;
  kit: { name: string; cost: number; stat: keyof typeof effects; percent: number };
}

// The first three trucks are reachable before rebirth. Each later model costs
// roughly a third of the next rebirth, leaving a choice between saving and expanding.
export const FLEET_RIGS: ReadonlyArray<RigDef> = [
  {
    id:'pickup', name:'Timberpeak Pickup', tagline:'Light starter with a balanced chassis',
    cost:0, minRebirths:0, minLevel:1, bodyHex:0xa41e18, trimHex:0xffedcd,
    bladeScaleX:1, speedMult:1, gripMult:1, hopperMult:1, melterMult:1, boostMult:1, valueMult:1,
    kit:{name:'Drop sides', cost:450, stat:'hopperMult', percent:25},
  },
  {
    id:'ranger', name:'Alpine Ranger 4×4', tagline:'Quick off the line with rally lights and a roll cage',
    cost:1250, minRebirths:0, minLevel:2, bodyHex:0x087859, trimHex:0xffd073,
    bladeScaleX:1.08, speedMult:1.14, gripMult:1.14, hopperMult:1.1, melterMult:1.18, boostMult:1.25, valueMult:1.12,
    kit:{name:'Rally turbo', cost:750, stat:'boostMult', percent:35},
  },
  {
    id:'titan', name:'Summit Titan 6×6', tagline:'Three axles and a high-sided dump bed for long shifts',
    cost:4800, minRebirths:0, minLevel:4, bodyHex:0xef8b09, trimHex:0x263545,
    bladeScaleX:1.26, speedMult:1.06, gripMult:1.19, hopperMult:1.6, melterMult:1.45, boostMult:1.15, valueMult:1.3,
    kit:{name:'Hydraulic wings', cost:1900, stat:'bladeScaleX', percent:16},
  },
  {
    id:'aurora', name:'Aurora Glacier', tagline:'Polar rescue truck with an insulated cargo box',
    cost:11000, minRebirths:1, minLevel:6, bodyHex:0x0776c9, trimHex:0xc8f7ff,
    bladeScaleX:1.38, speedMult:1.22, gripMult:1.25, hopperMult:1.85, melterMult:2, boostMult:1.4, valueMult:1.65,
    kit:{name:'Crystal separator', cost:4200, stat:'valueMult', percent:25},
  },
  {
    id:'forge', name:'Forge Ironclad', tagline:'Heavy six-wheeler with twin stacks and a deep ore bed',
    cost:28500, minRebirths:2, minLevel:10, bodyHex:0xe43e12, trimHex:0xffb61b,
    bladeScaleX:1.52, speedMult:1.19, gripMult:1.35, hopperMult:2.3, melterMult:2.4, boostMult:1.55, valueMult:2.1,
    kit:{name:'Foundry hopper', cost:10500, stat:'hopperMult', percent:30},
  },
  {
    id:'lynx', name:'Lynx Snowcat', tagline:'Wide mountain tracks and a raised rescue winch',
    cost:74000, minRebirths:3, minLevel:15, bodyHex:0xc5ed38, trimHex:0x193e40,
    bladeScaleX:1.7, speedMult:1.25, gripMult:1.65, hopperMult:2.45, melterMult:2.7, boostMult:1.75, valueMult:2.8,
    kit:{name:'Glacier cutters', cost:26000, stat:'bladeScaleX', percent:15},
  },
  {
    id:'tempest', name:'Tempest RS', tagline:'A sprint truck with twin turbine pods and a stabilizer wing',
    cost:190000, minRebirths:4, minLevel:21, bodyHex:0x7730db, trimHex:0x52f4ff,
    bladeScaleX:1.8, speedMult:1.5, gripMult:1.5, hopperMult:2.65, melterMult:3.2, boostMult:2.1, valueMult:3.6,
    kit:{name:'Twin afterburners', cost:65000, stat:'speedMult', percent:10},
  },
  {
    id:'apex', name:'Apex Sovereign', tagline:'Gold-armored flagship with dual tracks and a split crown blade',
    cost:490000, minRebirths:5, minLevel:28, bodyHex:0x202039, trimHex:0xffc34a,
    bladeScaleX:2.05, speedMult:1.55, gripMult:1.8, hopperMult:3.2, melterMult:4, boostMult:2.35, valueMult:5,
    kit:{name:'Royal refinery', cost:175000, stat:'valueMult', percent:40},
  },
];

export function getRigDef(id: RigId, fitted: readonly RigId[] = []): RigDef {
  const rig = FLEET_RIGS.find(r => r.id === id) ?? FLEET_RIGS[0];
  if (!fitted.includes(rig.id)) return rig;
  const { stat, percent } = rig.kit;
  return { ...rig, [stat]: rig[stat] * (1 + percent/100) };
}

export function kitEffect({kit}: RigDef) {
  return '+'+kit.percent+'% '+effects[kit.stat];
}

export function rigRequirement(rig: RigDef, rebirths:number, level:number) {
  return [
    rebirths < rig.minRebirths && 'Rebirth '+rig.minRebirths,
    level < rig.minLevel && 'Level '+rig.minLevel,
  ].filter(Boolean).join(' + ');
}

export function canUnlockRig(rig: RigDef, cash: number, rebirths: number, unlocked: readonly RigId[], level:number) {
  return !unlocked.includes(rig.id) && !rigRequirement(rig,rebirths,level) && cash >= rig.cost;
}

export function canFitKit(rig: RigDef, player: {
  level:number; rebirths:number; cash:number; unlockedRigs:RigId[]; fittedKits:RigId[];
}) {
  return player.unlockedRigs.includes(rig.id) && !player.fittedKits.includes(rig.id)
    && player.level >= rig.minLevel+1 && player.rebirths >= rig.minRebirths && player.cash >= rig.kit.cost;
}
