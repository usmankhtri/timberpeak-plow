export type GamePhase = 'title' | 'playing' | 'paused' | 'sell' | 'upgrades' | 'shop' | 'rebirth' | 'summary' | 'settings' | 'leaderboard' | 'account' | 'contracts' | 'map';

export type LightingMood = 'golden' | 'noon' | 'dusk';
export type WeatherKind = 'sunny' | 'light_snow' | 'overcast' | 'blizzard';
export type BladeAngleMode = 'left' | 'center' | 'right';
export type BladeHeightMode = 'down' | 'skim' | 'up';
export type ShopTab = 'truck' | 'depot' | 'towers' | 'prestige' | 'fleet';
export type RigId = 'pickup' | 'ranger' | 'titan' | 'aurora' | 'forge' | 'lynx' | 'tempest' | 'apex';
export type CameraAngleMode = 'iso' | 'chase' | 'hood' | 'drone';
export type DifficultyMode = 'standard' | 'hardcore';
export type TrafficDensity = 'off' | 'light' | 'busy';

export interface FloatingCashPopup {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
  color: string;
}

export interface QuestItem {
  id: 'plow_snow' | 'drift_combo' | 'golden_hits' | 'blizzard_haul';
  label: string;
  target: number;
  progress: number;
  rewardCash: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DriverBadge {
  id: string;
  label: string;
  tone: 'blue' | 'cyan' | 'gold' | 'green' | 'amber' | 'purple';
}
export type GraphicsPreset = 'auto' | 'low' | 'balanced' | 'high' | 'ultra';
export type ResolvedTier = 'low' | 'balanced' | 'high' | 'ultra';

export type UpgradeId =
  | 'blade'
  | 'engine'
  | 'tires'
  | 'chains'
  | 'hydraulics'
  | 'hopper'
  | 'compressor'
  | 'silo'
  | 'heater'
  | 'tower_thermal'
  | 'tower_salt'
  | 'tower_radar'
  | 'tower_silo'
  | 'salt'
  | 'melter'
  | 'magnet'
  | 'turbo'
  | 'taxbreak';

export interface UpgradeLevels {
  blade: number;
  engine: number;
  tires: number;
  chains: number;
  hydraulics: number;
  hopper: number;
  compressor: number;
  silo: number;
  heater: number;
  tower_thermal: number;
  tower_salt: number;
  tower_radar: number;
  tower_silo: number;
  salt: number;
  melter: number;
  magnet: number;
  turbo: number;
  taxbreak: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  tab: ShopTab;
  name: string;
  role: string;
  maxLevel: number;
  baseCost: number;
  costMult: number;
  perLevelLabel: string;
}

export interface GameSettings {
  graphicsPreset: GraphicsPreset;
  cameraMode: CameraAngleMode;
  mood: LightingMood;
  difficulty: DifficultyMode;
  trafficDensity: TrafficDensity;
  bloomEnabled: boolean;
  showSellArrow: boolean;
  showMinimap: boolean;
  floatingPopups: boolean;
  fovOffset: number; // -8..+12
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  steerSensitivity: number; // 0.6..1.5
  invertReverse: boolean;
  autoMelt: boolean;
  autoUnstuck: boolean;
  fallingSnow: boolean;
  cameraShake: number; // 0..1
  reducedMotion: boolean;
  highContrast: boolean;
  colorblindMode: boolean;
  audioSubtitles: boolean;
  tvSafeMargin: boolean;
}

export type InputDeviceKind = 'keyboard' | 'touch' | 'gamepad';

export interface PlowStats {
  bladeHalfWidth: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  normalGrip: number;
  driftGrip: number;
  comboGainMult: number;
  hopperCapacity: number;
  saltRadius: number;
  melterRatePerSec: number;
  autoCashPerUnit: number;
  siloCapacity: number;
  siloBonusMult: number;
  shiftDuration: number;
  cashPerCell: number;
  magnetRadius: number;
  boostCapacityMult: number;
  boostRechargeMult: number;
  globalCashMult: number;
  iceGripBonus: number;
  snowDragReduction: number;
  snowValueMult: number;
  towerSaltPower: number;
  towerGoldenBonusMult: number;
  siloPassivePerMin: number;
}

export interface TruckState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number; // radians, 0 = +Z, PI/2 = +X
  angVel: number;
  steerAngle: number;
  speed: number;
  signedSpeed: number;
  driftAngle: number;
  isDrifting: boolean;
  isBraking: boolean;
  isBoosting: boolean;
  boostMeter: number; // 0..100
  saltActive: boolean;
  snowLoad: number; // m³ stored in rear hopper bed
  bladeMode: BladeAngleMode;
  bladeHeight: BladeHeightMode;
  bonkCooldown: number;
  squash: number;
  pitchTilt: number;
  stuckTimer: number;
}

export interface ComboState {
  multiplier: number;
  timer: number;
  maxTimer: number;
  bankedPool: number;
  heat: number;
  driftDistance: number;
  bestMultiplier: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  boost: boolean;
}

export interface MarketState {
  pricePerUnit: number; // $/m³
  demandLabel: 'Steady' | 'Ski Rush' | 'Cold Snap' | 'Blizzard Boom';
  trend: 'up' | 'down' | 'flat';
  timer: number;
}

export interface SaveData {
  hauls?: number;
  guideDone?: boolean;
  lanternBest?: number;
  rushBest?: number;
  saveVersion: number;
  cash: number;
  lifetimeCash: number;
  totalSnowCleared: number;
  rebirths: number;
  xp: number;
  level: number;
  bestScore: number;
  stormLevel: number;
  siloStored: number;
  upgrades: UpgradeLevels;
  unlockedRigs: RigId[];
  fittedKits: RigId[];
  activeRig: RigId;
  activeContractId: string;
  completedContracts: string[];
  quests: QuestItem[];
  questDay: string;
  lastSeenAt: number;
  muted: boolean;
  mood: LightingMood;
  radioStationIndex: number;
  radioPlaying: boolean;
  radioVolume: number;
  username: string;
  settings: GameSettings;
}

