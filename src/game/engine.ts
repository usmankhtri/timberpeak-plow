import { bagCapacity, deliveryReward, fullQuote, inTraining } from './hauls';
import { JobMarkers } from './workArea';
import { makeShowroom } from './showroom';
import { trainingLane } from './depot';
import { coach, type Lesson, type Trip } from './firstDrive';
import { collectRush, crystals, newRun, tickRush, type Run } from './rush';
import { makeCrystals } from './crystals';
import { AutoResolution } from './autoResolution';
import { platform } from '../platform';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BladeHeightMode,
  CameraAngleMode,
  FloatingCashPopup,
  GamePhase,
  GameSettings,
  GraphicsPreset,
  HudSnapshot,
  InputDeviceKind,
  InputState,
  LightingMood,
  PlowStats,
  ResolvedTier,
  RigId,
  SaveData,
  ShiftSummary,
  TruckState,
  UpgradeId,
  WeatherKind,
} from './types';
import { detectInitialInputDevice, getResponsiveCameraParams } from './device';
import {
  addXp,
  applyUpgradePurchase,
  applyUpgradePurchaseMax,
  canPerformRebirth,
  computePlowStats,
  createInitialCombo,
  createInitialMarket,
  createInitialTruck,
  cycleBladeHeight,
  cycleBladeMode,
  cycleCameraMode,
  evaluateShiftEnd,
  flushComboBank,
  getBladeHeightOffset,
  getBladeYawOffset,
  getCameraLabel,
  getRankTitle,
  getRebirthCost,
  getRebirthMultiplier,
  getXpForNextLevel,
  loadSaveData,
  performRebirthReset,
  persistSaveData,
  resetLocalSave,
  sellSnowLoad,
  stepComboState,
  stepMarket,
  stepTruckPhysics,
  trimComboOnBonk,
} from './rules';
import {
  getDistrictName,
  REBIRTH_ZONE,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  SPAWN_POINT,
  UPGRADE_ZONE,
} from './townLayout';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { buildSnowplowTruck, TruckRig } from './models';
import { ClearResult, SnowField } from './snowField';
import { ParticleSystem } from './particles';
import { SoundEngine } from './audio';
import { buildTownWorld, TownWorld } from './world';
import {
  clampRadioVolume,
  cycleRadioStation,
  getNextTrackIndex,
  getRadioStation,
  getRadioTrackTitle,
  TRACK_DURATION_SEC,
} from './radio';
import {
  createInitialWeather,
  getWeatherWindGust,
  setWeatherImmediate,
  stepWeather,
  WEATHER_PROFILES,
} from './weather';
import { canFitKit, canUnlockRig, FLEET_RIGS, getRigDef } from './fleet';
import { refreshDailyQuests, computeDriverBadges, computeOfflineEarnings, getWeeklySeasonInfo } from './missions';
import { TrafficSystem } from './traffic';
import { TowerSystem } from './towers';
import { getContractDef, isContractUnlocked } from './contracts';
import { ValleyLifeSystem } from './valleyLife';
import {
  ActiveOrderState,
  computeOrderTip,
  createInitialOrder,
  formatDistanceMeters,
  isInsideOrderStop,
  pickNextOrderStop,
} from './orders';
import {
  createStormEventState,
  StormEventState,
  stepStormEvent,
} from './stormEvents';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function resolveGraphicsTier(preset: GraphicsPreset, isSoftwareGl: boolean): ResolvedTier {
  if (preset !== 'auto') return preset;
  if (isSoftwareGl) return 'low';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mobile = typeof window !== 'undefined' &&
    (window.matchMedia('(pointer:coarse)').matches || Math.min(window.innerWidth,window.innerHeight)<500);
  const memory = (globalThis.navigator as Navigator & {deviceMemory?:number})?.deviceMemory;
  if (cores <= 4 || (memory && memory <= 4)) return 'low';
  if (mobile) return cores >= 6 ? 'balanced' : 'low';
  if (cores >= 8) return 'high';
  return 'balanced';
}

const MOOD_PRESETS: Record<
  LightingMood,
  { sky: number; fog: number; sunColor: number; sunInt: number; sunPos: [number, number, number]; hemiSky: number; hemiGround: number; hemiInt: number; exp: number; beamOp: number }
> = {
  golden: {
    sky: 0x8db6e4,
    fog: 0.0028,
    sunColor: 0xffba68,
    sunInt: 3.15,
    sunPos: [64, 24, 32],
    hemiSky: 0x5ea2eb,
    hemiGround: 0x243b5c,
    hemiInt: 0.48,
    exp: 0.96,
    beamOp: 0.16,
  },
  noon: {
    sky: 0xaad0f0,
    fog: 0.0032,
    sunColor: 0xfff3de,
    sunInt: 2.65,
    sunPos: [36, 54, 38],
    hemiSky: 0x8bc8f8,
    hemiGround: 0x3b5370,
    hemiInt: 0.62,
    exp: 0.9,
    beamOp: 0.05,
  },
  dusk: {
    sky: 0x16243d,
    fog: 0.0052,
    sunColor: 0xff8542,
    sunInt: 0.78,
    sunPos: [-62, 14, -24],
    hemiSky: 0x3b5d94,
    hemiGround: 0x101826,
    hemiInt: 0.32,
    exp: 0.92,
    beamOp: 0.62,
  },
};

export interface CloudSyncPayload {
  cash: number;
  lifetimeCash: number;
  rebirths: number;
  level: number;
  xp: number;
  stormLevel: number;
  bestScore: number;
  totalSnowCleared: number;
}

export class SnowplowGameEngine {
  private readonly mountEl: HTMLElement;
  private readonly onSnapshot: (snap: HudSnapshot) => void;
  private readonly onCloudSync?: (payload: CloudSyncPayload) => void;
  private readonly isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private environment?: THREE.WebGLRenderTarget;
  private readonly autoResolution = new AutoResolution();
  private redraw = true;
  private gamepadDenied = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private textures!: ProceduralTextures;
  private town!: TownWorld;
  private snowField!: SnowField;
  private particles!: ParticleSystem;
  private traffic!: TrafficSystem;
  private towers!: TowerSystem;
  private valleyLife!: ValleyLifeSystem;
  private sellArrowGroup!: THREE.Group;
  private orderBeaconGroup!: THREE.Group;
  private stormBeaconGroup!: THREE.Group;
  private job?: JobMarkers;
  private jobPct = 0;
  private xpFraction = 0;
  private waypointBeaconGroup!: THREE.Group;
  private activeOrder: ActiveOrderState;
  private readonly stormEvent: StormEventState = createStormEventState(14);
  private moundDrag = 0;
  private truckSnowAccum = 0.08;
  private showroom?: ReturnType<typeof makeShowroom>;
  private previewRig?: RigId;
  private previewTurn = 0;
  private previewBlade = false;
  private lane!: ReturnType<typeof trainingLane>;
  private driveSeconds = 0;
  private lastPayout = 0;
  private payoutTimer = 0;
  private lesson: Lesson = null;
  private run: Run | null = null;
  private gems?: ReturnType<typeof makeCrystals>;
  private waypoint: { x: number; z: number } | null = null;
  private exhaustTimer = 0;
  private pointLights: THREE.PointLight[] = [];
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private truckRig!: TruckRig;
  private readonly audio = new SoundEngine();

  private save: SaveData;
  private stats: PlowStats;
  private resolvedTier: ResolvedTier;
  private phase: GamePhase = 'title';
  private previousPhaseBeforeModal: 'playing' | 'summary' | 'paused' | 'title' = 'playing';
  private truck: TruckState;
  private combo = createInitialCombo();
  private market = createInitialMarket();
  private readonly weather = createInitialWeather();
  private redustAcc = 0;
  private goldenRespawnTimer = 0;
  private snowDepthUnderBlade = 0;
  private towerSaltAcc = 0;
  private towerSiloCashAcc = 0;

  private floatingPopupPool: Array<{
    id: number;
    text: string;
    color: string;
    wx: number;
    wy: number;
    wz: number;
    life: number;
    maxLife: number;
  }> = [];
  private nextPopupId = 1;
  private readonly _projVec = new THREE.Vector3();
  private tierSnowMult = 1.0;
  private tierExposureOffset = 0;
  private tierFogMult = 1.0;
  private wipersOn = false;
  private wiperPhase = 0;
  private trackDistAcc = 0;
  private bankDistAcc = 0;
  private hornCooldown = 0;
  private offlineEarned = 0;
  private offlineMinutes = 0;
  private lastBeamOpacity = 0.14;
  private saveLastSeenTimer = 0;
  private gamepadActive = false;
  private inputDevice: InputDeviceKind = detectInitialInputDevice(undefined, platform.device);
  private audioCaption = '';
  private audioCaptionTimer = 0;
  private readonly gamepadBtnLatch = new Set<number>();
  private shiftCash = 0;
  private snowSoldShift = 0;
  private xpGainedShift = 0;
  private autoCashBuffer = 0;
  private pendingSaleBonus = 0;
  private shiftDuration = 180;
  private timeRemaining = 180;
  private freeRoam = false;
  private summary: ShiftSummary | null = null;
  private toastText = '';
  private toastKey = 0;
  private toastTimer = 0;
  private webglError = false;
  private loadingProgress = 15;
  private loadingLabel = 'Shaping Timberpeak Valley...';
  private zoomLevel = 1.0;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private smokeTimer = 0;
  private hudPushTimer = 0;
  private cloudSyncTimer = 0;
  private wheelSpin = 0;
  private radioTrackIndex = 0;
  private radioTrackTimer = TRACK_DURATION_SEC;
  private radioPopupTimer = 0;
  private radioPopupKey = 0;

