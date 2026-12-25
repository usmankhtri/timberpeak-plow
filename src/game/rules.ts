import {
  BladeAngleMode,
  BladeHeightMode,
  CameraAngleMode,
  ComboState,
  GameSettings,
  InputState,
  MarketState,
  PlowStats,
  RigId,
  SAVE_SCHEMA_VERSION,
  SaveData,
  ShiftSummary,
  TruckState,
  UpgradeDef,
  UpgradeId,
  UpgradeLevels,
  VICTORY_CLEAR_RATIO,
  WORLD_PLAYABLE_RADIUS,
} from './types';
import { CIRCLE_COLLIDERS, RECT_COLLIDERS, SPAWN_POINT } from './townLayout';
import { protectProgress, readProgress, writeProgress } from './storage';
import { getContractDef } from './contracts';
import { FLEET_RIGS, getRigDef } from './fleet';
import { createInitialQuests, getTodayKey } from './missions';

export const UPGRADE_DEFS: ReadonlyArray<UpgradeDef> = [
  // Truck Upgrades (6)
  {
    id: 'blade',
    tab: 'truck',
    name: 'Wide Steel Blade',
    role: 'Wider snow swath and side-wing scoop',
    maxLevel: 5,
    baseCost: 145,
    costMult: 2.2,
    perLevelLabel: '+0.42m swath',
  },
  {
    id: 'engine',
    tab: 'truck',
    name: 'Turbo Diesel V8',
    role: 'Higher top speed, torque & climb power',
    maxLevel: 5,
    baseCost: 160,
    costMult: 2.25,
    perLevelLabel: '+16% power',
  },
  {
    id: 'tires',
    tab: 'truck',
    name: 'Studded Drift Tires',
    role: 'Crisper drifting, grip & boost recharge',
    maxLevel: 5,
    baseCost: 125,
    costMult: 2.15,
    perLevelLabel: '+22% drift',
  },
  {
    id: 'chains',
    tab: 'truck',
    name: 'Ice Chains',
    role: 'Bites into black ice & blizzard roads',
    maxLevel: 5,
    baseCost: 185,
    costMult: 2.2,
    perLevelLabel: '+14% ice grip',
  },
  {
    id: 'hydraulics',
    tab: 'truck',
    name: 'Hydraulic Blade Ram',
    role: 'Cuts heavy snow drag while pushing deep drifts',
    maxLevel: 5,
    baseCost: 220,
    costMult: 2.25,
    perLevelLabel: '-15% snow drag',
  },
  {
    id: 'hopper',
    tab: 'truck',
    name: 'Snow Hopper Bed',
    role: 'Larger hauling bed between Sell Pad trips',
    maxLevel: 5,
    baseCost: 150,
    costMult: 2.15,
    perLevelLabel: '+34 m³ load',
  },
  // Depot & Storage Upgrades (4)
  {
    id: 'compressor',
    tab: 'depot',
    name: 'Snow Compactor',
    role: 'Packs hauled snow denser for higher sell value',
    maxLevel: 5,
    baseCost: 270,
    costMult: 2.3,
    perLevelLabel: '+18% load $',
  },
  {
    id: 'silo',
    tab: 'depot',
    name: 'Depot Snow Silo',
    role: 'Stores bulk loads for Blizzard Booms (+12% $)',
    maxLevel: 5,
    baseCost: 240,
    costMult: 2.25,
    perLevelLabel: '+160 m³ silo',
  },
  {
    id: 'heater',
    tab: 'depot',
    name: 'Contract Heater',
    role: 'Adds +18s shift time & higher combo cell value',
    maxLevel: 5,
    baseCost: 215,
    costMult: 2.15,
    perLevelLabel: '+18s · +$0.03',
  },
  // Upgradeable 3D Valley Towers (4)
  {
    id: 'tower_thermal',
    tab: 'towers',
    name: 'Thermal Beacon Tower',
    role: 'Builds a glowing orange tower at Depot · boosts all sell value',
    maxLevel: 5,
    baseCost: 560,
    costMult: 2.35,
    perLevelLabel: '+18% sell $',
  },
  {
    id: 'tower_salt',
    tab: 'towers',
    name: 'Salt Brine Dome',
    role: 'Builds a sky-blue dome · passively melts road snow every sec',
    maxLevel: 5,
    baseCost: 720,
    costMult: 2.4,
    perLevelLabel: '+auto-melt',
  },
  {
    id: 'tower_radar',
    tab: 'towers',
    name: 'Weather Radar Dish',
    role: 'Builds a spinning dish · boosts Golden Drift rewards',
    maxLevel: 5,
    baseCost: 640,
    costMult: 2.3,
    perLevelLabel: '+35% gold $',
  },
  {
    id: 'tower_silo',
    tab: 'towers',
    name: 'Twin Export Silos',
    role: 'Builds twin emerald silos · earns passive contract income',
    maxLevel: 5,
    baseCost: 1100,
    costMult: 2.45,
    perLevelLabel: '+$/min idle',
  },
  // Prestige & Special Simulator Upgrades (5)
  {
    id: 'salt',
    tab: 'prestige',
    name: 'Heated Salt Spreader',
    role: 'Rear salt arc melts leftover powder behind truck',
    maxLevel: 5,
    baseCost: 390,
    costMult: 2.25,
    perLevelLabel: 'Rear melt arc',
  },
  {
    id: 'melter',
    tab: 'prestige',
    name: 'Onboard Auto-Melter',
    role: 'Turns snow into cash. Switch off in Driving settings to fill bags faster.',
    maxLevel: 5,
    baseCost: 1850,
    costMult: 2.5,
    perLevelLabel: '+0.9 m³/s auto',
  },
  {
    id: 'magnet',
    tab: 'prestige',
    name: 'Drift Crystal Magnet',
    role: 'Pulls nearby Golden Drift crystals toward blade',
    maxLevel: 5,
    baseCost: 420,
    costMult: 2.2,
    perLevelLabel: '+1.4m pull',
  },
  {
    id: 'turbo',
    tab: 'prestige',
    name: 'Nitro Overdrive Core',
    role: 'Longer boost burn & faster drift recharge',
    maxLevel: 5,
    baseCost: 380,
    costMult: 2.2,
    perLevelLabel: '+24% boost',
  },
  {
    id: 'taxbreak',
    tab: 'prestige',
    name: 'Town Charter Bonus',
    role: 'Multiplies ALL cash earned across every contract',
    maxLevel: 5,
    baseCost: 920,
    costMult: 2.4,
    perLevelLabel: '+20% all $',
  },
];