export interface ShiftSummary {
  victory: boolean;
  stormLevel: number;
  clearedPct: number;
  shiftCash: number;
  bonusCash: number;
  finalSale?: number;
  snowSold: number;
  bestCombo: number;
  elapsedTime: number;
  durationLimit: number;
  totalCash: number;
  bestScore: number;
  level: number;
  xpGained: number;
  rebirths: number;
}

export interface HudSnapshot {
  hauls: number;
  haulBonus: number;
  payoutVisible: boolean;
  guideDone: boolean;
  driveSeconds: number;
  lastPayout: number;
  hopperQuote: number;
  siloQuote: number;
  lesson: import('./firstDrive').Lesson;
  run: import('./rush').Run | null;
  rushBest: number;
  phase: GamePhase;
  cash: number;
  lifetimeCash: number;
  totalSnowCleared: number;
  rebirths: number;
  rebirthMult: number;
  rebirthCost: number;
  canRebirth: boolean;
  shiftCash: number;
  bestScore: number;
  stormLevel: number;
  level: number;
  xp: number;
  xpForNext: number;
  rankTitle: string;
  districtName: string;
  clearedPct: number;
  timeRemaining: number;
  shiftDuration: number;
  speedKmh: number;
  isDrifting: boolean;
  isBoosting: boolean;
  boostPct: number;
  bladeMode: BladeAngleMode;
  bladeHeight: BladeHeightMode;
  snowDepthPct: number;
  snowLoad: number;
  hopperCapacity: number;
  autoCashRate: number;
  pendingSaleBonus: number;
  siloStored: number;
  siloCapacity: number;
  marketPrice: number;
  marketLabel: MarketState['demandLabel'];
  marketTrend: MarketState['trend'];
  comboMultiplier: number;
  comboPool: number;
  comboTimerRatio: number;
  comboHeat: number;
  zonePrompt: 'none' | 'sell' | 'silo' | 'upgrade' | 'shop' | 'rebirth';
  goldenRemaining: number;
  upgrades: UpgradeLevels;
  unlockedRigs: RigId[];
  fittedKits: RigId[];
  activeRig: RigId;
  quests: QuestItem[];
  badges: DriverBadge[];
  offlineEarned: number;
  offlineMinutes: number;
  wipersOn: boolean;
  seasonId: string;
  seasonLabel: string;
  seasonTimeLeft: string;
  muted: boolean;
  mood: LightingMood;
  weatherKind: WeatherKind;
  weatherLabel: string;
  weatherGripPct: number;
  weatherVisibilityPct: number;
  weatherCashMult: number;
  cameraMode: CameraAngleMode;
  graphicsPreset: GraphicsPreset;
  resolvedTier: ResolvedTier;
  settings: GameSettings;
  username: string;
  summary: ShiftSummary | null;
  toastText: string;
  toastKey: number;
  previousPhaseBeforeModal: 'playing' | 'summary' | 'paused' | 'title';
  webglError: boolean;
  loadingProgress: number;
  loadingLabel: string;
  freeRoam: boolean;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  goldenCoords: Array<{ x: number; z: number }>;
  // Cozy lofi radio state
  radioPlaying: boolean;
  radioStationIndex: number;
  radioFreq: string;
  radioStationName: string;
  radioStationMood: string;
  radioAccent: string;
  radioTrackTitle: string;
  radioVolume: number;
  radioPopupVisible: boolean;
  radioPopupKey: number;
  // Expanded contract, difficulty & feedback state
  activeContractId: string;
  activeContractName: string;
  contractTargetPct: number;
  contractCashMult: number;
  completedContracts: string[];
  melterUnlocked: boolean;
  floatingPopups: FloatingCashPopup[];
  activeOrderName: string;
  activeOrderDistrict: string;
  activeOrderX: number;
  activeOrderZ: number;
  activeOrderTip: number;
  activeOrderDistM: number;
  ordersCompleted: number;
  waypoint: { x: number; z: number } | null;
  // Chill Dynamic Storm Surge events
  stormSeconds: number;
  stormEventActive: boolean;
  stormEventName: string;
  stormEventPct: number;
  stormEventReward: number;
  stormEventDistM: number;
  stormEventX: number;
  stormEventZ: number;
  stormEventRadius: number;
  // Production accessibility & cross-platform input state
  inputDevice: InputDeviceKind;
  audioCaption: string;
}

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'building' | 'gazebo' | 'tree' | 'rock' | 'lamp' | 'snowman' | 'pylon' | 'car' | 'tower';
}

export interface RectCollider {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  kind: 'building' | 'fence' | 'logs' | 'silo';
}

export interface BuildingBlueprint {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  style: 'lodge' | 'bakery' | 'store' | 'depot' | 'cabin' | 'ski_lodge' | 'sawmill' | 'barn' | 'tower' | 'observatory';
  wallColor: number;
  trimColor: number;
  roofColor: number;
}

export const WORLD_PLAYABLE_RADIUS = 96; // 192m x 192m huge alpine valley!
export const SNOW_GRID_SIZE = 96; // 96x96 smooth snow clearing grid (2.0m cells)
export const SNOW_CELL_SIZE = (WORLD_PLAYABLE_RADIUS * 2) / SNOW_GRID_SIZE;
export const VICTORY_CLEAR_RATIO = 0.85;
export const SAVE_STORAGE_KEY = 'timberpeak_plow_save_v3';
export const SAVE_SCHEMA_VERSION = 3;