  private readonly keysHeld = new Set<string>();
  private readonly input: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    drift: false,
    boost: false,
  };
  private readonly _clearResult: ClearResult = { cellsCleared: 0, snowVolume: 0, goldenHit: null };
  private readonly _camPos = new THREE.Vector3(24, 24, 34);
  private readonly _camTarget = new THREE.Vector3(0, 0, 2);
  private readonly _desiredCamPos = new THREE.Vector3();
  private readonly _desiredTarget = new THREE.Vector3();
  private readonly _baseSkyColor = new THREE.Color();
  private readonly _tintSkyColor = new THREE.Color();
  private readonly _finalSkyColor = new THREE.Color();
  private readonly _resizeObserver: ResizeObserver;

  constructor(
    mountEl: HTMLElement,
    onSnapshot: (snap: HudSnapshot) => void,
    autostart: boolean,
    onCloudSync?: (payload: CloudSyncPayload) => void,
  ) {
    this.mountEl = mountEl;
    this.onSnapshot = onSnapshot;
    this.onCloudSync = onCloudSync;
    this.isSoftwareGl = detectSoftwareGl();

    this.save = loadSaveData();
    const offline = computeOfflineEarnings(this.save);
    this.offlineEarned = offline.earned;
    this.offlineMinutes = offline.minutesAway;
    this.save.lastSeenAt = Date.now();
    this.resolvedTier = resolveGraphicsTier(this.save.settings.graphicsPreset, this.isSoftwareGl);
    this.audio.setVolumes(this.save.settings.masterVolume, this.save.settings.sfxVolume);
    this.audio.setMuted(this.save.muted);
    this.audio.setRadioState(this.save.radioStationIndex, this.save.radioPlaying, this.save.radioVolume);
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    this.truck = createInitialTruck(this.stats);
    this.activeOrder = createInitialOrder(this.save.stormLevel, this.stats.globalCashMult);
    this.timeRemaining = this.stats.shiftDuration;

    this._resizeObserver = new ResizeObserver(() => this.handleResize());

    this.emitLoading(25, 'Shaping Timberpeak Valley...');
    try {
      const wParam = __PLATFORM__ === 'standalone' ? new URLSearchParams(window.location.search).get('weather') : null;
      if (wParam === 'sunny' || wParam === 'light_snow' || wParam === 'overcast' || wParam === 'blizzard') {
        setWeatherImmediate(this.weather, wParam);
      }
    } catch {
      // ignore query parsing errors
    }
    this.initScene();
    if (this.webglError) return;
    this.bindEvents();
    platform.subscribe(this.syncPlatform);
    this.renderFrame();

    if (autostart) {
      this.emitLoading(100, 'Ready!');
      this.startShift(true, true);
    } else {
      this.emitLoading(100, 'Welcome to Timberpeak!');
      this.setPhase('title');
      this.pushSnapshot();
    }

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private emitLoading(pct: number, label: string): void {
    platform.loading(pct);
    this.loadingProgress = pct;
    this.loadingLabel = label;
    this.pushSnapshot();
  }

  private initScene(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.resolvedTier !== 'low',
        powerPreference: 'high-performance',
      });
    } catch {
      this.webglError = true;
      this.pushSnapshot();
      return;
    }

    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb2cce6);
    this.scene.fog = new THREE.FogExp2(0xb2cce6, 0.0042);

    this.createEnvironment();

    this.camera = new THREE.PerspectiveCamera(34, w / Math.max(1, h), 0.2, 480);
    this.frameTitle();
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camTarget);

    this.hemiLight = new THREE.HemisphereLight(0xaed0f2, 0x4c627d, 0.62);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffc885, 2.25);
    this.sunLight.position.set(56, 34, 28);
    const d = 54;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 190;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x88bef2, 0.58);
    rimLight.position.set(-46, 26, -46);
    this.scene.add(rimLight);

    const gazeboLight = new THREE.PointLight(0xffb85c, 9.5, 22, 1.6);
    gazeboLight.position.set(0, 3.6, 0);
    this.scene.add(gazeboLight);
    const depotLight = new THREE.PointLight(0xffb347, 10.5, 26, 1.5);
    depotLight.position.set(SHOP_ZONE.x, 4.2, SHOP_ZONE.z - 2);
    this.scene.add(depotLight);
    const skiLight = new THREE.PointLight(0xffc370, 10.0, 28, 1.45);
    skiLight.position.set(-37.0, 4.8, -39.0);
    this.scene.add(skiLight);
    const millLight = new THREE.PointLight(0xffb85c, 9.5, 28, 1.45);
    millLight.position.set(37.0, 4.8, -39.0);
    this.scene.add(millLight);
    this.pointLights = [gazeboLight, depotLight, skiLight, millLight];

    this.emitLoading(52, 'Laying Fresh Alpine Powder...');
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.town = buildTownWorld(this.textures);
    this.scene.add(this.town.root); // Static structures share geometry per building.
    this.lane = trainingLane();
    this.scene.add(this.lane);

    this.towers = new TowerSystem();
    this.towers.syncLevels(this.save.upgrades);
    this.scene.add(this.towers.group);

    this.snowField = new SnowField(
      maxAniso,
      this.textures.snowTerrainAlbedo,
      this.textures.snowTerrainBump,
    );
    this.scene.add(this.snowField.overlayMesh);
    this.scene.add(this.snowField.moundMesh);
    this.scene.add(this.snowField.trackMesh);
    this.scene.add(this.snowField.bankMesh);
    this.scene.add(this.snowField.goldenGroup);

    this.traffic = new TrafficSystem();
    this.traffic.setDensity(this.save.settings.trafficDensity);
    this.scene.add(this.traffic.group);

    this.valleyLife = new ValleyLifeSystem();
    this.scene.add(this.valleyLife.root);

    this.particles = new ParticleSystem(this.textures.snowflakeSprite);
    this.scene.add(this.particles.sprayMesh);
    this.scene.add(this.particles.snowFallPoints);

    // Glowing 3D Town Order target ring + subtle vertical beam
    this.orderBeaconGroup = new THREE.Group();
    const orderMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const orderRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 28), orderMat);
    orderRing.rotation.x = -Math.PI / 2;
    orderRing.position.y = 0.14;
    const orderCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 8.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    orderCol.position.y = 4.25;
    this.orderBeaconGroup.add(orderRing, orderCol);
    this.orderBeaconGroup.position.set(this.activeOrder.stop.x, 0, this.activeOrder.stop.z);
    this.scene.add(this.orderBeaconGroup);

    // Optional Dynamic Storm Surge 3D beacon (pulsing amber-cyan ring)
    this.stormBeaconGroup = new THREE.Group();
    const stormRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const stormRing = new THREE.Mesh(new THREE.RingGeometry(11.8, 13.0, 42), stormRingMat);
    stormRing.rotation.x = -Math.PI / 2;
    stormRing.position.y = 0.16;
    const stormCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.35, 16, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    stormCol.position.y = 8;
    this.stormBeaconGroup.add(stormRing, stormCol);
    this.stormBeaconGroup.visible = false;
    this.scene.add(this.stormBeaconGroup);

    // Custom Waypoint 3D pin beacon (placed from interactive Valley Map)
    this.waypointBeaconGroup = new THREE.Group();
    const wpCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.45, 10.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    );
    wpCol.position.y = 5.25;
    const wpRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }),
    );
    wpRing.rotation.x = -Math.PI / 2;
    wpRing.position.y = 0.16;
    this.waypointBeaconGroup.add(wpCol, wpRing);
    this.waypointBeaconGroup.visible = false;
    this.scene.add(this.waypointBeaconGroup);

    // Glowing overhead 3D Guide Arrow (Sell Pad when full, Waypoint, or Active Order)
    this.sellArrowGroup = new THREE.Group();
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.92 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 1.15), arrowMat);
    shaft.position.set(0, 0, -0.3);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 4), arrowMat);
    head.rotation.x = Math.PI / 2;
    head.rotation.y = Math.PI / 4;
    head.position.set(0, 0, 0.56);
    this.sellArrowGroup.add(shaft, head);
    this.sellArrowGroup.visible = false;
    this.scene.add(this.sellArrowGroup);

    this.emitLoading(78, 'Warming Diesel Engine...');
    this.truckRig = buildSnowplowTruck(this.textures);
    this.applyRigVisuals();
    this.syncTruckVisuals(0);
    this.scene.add(this.truckRig.root);

    this.applyGraphicsPreset(this.save.settings.graphicsPreset);
    this.applyLightingMood(this.save.settings.mood || this.save.mood);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this._resizeObserver.observe(this.mountEl);
  }

  private createEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environment?.dispose();
    this.environment = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.environment.texture;
    if (this.showroom) this.showroom.scene.environment = this.environment.texture;
    room.dispose();
    pmrem.dispose();
  }

  private ensureComposer(enabled: boolean): void {
    if (!enabled) {
      if (this.composer) {
        for (const pass of this.composer.passes) pass.dispose();
        this.composer.dispose();
        this.composer = null;
        this.bloomPass = null;
      }
      return;
    }
    if (this.composer) return;
    try {
      const w = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
      const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
      const composer = this.composer = new EffectComposer(this.renderer);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.34, 0.42, 0.88);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.bloomPass = bloom;
    } catch {
      this.ensureComposer(false);
    }
  }

  private applyGraphicsPreset(preset: GraphicsPreset): void {
    this.resolvedTier = resolveGraphicsTier(preset, this.isSoftwareGl);
    if (!this.renderer) return;

    const tier = this.resolvedTier;
    const rawDpr = window.devicePixelRatio || 1;
    const dpr =
      tier === 'low' ? 1 : tier === 'balanced' ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2.0);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : dpr);
    this.autoResolution.reset(this.renderer.getPixelRatio());

    // Visibly distinct shadows, point lights, halo sprites, snow density, fog, exposure & bloom
    const shadowsOn = !this.isSoftwareGl && tier !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    const mapSize = tier === 'ultra' ? 2048 : tier === 'high' ? 1024 : 512;
    if (this.sunLight.shadow.mapSize.x !== mapSize) {
      this.sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    const ptMult = tier === 'low' ? 0 : tier === 'balanced' ? 0.65 : tier === 'high' ? 1.2 : 1.75;
    const ptBase = [9.5, 10.5, 9.0, 8.5];
    for (let i = 0; i < this.pointLights.length; i++) {
      this.pointLights[i].visible = tier !== 'low';
      this.pointLights[i].intensity = (ptBase[i] ?? 9) * ptMult;
    }

    this.tierSnowMult = tier === 'low' ? 0.45 : tier === 'balanced' ? 0.85 : tier === 'high' ? 1.15 : 1.35;
    this.tierExposureOffset = tier === 'low' ? -0.06 : tier === 'balanced' ? 0.02 : tier === 'high' ? 0.08 : 0.14;
    this.tierFogMult = tier === 'low' ? 1.28 : tier === 'balanced' ? 1.05 : tier === 'high' ? 0.86 : 0.72;

    this.town?.setGraphicsTier(tier);
    this.towers?.setGlowMultiplier(tier === 'low' ? 0 : tier === 'balanced' ? 0.55 : tier === 'high' ? 0.88 : 1.25);

    const useBloom = !this.isSoftwareGl && tier === 'ultra' && this.save.settings.bloomEnabled;
    this.ensureComposer(useBloom);
    if (this.bloomPass) {
      this.bloomPass.strength = 0.36;
    }
    if (this.particles) {
      this.particles.snowFallPoints.visible = this.save.settings.fallingSnow;
    }
    this.applyWeatherVisuals();
  }

  private applyLightingMood(mood: LightingMood): void {
    const p = MOOD_PRESETS[this.run ? 'dusk' : mood];
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.renderer.toneMappingExposure = Math.max(0.65, p.exp + this.tierExposureOffset);
    this.applyWeatherVisuals();
  }

  private applyWeatherVisuals(): void {
    if (!this.scene || !this.sunLight || !this.hemiLight) return;
    const mood = this.run ? 'dusk' : this.save.settings.mood || this.save.mood || 'golden';
    const mp = MOOD_PRESETS[mood];
    const wp = WEATHER_PROFILES[this.weather.target];

    this._baseSkyColor.setHex(mp.sky);
    this._tintSkyColor.setHex(wp.skyTintHex);
    this._finalSkyColor.copy(this._baseSkyColor).lerp(this._tintSkyColor, this.weather.skyTintMix);

    this.scene.environmentIntensity = this.run ? (this.run.fever ? .72 : .45) : 1;
    if (this.run) this._finalSkyColor.setHex(0x24305b);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this._finalSkyColor);
    } else {
      this.scene.background = this._finalSkyColor.clone();
    }

    const fogDensity = Math.max(0.002, Math.min(0.032, mp.fog * this.weather.fogMult * this.tierFogMult));
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this._finalSkyColor);
      this.scene.fog.density = fogDensity;
    } else {
      this.scene.fog = new THREE.FogExp2(this._finalSkyColor.getHex(), fogDensity);
    }

    this.sunLight.intensity = mp.sunInt * this.weather.sunMult * (this.run ? .34 : 1);
    this.hemiLight.intensity = mp.hemiInt * this.weather.hemiMult * (this.run ? .65 : 1);
    if (this.run) {
      this.sunLight.color.setHex(0x9ebfff);
      this.hemiLight.color.setHex(0x77aaff);
      this.hemiLight.groundColor.setHex(0x9670bf);
    }
    if (this.renderer) {
      this.renderer.toneMappingExposure = this.run ? .65 : Math.max(0.65, mp.exp + this.tierExposureOffset);
    }

    // Sync gradient alpine sky dome uniforms smoothly with mood & weather
    if (this.town?.skyUniforms) {
      const su = this.town.skyUniforms;
      su.uSunDir.value.set(mp.sunPos[0], mp.sunPos[1], mp.sunPos[2]).normalize();
      su.uSunColor.value.setHex(mp.sunColor);
      if (mood === 'dusk') {
        su.uTopColor.value.setHex(0x0f1b33);
        su.uMidColor.value.setHex(0x28436d);
        su.uHorizonColor.value.setHex(0xc97d56);
      } else if (mood === 'noon') {
        su.uTopColor.value.setHex(0x2268b8);
        su.uMidColor.value.setHex(0x6fb5ec);
        su.uHorizonColor.value.setHex(0xdceaf8);
      } else {
        su.uTopColor.value.setHex(0x1b4c8c);
        su.uMidColor.value.setHex(0x68a4e2);
        su.uHorizonColor.value.setHex(0xf7caa0);
      }
      su.uTopColor.value.lerp(this._tintSkyColor, this.weather.skyTintMix * 0.72);
      su.uMidColor.value.lerp(this._tintSkyColor, this.weather.skyTintMix * 0.78);
      su.uHorizonColor.value.lerp(this._tintSkyColor, this.weather.skyTintMix * 0.65);

      // Keep fluffy snow micro-ripple lighting aligned with active sun direction
      if (this.town.terrainSnowUniforms) {
        this.town.terrainSnowUniforms.uSunDir.value.copy(su.uSunDir.value);
      }
      if (this.snowField?.snowUniforms) {
        this.snowField.snowUniforms.uSunDir.value.copy(su.uSunDir.value);
      }
    }

    const isDuskMood = (!!this.run || this.save.settings.mood === 'dusk');
    const isGoldenMood = !this.run && this.save.settings.mood === 'golden';
    const isBlizzard = this.weather.target === 'blizzard';
    const isOvercast = this.weather.target === 'overcast';
    const rawBeamOp = mp.beamOp + this.weather.beamBoost;
    const beamOp = isDuskMood
      ? Math.max(0.42, Math.min(0.95, rawBeamOp * 1.45))
      : isBlizzard
        ? 0.72
        : isOvercast
          ? 0.42
          : isGoldenMood
            ? 0.34
            : 0.14;
    const mistDensity = isBlizzard ? 1.35 : isOvercast ? 0.92 : isDuskMood ? 0.82 : 0.46;
    this.lastBeamOpacity = beamOp;
    if (this.truckRig) {
      this.truckRig.headlightConeGroup.visible = beamOp > 0.02;
      const hu = this.truckRig.headlightBeamUniforms;
      hu.uIntensity.value = beamOp;
      hu.uMistDensity.value = mistDensity;
      if (isDuskMood) hu.uBeamColor.value.setHex(0xffdfa0);
      else if (isBlizzard) hu.uBeamColor.value.setHex(0xfff1d2);
      else hu.uBeamColor.value.setHex(0xffe6b5);
    }
    if (this.particles?.snowFallUniforms) {
      this.particles.snowFallUniforms.uPixelRatio.value = this.renderer ? this.renderer.getPixelRatio() : 1;
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('focus', this.handleFocus);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('touchstart', this.handleTouchDetected, { passive: true });
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    if (this.renderer?.domElement) {
      this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.webglError = true;
    this.handleBlur();
    this.pushSnapshot();
  };

  private handleContextRestored = (): void => {
    this.createEnvironment();
    this.webglError = false;
    this.syncPlatform();
    this.applyGraphicsPreset(this.save.settings.graphicsPreset);
    this.pushSnapshot();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (platform.blocked || this.phase !== 'playing') return;
    this.zoomLevel = THREE.MathUtils.clamp(this.zoomLevel + (e.deltaY > 0 ? 0.1 : -0.1), 0.72, 1.55);
  };

  private handleTouchDetected = (): void => {
    if (this.inputDevice !== 'touch') {
      this.inputDevice = 'touch';
      this.pushSnapshot();
    }
  };

  private handleGamepadConnected = (): void => {
    if (this.inputDevice !== 'gamepad') {
      this.inputDevice = 'gamepad';
      this.pushSnapshot();
    }
  };

  private handleGamepadDisconnected = (): void => {
    if (this.gamepadActive) this.refreshInputState();
    this.gamepadActive = false;
    this.gamepadBtnLatch.clear();
    const fallback = detectInitialInputDevice(undefined, platform.device);
    if (this.inputDevice !== fallback) {
      this.inputDevice = fallback;
      this.pushSnapshot();
    }
  };

  private handleVisibility = (): void => {
    if (document.hidden) this.handleBlur();
    else this.handleFocus();
  };

  private handleFocus = (): void => this.syncPlatform();

  private syncPlatform = (): void => {
    if (this.mountEl.parentElement) this.mountEl.parentElement.inert = platform.blocked;
    this.audio.setTabHidden(platform.muted || document.hidden || this.webglError || !document.hasFocus());
    if (platform.blocked) {
      this.keysHeld.clear();
      this.refreshInputState();
    }
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  };

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.drift = false;
    this.input.boost = false;
    this.save.lastSeenAt = Date.now();
    persistSaveData(this.save);
    this.audio.setTabHidden(true);
    if (this.phase === 'playing' && (!platform.blocked || document.hidden || this.webglError)) {
      this.setPhase('paused');
      this.pushSnapshot();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (platform.blocked || this.webglError || document.hidden) return;
    // Allow normal typing inside modals (username input)
    const target = e.target as HTMLElement | null;
    if (this.phase !== 'playing' && e.code.startsWith('Arrow')) return;
    if (target?.closest('button, a') && (e.code === 'Space' || e.code === 'Enter')) {
      if (e.repeat && this.lesson) e.preventDefault();
      return;
    }
    if (target?.matches('input, textarea, select')) {
      if (e.code === 'Escape') this.closeOverlayModal();
      return;
    }

    if (e.altKey || e.metaKey || e.ctrlKey || e.code === 'Tab') return;
    if (this.inputDevice !== 'keyboard') {
      this.inputDevice = 'keyboard';
      this.pushSnapshot();
    }
    this.audio.unlock();
    const code = e.code;
    if (
      code === 'ArrowUp' || code === 'ArrowDown' ||
      code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space'
    ) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') this.startShift(true);
      else if (code === 'KeyN') this.nextRadioStation();
      else if (code === 'KeyO') this.openSettings();
      return;
    }

    if (this.phase === 'summary') {
      if (e.code === 'Escape') this.returnToTitle();
      return;
    }

    if (this.phase === 'playing' && this.lesson !== 'drive' && this.lesson !== 'collect' && e.code === 'Enter' && !e.repeat) {
      // Consume Enter before a newly focused workshop control can receive it.
      e.preventDefault();
      if (this.lesson === 'done') this.finishGuide();
      else if (this.lesson === 'workshop') this.openUpgrades();
      else if (this.bagFull) this.sellTruckHopper();
      return;
    }
    if (e.repeat && this.phase !== 'playing') return;
    if (e.repeat) {
      if (this.keysHeld.has(code)) this.refreshInputState();
      return;
    }

    if (this.phase === 'playing') {
      this.keysHeld.add(code);
      this.refreshInputState();
    }

    if (this.isModalPhase(this.phase) && code !== 'Escape' && code !== 'KeyP' &&
        !(this.phase === 'map' && code === 'KeyM') &&
        !(this.phase === 'settings' && code === 'KeyO') &&
        !(this.phase === 'upgrades' && code === 'KeyB') &&
        !(this.phase === 'shop' && code === 'KeyG') &&
        !(this.phase === 'rebirth' && code === 'KeyK')) return;

    if (code === 'KeyM') {
      if (this.phase === 'map') this.closeOverlayModal();
      else this.openMap();
    } else if (code === 'KeyV') {
      this.toggleMute();
    } else if (code === 'Escape' || code === 'KeyP') {
      if (this.isModalPhase(this.phase)) this.closeOverlayModal();
      else this.togglePause();
    } else if (code === 'KeyB') {
      if (this.phase === 'playing' || this.phase === 'paused') this.openUpgrades();
      else if (this.phase === 'upgrades') this.closeOverlayModal();
    } else if (code === 'KeyJ') {
      this.openDriverLog();
    } else if (code === 'KeyG') {
      if (this.phase === 'playing' || this.phase === 'paused') this.openShop();
      else if (this.phase === 'shop') this.closeOverlayModal();
    } else if (code === 'KeyK') {
      if (this.phase === 'playing' || this.phase === 'paused') this.openRebirth();
      else if (this.phase === 'rebirth') this.closeOverlayModal();
    } else if (code === 'KeyE' && this.phase === 'playing') {
      this.interactWithActiveZone();
    } else if ((code === 'KeyQ' || code === 'KeyZ') && this.phase === 'playing') {
      this.cycleBlade();
    } else if (code === 'KeyX' && this.phase === 'playing') {
      this.cycleBladeHeight();
    } else if (code === 'Digit1' && this.phase === 'playing') {
      this.setBladeHeight('down');
    } else if (code === 'Digit2' && this.phase === 'playing') {
      this.setBladeHeight('skim');
    } else if (code === 'Digit3' && this.phase === 'playing') {
      this.setBladeHeight('up');
    } else if (code === 'KeyC' && this.phase === 'playing') {
      this.cycleCamera();
    } else if (code === 'KeyF' && this.phase === 'playing') {
      this.toggleWipers();
    } else if (code === 'KeyH' && this.phase === 'playing') {
      this.honkHorn();
    } else if (code === 'KeyU' && this.phase === 'playing') {
      this.unstuckTruck();
    } else if (code === 'KeyT' && this.phase === 'playing') {
      this.returnToDepot();
    } else if (code === 'KeyN') {
      this.nextRadioStation();
    } else if (code === 'KeyO') {
      if (this.phase === 'settings') this.closeOverlayModal();
      else this.openSettings();
    } else if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.restartShift();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
    this.refreshInputState();
  };

  private isModalPhase(p: GamePhase): boolean {
    return (
      p === 'sell' ||
      p === 'upgrades' ||
      p === 'shop' ||
      p === 'rebirth' ||
      p === 'settings' ||
      p === 'leaderboard' ||
      p === 'account' ||
      p === 'contracts' ||
      p === 'map'
    );
  }

  private refreshInputState(): void {
    this.input.forward = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
    this.input.backward = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown');
    this.input.left = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft');
    this.input.right = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight');
    this.input.drift = this.keysHeld.has('Space');
    this.input.boost = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
  }

  private handleResize(): void {
    if (this.webglError || !this.renderer || !this.camera) return;
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.scene) this.renderFrame();
  }

  public preview(turn: number, rig?: RigId, widerBlade = false): void {
    this.previewRig = rig;
    this.previewTurn = turn;
    this.previewBlade = widerBlade;
    this.redraw = true;
  }

  private renderFrame(): void {
    const bay = this.phase;
    if (bay === 'upgrades' || bay === 'shop' || bay === 'sell' || bay === 'rebirth') {
      this.showroom ??= makeShowroom(this.textures,this.scene.environment);
      const levels = this.save.upgrades;
      this.showroom.render(this.renderer,this.camera.aspect,bay,
        getRigDef(this.previewRig ?? this.save.activeRig, this.save.fittedKits),
        this.previewBlade ? {...levels,blade:Math.min(5,levels.blade+1)} : levels,
        this.save.rebirths,this.previewTurn,this.truck.snowLoad / this.capacity,
        this.save.fittedKits.includes(this.previewRig ?? this.save.activeRig));
      return;
    }
    if (this.composer && !this.isSoftwareGl && this.resolvedTier === 'ultra' && this.save.settings.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private getDifficultyCashMult(): number {
    return this.save.settings.difficulty === 'hardcore' ? 1.4 : 1.0;
  }

  private spawnFloatingPopup(text: string, color: string, wx: number, wy: number, wz: number): void {
    if (!this.save.settings.floatingPopups) return;
    if (this.floatingPopupPool.length >= 6) this.floatingPopupPool.shift();
    this.floatingPopupPool.push({
      id: this.nextPopupId++,
      text,
      color,
      wx,
      wy,
      wz,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  public startContract(contractId: string): void {
    const c = getContractDef(contractId);
    if (!isContractUnlocked(c, this.save.level, this.save.lifetimeCash)) {
      this.pushToast(`Reach Lv.${c.minLevel} or $${c.minLifetimeCash.toLocaleString()} lifetime`);
      return;
    }
    this.save.activeContractId = c.id;
    this.save.mood = c.mood;
    this.save.settings.mood = c.mood;
    setWeatherImmediate(this.weather, c.weather);
    persistSaveData(this.save);
    this.applyLightingMood(c.mood);
    this.startShift(c.durationSec === 0);
  }

  public finishGuide(): void {
    this.lesson = null;
    this.lane.visible = false;
    this.save.guideDone = true;
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  public practiceSteering(): void {
    if (this.lesson !== 'workshop') return;
    this.lesson = 'steer';
    this.payoutTimer = 0;
    this.lane.visible = false;
    this.previousPhaseBeforeModal = 'playing';
    this.closeOverlayModal();
  }

  public restartShift(): void {
    this.startShift(this.freeRoam, false, this.run ? 'rush' : this.lesson ? 'lesson' : 'normal');
  }

  public startShift(freeRoam = false, silent = false, trip: Trip = 'normal'): void {
    if (platform.blocked || this.webglError) return;
    if (!silent) this.audio.unlock();
    const point = this.phase === 'title' ? 'first' : this.phase === 'summary' ? 'summary' : 'restart';
    void platform.transition(point, () => {
      if (!this.disposed && !this.webglError) this.beginShift(freeRoam, silent, trip);
    });
  }

  private beginShift(freeRoam: boolean, silent: boolean, trip: Trip) {
    this.waypoint = null;
    this.waypointBeaconGroup.visible = false;
    this.run = trip === 'rush' ? newRun(this.save.rushBest) : null;
    this.lesson = freeRoam && !this.run && (trip === 'lesson' || !this.save.guideDone) ? 'drive' : null;
    this.driveSeconds = 0;
    this.lastPayout = 0;
    this.payoutTimer = 0;
    this.lane.visible = !!this.lesson;
    this.lane.count = 5;
    if(this.traffic) this.traffic.group.visible=!this.run;
    if (this.run && !this.gems) {
      this.gems = makeCrystals();
      this.scene.add(this.gems.group);
    }
    if (this.gems) {
      this.gems.group.visible = !!this.run;
      if (this.run) this.gems.update(this.run,this.save.settings.reducedMotion);
    }
    this.applyLightingMood(this.save.settings.mood);
    this.audio.resetWarnings();
    this.keysHeld.clear();
    this.refreshInputState();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

    if (!freeRoam && getContractDef(this.save.activeContractId).durationSec === 0) {
      this.save.activeContractId = 'village_rush';
    }
    const contract = getContractDef(this.save.activeContractId);
    this.freeRoam = freeRoam;
    this.jobPct = 0;
    this.xpFraction = 0;
    if (this.run) setWeatherImmediate(this.weather,'sunny');
    if (!freeRoam) setWeatherImmediate(this.weather,contract.weather);
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    this.truck = createInitialTruck(this.stats);
    this.combo = createInitialCombo();
    this.shiftCash = 0;
    this.snowSoldShift = 0;
    this.xpGainedShift = 0;
    this.autoCashBuffer = 0;
    this.pendingSaleBonus = 0;
    this.redustAcc = 0;
    this.goldenRespawnTimer = 0;
    this.towerSaltAcc = 0;
    this.towerSiloCashAcc = 0;
    this.floatingPopupPool = [];
    this.trackDistAcc = 0;
    this.bankDistAcc = 0;
    this.summary = null;
    this.timeRemaining = this.shiftDuration = contract.durationSec > 0 ? contract.durationSec + this.save.upgrades.heater * 18 : this.stats.shiftDuration;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.moundDrag = 0;
    this.truckSnowAccum = 0.08;
    this.stormEvent.active = false;
    this.stormEvent.zone = null;
    this.stormEvent.progressPct = 0;
    this.stormEvent.cooldownTimer = 14;
    if (this.stormBeaconGroup) this.stormBeaconGroup.visible = false;
    this.snowField.reset(this.save.stormLevel, contract.snowDepthMult, !this.run);
    if (!freeRoam && contract.area) {
      if (!this.job) {
        this.job = new JobMarkers();
        this.scene.add(this.job.group);
      }
      this.job.start(contract.area, this.snowField);
    } else if (this.job) this.job.group.visible = false;
    this.activeOrder = createInitialOrder(this.save.stormLevel,
      this.stats.globalCashMult * contract.cashMult * this.getDifficultyCashMult(),this.save.stormLevel+41);
    this.orderBeaconGroup.position.set(this.activeOrder.stop.x,0,this.activeOrder.stop.z);
    this.orderBeaconGroup.visible = !this.run && freeRoam;
    this.snowDepthUnderBlade = this.snowField.sampleSnowDepthAt(
      this.truck.x + Math.sin(this.truck.heading) * 2.65,
      this.truck.z + Math.cos(this.truck.heading) * 2.65,
    );
    this.towers?.syncLevels(this.save.upgrades);
    this.applyRigVisuals();
    this.setPhase('playing');
    this.syncTruckVisuals(0);

    this._desiredTarget.set(this.truck.x + 3, 0.4, this.truck.z - 1);
    this._camTarget.copy(this._desiredTarget);
    this._camPos.set(this.truck.x - 18, 23, this.truck.z + 24);

    if (this.save.radioPlaying && !silent) this.triggerRadioPopup();
    this.toastText = this.audioCaption = '';
    this.toastTimer = this.audioCaptionTimer = 0;
    this.pushSnapshot();
  }

  public nextStorm(): void {
    this.save.stormLevel += 1;
    persistSaveData(this.save);
    this.emitCloudSync();
    this.startShift(false);
  }

  public resume(): void {
    if (this.phase !== 'paused' || platform.blocked) return;
    refreshDailyQuests(this.save);
    this.audio.unlock();
    void platform.transition('resume', () => {
      if (this.disposed || this.webglError) return;
      this.keysHeld.clear();
      this.refreshInputState();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      this.setPhase('playing');
      this.pushSnapshot();
    });
  }

  public startOnLog = false;

  public openDriverLog(): void {
    if (this.phase !== 'playing') return;
    this.startOnLog = true;
    this.togglePause();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.keysHeld.clear();
      this.refreshInputState();
      this.setPhase('paused');
      this.pushSnapshot();
    } else if (this.phase === 'paused') {
      this.resume();
    }
  }

  public returnToTitle(): void {
    this.run = null;
    this.lesson = null;
    this.lane.visible = false;
    if (this.gems) this.gems.group.visible = false;
    if(this.traffic) this.traffic.group.visible=true;
    if (this.job) this.job.group.visible = false;
    this.orderBeaconGroup.visible = false;
    this.waypointBeaconGroup.visible = this.stormBeaconGroup.visible = false;
    this.applyLightingMood(this.save.settings.mood);
    this.truck = createInitialTruck(this.stats);
    this.setPhase('title');
    this.syncTruckVisuals(0);
    this.pushSnapshot();
  }

  public unstuckTruck(): void {

    this.parkTruck(SPAWN_POINT.x,SPAWN_POINT.z,SPAWN_POINT.heading);
    this.pushToast('Reset to open street');
    this.pushSnapshot();
  }

  public returnToDepot(): void {

    this.parkTruck(SELL_ZONE.x - 5.5, SELL_ZONE.z, Math.PI/2);
    this.pushToast('Returned to Depot');
    this.pushSnapshot();
  }

  public cycleBlade(): void {
    this.truck.bladeMode = cycleBladeMode(this.truck.bladeMode);
    this.audio.playHydraulicHiss(this.truck.bladeMode === 'right');
    this.pushAudioCaption('[Hydraulics hiss — blade tilted]');
    this.pushToast(`Blade Angle: ${this.truck.bladeMode.toUpperCase()}`);
    this.pushSnapshot();
  }

  public cycleBladeHeight(): void {
    this.setBladeHeight(cycleBladeHeight(this.truck.bladeHeight));
  }

  public setBladeHeight(mode: BladeHeightMode): void {
    if (this.truck.bladeHeight === mode) return;
    const prevOrder = this.truck.bladeHeight === 'down' ? 0 : this.truck.bladeHeight === 'skim' ? 1 : 2;
    const nextOrder = mode === 'down' ? 0 : mode === 'skim' ? 1 : 2;
    this.truck.bladeHeight = mode;
    this.audio.playHydraulicHiss(nextOrder > prevOrder);
    this.pushAudioCaption(nextOrder > prevOrder ? '[Hydraulics rise]' : '[Hydraulics lower]');
    const desc =
      mode === 'down'
        ? 'Blade DOWN · Full Scrape'
        : mode === 'skim'
          ? 'Blade SKIM · Top Layer'
          : 'Blade UP · Fast Haul';
    this.pushToast(desc);
    this.pushSnapshot();
  }

  public cycleCamera(): void {
    const next = cycleCameraMode(this.save.settings.cameraMode);
    this.updateSettings({ cameraMode: next });
    const fwdX = Math.sin(this.truck.heading);
    const fwdZ = Math.cos(this.truck.heading);
    if (next === 'hood') {
      this._camPos.set(this.truck.x + fwdX * 0.62, 2.44, this.truck.z + fwdZ * 0.62);
      this._camTarget.set(this.truck.x + fwdX * 18, 1.55, this.truck.z + fwdZ * 18);
    } else if (next === 'chase') {
      this._camPos.set(this.truck.x - fwdX * 12.2 * this.zoomLevel, 4.65 * this.zoomLevel, this.truck.z - fwdZ * 12.2 * this.zoomLevel);
      this._camTarget.set(this.truck.x + fwdX * 7.2, 2.25, this.truck.z + fwdZ * 7.2);
    }
    this.syncTruckVisuals(0);
    this.pushToast(`Camera: ${getCameraLabel(next)}`);
  }

  public toggleWipers(): void {
    this.wipersOn = !this.wipersOn;
    this.pushToast(this.wipersOn ? 'Wipers ON' : 'Wipers AUTO');
    this.pushSnapshot();
  }

  public honkHorn(): void {
    if (this.hornCooldown > 0) return;
    this.audio.unlock();
    this.hornCooldown = 0.55;
    this.audio.playHorn();
    this.pushAudioCaption('[Air horn honks!]');
    if (this.traffic && this.traffic.triggerHonkNear(this.truck.x, this.truck.z, 16)) {
      window.setTimeout(() => this.audio.playNpcHonk(), 240);
      this.pushAudioCaption('[Traffic horn replies]');
      this.pushToast('HONK! Beep-beep!');
    }
    if (this.save.settings.audioSubtitles) this.pushSnapshot();
  }

  public selectOrBuyRig(rigId: RigId): void {
    if (this.phase !== 'shop' || this.save.activeRig === rigId) return;
    const rig = getRigDef(rigId);
    if (rig.id !== rigId) return;
    const owned = this.save.unlockedRigs.includes(rigId);
    if (!owned) {
      if (!canUnlockRig(rig,this.save.cash,this.save.rebirths,this.save.unlockedRigs,this.save.level)) return;
      this.save.cash -= rig.cost;
      this.save.unlockedRigs.push(rigId);
    }
    this.save.activeRig = rigId;
    this.updateFleet((owned ? 'Equipped ' : 'Unlocked ') + rig.name);
  }

  public fitKit(id: RigId): void {
    if ((this.phase !== 'shop' && this.phase !== 'upgrades') || this.save.activeRig !== id) return;
    const rig = getRigDef(id);
    if (!canFitKit(rig,this.save)) return;
    this.save.cash -= rig.kit.cost;
    this.save.fittedKits.push(id);
    this.updateFleet(rig.kit.name + ' fitted');
  }

  private updateFleet(message:string) {
    this.audio.unlock();
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    this.applyRigVisuals();
    persistSaveData(this.save);
    this.audio.playLevelUp();
    this.emitCloudSync();
    this.pushToast(message);
    this.pushSnapshot();
  }

  public claimQuest(questId: string): boolean {
    this.audio.unlock();
    if (refreshDailyQuests(this.save)) { this.pushSnapshot(); return false; }
    const q = this.save.quests.find((item) => item.id === questId);
    if (!q || q.claimed || q.progress < q.target) return false;
    q.claimed = true;
    this.addCash(q.rewardCash);
    this.awardXp(q.rewardXp, true);
    persistSaveData(this.save);
    this.audio.playSellBurst();
    this.particles.emitGoldBurst(this.truck.x, this.truck.z);
    this.pushToast(`Quest Claimed · +$${q.rewardCash}`);
    this.pushSnapshot();
    return true;
  }

  public claimOfflineEarnings(): void {
    if (this.offlineEarned <= 0) return;
    this.audio.unlock();
    const amt = this.offlineEarned;
    this.offlineEarned = 0;
    this.offlineMinutes = 0;
    this.addCash(amt);
    this.save.lastSeenAt = Date.now();
    persistSaveData(this.save);
    this.audio.playSellBurst();
    this.pushToast(`Depot Earned +$${amt}`);
    this.pushSnapshot();
  }

  private applyRigVisuals(): void {
    if (!this.truckRig) return;
    const rig = getRigDef(this.save.activeRig, this.save.fittedKits);
    this.truckRig.setRigPreset(rig, this.save.fittedKits.includes(rig.id));
    this.truckRig.setUpgrades(
      this.save.upgrades.blade,
      this.save.upgrades.salt,
      this.save.upgrades.hopper,
      this.save.rebirths,
    );
  }

  public setLightingMood(mood: LightingMood): void {
    this.save.mood = mood;
    this.save.settings.mood = mood;
    persistSaveData(this.save);
    this.applyLightingMood(mood);
    this.pushSnapshot();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.save.settings = { ...this.save.settings, ...partial };
    if (partial.mood) {
      this.save.mood = partial.mood;
      this.applyLightingMood(partial.mood);
    }
    if (partial.graphicsPreset !== undefined || partial.bloomEnabled !== undefined) {
      this.applyGraphicsPreset(this.save.settings.graphicsPreset);
    }
    if (partial.trafficDensity !== undefined && this.traffic) {
      this.traffic.setDensity(partial.trafficDensity);
    }
    if (partial.masterVolume !== undefined || partial.sfxVolume !== undefined) {
      this.audio.setVolumes(this.save.settings.masterVolume, this.save.settings.sfxVolume);
    }
    if (partial.fallingSnow !== undefined && this.particles) {
      this.particles.snowFallPoints.visible = partial.fallingSnow;
    }
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  public setUsername(name: string): void {
    this.save.username = name.slice(0, 16);
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  public applyCloudProgress(data: {
    username: string;
    cash: number;
    lifetimeCash: number;
    rebirths: number;
    level: number;
    xp: number;
    stormLevel: number;
    bestScore: number;
    totalSnowCleared: number;
  }): void {
    this.save.username = data.username;
    this.save.cash = Math.max(this.save.cash, data.cash);
    this.save.lifetimeCash = Math.max(this.save.lifetimeCash, data.lifetimeCash);
    this.save.rebirths = Math.max(this.save.rebirths, data.rebirths);
    this.save.level = Math.max(this.save.level, data.level);
    this.save.xp = Math.max(this.save.xp, data.xp);
    this.save.stormLevel = Math.max(this.save.stormLevel, data.stormLevel);
    this.save.bestScore = Math.max(this.save.bestScore, data.bestScore);
    this.save.totalSnowCleared = Math.max(this.save.totalSnowCleared, data.totalSnowCleared);
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    this.applyRigVisuals();
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  public getBackup(): string {
    return JSON.stringify(this.save);
  }

  public resetAllProgress(): void {
    const keepUser = this.save.username;
    this.save = resetLocalSave();
    this.offlineEarned = this.offlineMinutes = this.radioTrackIndex = 0;
    this.audio.setMuted(this.save.muted);
    this.audio.setRadioState(this.save.radioStationIndex,this.save.radioPlaying,this.save.radioVolume);
    this.updateSettings(this.save.settings);
    this.save.username = keepUser;
    persistSaveData(this.save);
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    this.applyRigVisuals();
    this.startShift(true);
    this.pushToast('Progress reset to $0');
  }

  public triggerRebirth(): void {
    this.audio.unlock();
    const res = performRebirthReset(this.save);
    if (!res.ok) {
      this.pushToast(`Need $${getRebirthCost(this.save.rebirths).toLocaleString()} to Rebirth!`);
      return;
    }
    this.save = res.save;
    this.towers?.syncLevels(this.save.upgrades);
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    persistSaveData(this.save);
    this.applyRigVisuals();
    this.audio.playLevelUp();
    this.particles.emitGoldBurst(this.truck.x, this.truck.z);
    this.emitCloudSync();
    this.pushToast(`Rebirth ${this.save.rebirths}! ×${getRebirthMultiplier(this.save.rebirths)} Cash`);
    this.pushSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  private triggerRadioPopup(): void {
    this.radioPopupTimer = 4.2;
    this.radioPopupKey += 1;
  }

  public toggleRadio(): void {
    this.audio.unlock();
    this.save.radioPlaying = !this.save.radioPlaying;
    this.audio.setRadioState(this.save.radioStationIndex, this.save.radioPlaying, this.save.radioVolume);
    persistSaveData(this.save);
    if (this.save.radioPlaying) this.triggerRadioPopup();
    else this.radioPopupTimer = 0;
    this.pushSnapshot();
  }

  public nextRadioStation(): void {
    this.switchRadioStation(1);
  }

  public prevRadioStation(): void {
    this.switchRadioStation(-1);
  }

  private switchRadioStation(delta: number): void {
    this.audio.unlock();
    this.save.radioStationIndex = cycleRadioStation(this.save.radioStationIndex, delta);
    this.save.radioPlaying = true;
    this.radioTrackIndex = 0;
    this.radioTrackTimer = TRACK_DURATION_SEC;
    this.audio.setRadioState(this.save.radioStationIndex, true, this.save.radioVolume);
    persistSaveData(this.save);
    this.triggerRadioPopup();
    this.pushSnapshot();
  }

  public nextRadioTrack(): void {
    this.audio.unlock();
    this.radioTrackIndex = getNextTrackIndex(this.save.radioStationIndex, this.radioTrackIndex);
    this.radioTrackTimer = TRACK_DURATION_SEC;
    if (!this.save.radioPlaying) {
      this.save.radioPlaying = true;
      this.audio.setRadioState(this.save.radioStationIndex, true, this.save.radioVolume);
      persistSaveData(this.save);
    }
    this.triggerRadioPopup();
    this.pushSnapshot();
  }

  public setRadioVolume(volume: number): void {
    this.audio.unlock();
    this.save.radioVolume = clampRadioVolume(volume);
    this.audio.setRadioState(this.save.radioStationIndex, this.save.radioPlaying, this.save.radioVolume);
    persistSaveData(this.save);
    this.pushSnapshot();
  }

  private openOverlay(
    phase: 'sell' | 'upgrades' | 'shop' | 'rebirth' | 'settings' | 'leaderboard' | 'account' | 'contracts' | 'map',
  ): void {
    this.audio.unlock();
    this.keysHeld.clear();
    this.refreshInputState();
    if (
      this.phase === 'playing' ||
      this.phase === 'summary' ||
      this.phase === 'paused' ||
      this.phase === 'title'
    ) {
      this.previousPhaseBeforeModal = this.phase;
    }
    this.setPhase(phase);
    this.pushSnapshot();
  }

  public openSell(): void { if(!this.run) this.openOverlay('sell'); }
  public openUpgrades(): void { this.openOverlay('upgrades'); }
  public openShop(): void { this.openOverlay('shop'); }
  public openRebirth(): void { this.openOverlay('rebirth'); }
  public openSettings(): void { this.openOverlay('settings'); }
  public openLeaderboard(): void { this.openOverlay('leaderboard'); }
  public openAccount(): void { this.openOverlay('account'); }
  public openContracts(): void { this.openOverlay('contracts'); }
  public clearedRoads() { return this.snowField.clearedRoads(); }
  public openMap(): void { this.openOverlay('map'); }

  public setWaypoint(x: number, z: number): void {
    this.waypoint = { x, z };
    this.waypointBeaconGroup.position.set(x, 0, z);
    this.waypointBeaconGroup.visible = true;
    this.pushToast('Waypoint set');
    this.pushSnapshot();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.waypointBeaconGroup.visible = false;
    this.pushSnapshot();
  }

  public closeOverlayModal(): void {
    if (!this.isModalPhase(this.phase)) return;
    this.setPhase(this.previousPhaseBeforeModal);
    this.pushSnapshot();
  }

  private quoteSnow(amt:number) {
    return sellSnowLoad(Math.round(amt),this.market.pricePerUnit,
      this.stats.siloBonusMult * this.stats.snowValueMult,this.save.level,
      this.stats.globalCashMult * getContractDef(this.save.activeContractId).cashMult * this.getDifficultyCashMult());
  }

  private get capacity() { return bagCapacity(this.lesson,this.stats.hopperCapacity); }
  private get bagFull() { return this.truck.snowLoad >= this.capacity; }
  private get melterActive() {
    return this.save.settings.autoMelt && !this.lesson && (!this.bagFull || !!this.run) && this.stats.melterRatePerSec > 0;
  }
  private get haulBonus() { return deliveryReward(this.save.hauls ?? 0,inTraining(this.lesson)); }
  private get fullPayout() {
    return fullQuote(this.truck.snowLoad,this.capacity,this.quoteSnow(this.truck.snowLoad),
      this.pendingSaleBonus,this.haulBonus);
  }

  private parkTruck(x:number,z:number,heading:number) {
    this.keysHeld.clear();
    this.refreshInputState();
    Object.assign(this.truck, {x,z,heading,vx:0,vz:0,angVel:0,speed:0,signedSpeed:0,
      steerAngle:0,driftAngle:0,isDrifting:false,isBraking:false,isBoosting:false,
      stuckTimer:0,pitchTilt:0,squash:0,saltActive:false});
    this.moundDrag = this.shakeTrauma = this.hitstopTimer = 0;
    this.updateCameraRig(1,Math.sin(heading),Math.cos(heading));
    this.syncTruckVisuals(0);
  }

  public sellTruckHopper(): void {
    if (this.phase !== 'playing' || this.run || platform.blocked || !this.bagFull) return;
    const amt = Math.round(this.truck.snowLoad);
    const payout = this.fullPayout;
    const reward = this.haulBonus;
    if (reward) this.save.hauls = (this.save.hauls ?? 0) + 1;
    this.pendingSaleBonus = this.truck.snowLoad = 0;
    this.payoutTimer = 3.5;
    this.parkTruck(SELL_ZONE.x,SELL_ZONE.z,-Math.PI/2);
    this.sellArrowGroup.visible = false;
    this.truckSnowAccum = Math.max(0.05, this.truckSnowAccum * 0.25);
    this.snowSoldShift += amt;
    this.lastPayout = payout;
    if (this.lesson === 'drive' || this.lesson === 'collect' || this.lesson === 'sell') {
      this.lesson = 'workshop';
      this.lane.visible = false;
    }
    this.addCash(payout);
    this.awardXp(amt * 1.4);
    persistSaveData(this.save);
    this.audio.playSellBurst();
    this.particles.emitGoldBurst(this.truck.x, this.truck.z);
    this.pushToast('Delivered '+amt+' m³ · +$'+payout);
    this.pushSnapshot();
  }

  public storeTruckHopperInSilo(): void {
    if (inTraining(this.lesson)) return;
    if (this.truck.snowLoad < 1) {
      this.pushToast('Hopper empty!');
      return;
    }
    const space = Math.max(0, this.stats.siloCapacity - this.save.siloStored);
    if (space <= 0) {
      this.pushToast('Depot Silo Full — Sell!');
      return;
    }
    const moved = Math.floor(Math.min(space, this.truck.snowLoad));
    this.truck.snowLoad = Math.max(0,this.truck.snowLoad - moved);
    this.save.siloStored += moved;
    this.awardXp(moved * 0.6);
    persistSaveData(this.save);
    this.audio.playSiloDrop();
    this.spawnFloatingPopup(`+${moved}m³ SILO`, '#fbbf24', this.truck.x, 3.2, this.truck.z);
    this.pushToast(`Stored ${moved} m³ in Silo`);
    this.pushSnapshot();
  }

  public sellSiloStock(): void {
    if (this.save.siloStored <= 0) return;
    const amt = Math.round(this.save.siloStored);
    const payout = this.quoteSnow(amt);
    this.save.siloStored = 0;
    this.snowSoldShift += amt;
    this.addCash(payout);
    this.awardXp(amt * 1.2);
    persistSaveData(this.save);
    this.emitCloudSync();
    this.audio.playSellBurst();
    this.spawnFloatingPopup(`+$${payout}`, '#34d399', SILO_ZONE.x, 4.5, SILO_ZONE.z);
    this.pushToast(`Sold Silo ${amt} m³ · +$${payout}`);
    this.pushSnapshot();
  }

  private addCash(amount: number): void {
    if (amount <= 0) return;
    this.save.cash += amount;
    this.save.lifetimeCash += amount;
    this.shiftCash += amount;
  }

  private interactWithActiveZone(): void {
    if (this.run) return;
    const z = this.getActiveZonePrompt();
    if (this.bagFull && !this.run) this.sellTruckHopper();
    else if (z === 'sell') this.openSell();
    else if (z === 'silo') this.storeTruckHopperInSilo();
    else if (z === 'upgrade') this.openUpgrades();
    else if (z === 'rebirth') this.openRebirth();
    else if (z === 'shop') this.openShop();
    else this.openSell();
  }

  private getActiveZonePrompt(): HudSnapshot['zonePrompt'] {
    if (Math.hypot(this.truck.x - SELL_ZONE.x, this.truck.z - SELL_ZONE.z) <= SELL_ZONE.radius) return 'sell';
    if (Math.hypot(this.truck.x - SILO_ZONE.x, this.truck.z - SILO_ZONE.z) <= SILO_ZONE.radius) return 'silo';
    if (Math.hypot(this.truck.x - UPGRADE_ZONE.x, this.truck.z - UPGRADE_ZONE.z) <= UPGRADE_ZONE.radius) return 'upgrade';
    if (Math.hypot(this.truck.x - SHOP_ZONE.x, this.truck.z - SHOP_ZONE.z) <= SHOP_ZONE.radius) return 'shop';
    if (Math.hypot(this.truck.x - REBIRTH_ZONE.x, this.truck.z - REBIRTH_ZONE.z) <= REBIRTH_ZONE.radius) return 'rebirth';
    return 'none';
  }

  public purchaseUpgrade(id: UpgradeId): void {
    this.audio.unlock();
    const res = applyUpgradePurchase(id, this.save.cash, this.save.upgrades);
    if (!res.ok) return;
    this.commitUpgradeState(id, res.cash, res.upgrades, 1);
  }

  public purchaseUpgradeMax(id: UpgradeId): void {
    this.audio.unlock();
    const res = applyUpgradePurchaseMax(id, this.save.cash, this.save.upgrades);
    if (!res.ok) return;
    this.commitUpgradeState(id, res.cash, res.upgrades, res.levelsBought);
  }

  private commitUpgradeState(id: UpgradeId, cash: number, upgrades: SaveData['upgrades'], levelsBought: number): void {
    this.save.cash = cash;
    this.save.upgrades = upgrades;
    persistSaveData(this.save);

    const prevDuration = this.stats.shiftDuration;
    this.stats = computePlowStats(this.save.upgrades, this.save.rebirths, this.save.activeRig, this.save.fittedKits);
    if (!this.freeRoam && this.stats.shiftDuration > prevDuration &&
        (this.previousPhaseBeforeModal === 'playing' || this.previousPhaseBeforeModal === 'paused')) {
      this.timeRemaining += this.stats.shiftDuration - prevDuration;
      this.shiftDuration += this.stats.shiftDuration - prevDuration;
    }
    this.towers?.syncLevels(this.save.upgrades);
    this.applyRigVisuals();
    this.audio.playUpgrade();
    this.particles.emitGoldBurst(this.truck.x, this.truck.z);
    this.spawnFloatingPopup(levelsBought > 1 ? `+${levelsBought} LVL!` : 'UPGRADED!', '#fbbf24', this.truck.x, 3.4, this.truck.z);
    const label = id.replace('tower_', '').replace(/^\w/, (c) => c.toUpperCase());
    this.pushToast(levelsBought > 1 ? `${label} +${levelsBought} levels` : `Upgraded ${label}`);
    this.pushSnapshot();
  }

  private awardXp(amount: number, exactReward = false): void {
    // Carry fractional cell XP so one cell per frame earns as much as a batch.
    const base = amount * getRebirthMultiplier(this.save.rebirths);
    const earned = this.xpFraction + (exactReward ? Math.round(base) : base);
    const scaled = Math.floor(earned + 1e-8);
    this.xpFraction = earned - scaled;
    if (scaled <= 0) return;
    this.xpGainedShift += scaled;
    const oldLevel = this.save.level;
    const res = addXp(oldLevel, this.save.xp, scaled);
    this.save.level = res.level;
    this.save.xp = res.xp;
    if (res.leveledUp) {
      this.audio.playLevelUp();
      const truck = FLEET_RIGS.find(r=>oldLevel<r.minLevel && res.level>=r.minLevel &&
        r.minRebirths<=this.save.rebirths && !this.save.unlockedRigs.includes(r.id));
      this.pushToast('Level '+res.level+(truck ? ' · '+truck.name+' in Shop' : ' · Rank up!'));
      this.emitCloudSync();
    }
  }

  private emitCloudSync(): void {
    this.onCloudSync?.({
      cash: Math.round(this.save.cash),
      lifetimeCash: Math.round(this.save.lifetimeCash),
      rebirths: this.save.rebirths,
      level: this.save.level,
      xp: Math.round(this.save.xp),
      stormLevel: this.save.stormLevel,
      bestScore: Math.round(this.save.bestScore),
      totalSnowCleared: Math.round(this.save.totalSnowCleared),
    });
  }

  public setTouchInput(partial: Partial<InputState>): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.inputDevice = 'touch';
    if (partial.forward !== undefined) this.input.forward = partial.forward;
    if (partial.backward !== undefined) this.input.backward = partial.backward;
    if (partial.left !== undefined) this.input.left = partial.left;
    if (partial.right !== undefined) this.input.right = partial.right;
    if (partial.drift !== undefined) this.input.drift = partial.drift;
    if (partial.boost !== undefined) this.input.boost = partial.boost;
  }

  private setPhase(next: GamePhase): void {
    if (next === 'playing' && document.hidden) next = 'paused';
    if (next !== 'playing') {
      this.keysHeld.clear();
      this.refreshInputState();
    }
    if (next === 'playing') this.lastTimestamp = performance.now();
    if (next !== this.phase) this.preview(0);
    if (next === 'paused' || next === 'title' || next === 'summary') {
      refreshDailyQuests(this.save);
      this.save.lastSeenAt = Date.now();
      persistSaveData(this.save);
    }
    if (next === 'playing' || next === 'title') this.startOnLog = false;
    this.phase = next;
    this.autoResolution.clearSample();
    platform.playing(next === 'playing');
    document.body.dataset.state =
      next === 'title' ? 'title' : next === 'playing' ? 'playing' : next === 'summary' ? 'gameover' : 'paused';
  }

  private pushAudioCaption(text: string): void {
    if (!this.save.settings.audioSubtitles) return;
    this.audioCaption = text;
    this.audioCaptionTimer = 2.1;
  }

  private pushToast(text: string): void {
    this.toastText = text;
    this.toastKey += 1;
    this.toastTimer = 2.6;
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.webglError || platform.blocked || document.hidden || this.frameId) return;
    if (this.isSoftwareGl) this.afterDraw(() => this.tick());
    else this.frameId = requestAnimationFrame(() => this.tick());
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 16);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private frameTitle(): void {
    const sway = this.save.settings.reducedMotion ? 0 : Math.sin(this.elapsed * .15) * .075;
    const a = .80 + sway;
    const distance = Math.max(11.6, 19 / this.camera.aspect);
    const shift = distance * Math.min(.33, this.camera.aspect * .126);
    this._camTarget.set(Math.cos(a) * shift, 1.28, SPAWN_POINT.z + Math.sin(a) * shift);
    this._camPos.set(this._camTarget.x + Math.sin(a) * distance, 4.45, this._camTarget.z - Math.cos(a) * distance);
    if (this.camera.fov !== 34) {
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
    }
  }

  private tick(): void {
    this.frameId = 0;
    if (this.disposed || this.webglError || platform.blocked || document.hidden) return;
    const now = performance.now();
    const frameSeconds = (now - this.lastTimestamp) / 1000;
    // Cap idle title rendering, keeping the full interval for animation.
    if (this.phase === 'title' && !this.redraw && frameSeconds < (this.save.settings.reducedMotion ? .25 : this.resolvedTier==='low' ? .05 : .032)) {
      this.pollGamepad();
      this.scheduleNextFrame();
      return;
    }
    const dt = Math.min(Math.max(frameSeconds, 0.001), 0.05);
    if (this.phase === 'playing' && this.save.settings.graphicsPreset === 'auto' && !this.isSoftwareGl) {
      const ratio = this.autoResolution.sample(frameSeconds, this.renderer.getPixelRatio());
      if (ratio !== undefined) this.renderer.setPixelRatio(ratio);
    }
    this.lastTimestamp = now;
    this.pollGamepad();
    if (platform.blocked) return;
    this.elapsed += dt;
    if (this.phase !== 'playing') this.hornCooldown = Math.max(0,this.hornCooldown - dt);

    let radioDirty = false;
    if (this.radioPopupTimer > 0) {
      const before = this.radioPopupTimer;
      this.radioPopupTimer = Math.max(0, this.radioPopupTimer - dt);
      if (before > 0 && this.radioPopupTimer === 0) radioDirty = true;
    }
    if (this.save.radioPlaying && !this.save.muted && this.phase === 'playing') {
      this.radioTrackTimer -= dt;
      if (this.radioTrackTimer <= 0) {
        this.radioTrackIndex = getNextTrackIndex(this.save.radioStationIndex, this.radioTrackIndex);
        this.radioTrackTimer = TRACK_DURATION_SEC;
        this.triggerRadioPopup();
        radioDirty = true;
      }
    }
    if (radioDirty) this.pushSnapshot();

    if (this.phase === 'title' || this.phase === 'playing') {
      const wChange = stepWeather(this.weather, dt, this.phase === 'playing' && !this.run);
      if (wChange) {
        this.pushToast(WEATHER_PROFILES[wChange].toastWarning);
        this.pushSnapshot();
      }
      this.applyWeatherVisuals();
      this.snowField.animateGoldenDrifts(this.elapsed);
      const trafficSpeedScale =
        this.weather.target === 'blizzard' ? 0.6 : this.weather.target === 'overcast' ? 0.82 : 1.0;
      if(!this.run) this.traffic?.update(dt, this.lastBeamOpacity, trafficSpeedScale);
      this.particles.update(
        dt,
        this.elapsed,
        this.save.settings.fallingSnow ? Math.min(1.0, this.weather.snowFallRatio * this.tierSnowMult) : 0,
        this.weather.snowFallSpeed,
        this.weather.snowWindX,
        this.weather.snowWindZ,
        this.weather.snowSize * 1.9,
        this.weather.snowOpacity,
        this.truck.x,
        this.truck.z,
      );
      this.towers?.update(dt, this.elapsed);
      this.valleyLife?.update(dt, this.elapsed);
      this.truckRig.beaconPivot.rotation.y += dt * 5.0;
      const p = this.save.settings.reducedMotion ? 1 : 1 + Math.sin(this.elapsed * 3.0) * 0.05;
      this.town.sellRing.scale.set(p, p, 1);
      this.town.siloRing.scale.set(p, p, 1);
      this.town.upgradeRing.scale.set(p, p, 1);
      this.town.shopRing.scale.set(p, p, 1);
      this.town.rebirthRing.scale.set(p, p, 1);
      if (this.orderBeaconGroup) {
        const op = 1 + Math.sin(this.elapsed * 4.5) * 0.1;
        this.orderBeaconGroup.scale.set(op, 1, op);
      }
      if (this.waypointBeaconGroup && this.waypointBeaconGroup.visible) {
        const wp = 1 + Math.sin(this.elapsed * 5.2) * 0.08;
        this.waypointBeaconGroup.scale.set(wp, 1, wp);
      }

      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = this.resolvedTier === 'low' ? 0.85 : this.resolvedTier === 'balanced' ? 0.38 : 0.22;
        const tip = this.town.chimneyTips[Math.floor(Math.random() * this.town.chimneyTips.length)];
        if (tip) this.particles.emitSmokeWisp(tip.x, tip.y, tip.z);
      }
    }

    if (this.phase === 'title') {
      this.frameTitle();
      this.sellArrowGroup.visible = false;
      this.audio.updateContinuous(false, 0, 0, false, dt, false);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt, frameSeconds);
    } else {
      this.audio.updateContinuous(false, 0, 0, false, dt, false);
    }

    // Update 3D-projected floating popup lifetimes
    for (let i = this.floatingPopupPool.length - 1; i >= 0; i--) {
      const fp = this.floatingPopupPool[i];
      fp.life -= dt;
      fp.wy += dt * 1.8;
      if (fp.life <= 0) this.floatingPopupPool.splice(i, 1);
    }

    if (this.audioCaptionTimer > 0) {
      this.audioCaptionTimer = Math.max(0, this.audioCaptionTimer - dt);
      if (this.audioCaptionTimer === 0 && this.audioCaption) {
        this.audioCaption = '';
        this.pushSnapshot();
      }
    }

    // Menus keep input and audio updated, but the underlying scene is static.
    if (this.phase !== 'playing' && this.phase !== 'title' && !this.redraw) {
      this.scheduleNextFrame();
      return;
    }
    this.redraw = this.shakeTrauma > 0 && !this.save.settings.reducedMotion && this.save.settings.cameraShake > 0;

    let shakeX = 0;
    let shakeY = 0;
    const gust = this.phase === 'playing' ? getWeatherWindGust(this.weather) : 0;
    const shakeScale = this.save.settings.reducedMotion ? 0 : this.save.settings.cameraShake;
    if ((this.shakeTrauma > 0 || gust > 0.5) && shakeScale > 0) {
      if (this.shakeTrauma > 0) this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
      const traumaMag = this.shakeTrauma * this.shakeTrauma * 0.85;
      const windMag = gust > 0.5 ? (gust - 0.5) * 0.14 : 0;
      const mag = (traumaMag + windMag) * shakeScale;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
    } else if (this.shakeTrauma > 0) {
      this.shakeTrauma = 0;
    }

    this.camera.position.set(this._camPos.x + shakeX, this._camPos.y + shakeY, this._camPos.z);
    this.camera.lookAt(this._camTarget);
    this.renderFrame();
    this.scheduleNextFrame();
  }

  private updatePlaying(dt: number, frameSeconds: number): void {
    this.driveSeconds += Math.max(0,frameSeconds);
    this.payoutTimer = Math.max(0,this.payoutTimer - dt);
    if (this.saveLastSeenTimer === 0) refreshDailyQuests(this.save);
    if (this.hornCooldown > 0) this.hornCooldown = Math.max(0,this.hornCooldown - dt);
    // The trial uses active elapsed time, independently of the physics step cap.
    if (this.run && tickRush(this.run,frameSeconds,this.input.forward || this.input.backward)) {
      const run=this.run;
      if(run.record) this.save.rushBest=run.score;
      run.earned=Math.round(run.earned*getRebirthMultiplier(this.save.rebirths));
      this.addCash(run.earned);
      this.awardXp(run.collected*3);
      persistSaveData(this.save);
      this.emitCloudSync();
      this.sellArrowGroup.visible=false;
      this.audio.updateContinuous(false,0,0,false,0,false);
      this.audio.playShiftComplete(run.score>0);
      this.setPhase('summary');
      this.pushSnapshot();
      return;
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (stepMarket(this.market, dt)) {
      this.pushToast(`Market: ${this.market.demandLabel} ($${this.market.pricePerUnit.toFixed(2)}/m³)`);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = '';
    }

    this.saveLastSeenTimer += dt;
    if (this.saveLastSeenTimer >= 15) {
      this.saveLastSeenTimer = 0;
      this.save.lastSeenAt = Date.now();
      persistSaveData(this.save);
    }

    const fwdX = Math.sin(this.truck.heading);
    const fwdZ = Math.cos(this.truck.heading);
    const rightX = Math.cos(this.truck.heading);
    const rightZ = -Math.sin(this.truck.heading);

    const bladeX = this.truck.x + fwdX * 2.65;
    const bladeZ = this.truck.z + fwdZ * 2.65;
    const saltX = this.truck.x - fwdX * 2.3;
    const saltZ = this.truck.z - fwdZ * 2.3;

    const snowUnderBlade = this.snowField.sampleSnowDepthAt(bladeX, bladeZ);
    this.snowDepthUnderBlade = snowUnderBlade;
    const bladeDragScale =
      this.truck.bladeHeight === 'up' ? 0.12 : this.truck.bladeHeight === 'skim' ? 0.42 : 1.0;
    if (this.lesson === 'sell' || this.lesson === 'workshop') {
      this.keysHeld.clear();
      this.refreshInputState();
    }
    const phys = stepTruckPhysics(
      this.truck,
      this.input,
      this.stats,
      dt,
      snowUnderBlade * bladeDragScale,
      this.save.settings.steerSensitivity,
      this.save.settings.invertReverse,
      this.save.settings.autoUnstuck,
      this.weather.gripMult,
      this.weather.dragMult,
      this.save.settings.difficulty === 'hardcore',
    );

    if (phys.unstuckTriggered) {

      this.pushToast('Auto-Unstuck!');
    }

    if (phys.bonked) {
      this.hitstopTimer = 0.032;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.48 * phys.bonkStrength + 0.12);
      this.audio.playBonk(phys.bonkStrength);
      this.particles.emitPlowSpray(bladeX, bladeZ, rightX, rightZ, 6, 8);
      const hadCombo = this.combo.bankedPool > 0 || this.combo.multiplier > 1;
      trimComboOnBonk(this.combo);
      if (hadCombo) {
        this.spawnFloatingPopup('COMBO LOST', '#f87171', this.truck.x, 3.0, this.truck.z);
        this.pushToast('Crash — combo bonus lost!');
      }
    }

    // Gentle NPC highway traffic bump response
    if (this.traffic && !this.run) {
      const bump = this.traffic.resolveTruckBump(this.truck.x, this.truck.z);
      if (bump.hit) {
        this.truck.x += bump.nx * 0.45;
        this.truck.z += bump.nz * 0.45;
        this.truck.vx += bump.nx * 2.5;
        this.truck.vz += bump.nz * 2.5;
        if (this.hornCooldown <= 0) {
          this.hornCooldown = 0.8;
          this.audio.playNpcHonk();
        }
      }
    }

    if (this.run && this.gems && this.run.seconds) {
      const run=this.run;
      const before=run.bursts;
      const points=collectRush(run,this.truck.x,this.truck.z,this.truck.heading,this.truck.isDrifting);
      if(points) {
        this.truck.boostMeter=Math.min(100,this.truck.boostMeter+14);
        if(!this.save.settings.reducedMotion) this.particles.emitGoldBurst(this.truck.x,this.truck.z);
        if(run.bursts>before) {
          this.audio.playLevelUp();
          this.pushAudioCaption('Triple score');
        } else {
          this.audio.playGoldDrift();
          this.pushAudioCaption('Crystal collected');
        }
      }
      if(run.fever) this.truck.boostMeter=100;
      this.gems.update(run,this.save.settings.reducedMotion);
    }
    if (this.lesson) {
      const prev = this.lesson;
      this.lesson = coach(prev, Math.hypot(this.truck.x, this.truck.z - SPAWN_POINT.z), this.truck.snowLoad);
      if (this.lane.visible) {
        this.lane.count = Math.min(5, Math.max(0, Math.ceil((20-this.truck.x)/4)));
        if (Math.abs(this.truck.z-SPAWN_POINT.z)>5) this.lane.count=0;
      }
      if (prev === 'steer' && (this.input.left || this.input.right) &&
          this.truck.speed > .8 && Math.abs(this.truck.angVel) > .35) {
        this.lesson='done';
        this.save.guideDone = true;
        persistSaveData(this.save);
        this.audio.playUpgrade();
      }
      if (prev !== this.lesson) this.pushSnapshot();
    }

    // Only a deliberate full-bag sale moves the player to the scale.
    const hopperSpace = Math.max(0, this.capacity - this.truck.snowLoad);
    if (hopperSpace > 0) {
      // Blade height controls real scraping bite & depth floor (UP = zero clearing, SKIM = top layer, DOWN = full asphalt)
      const isMoving = this.truck.speed > 0.28;
      const speedFactor = isMoving ? 0.35 + Math.min(1.0, this.truck.speed / 7.5) * 0.65 : 0;
      const baseBite = Math.max(0.014, Math.min(0.055, dt * (1.2 + this.save.upgrades.blade * 0.25) * speedFactor));
      const bladeBite =
        !isMoving || this.truck.bladeHeight === 'up'
          ? 0
          : this.truck.bladeHeight === 'skim'
            ? baseBite * 1.15
            : baseBite;
      const minFloor = this.truck.bladeHeight === 'skim' ? 0.4 : 0;
      this.snowField.clearUnderBlade(
        bladeX, bladeZ, this.truck.heading, this.stats.bladeHalfWidth,
        saltX, saltZ, this.truck.saltActive ? this.stats.saltRadius : 0,
        this._clearResult,
        this.stats.magnetRadius,
        bladeBite,
        minFloor,
      );
      // Collect plowed snow volume into rear Hopper Bed (capped at remaining capacity)
      if (!this.run && this._clearResult.snowVolume > 0) {
        const gathered = Math.min(hopperSpace, this._clearResult.snowVolume * 0.28);
        this.save.totalSnowCleared += gathered;
        this.truck.snowLoad = Math.min(this.capacity, this.truck.snowLoad + gathered);
        if (this.bagFull && !this.run) {
          if (inTraining(this.lesson)) {
            this.lesson = 'sell';
            this.lane.visible = false;
            this.keysHeld.clear();
            this.refreshInputState();
            this.truck.vx = this.truck.vz = this.truck.speed = this.truck.signedSpeed = 0;
          }
          this.pushAudioCaption('Bag full. Sell to travel to the scale.');
          this.pushSnapshot();
        }
        this.awardXp(this._clearResult.cellsCleared * 0.45);
        this.addQuestProgress('plow_snow', gathered);
        if (this.weather.target === 'blizzard' || this.weather.target === 'overcast') {
          this.addQuestProgress('blizzard_haul', gathered);
        }
      }
    } else {
      this._clearResult.cellsCleared = 0;
      this._clearResult.snowVolume = 0;
      this._clearResult.goldenHit = null;

    }

    // Check custom waypoint arrival cleanup
    if (this.waypoint && Math.hypot(this.truck.x - this.waypoint.x, this.truck.z - this.waypoint.z) < 5.5) {
      this.clearWaypoint();
      this.spawnFloatingPopup('ARRIVED', '#f43f5e', this.truck.x, 3.4, this.truck.z);
    }

    // Check active multi-drop Town Order completion (tips go into pendingSaleBonus until sold!)
    if (this.freeRoam && !this.run && isInsideOrderStop(this.truck.x, this.truck.z, this.activeOrder.stop)) {
      const tip = this.activeOrder.tipReward;
      const stopName = this.activeOrder.stop.name;
      this.pendingSaleBonus += tip;
      this.awardXp(18);
      this.truck.boostMeter = Math.min(100, this.truck.boostMeter + 20);
      this.activeOrder.completedCount += 1;
      this.activeOrder.streak += 1;
      const nextStop = pickNextOrderStop(this.activeOrder.stop.id);
      const contract = getContractDef(this.save.activeContractId);
      this.activeOrder.stop = nextStop;
      this.activeOrder.tipReward = computeOrderTip(
        nextStop.baseTip,
        this.save.stormLevel,
        this.activeOrder.streak,
        this.stats.globalCashMult * contract.cashMult * this.getDifficultyCashMult(),
      );
      this.orderBeaconGroup.position.set(nextStop.x, 0, nextStop.z);
      this.audio.playGoldDrift();
      this.particles.emitGoldBurst(this.truck.x, this.truck.z);
      this.spawnFloatingPopup(`ORDER +$${tip} TIP`, '#22d3ee', this.truck.x, 3.6, this.truck.z);
      this.pushToast(`${stopName} done! +$${tip} tip on sale`);
    }

    // Hovering 3D Guide Arrow (Sell Pad when >= 80% full, else Waypoint, else Active Order)
    const loadPct = this.truck.snowLoad / this.capacity;
    const arrowMat = (this.sellArrowGroup.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    const light = this.run && crystals[this.run.target];
    const area = !this.freeRoam && getContractDef(this.save.activeContractId).area;
    if ((!area || this.waypoint || Math.hypot(this.truck.x-area.x,this.truck.z-area.z)>area.radius) &&
        (!this.run || light) && this.save.settings.showSellArrow && this.save.settings.cameraMode !== 'hood') {
      const target = light ? { ...light, color: 0xffb928 } :
        area && !this.waypoint ? {x:area.x,z:area.z,color:0xffb317} :
        this.lane.visible || (!area && loadPct >= 1)
          ? { x: SELL_ZONE.x, z: SELL_ZONE.z, color: 0x10b981 }
          : this.waypoint
            ? { x: this.waypoint.x, z: this.waypoint.z, color: 0xf43f5e }
            : this.stormEvent.active && this.stormEvent.zone
            ? { x: this.stormEvent.zone.x, z: this.stormEvent.zone.z, color: 0xf97316 }
            : { x: this.activeOrder.stop.x, z: this.activeOrder.stop.z, color: 0x22d3ee };
      this.sellArrowGroup.visible = true;
      arrowMat.color.setHex(target.color);
      const bob = this.save.settings.reducedMotion ? 0 : Math.sin(this.elapsed * 5.0) * 0.25;
      this.sellArrowGroup.position.set(this.truck.x, 4.1 + bob, this.truck.z);
      this.sellArrowGroup.rotation.y = Math.atan2(target.x - this.truck.x, target.z - this.truck.z);
    } else {
      this.sellArrowGroup.visible = false;
    }

    // Stamp realistic curved tire tracks under both rear tires every 0.45m traveled
    if (this.truck.speed > 0.6) {
      this.trackDistAcc += this.truck.speed * dt;
      if (this.trackDistAcc >= 0.45) {
        this.trackDistAcc = 0;
        const rearX = this.truck.x - fwdX * 1.15;
        const rearZ = this.truck.z - fwdZ * 1.15;
        this.snowField.stampTireTrack(rearX - rightX * 1.02, rearZ - rightZ * 1.02, this.truck.heading, this.truck.isDrifting);
        this.snowField.stampTireTrack(rearX + rightX * 1.02, rearZ + rightZ * 1.02, this.truck.heading, this.truck.isDrifting);
      }
    }

    // Push & physically shove sculpted fluffy 3D snow mounds along blade angle
    if (this.truck.bladeHeight !== 'up' && this.truck.speed > 0.35) {
      this.moundDrag = this.snowField.shoveMounds(
        bladeX,
        bladeZ,
        fwdX,
        fwdZ,
        rightX,
        rightZ,
        this.stats.bladeHalfWidth,
        this.truck.bladeMode,
        this.truck.speed,
        dt,
      );
      if (this.moundDrag > 0.05) {
        const dragSlow = Math.max(0.75, 1 - this.moundDrag * dt * 1.4);
        this.truck.vx *= dragSlow;
        this.truck.vz *= dragSlow;
      }
    } else {
      this.moundDrag = 0;
    }

    if (this._clearResult.snowVolume > 0.04 && this.truck.speed > 0.55) {
      this.bankDistAcc += this.truck.speed * dt;
      if (this.bankDistAcc >= 0.42) {
        this.bankDistAcc = 0;
        const bankSide = this.truck.bladeMode === 'left' ? -1 : this.truck.bladeMode === 'right' ? 1 : 0;
        const edgeOffset = this.stats.bladeHalfWidth + 0.58;
        if (bankSide === 0) {
          this.snowField.pushSnowBank(bladeX - rightX * edgeOffset, bladeZ - rightZ * edgeOffset, this.truck.heading, this._clearResult.snowVolume);
          this.snowField.pushSnowBank(bladeX + rightX * edgeOffset, bladeZ + rightZ * edgeOffset, this.truck.heading, this._clearResult.snowVolume);
        } else {
          this.snowField.pushSnowBank(bladeX + rightX * bankSide * edgeOffset, bladeZ + rightZ * bankSide * edgeOffset, this.truck.heading, this._clearResult.snowVolume);
        }
      }
    }
    this.snowField.syncMounds();

    // Dynamic Storm Surge Events (chill, optional bonus clearing routes)
    const zonePct =
      this.stormEvent.active && this.stormEvent.zone
        ? this.snowField.getZoneClearPct(
            this.stormEvent.zone.x,
            this.stormEvent.zone.z,
            this.stormEvent.zone.radius,
          )
        : 0;
    const contract = getContractDef(this.save.activeContractId);
    const stormRes = stepStormEvent(
      this.stormEvent,
      dt,
      this.save.stormLevel,
      this.stats.globalCashMult * contract.cashMult * this.getDifficultyCashMult(),
      this.phase === 'playing' && this.freeRoam && !this.lesson && !this.run,
      zonePct,
    );
    if (stormRes.started) {
      const z = stormRes.started;
      this.snowField.buryStormZone(z.x, z.z, z.radius);
      this.stormBeaconGroup.position.set(z.x, 0, z.z);
      this.stormBeaconGroup.visible = true;
      const ring = this.stormBeaconGroup.children[0] as THREE.Mesh;
      const sScale = z.radius / 12.4;
      ring.scale.set(sScale, sScale, 1);
      this.audio.playStormAlert();
      this.pushToast(`Storm Surge: ${z.name} · +$${this.stormEvent.rewardCash} bonus`);
    } else if (stormRes.completedReward > 0) {
      this.stormBeaconGroup.visible = false;
      this.addCash(stormRes.completedReward);
      this.awardXp(36);
      this.audio.playStormCleared();
      this.particles.emitGoldBurst(this.truck.x, this.truck.z);
      this.spawnFloatingPopup(`SURGE +$${stormRes.completedReward}`, '#fde047', this.truck.x, 4.0, this.truck.z);
      this.pushToast(`${stormRes.completedName} cleared! +$${stormRes.completedReward} bonus`);
    } else if (stormRes.expired) {
      this.stormBeaconGroup.visible = false;
      this.pushToast('Storm Surge moved past the valley');
    }
    if (this.stormBeaconGroup.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 3.8) * 0.04;
      this.stormBeaconGroup.children[1].scale.set(pulse, 1, pulse);
    }

    // Continuous snowfall drift-back so storms actively fight back and bury cleared roads
    if (this.weather.redustRate > 0) {
      this.redustAcc += this.weather.redustRate * dt;
      let dusted = 0;
      while (this.redustAcc >= 1 && dusted < 16) {
        this.redustAcc -= 1;
        this.snowField.redustRandomRoadCell(0.55);
        dusted += 1;
      }
    }

    // Periodically respawn collected Golden Drifts during endless play
    this.goldenRespawnTimer += dt;
    if (!this.run && this.goldenRespawnTimer >= 40) {
      this.goldenRespawnTimer = 0;
      this.snowField.respawnOneGoldenDrift();
    }

    // Passive Salt Brine Dome tower melts road snow slowly across valley
    if (this.stats.towerSaltPower > 0) {
      this.towerSaltAcc += this.stats.towerSaltPower * dt;
      if (this.towerSaltAcc >= 1) {
        const count = Math.floor(this.towerSaltAcc);
        this.towerSaltAcc -= count;
        this.snowField.meltRandomRoadCells(count);
      }
    }

    // Include tire ruts even with a full hopper. Upload dirty maps once before drawing.
    this.snowField.flushTexture();

    // Passive Twin Export Silos tower generates contract income
    if (!this.run && this.stats.siloPassivePerMin > 0) {
      this.towerSiloCashAcc += (this.stats.siloPassivePerMin / 60) * dt * this.getDifficultyCashMult();
      if (this.towerSiloCashAcc >= 1) {
        const whole = Math.floor(this.towerSiloCashAcc);
        this.towerSiloCashAcc -= whole;
        this.addCash(whole);
      }
    }

    // Protect full loads until the driver chooses Sell.
    if (this.melterActive && this.truck.snowLoad > 0.02) {
      const contract = getContractDef(this.save.activeContractId);
      const melted = Math.min(this.truck.snowLoad, this.stats.melterRatePerSec * dt);
      this.truck.snowLoad -= melted;
      this.snowSoldShift += melted;
      const earned =
        melted *
        this.stats.autoCashPerUnit *
        (0.7 + this.market.pricePerUnit * 0.4) *
        this.weather.cashBonusMult *
        contract.cashMult *
        this.getDifficultyCashMult();
      this.autoCashBuffer += earned;
      if (this.autoCashBuffer >= 1) {
        const whole = Math.floor(this.autoCashBuffer);
        this.autoCashBuffer -= whole;
        this.addCash(whole);
      }
    }

    if (this._clearResult.cellsCleared > 0) {
      this.audio.playSnowPlink(this.combo.multiplier);
    }

    if (this._clearResult.snowVolume > 0.08 && this.truck.speed > 0.8) {
      const sprayDir = this.truck.bladeMode === 'left' ? -1 : 1;
      const count = Math.min(8, Math.ceil(this._clearResult.snowVolume * 2.2));
      this.particles.emitPlowSpray(bladeX, bladeZ, rightX * sprayDir, rightZ * sprayDir, this.truck.speed, count);
    } else if (this.truck.isDrifting && Math.random() < 0.65) {
      this.particles.emitPlowSpray(this.truck.x - fwdX * 1.2, this.truck.z - fwdZ * 1.2, rightX, rightZ, this.truck.speed * 0.7, 2);
    }

    if (this.truck.isBoosting && Math.random() < 0.75) {
      this.particles.emitSmokeWisp(this.truck.x - fwdX * 0.4 + rightX * 0.9, 2.3, this.truck.z - fwdZ * 0.4 + rightZ * 0.9);
    }
    if (this.truck.saltActive && Math.random() < 0.5) {
      this.particles.emitSaltSparkle(saltX, saltZ);
    }

    if (this._clearResult.goldenHit) {
      const gd = this._clearResult.goldenHit;
      const contract = getContractDef(this.save.activeContractId);
      const reward = Math.round(
        (10 + this.save.stormLevel * 5) *
          this.stats.globalCashMult *
          this.stats.towerGoldenBonusMult *
          this.weather.cashBonusMult *
          contract.cashMult *
          this.getDifficultyCashMult(),
      );
      this.pendingSaleBonus += reward;
      this.truck.boostMeter = 100;
      this.awardXp(42);
      this.combo.timer = this.combo.maxTimer;
      this.combo.heat += 0.6;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.25);
      this.audio.playGoldDrift();
      this.particles.emitGoldBurst(gd.x, gd.z);
      this.addQuestProgress('golden_hits', 1);
      this.spawnFloatingPopup(`★ +$${reward} ON SALE`, '#fbbf24', gd.x, 2.8, gd.z);
      this.pushToast(`Golden Drift! +$${reward} added to next sale`);
    }

    const comboRes = !this.run && stepComboState(
      this.combo, this._clearResult.cellsCleared, this.truck.isDrifting,
      this.truck.speed, this.stats.cashPerCell, this.stats.comboGainMult, dt,
    );
    if (comboRes && comboRes.leveledUp) {
      this.audio.playComboUp(this.combo.multiplier);
      this.setQuestProgressMax('drift_combo', this.combo.multiplier);
      this.spawnFloatingPopup(`×${this.combo.multiplier} DRIFT`, '#38bdf8', this.truck.x, 3.0, this.truck.z);
      this.pushToast(`Drift Combo ×${this.combo.multiplier}!`);
    }
    if (comboRes && comboRes.bankedAmount > 0) {
      const bonus = Math.round(comboRes.bankedAmount * this.getDifficultyCashMult());
      this.pendingSaleBonus += bonus;
      this.awardXp(bonus * 0.25);
      this.spawnFloatingPopup(`+$${bonus} ON SALE`, '#38bdf8', this.truck.x, 3.0, this.truck.z);
      this.pushToast(`Drift bonus +$${bonus} on next sale`);
    }

    const windGust = getWeatherWindGust(this.weather) + (this.stormEvent.active ? 0.28 : 0);
    this.audio.updateContinuous(
      true,
      this.truck.speed,
      this._clearResult.snowVolume * (1 + this.truck.speed * 0.18),
      this.truck.isDrifting,
      dt,
      this.truck.isBoosting,
      this.moundDrag,
      windGust,
    );

    this.syncTruckVisuals(dt);
    this.updateCameraRig(dt, fwdX, fwdZ);

    // Periodic gentle cloud save sync every 30s when username is active
    this.cloudSyncTimer += dt;
    if (this.cloudSyncTimer >= 30 && this.save.username) {
      this.cloudSyncTimer = 0;
      this.emitCloudSync();
    }

    if (!this.freeRoam) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 10) this.audio.playTickWarning(this.timeRemaining);

      const contract = getContractDef(this.save.activeContractId);
      this.jobPct = area ? this.snowField.getZoneClearPct(area.x,area.z,area.radius)
        : Math.floor(this.snowField.getClearRatio()*100);
      this.job?.update(this.snowField);
      const end = evaluateShiftEnd(
        this.jobPct / 100,
        this.timeRemaining,
        this.shiftDuration,
        this.save.stormLevel,
        this.shiftCash + Math.round(this.combo.bankedPool * this.combo.multiplier),
        this.snowSoldShift,
        this.combo.bestMultiplier,
        this.save.cash + Math.round(this.combo.bankedPool * this.combo.multiplier),
        this.save.bestScore,
        this.save.level,
        this.xpGainedShift,
        this.save.rebirths,
        contract.clearTargetPct / 100,
      );
      if (end) {
        // The shift ends immediately. Settle the final load and any pending
        // bonuses before replacing the truck so a winning pass is paid too.
        const finalLoad = Math.round(this.truck.snowLoad);
        const comboCash = Math.round(flushComboBank(this.combo) * this.getDifficultyCashMult());
        end.finalSale = this.quoteSnow(finalLoad) + this.pendingSaleBonus + comboCash;
        this.addCash(end.finalSale);
        this.snowSoldShift += finalLoad;
        this.truck.snowLoad = this.pendingSaleBonus = 0;
        this.awardXp(finalLoad * 1.4 + comboCash * .25);
        end.snowSold = Math.round(this.snowSoldShift);
        end.xpGained = this.xpGainedShift;
        end.level = this.save.level;
        if (end.victory && !this.save.completedContracts.includes(contract.id)) {
          this.save.completedContracts = [...this.save.completedContracts, contract.id];
        }
        const scaledBonus = Math.round(end.bonusCash * contract.cashMult * this.getDifficultyCashMult());
        end.bonusCash = scaledBonus;
        this.addCash(scaledBonus);
        this.save.bestScore = Math.max(this.save.bestScore, Math.round(this.shiftCash));
        end.bestScore = this.save.bestScore;
        end.totalCash = Math.round(this.save.cash);
        end.shiftCash = Math.round(this.shiftCash);
        persistSaveData(this.save);
        this.emitCloudSync();
        this.summary = end;
        this.audio.playShiftComplete(end.victory);
        this.audio.updateContinuous(false, 0, 0, false, dt, false);
        this.setPhase('summary');
        this.pushSnapshot();
        return;
      }
    }

    this.hudPushTimer += dt;
    if (this.hudPushTimer >= 0.1) {
      this.hudPushTimer = 0;
      this.pushSnapshot();
    }
  }

  private updateCameraRig(dt: number, fwdX: number, fwdZ: number): void {
    const mode: CameraAngleMode = this.save.settings.cameraMode;
    const camCfg = getResponsiveCameraParams(mode, this.camera.aspect, this.zoomLevel);
    const baseFov = camCfg.baseFov + (this.save.settings.fovOffset || 0);
    const targetFov = Math.max(24, Math.min(82, baseFov + (this.truck.isBoosting ? 5.5 : 0)));
    if (Math.abs(this.camera.fov - targetFov) > 0.12) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-7 * dt));
      this.camera.updateProjectionMatrix();
    }

    const lookX = this.truck.x + this.truck.vx * 0.25;
    const lookZ = this.truck.z + this.truck.vz * 0.25;
    const distScale = camCfg.distScale;

    if (mode === 'chase') {
      this._desiredTarget.set(this.truck.x + fwdX * 7.2, 2.25, this.truck.z + fwdZ * 7.2);
      this._desiredCamPos.set(
        this.truck.x - fwdX * 12.2 * distScale,
        4.65 * distScale,
        this.truck.z - fwdZ * 12.2 * distScale,
      );
    } else if (mode === 'hood') {
      this._desiredTarget.set(this.truck.x + fwdX * 18, 1.55, this.truck.z + fwdZ * 18);
      this._desiredCamPos.set(this.truck.x + fwdX * 0.62, 2.44, this.truck.z + fwdZ * 0.62);
    } else if (mode === 'drone') {
      this._desiredTarget.set(lookX, 0, lookZ);
      this._desiredCamPos.set(lookX - 6 * distScale, 44 * distScale, lookZ + 12 * distScale);
    } else {
      this._desiredTarget.set(lookX, 0.5, lookZ);
      this._desiredCamPos.set(lookX - 18 * distScale, 23 * distScale, lookZ + 22 * distScale);
    }

    const damp = 1 - Math.exp(-(mode === 'hood' ? 14 : 6.8) * dt);
    this._camTarget.lerp(this._desiredTarget, damp);
    this._camPos.lerp(this._desiredCamPos, damp);
  }

  private syncTruckVisuals(dt: number): void {
    this.truckRig.root.position.set(this.truck.x, 0, this.truck.z);
    this.truckRig.root.rotation.y = this.truck.heading;

    const rollTarget = THREE.MathUtils.clamp(-this.truck.angVel * 0.058, -0.14, 0.14);
    const damp = dt > 0 ? 1 - Math.exp(-10 * dt) : 1;
    this.truckRig.bodyTilt.rotation.z += (rollTarget - this.truckRig.bodyTilt.rotation.z) * damp;
    this.truckRig.bodyTilt.rotation.x += (this.truck.pitchTilt - this.truckRig.bodyTilt.rotation.x) * damp;

    const sq = this.truck.squash;
    this.truckRig.bodyTilt.scale.set(1 + sq * 0.6, 1 - sq * 0.5, 1 - sq * 0.6);

    const targetYaw = getBladeYawOffset(this.truck.bladeMode);
    const heightTarget = getBladeHeightOffset(this.truck.bladeHeight);
    this.truckRig.bladePivot.rotation.y += (targetYaw - this.truckRig.bladePivot.rotation.y) * damp;
    this.truckRig.bladePivot.position.y += (heightTarget.y - this.truckRig.bladePivot.position.y) * damp;
    this.truckRig.bladePivot.rotation.x += (heightTarget.pitch - this.truckRig.bladePivot.rotation.x) * damp;

    this.truckRig.brakeLightMat.emissiveIntensity = this.truck.isBraking ? 3.4 : 0.85;
    this.truckRig.reverseLightMat.emissiveIntensity = this.truck.signedSpeed < -0.25 ? 2.8 : 0.05;

    // Flare crimson brake-light halos when braking, subtle tail glow otherwise
    for (let i = 0; i < this.truckRig.brakeGlowSprites.length; i++) {
      const sp = this.truckRig.brakeGlowSprites[i];
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity = this.truck.isBraking ? 0.92 : 0.22;
      const sc = this.truck.isBraking ? 1.55 : 0.85;
      sp.scale.set(sc, sc, 1);
    }

    // Dynamic volumetric headlight cones, ground reflection, snow-bank bounce & lit snowfall!
    const isDarkOrStorm =
      (!!this.run || this.save.settings.mood === 'dusk') ||
      this.weather.target === 'blizzard' ||
      this.weather.target === 'overcast';
    const showRealSpot = this.resolvedTier !== 'low';
    this.truckRig.headlightSpotLight.intensity = showRealSpot
      ? (isDarkOrStorm ? 22.0 : this.resolvedTier === 'ultra' ? 9.5 : 5.8)
      : 0;
    for (let i = 0; i < this.truckRig.headlightGlowSprites.length; i++) {
      const sp = this.truckRig.headlightGlowSprites[i];
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity = isDarkOrStorm ? 0.96 : 0.56;
      const sc = isDarkOrStorm ? 1.55 : 1.05;
      sp.scale.set(sc, sc, 1);
    }
    const hu = this.truckRig.headlightBeamUniforms;
    hu.uTime.value = this.elapsed;
    const bFwdX = Math.sin(this.truck.heading);
    const bFwdZ = Math.cos(this.truck.heading);
    const bOrigX = this.truck.x + bFwdX * 2.02;
    const bOrigY = 1.02;
    const bOrigZ = this.truck.z + bFwdZ * 2.02;
    const snowBeamInt = hu.uIntensity.value * (isDarkOrStorm ? 1.15 : 0.58);
    if (this.town?.terrainSnowUniforms) {
      const tsu = this.town.terrainSnowUniforms;
      tsu.uBeamOrigin.value.set(bOrigX, bOrigY, bOrigZ);
      tsu.uBeamDir.value.set(bFwdX, 0, bFwdZ);
      tsu.uBeamIntensity.value = snowBeamInt;
      tsu.uBeamColor.value.copy(hu.uBeamColor.value);
    }
    if (this.snowField?.snowUniforms) {
      const ssu = this.snowField.snowUniforms;
      ssu.uBeamOrigin.value.set(bOrigX, bOrigY, bOrigZ);
      ssu.uBeamDir.value.set(bFwdX, 0, bFwdZ);
      ssu.uBeamIntensity.value = snowBeamInt;
      ssu.uBeamColor.value.copy(hu.uBeamColor.value);
    }
    if (this.particles?.snowFallUniforms) {
      const pfu = this.particles.snowFallUniforms;
      pfu.uBeamOrigin.value.set(bOrigX, bOrigY, bOrigZ);
      pfu.uBeamDir.value.set(bFwdX, 0, bFwdZ);
      pfu.uBeamIntensity.value = hu.uIntensity.value * (isDarkOrStorm ? 1.35 : 0.72);
      pfu.uBeamColor.value.copy(hu.uBeamColor.value);
      pfu.uPixelRatio.value = this.renderer ? this.renderer.getPixelRatio() : 1;
    }

    // Continuous cold-air diesel exhaust puffs from vertical cab stack
    if (this.phase === 'playing') {
      const throttleLoad = Math.min(1, this.truck.speed / 14 + (this.truck.isBoosting ? 0.65 : 0));
      this.exhaustTimer -= dt;
      if (this.exhaustTimer <= 0) {
        this.exhaustTimer = this.truck.isBoosting ? 0.07 : this.truck.speed > 1.5 ? 0.13 : 0.34;
        const fwdX = Math.sin(this.truck.heading);
        const fwdZ = Math.cos(this.truck.heading);
        const rightX = Math.cos(this.truck.heading);
        const rightZ = -Math.sin(this.truck.heading);
        this.particles.emitExhaustPuff(
          this.truck.x + rightX * 0.9 - fwdX * 0.38,
          2.55,
          this.truck.z + rightZ * 0.9 - fwdZ * 0.38,
          this.truck.isBoosting ? 1.0 : Math.max(0.25, throttleLoad),
        );
      }
    }
    const isHood = this.phase !== 'title' && this.save.settings.cameraMode === 'hood';
    this.truckRig.cabInteriorGroup.visible = isHood;
    for (let i = 0; i < this.truckRig.cabExteriorHidden.length; i++) {
      this.truckRig.cabExteriorHidden[i].visible = !isHood;
    }
    this.truckRig.steeringWheel.rotation.z = this.truck.steerAngle * 2.1;

    const stormWiping = this.weather.target === 'blizzard' || this.weather.target === 'overcast';
    const wiperActive = this.wipersOn || stormWiping;
    if (wiperActive) {
      const rate = this.weather.target === 'blizzard' ? 7.2 : 4.2;
      this.wiperPhase += dt * rate;
      const sweep = Math.sin(this.wiperPhase) * 0.72;
      for (let i = 0; i < this.truckRig.wiperPivots.length; i++) {
        this.truckRig.wiperPivots[i].rotation.z = sweep;
      }
      for (let i = 0; i < this.truckRig.cabWiperPivots.length; i++) {
        this.truckRig.cabWiperPivots[i].rotation.z = sweep;
      }
    } else {
      for (let i = 0; i < this.truckRig.wiperPivots.length; i++) {
        this.truckRig.wiperPivots[i].rotation.z += (-0.95 - this.truckRig.wiperPivots[i].rotation.z) * damp;
      }
      for (let i = 0; i < this.truckRig.cabWiperPivots.length; i++) {
        this.truckRig.cabWiperPivots[i].rotation.z += (-0.95 - this.truckRig.cabWiperPivots[i].rotation.z) * damp;
      }
    }

    const loadRatio = Math.min(1,this.truck.snowLoad / this.capacity);
    if (loadRatio > 0.02) {
      this.truckRig.hopperSnowPile.visible = true;
      this.truckRig.hopperSnowPile.scale.set(0.5 + loadRatio * 0.55, 0.25 + loadRatio * 1.15, 0.55 + loadRatio * 0.55);
      this.truckRig.hopperSnowPile.position.y = 0.92 + loadRatio * 0.52;
    } else {
      this.truckRig.hopperSnowPile.visible = false;
    }

    // Dynamic rolling fluffy snow wave curling inside the plow scoop while cutting snow
    const bladeWorking = this.truck.bladeHeight !== 'up' && this.truck.speed > 0.35 && this.snowDepthUnderBlade > 0.04;
    const targetWave = bladeWorking
      ? Math.min(1.0, this.snowDepthUnderBlade * 1.15 * Math.min(1, this.truck.speed / 3.5))
      : 0;
    const curWave = this.truckRig.bladeSnowWave.visible ? this.truckRig.bladeSnowWave.scale.y : 0;
    const nextWave = curWave + (targetWave - curWave) * damp;
    if (nextWave > 0.04) {
      this.truckRig.bladeSnowWave.visible = true;
      const pulse = 1.0 + Math.sin(this.elapsed * 14.0) * 0.05;
      this.truckRig.bladeSnowWave.scale.set(0.45 + nextWave * 0.62, nextWave * pulse, 0.4 + nextWave * 0.68);
      this.truckRig.bladeSnowWave.position.y = -0.36 + nextWave * 0.14;
    } else {
      this.truckRig.bladeSnowWave.visible = false;
    }

    // Dynamic soft snow accumulation on truck roof, hood & bumper during snowfall/storms
    const fallBoost =
      this.weather.target === 'blizzard'
        ? 0.036
        : this.weather.target === 'overcast'
          ? 0.02
          : this.weather.target === 'light_snow'
            ? 0.01
            : -0.008;
    const speedShed = this.truck.speed > 10 ? (this.truck.speed - 10) * 0.004 : 0;
    this.truckSnowAccum = Math.max(0, Math.min(1, this.truckSnowAccum + (fallBoost - speedShed) * dt));
    const capVisible = this.truckSnowAccum > 0.06;
    for (let i = 0; i < this.truckRig.truckSnowCaps.length; i++) {
      const cap = this.truckRig.truckSnowCaps[i];
      cap.visible = capVisible && !(i === 0 && isHood);
      if (cap.visible) {
        const s = 0.55 + this.truckSnowAccum * 0.48;
        cap.scale.set(s, 0.35 + this.truckSnowAccum * 0.72, s);
      }
    }

    this.wheelSpin += this.truck.signedSpeed * dt * 2.1;
    for (let i = 0; i < this.truckRig.wheelMeshes.length; i++) {
      this.truckRig.wheelMeshes[i].rotation.x = this.wheelSpin;
    }
    for (let i = 0; i < this.truckRig.frontWheelPivots.length; i++) {
      this.truckRig.frontWheelPivots[i].rotation.y = this.truck.steerAngle;
    }
    if (this.truckRig.saltHopper.visible && this.truck.saltActive) {
      this.truckRig.saltSpinner.rotation.y += dt * 12;
    }
  }

  private addQuestProgress(id: string, amount: number): void {
    const q = this.save.quests.find((item) => item.id === id);
    if (!q || q.claimed || q.progress >= q.target) return;
    const prev = q.progress;
    q.progress = Math.min(q.target, q.progress + amount);
    if (prev < q.target && q.progress >= q.target) {
      this.pushToast('Quest ready · Pause → Driver log');
    }
  }

  private setQuestProgressMax(id: string, value: number): void {
    const q = this.save.quests.find((item) => item.id === id);
    if (!q || q.claimed || q.progress >= q.target) return;
    const prev = q.progress;
    q.progress = Math.min(q.target, Math.max(q.progress, value));
    if (prev < q.target && q.progress >= q.target) {
      this.pushToast('Quest ready · Pause → Driver log');
    }
  }

  private moveMenuFocus(dir: -1 | 1): void {
    const scope = (document.querySelector('[role="dialog"]') as HTMLElement | null) ?? document.body;
    const nodes = Array.from(scope.querySelectorAll<HTMLElement>('button:enabled, input:enabled, select:enabled'))
      .filter(node => node.getClientRects().length > 0);
    if (nodes.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    let idx = -1;
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i] === active) {
        idx = i;
        break;
      }
    }
    const next = idx < 0 ? 0 : (idx + dir + nodes.length) % nodes.length;
    nodes[next].focus();
  }

  private pollGamepad(): void {
    if (this.gamepadDenied || !navigator.getGamepads || !document.hasFocus()) return;
    let pads: (Gamepad | null)[];
    try {
      pads = navigator.getGamepads();
    } catch {
      this.gamepadDenied = true;
      this.handleGamepadDisconnected();
      return;
    }
    let gp: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i]?.connected) {
        gp = pads[i];
        break;
      }
    }
    if (!gp) {
      if (this.gamepadActive) this.handleGamepadDisconnected();
      return;
    }

    const rawAxisX = gp.axes[0] ?? 0;
    const rawAxisY = gp.axes[1] ?? 0;
    const deadzone = 0.18;
    const axisX = Math.abs(rawAxisX) > deadzone ? rawAxisX : 0;
    const rt = gp.buttons[7]?.value ?? 0;
    const lt = gp.buttons[6]?.value ?? 0;
    const btnA = Boolean(gp.buttons[0]?.pressed);
    const btnB = Boolean(gp.buttons[1]?.pressed);
    const btnX = Boolean(gp.buttons[2]?.pressed);
    const btnY = Boolean(gp.buttons[3]?.pressed);
    const btnLb = Boolean(gp.buttons[4]?.pressed);
    const btnRb = Boolean(gp.buttons[5]?.pressed);
    const btnBack = Boolean(gp.buttons[8]?.pressed);
    const btnStart = Boolean(gp.buttons[9]?.pressed);
    const dpadUp = Boolean(gp.buttons[12]?.pressed);
    const dpadDown = Boolean(gp.buttons[13]?.pressed);
    const dpadLeft = Boolean(gp.buttons[14]?.pressed);
    const dpadRight = Boolean(gp.buttons[15]?.pressed);

    const anyPad =
      axisX !== 0 || Math.abs(rawAxisY) > deadzone || rt > deadzone || lt > deadzone ||
      btnA || btnB || btnX || btnY || btnLb || btnRb || btnBack || btnStart ||
      dpadUp || dpadDown || dpadLeft || dpadRight;
    if (anyPad && this.inputDevice !== 'gamepad') {
      this.inputDevice = 'gamepad';
      this.pushSnapshot();
    }

    const edge = (idx: number, pressed: boolean, fn: () => void) => {
      if (pressed && !this.gamepadBtnLatch.has(idx)) {
        this.gamepadBtnLatch.add(idx);
        fn();
      } else if (!pressed) {
        this.gamepadBtnLatch.delete(idx);
      }
    };

    // UI menu navigation via D-pad / analog stick when not actively driving
    if (this.phase !== 'playing') {
      this.gamepadActive = false;
      edge(12, dpadUp || rawAxisY < -0.55, () => this.moveMenuFocus(-1));
      edge(13, dpadDown || rawAxisY > 0.55, () => this.moveMenuFocus(1));
      edge(14, dpadLeft, () => this.moveMenuFocus(-1));
      edge(15, dpadRight, () => this.moveMenuFocus(1));
      edge(0, btnA, () => {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body) active.click();
        else if (this.phase === 'title') this.startShift(true);
      });
      edge(1, btnB, () => {
        if (this.isModalPhase(this.phase)) this.closeOverlayModal();
        else if (this.phase === 'paused') this.resume();
      });
      edge(8, btnBack, () => {
        if (this.phase === 'map') this.closeOverlayModal();
        else if (this.phase === 'paused') this.openMap();
      });
      edge(9, btnStart, () => {
        if (this.phase === 'title') this.startShift(true);
        else if (this.phase === 'paused') this.resume();
      });
      return;
    }

    if (anyPad) {
      this.gamepadActive = true;
      const inZone = !this.run && this.getActiveZonePrompt() !== 'none';
      this.input.forward = rt > deadzone || (btnA && !inZone);
      this.input.backward = lt > deadzone || btnB;
      this.input.left = axisX < 0;
      this.input.right = axisX > 0;
      this.input.drift = btnX;
      this.input.boost = btnY;
    } else if (this.gamepadActive) {
      this.gamepadActive = false;
      this.refreshInputState();
    }

    edge(0, btnA, () => {
      if (this.lesson === 'done') this.finishGuide();
      else if (this.lesson === 'workshop') this.openUpgrades();
      else if (this.bagFull && !this.run) this.sellTruckHopper();
      else if (this.getActiveZonePrompt() !== 'none') this.interactWithActiveZone();
    });
    edge(4, btnLb, () => this.honkHorn());
    edge(5, btnRb, () => this.cycleCamera());
    edge(8, btnBack, () => this.openMap());
    edge(9, btnStart, () => this.togglePause());
    edge(12, dpadUp, () => this.cycleBladeHeight());
    edge(13, dpadDown, () => this.cycleBlade());
    edge(14, dpadLeft, () => this.prevRadioStation());
    edge(15, dpadRight, () => this.nextRadioStation());
  }

  private pushSnapshot(): void {
    this.redraw = true;
    const rbCost = getRebirthCost(this.save.rebirths);
    const st = getRadioStation(this.save.radioStationIndex);
    const season = getWeeklySeasonInfo();
    const contract = getContractDef(this.save.activeContractId);
    this.onSnapshot({
      phase: this.phase,
      guideDone: !!this.save.guideDone,
      lesson: this.lesson,
      driveSeconds: this.driveSeconds,
      lastPayout: this.lastPayout,
      hauls: this.save.hauls ?? 0,
      haulBonus: this.haulBonus,
      payoutVisible: this.payoutTimer > 0,
      hopperQuote: this.run ? 0 : this.fullPayout,
      siloQuote: this.quoteSnow(this.save.siloStored),
      run: this.run && { ...this.run, readyAt:this.run.readyAt.slice() },
      rushBest: this.save.rushBest ?? 0,
      cash: Math.round(this.save.cash),
      lifetimeCash: Math.round(this.save.lifetimeCash),
      totalSnowCleared: Math.round(this.save.totalSnowCleared),
      rebirths: this.save.rebirths,
      rebirthMult: getRebirthMultiplier(this.save.rebirths),
      rebirthCost: rbCost,
      canRebirth: canPerformRebirth(this.save.cash, this.save.rebirths),
      shiftCash: Math.round(this.shiftCash),
      bestScore: Math.round(this.save.bestScore),
      stormLevel: this.save.stormLevel,
      level: this.save.level,
      xp: Math.round(this.save.xp),
      xpForNext: getXpForNextLevel(this.save.level),
      rankTitle: getRankTitle(this.save.level),
      districtName: getDistrictName(this.truck.x, this.truck.z),
      clearedPct: this.freeRoam && this.snowField ? Math.round(this.snowField.getClearRatio()*100) : this.jobPct,
      timeRemaining: Math.ceil(this.timeRemaining),
      shiftDuration: this.shiftDuration,
      speedKmh: Math.round(this.truck.speed * 3.6),
      isDrifting: this.truck.isDrifting,
      isBoosting: this.truck.isBoosting,
      boostPct: Math.round(this.truck.boostMeter),
      bladeMode: this.truck.bladeMode,
      bladeHeight: this.truck.bladeHeight,
      snowDepthPct: Math.round(this.snowDepthUnderBlade * 100),
      snowLoad: Math.floor(this.truck.snowLoad),
      hopperCapacity: this.capacity,
      autoCashRate: this.melterActive ? Math.round(this.stats.melterRatePerSec * this.stats.autoCashPerUnit) : 0,
      pendingSaleBonus: Math.round(this.pendingSaleBonus),
      siloStored: Math.round(this.save.siloStored),
      siloCapacity: this.stats.siloCapacity,
      marketPrice: this.market.pricePerUnit,
      marketLabel: this.market.demandLabel,
      marketTrend: this.market.trend,
      comboMultiplier: this.combo.multiplier,
      comboPool: Math.round(this.combo.bankedPool * this.combo.multiplier),
      comboTimerRatio: this.combo.maxTimer > 0 ? this.combo.timer / this.combo.maxTimer : 0,
      comboHeat: Math.min(1, this.combo.heat),
      zonePrompt: this.getActiveZonePrompt(),
      goldenRemaining: this.snowField ? this.snowField.getGoldenRemaining() : 0,
      upgrades: { ...this.save.upgrades },
      muted: this.save.muted,
      mood: this.save.settings.mood,
      weatherKind: this.weather.current as WeatherKind,
      weatherLabel: WEATHER_PROFILES[this.weather.target].label,
      weatherGripPct: Math.round(this.weather.gripMult * 100),
      weatherVisibilityPct: Math.round(this.weather.visibilityPct),
      weatherCashMult: Math.round(this.weather.cashBonusMult * 100) / 100,
      cameraMode: this.save.settings.cameraMode,
      graphicsPreset: this.save.settings.graphicsPreset,
      resolvedTier: this.resolvedTier,
      settings: { ...this.save.settings },
      username: this.save.username,
      summary: this.summary,
      toastText: this.toastText,
      toastKey: this.toastKey,
      previousPhaseBeforeModal: this.previousPhaseBeforeModal,
      webglError: this.webglError,
      loadingProgress: this.loadingProgress,
      loadingLabel: this.loadingLabel,
      freeRoam: this.freeRoam,
      playerX: this.truck.x,
      playerZ: this.truck.z,
      playerHeading: this.truck.heading,
      goldenCoords: this.snowField ? this.snowField.getActiveGoldenCoords() : [],
      radioPlaying: this.save.radioPlaying,
      radioStationIndex: this.save.radioStationIndex,
      radioFreq: st.freq,
      radioStationName: st.name,
      radioStationMood: st.mood,
      radioAccent: st.accent,
      radioTrackTitle: getRadioTrackTitle(this.save.radioStationIndex, this.radioTrackIndex),
      radioVolume: this.save.radioVolume,
      radioPopupVisible: this.radioPopupTimer > 0,
      radioPopupKey: this.radioPopupKey,
      unlockedRigs: [...this.save.unlockedRigs],
      fittedKits: [...this.save.fittedKits],
      activeRig: this.save.activeRig,
      quests: this.save.quests.map((q) => ({ ...q })),
      badges: computeDriverBadges({
        lifetimeCash: this.save.lifetimeCash,
        rebirths: this.save.rebirths,
        level: this.save.level,
        totalSnowCleared: this.save.totalSnowCleared,
        bestScore: this.save.bestScore,
      }),
      offlineEarned: this.offlineEarned,
      offlineMinutes: this.offlineMinutes,
      wipersOn: this.wipersOn || this.weather.target === 'blizzard' || this.weather.target === 'overcast',
      seasonId: season.seasonId,
      seasonLabel: season.label,
      seasonTimeLeft: season.timeLeftLabel,
      activeContractId: this.save.activeContractId,
      activeContractName: contract.name,
      contractTargetPct: contract.clearTargetPct,
      contractCashMult: contract.cashMult,
      completedContracts: [...this.save.completedContracts],
      melterUnlocked: (this.save.upgrades.melter ?? 0) > 0,
      floatingPopups: this.projectFloatingPopups(),
      activeOrderName: this.activeOrder.stop.name,
      activeOrderDistrict: this.activeOrder.stop.district,
      activeOrderX: this.activeOrder.stop.x,
      activeOrderZ: this.activeOrder.stop.z,
      activeOrderTip: this.activeOrder.tipReward,
      activeOrderDistM: formatDistanceMeters(this.truck.x, this.truck.z, this.activeOrder.stop.x, this.activeOrder.stop.z),
      ordersCompleted: this.activeOrder.completedCount,
      waypoint: this.waypoint ? { ...this.waypoint } : null,
      stormSeconds: Math.ceil(this.stormEvent.activeTimer),
      stormEventActive: this.stormEvent.active,
      stormEventName: this.stormEvent.zone?.name ?? '',
      stormEventPct: this.stormEvent.progressPct,
      stormEventReward: this.stormEvent.rewardCash,
      stormEventDistM:
        this.stormEvent.active && this.stormEvent.zone
          ? formatDistanceMeters(this.truck.x, this.truck.z, this.stormEvent.zone.x, this.stormEvent.zone.z)
          : 0,
      stormEventX: this.stormEvent.zone?.x ?? 0,
      stormEventZ: this.stormEvent.zone?.z ?? 0,
      stormEventRadius: this.stormEvent.zone?.radius ?? 0,
      inputDevice: this.inputDevice,
      audioCaption: this.audioCaption,
    });
  }

  private projectFloatingPopups(): FloatingCashPopup[] {
    if (!this.camera || this.floatingPopupPool.length === 0) return [];
    const out: FloatingCashPopup[] = [];
    for (let i = 0; i < this.floatingPopupPool.length; i++) {
      const fp = this.floatingPopupPool[i];
      this._projVec.set(fp.wx, fp.wy, fp.wz).project(this.camera);
      if (this._projVec.z > 1) continue;
      out.push({
        id: fp.id,
        text: fp.text,
        xPct: (this._projVec.x * 0.5 + 0.5) * 100,
        yPct: (-this._projVec.y * 0.5 + 0.5) * 100,
        color: fp.color,
      });
    }
    return out;
  }

  public dispose(): void {
    this.disposed = true;
    platform.subscribe();
    platform.playing(false);
    this.save.lastSeenAt = Date.now();
    persistSaveData(this.save);
    if (this.isSoftwareGl) clearTimeout(this.frameId);
    else cancelAnimationFrame(this.frameId);
    this._resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('focus', this.handleFocus);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('touchstart', this.handleTouchDetected);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);

    this.audio.dispose();
    this.ensureComposer(false);
    this.sunLight?.shadow.dispose();
    this.environment?.dispose();
    // Model builders share resources and create nested meshes outside the world registries.
    const resources = new Set<{ dispose(): void }>();
    for (const texture of Object.values(this.textures ?? {})) {
      if (texture instanceof THREE.Texture) resources.add(texture);
    }
    for (const scene of [this.scene, this.showroom?.scene]) scene?.traverse(obj => {
      if (obj instanceof THREE.InstancedMesh) resources.add(obj);
      if (!(obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points || obj instanceof THREE.Sprite)) return;
      if (!(obj instanceof THREE.Sprite)) resources.add(obj.geometry);
      for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) resources.add(value);
        }
      }
    });
    for (const resource of resources) resource.dispose();
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