const RANK_TITLES = [
  'Snow Rookie',
  'Ridge Driver',
  'Flurry Hauler',
  'Storm Captain',
  'Blizzard Boss',
  'Glacier Baron',
  'Alpine Legend',
];

export const CAMERA_ORDER: ReadonlyArray<CameraAngleMode> = ['iso', 'chase', 'hood', 'drone'];

export function cycleCameraMode(mode: CameraAngleMode): CameraAngleMode {
  const idx = CAMERA_ORDER.indexOf(mode);
  return CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length];
}

export function getCameraLabel(mode: CameraAngleMode): string {
  switch (mode) {
    case 'iso': return 'Isometric';
    case 'chase': return 'Chase Cam';
    case 'hood': return 'Cab Hood';
    case 'drone': return 'Drone';
  }
}

export function getRankTitle(level: number): string {
  const idx = Math.max(0, Math.min(RANK_TITLES.length - 1, Math.floor((level - 1) / 2)));
  return RANK_TITLES[idx];
}

export function getXpForNextLevel(level: number): number {
  return 220 + (level - 1) * 190;
}

export function addXp(
  currentLevel: number,
  currentXp: number,
  amount: number,
): { level: number; xp: number; leveledUp: boolean } {
  let level = Math.max(1, currentLevel);
  let xp = Math.max(0, currentXp) + Math.max(0, Math.round(amount));
  let leveledUp = false;
  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { level, xp, leveledUp };
}

// Hardened Roblox-Simulator-style Rebirth Prestige math
export function getRebirthCost(currentRebirths: number): number {
  const r = Math.max(0, Math.floor(currentRebirths));
  return Math.round(12000 * Math.pow(2.6, r));
}

export function getRebirthMultiplier(rebirths: number): number {
  return Math.round((1 + Math.max(0, rebirths) * 0.75) * 100) / 100;
}

export function canPerformRebirth(cash: number, rebirths: number): boolean {
  return cash >= getRebirthCost(rebirths);
}

export function performRebirthReset(save: SaveData): { ok: boolean; save: SaveData } {
  if (!canPerformRebirth(save.cash, save.rebirths)) {
    return { ok: false, save };
  }
  return {
    ok: true,
    save: {
      ...save,
      cash: 0,
      siloStored: 0,
      rebirths: save.rebirths + 1,
      upgrades: createDefaultUpgrades(),
      stormLevel: 1,
    },
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    graphicsPreset: 'auto',
    cameraMode: 'iso',
    mood: 'golden',
    difficulty: 'standard',
    trafficDensity: 'light',
    bloomEnabled: true,
    showSellArrow: true,
    showMinimap: true,
    floatingPopups: true,
    fovOffset: 0,
    masterVolume: 0.75,
    sfxVolume: 0.85,
    steerSensitivity: 1.0,
    invertReverse: false,
    autoMelt: true,
    autoUnstuck: true,
    fallingSnow: true,
    cameraShake: 0.8,
    reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    highContrast: false,
    colorblindMode: false,
    audioSubtitles: false,
    tvSafeMargin: false,
  };
}

export function createDefaultUpgrades(): UpgradeLevels {
  return {
    blade: 0,
    engine: 0,
    tires: 0,
    chains: 0,
    hydraulics: 0,
    hopper: 0,
    compressor: 0,
    silo: 0,
    heater: 0,
    tower_thermal: 0,
    tower_salt: 0,
    tower_radar: 0,
    tower_silo: 0,
    salt: 0,
    melter: 0,
    magnet: 0,
    turbo: 0,
    taxbreak: 0,
  };
}

// Strictly starts at $0 cash so players earn every dollar by plowing!
export function createDefaultSave(): SaveData {
  return {
    saveVersion: SAVE_SCHEMA_VERSION,
    cash: 0,
    lifetimeCash: 0,
    totalSnowCleared: 0,
    rebirths: 0,
    xp: 0,
    level: 1,
    bestScore: 0,
    stormLevel: 1,
    siloStored: 0,
    upgrades: createDefaultUpgrades(),
    muted: false,
    mood: 'golden',
    radioStationIndex: 0,
    radioPlaying: true,
    radioVolume: 0.55,
    username: '',
    settings: createDefaultSettings(),
    unlockedRigs: ['pickup'],
    fittedKits: [],
    activeRig: 'pickup',
    activeContractId: 'village_rush',
    completedContracts: [],
    quests: createInitialQuests(),
    questDay: getTodayKey(),
    lastSeenAt: Date.now(),
  };
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return 99999;
  const raw = def.baseCost * Math.pow(def.costMult, Math.max(0, currentLevel));
  return Math.round(raw / 5) * 5;
}

export function canPurchaseUpgrade(
  id: UpgradeId,
  cash: number,
  upgrades: UpgradeLevels,
): boolean {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return false;
  const lvl = upgrades[id] ?? 0;
  if (lvl >= def.maxLevel) return false;
  return cash >= getUpgradeCost(id, lvl);
}

export function applyUpgradePurchase(
  id: UpgradeId,
  cash: number,
  upgrades: UpgradeLevels,
): { ok: boolean; cash: number; upgrades: UpgradeLevels; cost: number } {
  if (!canPurchaseUpgrade(id, cash, upgrades)) {
    return { ok: false, cash, upgrades, cost: 0 };
  }
  const cost = getUpgradeCost(id, upgrades[id]);
  return {
    ok: true,
    cash: cash - cost,
    upgrades: { ...upgrades, [id]: upgrades[id] + 1 },
    cost,
  };
}

export function applyUpgradePurchaseMax(
  id: UpgradeId,
  cash: number,
  upgrades: UpgradeLevels,
): { ok: boolean; cash: number; upgrades: UpgradeLevels; levelsBought: number; totalCost: number } {
  let remCash = cash;
  let nextUpgrades = upgrades;
  let levelsBought = 0;
  let totalCost = 0;
  while (canPurchaseUpgrade(id, remCash, nextUpgrades)) {
    const res = applyUpgradePurchase(id, remCash, nextUpgrades);
    if (!res.ok) break;
    remCash = res.cash;
    nextUpgrades = res.upgrades;
    totalCost += res.cost;
    levelsBought += 1;
  }
  return {
    ok: levelsBought > 0,
    cash: remCash,
    upgrades: nextUpgrades,
    levelsBought,
    totalCost,
  };
}

export function computePlowStats(
  upgrades: UpgradeLevels,
  rebirths = 0,
  activeRig: RigId = 'pickup',
  fittedKits: readonly RigId[] = [],
): PlowStats {
  const rebirthMult = getRebirthMultiplier(rebirths);
  const charterMult = 1 + (upgrades.taxbreak ?? 0) * 0.2;
  const thermalMult = 1 + (upgrades.tower_thermal ?? 0) * 0.18;
  const compressorMult = 1 + (upgrades.compressor ?? 0) * 0.18;
  const rig = getRigDef(activeRig, fittedKits);
  const melterLvl = upgrades.melter ?? 0;
  return {
    bladeHalfWidth: (1.36 + upgrades.blade * 0.42) * rig.bladeScaleX,
    maxSpeed: (13.6 + upgrades.engine * 2.1 + rebirths * 0.25) * rig.speedMult,
    accel: (16.2 + upgrades.engine * 3.2) * rig.speedMult,
    turnRate: 2.65 + upgrades.tires * 0.24,
    normalGrip: (5.8 + upgrades.tires * 0.65) * rig.gripMult,
    driftGrip: Math.max(1.1, 1.95 - upgrades.tires * 0.14),
    comboGainMult: 0.9 + upgrades.tires * 0.2,
    // Round half-unit capacities consistently even when a multiplier such as
    // 2.3 puts the binary product a fraction below the midpoint.
    hopperCapacity: Math.round((45 + upgrades.hopper * 34) * rig.hopperMult + 1e-9),
    saltRadius: upgrades.salt > 0 ? 1.15 + upgrades.salt * 0.46 : 0,
    // ZERO free auto-melter! Strictly requires purchasing the late-game Auto-Melter upgrade.
    melterRatePerSec: melterLvl > 0 ? (0.6 + melterLvl * 0.9) * rig.melterMult : 0,
    autoCashPerUnit: melterLvl > 0 ? (0.13 + melterLvl * 0.05) * rebirthMult * charterMult : 0,
    siloCapacity: 200 + upgrades.silo * 160,
    siloBonusMult: 1.0 + upgrades.silo * 0.12,
    shiftDuration: 180 + upgrades.heater * 18,
    cashPerCell: Math.round((0.045 + upgrades.heater * 0.035) * rebirthMult * charterMult * 100) / 100,
    magnetRadius: 1.1 + (upgrades.magnet ?? 0) * 1.4,
    boostCapacityMult: (1 + (upgrades.turbo ?? 0) * 0.24) * rig.boostMult,
    boostRechargeMult: (1 + (upgrades.turbo ?? 0) * 0.22) * rig.boostMult,
    globalCashMult: rebirthMult * charterMult,
    iceGripBonus: (upgrades.chains ?? 0) * 0.14,
    snowDragReduction: Math.min(0.75, (upgrades.hydraulics ?? 0) * 0.15),
    snowValueMult: compressorMult * thermalMult * rig.valueMult,
    towerSaltPower: (upgrades.tower_salt ?? 0) * 0.85,
    towerGoldenBonusMult: 1 + (upgrades.tower_radar ?? 0) * 0.35,
    siloPassivePerMin: (upgrades.tower_silo ?? 0) * 6 * rebirthMult * charterMult,
  };
}

export function createInitialTruck(stats: PlowStats): TruckState {
  return {
    x: SPAWN_POINT.x,
    z: SPAWN_POINT.z,
    vx: 0,
    vz: 0,
    heading: SPAWN_POINT.heading,
    angVel: 0,
    steerAngle: 0,
    speed: 0,
    signedSpeed: 0,
    driftAngle: 0,
    isDrifting: false,
    isBraking: false,
    isBoosting: false,
    boostMeter: 70,
    saltActive: false,
    snowLoad: 0,
    bladeMode: 'right',
    bladeHeight: 'down',
    bonkCooldown: 0,
    squash: 0,
    pitchTilt: 0,
    stuckTimer: 0,
  };
}

export function createInitialCombo(): ComboState {
  return {
    multiplier: 1,
    timer: 0,
    maxTimer: 3.0,
    bankedPool: 0,
    heat: 0,
    driftDistance: 0,
    bestMultiplier: 1,
  };
}

export function createInitialMarket(): MarketState {
  return {
    pricePerUnit: 0.22,
    demandLabel: 'Steady',
    trend: 'flat',
    timer: 30,
  };
}

export function stepMarket(market: MarketState, dt: number): boolean {
  market.timer -= dt;
  if (market.timer > 0) return false;
  market.timer = 26 + Math.random() * 18;

  const prev = market.pricePerUnit;
  const roll = Math.random();
  if (roll < 0.16) {
    market.demandLabel = 'Blizzard Boom';
    market.pricePerUnit = 0.38 + Math.round(Math.random() * 10) / 100;
  } else if (roll < 0.44) {
    market.demandLabel = 'Ski Rush';
    market.pricePerUnit = 0.28 + Math.round(Math.random() * 7) / 100;
  } else if (roll < 0.76) {
    market.demandLabel = 'Cold Snap';
    market.pricePerUnit = 0.22 + Math.round(Math.random() * 6) / 100;
  } else {
    market.demandLabel = 'Steady';
    market.pricePerUnit = 0.16 + Math.round(Math.random() * 5) / 100;
  }
  market.pricePerUnit = Math.round(market.pricePerUnit * 100) / 100;
  market.trend = market.pricePerUnit > prev + 0.01 ? 'up' : market.pricePerUnit < prev - 0.01 ? 'down' : 'flat';
  return true;
}

export function sellSnowLoad(
  amount: number,
  marketPrice: number,
  siloBonusMult: number,
  playerLevel: number,
  globalCashMult = 1,
): number {
  if (amount <= 0) return 0;
  const levelBonus = 1 + (playerLevel - 1) * 0.02;
  return Math.max(1, Math.round(amount * marketPrice * siloBonusMult * levelBonus * globalCashMult));
}

export function cycleBladeMode(mode: BladeAngleMode): BladeAngleMode {
  if (mode === 'left') return 'center';
  if (mode === 'center') return 'right';
  return 'left';
}

export function getBladeYawOffset(mode: BladeAngleMode): number {
  if (mode === 'left') return 0.28;
  if (mode === 'right') return -0.28;
  return 0;
}

export function cycleBladeHeight(mode: BladeHeightMode): BladeHeightMode {
  if (mode === 'down') return 'skim';
  if (mode === 'skim') return 'up';
  return 'down';
}

export function getBladeHeightOffset(mode: BladeHeightMode): { y: number; pitch: number } {
  if (mode === 'up') return { y: 1.06, pitch: -0.18 };
  if (mode === 'skim') return { y: 0.72, pitch: -0.02 };
  return { y: 0.48, pitch: 0.06 };
}

export function getBladeHeightLabel(mode: BladeHeightMode): string {
  if (mode === 'up') return 'UP';
  if (mode === 'skim') return 'SKIM';
  return 'DOWN';
}

export interface PhysicsStepResult {
  bonked: boolean;
  bonkStrength: number;
  unstuckTriggered: boolean;
}

// Realistic-arcade snowplow physics with smooth corner sliding, anti-stuck detection,
// weight-from-load, Ackermann steering, and configurable steering sensitivity.
export function stepTruckPhysics(
  truck: TruckState,
  input: InputState,
  stats: PlowStats,
  dt: number,
  snowDragFactor: number,
  steerSensitivity = 1.0,
  invertReverse = false,
  autoUnstuck = true,
  weatherGripMult = 1.0,
  weatherDragMult = 1.0,
  hardcoreMode = false,
): PhysicsStepResult {
  const fwdX = Math.sin(truck.heading);
  const fwdZ = Math.cos(truck.heading);
  const rightX = Math.cos(truck.heading);
  const rightZ = -Math.sin(truck.heading);

  const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const steer = ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * Math.max(0.5, Math.min(1.6, steerSensitivity));

  const loadRatio = Math.min(1, truck.snowLoad / Math.max(1, stats.hopperCapacity));

  // Boost activation (recharged by drifting + Turbo Overdrive!)
  const wantsBoost = input.boost && throttle > 0 && truck.boostMeter > 4;
  truck.isBoosting = wantsBoost;
  if (wantsBoost) {
    truck.boostMeter = Math.max(0, truck.boostMeter - (34 / stats.boostCapacityMult) * dt);
  } else {
    const recharge = (truck.isDrifting ? 25 : 6.5) * stats.boostRechargeMult;
    truck.boostMeter = Math.min(100, truck.boostMeter + recharge * dt);
  }

  let fwdSpeed = truck.vx * fwdX + truck.vz * fwdZ;
  let latSpeed = truck.vx * rightX + truck.vz * rightZ;

  // Heavy load inertia, real deep-snow drag, Hydraulic Ram reduction & Hardcore scaling
  const weightPenalty = 1 - loadRatio * (hardcoreMode ? 0.36 : 0.28);
  const boostPower = truck.isBoosting ? 1.42 : 1.0;
  const effDragScale = (hardcoreMode ? 1.35 : 1.0) * (1 - (stats.snowDragReduction ?? 0));
  const snowRes = Math.max(0.26, 1 - snowDragFactor * 0.56 * weatherDragMult * effDragScale);
  const effAccel = stats.accel * weightPenalty * boostPower * snowRes;
  const snowSpeedCap = Math.max(0.45, Math.sqrt(snowRes));
  const effMaxSpeed = stats.maxSpeed * (truck.isBoosting ? 1.28 : 1.0) * weightPenalty * snowSpeedCap * (weatherDragMult > 1.15 ? 0.9 : 1.0);

  truck.isBraking = false;
  if (throttle > 0) {
    if (fwdSpeed < -0.5) {
      fwdSpeed += effAccel * 2.1 * dt;
      truck.isBraking = true;
    } else {
      fwdSpeed += effAccel * dt;
    }
    truck.pitchTilt += (-0.045 * (truck.isBoosting ? 1.5 : 1.0) - truck.pitchTilt) * (1 - Math.exp(-8 * dt));
  } else if (throttle < 0) {
    if (fwdSpeed > 0.8) {
      fwdSpeed -= stats.accel * 1.9 * dt;
      truck.isBraking = true;
      truck.pitchTilt += (0.068 - truck.pitchTilt) * (1 - Math.exp(-10 * dt));
    } else {
      fwdSpeed -= effAccel * 0.68 * dt;
      truck.pitchTilt += (0.025 - truck.pitchTilt) * (1 - Math.exp(-8 * dt));
    }
  } else {
    fwdSpeed *= Math.exp(-(2.5 + snowDragFactor * 1.0) * dt);
    truck.pitchTilt *= Math.exp(-7 * dt);
  }

  const maxReverse = -stats.maxSpeed * 0.45;
  if (fwdSpeed > effMaxSpeed) fwdSpeed = effMaxSpeed;
  if (fwdSpeed < maxReverse) fwdSpeed = maxReverse;

  // Ackermann speed-sensitive steering
  const speedRatio = Math.min(1, Math.abs(fwdSpeed) / 3.2);
  const highSpeedEase = 1 - Math.min(0.28, (Math.abs(fwdSpeed) / stats.maxSpeed) * 0.25);
  const reverseFactor = fwdSpeed >= -0.25 ? 1 : invertReverse ? 1 : -1;
  const driftTurnBoost = input.drift ? 1.45 : 1.0;
  const targetAngVel = steer * stats.turnRate * speedRatio * highSpeedEase * driftTurnBoost * reverseFactor;

  const angLerp = 1 - Math.exp(-(input.drift ? 10.5 : 14) * dt);
  truck.angVel += (targetAngVel - truck.angVel) * angLerp;
  truck.heading += truck.angVel * dt;

  const targetSteer = Math.max(-0.55, Math.min(0.55, steer * 0.5));
  truck.steerAngle += (targetSteer - truck.steerAngle) * (1 - Math.exp(-15 * dt));

  const newFwdX = Math.sin(truck.heading);
  const newFwdZ = Math.cos(truck.heading);
  const newRightX = Math.cos(truck.heading);
  const newRightZ = -Math.sin(truck.heading);

  const worldVx = fwdX * fwdSpeed + rightX * latSpeed;
  const worldVz = fwdZ * fwdSpeed + rightZ * latSpeed;

  let newFwd = worldVx * newFwdX + worldVz * newFwdZ;
  let newLat = worldVx * newRightX + worldVz * newRightZ;

  const chainMult = 1 + (stats.iceGripBonus ?? 0) * (weatherGripMult < 0.95 ? 1 : 0.35);
  const safeWeatherGrip = Math.max(0.42, Math.min(1.35, weatherGripMult * chainMult * (hardcoreMode ? 0.86 : 1.0)));
  const grip = (input.drift ? stats.driftGrip : stats.normalGrip) * (1 - loadRatio * 0.08) * safeWeatherGrip;
  newLat *= Math.exp(-grip * dt);

  if (input.drift && Math.abs(steer) > 0.1 && Math.abs(newFwd) > 3.0) {
    newLat += -Math.sign(steer) * (2.35 / Math.sqrt(safeWeatherGrip)) * dt;
    newFwd *= Math.exp(-0.4 * dt);
  }

  truck.vx = newFwdX * newFwd + newRightX * newLat;
  truck.vz = newFwdZ * newFwd + newRightZ * newLat;

  truck.x += truck.vx * dt;
  truck.z += truck.vz * dt;

  if (truck.bonkCooldown > 0) truck.bonkCooldown = Math.max(0, truck.bonkCooldown - dt);
  truck.squash *= Math.exp(-10 * dt);

  // Smooth elastic corner-sliding collisions (zero snagging!)
  const truckRadius = 1.24;
  let bonked = false;
  let bonkStrength = 0;
  let collided = false;

  const resolveSlide = (nx: number, nz: number, push: number) => {
    collided = true;
    truck.x += nx * (push + 0.02);
    truck.z += nz * (push + 0.02);
    const vn = truck.vx * nx + truck.vz * nz;
    if (vn < 0) {
      const strength = Math.min(1, Math.abs(vn) / 11);
      // Slide tangentially cleanly instead of sticking hard to walls
      truck.vx -= 1.22 * vn * nx;
      truck.vz -= 1.22 * vn * nz;
      truck.vx *= 0.88;
      truck.vz *= 0.88;
      if (strength > 0.18 && truck.bonkCooldown <= 0) {
        bonked = true;
        bonkStrength = Math.max(bonkStrength, strength);
        truck.bonkCooldown = 0.28;
        truck.squash = Math.min(0.18, strength * 0.2);
      }
    }
  };

  for (let i = 0; i < CIRCLE_COLLIDERS.length; i++) {
    const c = CIRCLE_COLLIDERS[i];
    const dx = truck.x - c.x;
    const dz = truck.z - c.z;
    const minDist = truckRadius + c.radius;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist && dSq > 0.0001) {
      const d = Math.sqrt(dSq);
      resolveSlide(dx / d, dz / d, minDist - d);
    }
  }

  for (let i = 0; i < RECT_COLLIDERS.length; i++) {
    const r = RECT_COLLIDERS[i];
    const clampedX = Math.max(r.x - r.halfW, Math.min(r.x + r.halfW, truck.x));
    const clampedZ = Math.max(r.z - r.halfD, Math.min(r.z + r.halfD, truck.z));
    const dx = truck.x - clampedX;
    const dz = truck.z - clampedZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < truckRadius * truckRadius) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        resolveSlide(dx / d, dz / d, truckRadius - d);
      } else {
        const penX = r.halfW - Math.abs(truck.x - r.x);
        const penZ = r.halfD - Math.abs(truck.z - r.z);
        if (penX < penZ) {
          resolveSlide(truck.x >= r.x ? 1 : -1, 0, penX + truckRadius);
        } else {
          resolveSlide(0, truck.z >= r.z ? 1 : -1, penZ + truckRadius);
        }
      }
    }
  }

  // Soft snow embankment boundary
  const limit = WORLD_PLAYABLE_RADIUS - 4.4;
  if (truck.x < -limit) resolveSlide(1, 0, -limit - truck.x);
  if (truck.x > limit) resolveSlide(-1, 0, truck.x - limit);
  if (truck.z < -limit) resolveSlide(0, 1, -limit - truck.z);
  if (truck.z > limit) resolveSlide(0, -1, truck.z - limit);

  truck.speed = Math.hypot(truck.vx, truck.vz);
  truck.signedSpeed = newFwd;
  truck.driftAngle =
    truck.speed > 1.4 ? Math.abs(Math.atan2(newLat, Math.max(0.5, Math.abs(newFwd)))) : 0;
  truck.isDrifting =
    truck.speed > 4.0 && (truck.driftAngle > 0.2 || (input.drift && Math.abs(steer) > 0.1));
  truck.saltActive = stats.saltRadius > 0 && truck.speed > 0.8;

  // Automatic anti-stuck recovery if pressed against an obstacle with throttle held
  let unstuckTriggered = false;
  if (autoUnstuck && Math.abs(throttle) > 0 && (collided || (truck.stuckTimer > 0 && truck.speed < 1.35))) {
    truck.stuckTimer += dt;
    if (truck.stuckTimer > 1.15) {
      truck.stuckTimer = 0;
      const toCenter = Math.hypot(SPAWN_POINT.x - truck.x, SPAWN_POINT.z - truck.z);
      if (toCenter > 2) {
        truck.x += ((SPAWN_POINT.x - truck.x) / toCenter) * 3.2;
        truck.z += ((SPAWN_POINT.z - truck.z) / toCenter) * 3.2;
      } else {
        truck.x = SPAWN_POINT.x;
        truck.z = SPAWN_POINT.z;
      }
      truck.vx = 0;
      truck.vz = 0;
      unstuckTriggered = true;
    }
  } else if (truck.speed >= 1.6 || Math.abs(throttle) === 0) {
    truck.stuckTimer = 0;
  } else {
    truck.stuckTimer = Math.max(0, truck.stuckTimer - dt * 0.5);
  }

  return { bonked, bonkStrength, unstuckTriggered };
}

export interface ComboStepResult {
  leveledUp: boolean;
  bankedAmount: number;
}

export function stepComboState(
  combo: ComboState,
  cellsCleared: number,
  isDrifting: boolean,
  speed: number,
  baseCashPerCell: number,
  comboGainMult: number,
  dt: number,
): ComboStepResult {
  let leveledUp = false;
  let bankedAmount = 0;

  if (cellsCleared > 0) {
    combo.bankedPool += cellsCleared * baseCashPerCell * (isDrifting ? 1.25 : 1.0);
    combo.timer = combo.maxTimer;
    combo.heat += cellsCleared * 0.022 * (isDrifting ? 1.9 : 1.0) * comboGainMult;
  }

  if (isDrifting && speed > 4.0) {
    combo.driftDistance += speed * dt;
    combo.heat += 0.25 * comboGainMult * dt;
    if (combo.timer > 0) {
      combo.timer = Math.min(combo.maxTimer, combo.timer + 0.45 * dt);
    }
  }

  while (combo.heat >= 1.0 && combo.multiplier < 4) {
    combo.heat -= 1.0;
    combo.multiplier += 1;
    combo.bestMultiplier = Math.max(combo.bestMultiplier, combo.multiplier);
    combo.timer = combo.maxTimer;
    leveledUp = true;
  }
  if (combo.multiplier >= 4) combo.heat = Math.min(1, combo.heat);

  if (combo.timer > 0) {
    combo.timer = Math.max(0, combo.timer - dt);
    if (combo.timer === 0) {
      bankedAmount = Math.round(combo.bankedPool * combo.multiplier);
      combo.bankedPool = 0;
      combo.multiplier = 1;
      combo.heat = 0;
      combo.driftDistance = 0;
    }
  }

  return { leveledUp, bankedAmount };
}

export function flushComboBank(combo: ComboState): number {
  const payout = Math.round(combo.bankedPool * combo.multiplier);
  combo.bankedPool = 0;
  combo.multiplier = 1;
  combo.timer = 0;
  combo.heat = 0;
  combo.driftDistance = 0;
  return payout;
}

export function trimComboOnBonk(combo: ComboState): number {
  // Crashing forfeits the unbanked combo pool instead of granting free cash!
  combo.bankedPool = 0;
  combo.multiplier = Math.max(1, combo.multiplier - 1);
  combo.heat = 0;
  combo.timer = combo.multiplier > 1 ? combo.maxTimer * 0.45 : 0;
  return 0;
}

export function evaluateShiftEnd(
  clearRatio: number,
  timeRemaining: number,
  shiftDuration: number,
  stormLevel: number,
  shiftCash: number,
  snowSold: number,
  bestCombo: number,
  currentCash: number,
  bestScore: number,
  level: number,
  xpGained: number,
  rebirths = 0,
  clearTarget = VICTORY_CLEAR_RATIO,
): ShiftSummary | null {
  const victory = clearRatio >= clearTarget;
  const timedOut = timeRemaining <= 0;
  if (!victory && !timedOut) return null;

  const elapsedTime = Math.max(0, shiftDuration - timeRemaining);
  const rebMult = getRebirthMultiplier(rebirths);
  const timeBonus = victory ? Math.round(Math.max(0, timeRemaining) * 1.2 * rebMult) : 0;
  const stormBonus = Math.round((victory ? 60 + stormLevel * 30 : clearRatio * 35) * rebMult);
  const bonusCash = timeBonus + stormBonus;
  const totalShiftEarnings = shiftCash + bonusCash;

  return {
    victory,
    stormLevel,
    clearedPct: Math.min(100, Math.round(clearRatio * 100)),
    shiftCash: totalShiftEarnings,
    bonusCash,
    snowSold: Math.round(snowSold),
    bestCombo,
    elapsedTime,
    durationLimit: shiftDuration,
    totalCash: currentCash + bonusCash,
    bestScore: Math.max(bestScore, totalShiftEarnings),
    level,
    xpGained: Math.round(xpGained),
    rebirths,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = readProgress();
    return raw === null ? createDefaultSave() : parseSave(raw);
  } catch {
    protectProgress();
    return createDefaultSave();
  }
}

export function parseSave(raw: string): SaveData {
  const parsed: Partial<SaveData> = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
      (parsed.saveVersion !== undefined && (!Number.isInteger(parsed.saveVersion) || parsed.saveVersion > SAVE_SCHEMA_VERSION)) ||
      (![parsed.cash, parsed.level, parsed.lifetimeCash].some(Number.isFinite) &&
       !UPGRADE_DEFS.some(u => Number.isFinite(parsed.upgrades?.[u.id])))) {
    throw new Error('Unrecognized save');
  }
  const quests = createInitialQuests();
  if (parsed.questDay === getTodayKey() && Array.isArray(parsed.quests)) {
    for (const quest of quests) {
      const saved = parsed.quests.find(q => q?.id === quest.id);
      if (!saved) continue;
      quest.progress = Math.min(quest.target, amountOrZero(saved.progress));
      quest.claimed = saved.claimed === true;
    }
  }
  const defSet = createDefaultSettings();
  const unlockedRigs = sanitizeUnlockedRigs(parsed.unlockedRigs);
  const ps = parsed.settings;
  return {
    saveVersion: SAVE_SCHEMA_VERSION,
    cash: amountOrZero(parsed.cash),
    lifetimeCash: amountOrZero(parsed.lifetimeCash),
    totalSnowCleared: amountOrZero(parsed.totalSnowCleared),
    rebirths: numOr(parsed.rebirths, 0),
    xp: Math.min(100_000_000, numOr(parsed.xp, 0)),
    level: Math.max(1, numOr(parsed.level, 1)),
    bestScore: numOr(parsed.bestScore, 0),
    hauls: Math.floor(amountOrZero(parsed.hauls)),
    guideDone: parsed.guideDone === true,
    rushBest: Math.floor(amountOrZero(parsed.rushBest)),
    lanternBest: typeof parsed.lanternBest === 'number' && Number.isFinite(parsed.lanternBest) &&
      parsed.lanternBest > 0 && parsed.lanternBest < Number.MAX_SAFE_INTEGER ? parsed.lanternBest : 0,
    stormLevel: Math.max(1, numOr(parsed.stormLevel, 1)),
    siloStored: amountOrZero(parsed.siloStored),
    muted: Boolean(parsed.muted),
    mood: parsed.mood === 'noon' || parsed.mood === 'dusk' ? parsed.mood : 'golden',
    radioStationIndex: Math.max(0, Math.min(2, numOr(parsed.radioStationIndex, 0))),
    radioPlaying: typeof parsed.radioPlaying === 'boolean' ? parsed.radioPlaying : true,
    radioVolume: clampUnit(parsed.radioVolume, 0.55),
    username: typeof parsed.username === 'string' ? parsed.username.slice(0, 16) : '',
    settings: {
      graphicsPreset:
        ps?.graphicsPreset === 'low' ||
        ps?.graphicsPreset === 'balanced' ||
        ps?.graphicsPreset === 'high' ||
        ps?.graphicsPreset === 'ultra' ||
        ps?.graphicsPreset === 'auto'
          ? ps.graphicsPreset
          : defSet.graphicsPreset,
      cameraMode:
        ps?.cameraMode === 'chase' ||
        ps?.cameraMode === 'hood' ||
        ps?.cameraMode === 'drone' ||
        ps?.cameraMode === 'iso'
          ? ps.cameraMode
          : defSet.cameraMode,
      mood: ps?.mood === 'noon' || ps?.mood === 'dusk' || ps?.mood === 'golden' ? ps.mood : defSet.mood,
      difficulty: ps?.difficulty === 'hardcore' ? 'hardcore' : 'standard',
      trafficDensity:
        ps?.trafficDensity === 'off' || ps?.trafficDensity === 'busy' || ps?.trafficDensity === 'light'
          ? ps.trafficDensity
          : defSet.trafficDensity,
      bloomEnabled: typeof ps?.bloomEnabled === 'boolean' ? ps.bloomEnabled : defSet.bloomEnabled,
      showSellArrow: typeof ps?.showSellArrow === 'boolean' ? ps.showSellArrow : defSet.showSellArrow,
      showMinimap: typeof ps?.showMinimap === 'boolean' ? ps.showMinimap : defSet.showMinimap,
      floatingPopups: typeof ps?.floatingPopups === 'boolean' ? ps.floatingPopups : defSet.floatingPopups,
      fovOffset:
        typeof ps?.fovOffset === 'number' && Number.isFinite(ps.fovOffset)
          ? Math.max(-8, Math.min(12, Math.round(ps.fovOffset)))
          : defSet.fovOffset,
      masterVolume: clampUnit(ps?.masterVolume, defSet.masterVolume),
      sfxVolume: clampUnit(ps?.sfxVolume, defSet.sfxVolume),
      steerSensitivity:
        typeof ps?.steerSensitivity === 'number' && Number.isFinite(ps.steerSensitivity)
          ? Math.max(0.6, Math.min(1.5, ps.steerSensitivity))
          : defSet.steerSensitivity,
      invertReverse: Boolean(ps?.invertReverse),
      autoMelt: ps?.autoMelt !== false,
      autoUnstuck: typeof ps?.autoUnstuck === 'boolean' ? ps.autoUnstuck : defSet.autoUnstuck,
      fallingSnow: typeof ps?.fallingSnow === 'boolean' ? ps.fallingSnow : defSet.fallingSnow,
      cameraShake: clampUnit(ps?.cameraShake, defSet.cameraShake),
      reducedMotion: typeof ps?.reducedMotion === 'boolean' ? ps.reducedMotion : defSet.reducedMotion,
      highContrast: typeof ps?.highContrast === 'boolean' ? ps.highContrast : defSet.highContrast,
      colorblindMode: typeof ps?.colorblindMode === 'boolean' ? ps.colorblindMode : defSet.colorblindMode,
      audioSubtitles: typeof ps?.audioSubtitles === 'boolean' ? ps.audioSubtitles : defSet.audioSubtitles,
      tvSafeMargin: typeof ps?.tvSafeMargin === 'boolean' ? ps.tvSafeMargin : defSet.tvSafeMargin,
    },
    upgrades: {
      blade: clampLvl(parsed.upgrades?.blade),
      engine: clampLvl(parsed.upgrades?.engine),
      tires: clampLvl(parsed.upgrades?.tires),
      chains: clampLvl(parsed.upgrades?.chains),
      hydraulics: clampLvl(parsed.upgrades?.hydraulics),
      hopper: clampLvl(parsed.upgrades?.hopper),
      compressor: clampLvl(parsed.upgrades?.compressor),
      silo: clampLvl(parsed.upgrades?.silo),
      heater: clampLvl(parsed.upgrades?.heater),
      tower_thermal: clampLvl(parsed.upgrades?.tower_thermal),
      tower_salt: clampLvl(parsed.upgrades?.tower_salt),
      tower_radar: clampLvl(parsed.upgrades?.tower_radar),
      tower_silo: clampLvl(parsed.upgrades?.tower_silo),
      salt: clampLvl(parsed.upgrades?.salt),
      melter: clampLvl(parsed.upgrades?.melter),
      magnet: clampLvl(parsed.upgrades?.magnet),
      turbo: clampLvl(parsed.upgrades?.turbo),
      taxbreak: clampLvl(parsed.upgrades?.taxbreak),
    },
    unlockedRigs,
    fittedKits: unlockedRigs.filter(id => Array.isArray(parsed.fittedKits) && parsed.fittedKits.includes(id)),
    activeRig: sanitizeActiveRig(parsed.activeRig, unlockedRigs),
    activeContractId: getContractDef(parsed.activeContractId ?? '').id,
    completedContracts: Array.isArray(parsed.completedContracts)
      ? parsed.completedContracts.filter((x): x is string => typeof x === 'string')
      : [],
    quests,
    questDay: getTodayKey(),
    lastSeenAt: typeof parsed.lastSeenAt === 'number' && Number.isFinite(parsed.lastSeenAt) ? parsed.lastSeenAt : Date.now(),
  };
}

export function restoreBackup(raw: string): boolean {
  const data = JSON.parse(raw);
  if (!Number.isFinite(data?.cash) || data.cash < 0 || data.cash > Number.MAX_SAFE_INTEGER || !data.upgrades ||
      typeof data.upgrades !== 'object' || Array.isArray(data.upgrades) ||
      !UPGRADE_DEFS.some(u => Number.isFinite(data.upgrades[u.id]))) {
    throw new Error('Incomplete backup');
  }
  return writeProgress(JSON.stringify(parseSave(raw)), 'restore');
}

function amountOrZero(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER ? v : 0;
}

const VALID_RIG_IDS: ReadonlySet<string> = new Set(FLEET_RIGS.map((r) => r.id));

function sanitizeUnlockedRigs(input: unknown): RigId[] {
  const out = new Set<RigId>(['pickup']);
  if (Array.isArray(input)) {
    for (const id of input) {
      if (typeof id === 'string' && VALID_RIG_IDS.has(id)) out.add(id as RigId);
    }
  }
  return Array.from(out);
}

function sanitizeActiveRig(input: unknown, unlocked: RigId[]): RigId {
  if (typeof input === 'string' && unlocked.includes(input as RigId)) return input as RigId;
  return 'pickup';
}

export function persistSaveData(save: SaveData): boolean {
  return writeProgress(JSON.stringify(save));
}

export function resetLocalSave(): SaveData {
  const fresh = createDefaultSave();
  writeProgress(JSON.stringify(fresh), 'reset');
  return fresh;
}

function numOr(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v <= Number.MAX_SAFE_INTEGER ? Math.max(0, Math.floor(v)) : fallback;
}

function clampUnit(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
}

function clampLvl(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(5, Math.floor(v)));
}
