import * as THREE from 'three';
import {
  SNOW_CELL_SIZE,
  SNOW_GRID_SIZE,
  WORLD_PLAYABLE_RADIUS,
} from './types';
import {
  GOLDEN_DRIFT_SPOTS,
  REBIRTH_ZONE,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  UPGRADE_ZONE,
  isRoadAt,
} from './townLayout';
import { applyFluffySnowShader, FluffySnowUniforms } from './snowShader';

const MAP_RES = 192; // 1.0m visual height/normal/albedo texels across 192m valley
const MESH_SEG = 136; // Smooth single-draw-call 3D deformable snow mesh
const DISPLACE_SCALE = 0.34;
const SNOW_BASE_Y = -0.02; // Cleared & off-road cells tuck cleanly under y=0.04 wet asphalt!
const TRACK_CAP = 620;
const BANK_CAP = 180;

interface PushMound {
  active: boolean;
  x: number;
  z: number;
  heading: number;
  size: number; // 0.35..1.8
  height: number; // 0.25..1.55
}

const HEATED_PADS = [SELL_ZONE, SILO_ZONE, UPGRADE_ZONE, SHOP_ZONE, REBIRTH_ZONE];

export interface GoldenDrift {
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

export interface ClearResult {
  cellsCleared: number;
  snowVolume: number;
  goldenHit: GoldenDrift | null;
}

export class SnowField {
  public readonly overlayMesh: THREE.Mesh;
  public readonly moundMesh: THREE.InstancedMesh;
  public readonly trackMesh: THREE.InstancedMesh;
  public readonly bankMesh: THREE.InstancedMesh;
  public readonly goldenGroup: THREE.Group;
  public readonly snowUniforms: FluffySnowUniforms | null = null;
  public readonly bankSnowUniforms: FluffySnowUniforms | null = null;

  private readonly heightField: Float32Array; // 0..1 visual surface height at MAP_RES
  private readonly bermField: Float32Array; // 0..1 pushed plow ridge height at MAP_RES
  private readonly roadMask: Uint8Array; // 1 if inside drivable road at MAP_RES
  private readonly padMask: Float32Array; // 0..1 heated-pad taper (0 = clean bay, 1 = full snow)

  private readonly heightData: Uint8Array;
  private readonly albedoData: Uint8Array;
  private readonly normalData: Uint8Array;
  private readonly heightTex: THREE.DataTexture;
  private readonly albedoTex: THREE.DataTexture;
  private readonly normalTex: THREE.DataTexture;

  private readonly isRoad: Uint8Array;
  private readonly depth: Float32Array;
  private readonly totalRoadCells: number;
  private clearedRoadCells = 0;

  private dirtyMinX = MAP_RES;
  private dirtyMaxX = -1;
  private dirtyMinZ = MAP_RES;
  private dirtyMaxZ = -1;
  private mapsDirty = false;

  private trackCursor = 0;
  private bankCursor = 0;
  private readonly mounds: PushMound[] = [];
  private moundsDirty = false;
  private readonly goldenDrifts: GoldenDrift[] = [];
  private readonly smoothBuffer = new Float32Array(MAP_RES * MAP_RES);
  private readonly _dummy = new THREE.Object3D();

  constructor(maxAniso: number, detailAlbedo?: THREE.Texture, detailBump?: THREE.Texture) {
    const count = SNOW_GRID_SIZE * SNOW_GRID_SIZE;
    this.isRoad = new Uint8Array(count);
    this.depth = new Float32Array(count);

    let roadCount = 0;
    for (let gz = 0; gz < SNOW_GRID_SIZE; gz++) {
      for (let gx = 0; gx < SNOW_GRID_SIZE; gx++) {
        const idx = gz * SNOW_GRID_SIZE + gx;
        if (isRoadAt(this.gridToWorld(gx), this.gridToWorld(gz))) {
          this.isRoad[idx] = 1;
          roadCount++;
        }
      }
    }
    this.totalRoadCells = Math.max(1, roadCount);

    // High-resolution 192x192 visual height, berm, albedo, and normal fields
    const pxCount = MAP_RES * MAP_RES;
    this.heightField = new Float32Array(pxCount);
    this.bermField = new Float32Array(pxCount);
    this.roadMask = new Uint8Array(pxCount);
    this.padMask = new Float32Array(pxCount).fill(1.0);

    const span = WORLD_PLAYABLE_RADIUS * 2;
    for (let mz = 0; mz < MAP_RES; mz++) {
      const wz = -WORLD_PLAYABLE_RADIUS + ((mz + 0.5) / MAP_RES) * span;
      for (let mx = 0; mx < MAP_RES; mx++) {
        const wx = -WORLD_PLAYABLE_RADIUS + ((mx + 0.5) / MAP_RES) * span;
        const mi = mz * MAP_RES + mx;
        if (isRoadAt(wx, wz)) {
          this.roadMask[mi] = 1;
        }
        // Keep heated service bays neatly shoveled so station pads never clip into snow
        let padFactor = 1.0;
        for (let p = 0; p < HEATED_PADS.length; p++) {
          const pad = HEATED_PADS[p];
          const d = Math.hypot(wx - pad.x, wz - pad.z);
          if (d < pad.radius + 1.4) {
            const inner = Math.max(0.5, pad.radius - 1.2);
            const t = Math.max(0, Math.min(1, (d - inner) / 2.6));
            padFactor = Math.min(padFactor, t * t * (3 - 2 * t));
          }
        }
        this.padMask[mi] = padFactor;
      }
    }

    this.heightData = new Uint8Array(pxCount * 4);
    this.albedoData = new Uint8Array(pxCount * 4);
    this.normalData = new Uint8Array(pxCount * 4);

    const makeMapTex = (data: Uint8Array, isSRGB: boolean): THREE.DataTexture => {
      const tex = new THREE.DataTexture(data, MAP_RES, MAP_RES, THREE.RGBAFormat);
      tex.flipY = true;
      tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(4, maxAniso);
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    };

    this.heightTex = makeMapTex(this.heightData, false);
    this.albedoTex = makeMapTex(this.albedoData, true);
    this.normalTex = makeMapTex(this.normalData, false);

    // Single-draw-call TRUE 3D deformable snow mesh with real carved trenches & sunlit berms!
    const planeGeo = new THREE.PlaneGeometry(span, span, MESH_SEG, MESH_SEG);
    planeGeo.rotateX(-Math.PI / 2);

    const planeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.albedoTex,
      normalMap: this.normalTex,
      normalScale: new THREE.Vector2(3.1, 3.1),
      displacementMap: this.heightTex,
      displacementScale: DISPLACE_SCALE,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.52,
    });
    if (detailAlbedo && detailBump) {
      this.snowUniforms = applyFluffySnowShader(
        planeMat,
        detailAlbedo,
        detailBump,
        undefined,
        'fluffy-road-snow-v1',
      );
    }
    this.overlayMesh = new THREE.Mesh(planeGeo, planeMat);
    this.overlayMesh.position.y = SNOW_BASE_Y;
    this.overlayMesh.receiveShadow = true;
    this.overlayMesh.castShadow = false;

    // Hidden legacy mound placeholder kept for engine scene compatibility
    const moundGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const moundMat = new THREE.MeshStandardMaterial({ color: 0xeaf2fb, roughness: 0.85 });
    this.moundMesh = new THREE.InstancedMesh(moundGeo, moundMat, 1);
    this.moundMesh.visible = false;

    // Pooled realistic curved tire track treads stamped onto cleared wet roads
    const trackGeo = new THREE.PlaneGeometry(0.42, 0.88);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x161f2b,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.trackMesh = new THREE.InstancedMesh(trackGeo, trackMat, TRACK_CAP);
    this.trackMesh.frustumCulled = false;

    // Soft pillowy 3D snowbank drifts pushed continuously along plowed edges
    const bankGeo = new THREE.SphereGeometry(0.64, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
    bankGeo.scale(1.02, 0.52, 1.38);
    const bankMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      map: detailAlbedo ?? null,
      bumpMap: detailBump ?? null,
      bumpScale: 0.22,
      roughness: 0.8,
      metalness: 0.01,
    });
    if (detailAlbedo && detailBump) {
      this.bankSnowUniforms = applyFluffySnowShader(
        bankMat,
        detailAlbedo,
        detailBump,
        undefined,
        'fluffy-bank-snow-v2',
      );
      if (this.snowUniforms) {
        this.bankSnowUniforms.uSunDir = this.snowUniforms.uSunDir;
        this.bankSnowUniforms.uBeamOrigin = this.snowUniforms.uBeamOrigin;
        this.bankSnowUniforms.uBeamDir = this.snowUniforms.uBeamDir;
        this.bankSnowUniforms.uBeamIntensity = this.snowUniforms.uBeamIntensity;
        this.bankSnowUniforms.uBeamColor = this.snowUniforms.uBeamColor;
      }
    }
    this.bankMesh = new THREE.InstancedMesh(bankGeo, bankMat, BANK_CAP);
    this.bankMesh.receiveShadow = true;
    this.bankMesh.castShadow = true;
    this.bankMesh.frustumCulled = false;

    // Bold sunlit Golden Bonus Drifts across all valley districts
    this.goldenGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffbf0f,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.72,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    for (let i = 0; i < GOLDEN_DRIFT_SPOTS.length; i++) {
      const spot = GOLDEN_DRIFT_SPOTS[i];
      const g = new THREE.Group();
      g.position.set(spot.x, 0.22, spot.z);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), goldMat);
      gem.position.y = 0.98;
      gem.scale.set(1.0, 1.28, 1.0);
      g.add(gem);

      const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.34, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);

      this.goldenGroup.add(g);
      this.goldenDrifts.push({ x: spot.x, z: spot.z, collected: false, mesh: g });
    }

    for (let i = 0; i < BANK_CAP; i++) {
      this.mounds.push({ active: false, x: 0, z: 0, heading: 0, size: 0.4, height: 0.3 });
    }

    this.reset(1);
  }

  // Snapshot only when opening the map. Coalesce contiguous cleared cells
  // into single horizontal segments instead of rendering a node per cell.
  public clearedRoads() {
    const rows: Array<{x:number; z:number; width:number}> = [];
    for (let z = 0; z < SNOW_GRID_SIZE; z++) {
      let first = -1;
      for (let x = 0; x <= SNOW_GRID_SIZE; x++) {
        const i = z * SNOW_GRID_SIZE + x;
        if (x < SNOW_GRID_SIZE && this.isRoad[i] && this.depth[i] <= .24) {
          if (first < 0) first = x;
        } else if (first >= 0) {
          rows.push({ x: this.gridToWorld(first) - SNOW_CELL_SIZE / 2, z: this.gridToWorld(z), width: (x-first) * SNOW_CELL_SIZE });
          first = -1;
        }
      }
    }
    return rows;
  }

  public gridToWorld(g: number): number {
    return -WORLD_PLAYABLE_RADIUS + (g + 0.5) * SNOW_CELL_SIZE;
  }

  public worldToGrid(w: number): number {
    return Math.floor((w + WORLD_PLAYABLE_RADIUS) / SNOW_CELL_SIZE);
  }

  private worldToMap(w: number): number {
    return Math.floor(((w + WORLD_PLAYABLE_RADIUS) / (WORLD_PLAYABLE_RADIUS * 2)) * MAP_RES);
  }

  public getClearRatio(): number {
    return Math.min(1, this.clearedRoadCells / this.totalRoadCells);
  }

  public getGoldenRemaining(): number {
    let rem = 0;
    for (let i = 0; i < this.goldenDrifts.length; i++) {
      if (!this.goldenDrifts[i].collected) rem++;
    }
    return rem;
  }

  public getActiveGoldenCoords(): Array<{ x: number; z: number }> {
    const out: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < this.goldenDrifts.length; i++) {
      const gd = this.goldenDrifts[i];
      if (!gd.collected) out.push({ x: gd.x, z: gd.z });
    }
    return out;
  }

  public reset(stormLevel: number, snowDepthMult = 1.0, bonusDrifts = true): void {
    this.clearedRoadCells = 0;
    this.bermField.fill(0);

    const depthBase = Math.min(1.0, (0.94 + (stormLevel - 1) * 0.03) * snowDepthMult);
    for (let gz = 0; gz < SNOW_GRID_SIZE; gz++) {
      for (let gx = 0; gx < SNOW_GRID_SIZE; gx++) {
        const idx = gz * SNOW_GRID_SIZE + gx;
        if (!this.isRoad[idx]) {
          this.depth[idx] = 0;
          continue;
        }
        const wave = 0.08 * Math.sin(gx * 0.42 + stormLevel) * Math.cos(gz * 0.36);
        this.depth[idx] = Math.max(0.82, Math.min(1.0, depthBase + wave));
      }
    }

    // Build smooth 192x192 visual heightfield from logic grid + subtle natural wind ripples
    for (let mz = 0; mz < MAP_RES; mz++) {
      const gz = Math.min(SNOW_GRID_SIZE - 1, Math.floor((mz * SNOW_GRID_SIZE) / MAP_RES));
      for (let mx = 0; mx < MAP_RES; mx++) {
        const gx = Math.min(SNOW_GRID_SIZE - 1, Math.floor((mx * SNOW_GRID_SIZE) / MAP_RES));
        const mi = mz * MAP_RES + mx;
        if (!this.roadMask[mi]) {
          this.heightField[mi] = 0;
          continue;
        }
        const d = this.depth[gz * SNOW_GRID_SIZE + gx];
        const drift =
          0.06 * Math.sin(mx * 0.14 + mz * 0.09 + stormLevel) +
          0.035 * Math.cos(mx * 0.28 - mz * 0.22);
        const rawH = Math.max(0.14, d * 0.56 + drift) * this.padMask[mi];
        this.heightField[mi] = Math.min(1.0, rawH);
      }
    }

    // Softly blur edges across 1 quick pass so road snow curls cleanly down into stone curbs
    this.smoothHeightRect(0, MAP_RES - 1, 0, MAP_RES - 1);
    this.markDirty(0, MAP_RES - 1, 0, MAP_RES - 1);
    this.flushTexture();

    const activeCount = Math.min(this.goldenDrifts.length, 6 + stormLevel);
    for (let i = 0; i < this.goldenDrifts.length; i++) {
      const gd = this.goldenDrifts[i];
      const active = bonusDrifts && i < activeCount;
      gd.collected = !active;
      gd.mesh.visible = active;
    }

    this.trackCursor = 0;
    this.bankCursor = 0;
    for (let i = 0; i < BANK_CAP; i++) {
      this.mounds[i].active = false;
    }
    this.moundsDirty = false;
    this._dummy.position.set(0, -15, 0);
    this._dummy.scale.set(0.001, 0.001, 0.001);
    this._dummy.rotation.set(0, 0, 0);
    this._dummy.updateMatrix();
    for (let i = 0; i < TRACK_CAP; i++) this.trackMesh.setMatrixAt(i, this._dummy.matrix);
    for (let i = 0; i < BANK_CAP; i++) this.bankMesh.setMatrixAt(i, this._dummy.matrix);
    this.trackMesh.instanceMatrix.needsUpdate = true;
    this.bankMesh.instanceMatrix.needsUpdate = true;
  }

  public meltRandomRoadCells(amount: number): number {
    let melted = 0;
    for (let tries = 0; tries < 28 && melted < amount; tries++) {
      const gx = Math.floor(Math.random() * SNOW_GRID_SIZE);
      const gz = Math.floor(Math.random() * SNOW_GRID_SIZE);
      const idx = gz * SNOW_GRID_SIZE + gx;
      if (!this.isRoad[idx] || this.depth[idx] <= 0.14) continue;
      this.depth[idx] = 0;
      this.clearedRoadCells++;
      this.stampGridDepthToHeight(gx, gz, 0);
      melted++;
    }
    return melted;
  }

  public stampTireTrack(x: number, z: number, heading: number, isDrifting: boolean): void {
    const idx = this.trackCursor;
    this.trackCursor = (this.trackCursor + 1) % TRACK_CAP;
    const wx = this.worldToMap(x);
    const wz = this.worldToMap(z);
    let surfaceY = 0.052;
    if (wx >= 0 && wx < MAP_RES && wz >= 0 && wz < MAP_RES) {
      const h = this.heightField[wz * MAP_RES + wx];
      // Press a subtle rut straight into fresh snow!
      if (h > 0.14) {
        this.heightField[wz * MAP_RES + wx] = Math.max(0.08, h - (isDrifting ? 0.045 : 0.022));
        this.markDirty(wx - 1, wx + 1, wz - 1, wz + 1);
      }
      surfaceY = Math.max(0.052, SNOW_BASE_Y + h * DISPLACE_SCALE + 0.015);
    }
    this._dummy.position.set(x, surfaceY, z);
    this._dummy.rotation.set(0, heading, 0);
    this._dummy.scale.set(isDrifting ? 1.48 : 1.0, 1.0, isDrifting ? 1.32 : 1.0);
    this._dummy.updateMatrix();
    this.trackMesh.setMatrixAt(idx, this._dummy.matrix);
    this.trackMesh.instanceMatrix.needsUpdate = true;
  }

  public pushSnowBank(x: number, z: number, heading: number, intensity = 1.0): void {
    // Merge into a nearby existing pile so snowbanks genuinely stack wider & taller!
    for (let i = 0; i < BANK_CAP; i++) {
      const m = this.mounds[i];
      if (!m.active) continue;
      if (Math.hypot(m.x - x, m.z - z) < 1.35) {
        m.size = Math.min(1.85, m.size + 0.09 + intensity * 0.05);
        m.height = Math.min(1.48, m.height + 0.07 + intensity * 0.04);
        m.x += (x - m.x) * 0.2;
        m.z += (z - m.z) * 0.2;
        this.moundsDirty = true;
        return;
      }
    }
    const idx = this.bankCursor;
    this.bankCursor = (this.bankCursor + 1) % BANK_CAP;
    const m = this.mounds[idx];
    m.active = true;
    m.x = x;
    m.z = z;
    m.heading = heading;
    m.size = Math.min(1.35, 0.68 + intensity * 0.36);
    m.height = Math.min(1.1, 0.44 + intensity * 0.28);
    this.moundsDirty = true;
  }

  /**
   * Physically shoves existing roadside/roadway snow mounds forward and sideways
   * along the plow blade angle, returning a subtle drag factor (0..0.42).
   */
  public shoveMounds(
    bladeX: number,
    bladeZ: number,
    fwdX: number,
    fwdZ: number,
    rightX: number,
    rightZ: number,
    halfWidth: number,
    bladeMode: 'left' | 'center' | 'right',
    speed: number,
    dt: number,
  ): number {
    if (speed < 0.35) return 0;
    const pushDist = Math.min(1.2, speed * dt * 1.15);
    const hitRadius = halfWidth + 0.85;
    let dragSum = 0;

    for (let i = 0; i < BANK_CAP; i++) {
      const m = this.mounds[i];
      if (!m.active) continue;
      const dx = m.x - bladeX;
      const dz = m.z - bladeZ;
      const dist = Math.hypot(dx, dz);
      if (dist > hitRadius + m.size * 0.5) continue;

      // Determine lateral slide direction from blade angle (or push outward from blade center)
      const sideDot = dx * rightX + dz * rightZ;
      const slideSign =
        bladeMode === 'left' ? -1 : bladeMode === 'right' ? 1 : sideDot >= 0 ? 1 : -1;

      m.x += fwdX * pushDist * 0.72 + rightX * slideSign * pushDist * 0.78;
      m.z += fwdZ * pushDist * 0.72 + rightZ * slideSign * pushDist * 0.78;
      // Keep shoved mounds inside playable valley bounds
      const maxR = WORLD_PLAYABLE_RADIUS - 3;
      if (m.x > maxR) m.x = maxR;
      if (m.x < -maxR) m.x = -maxR;
      if (m.z > maxR) m.z = maxR;
      if (m.z < -maxR) m.z = -maxR;

      m.size = Math.min(1.9, m.size + 0.008);
      m.height = Math.min(1.55, m.height + 0.006);
      dragSum += 0.08 + m.height * 0.09;
      this.moundsDirty = true;
    }
    return Math.min(0.42, dragSum);
  }

  public syncMounds(): void {
    if (!this.moundsDirty) return;
    this.moundsDirty = false;
    for (let i = 0; i < BANK_CAP; i++) {
      const m = this.mounds[i];
      if (!m.active) {
        this._dummy.position.set(0, -15, 0);
        this._dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        this._dummy.position.set(m.x, 0.04, m.z);
        this._dummy.rotation.set(0, m.heading, 0);
        this._dummy.scale.set(m.size, m.height, m.size * 1.15);
      }
      this._dummy.updateMatrix();
      this.bankMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.bankMesh.instanceMatrix.needsUpdate = true;
  }

  /** Dumps fresh deep fluffy powder across a Dynamic Storm Surge zone. */
  public buryStormZone(cx: number, cz: number, radius: number): void {
    const minGx = Math.max(0, this.worldToGrid(cx - radius));
    const maxGx = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(cx + radius));
    const minGz = Math.max(0, this.worldToGrid(cz - radius));
    const maxGz = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(cz + radius));
    const rSq = radius * radius;
    for (let gz = minGz; gz <= maxGz; gz++) {
      const wz = this.gridToWorld(gz);
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * SNOW_GRID_SIZE + gx;
        if (!this.isRoad[idx]) continue;
        const wx = this.gridToWorld(gx);
        if ((wx - cx) * (wx - cx) + (wz - cz) * (wz - cz) > rSq) continue;
        const prev = this.depth[idx];
        this.depth[idx] = 1.0;
        if (prev <= 0.16) {
          this.clearedRoadCells = Math.max(0, this.clearedRoadCells - 1);
        }
        this.stampGridDepthToHeight(gx, gz, 1.0);
      }
    }
  }

  /** Computes 0..100 cleared percentage of road cells inside a circular zone. */
  public getZoneClearPct(cx: number, cz: number, radius: number): number {
    const minGx = Math.max(0, this.worldToGrid(cx - radius));
    const maxGx = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(cx + radius));
    const minGz = Math.max(0, this.worldToGrid(cz - radius));
    const maxGz = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(cz + radius));
    const rSq = radius * radius;
    let total = 0;
    let cleared = 0;
    for (let gz = minGz; gz <= maxGz; gz++) {
      const wz = this.gridToWorld(gz);
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * SNOW_GRID_SIZE + gx;
        if (!this.isRoad[idx]) continue;
        const wx = this.gridToWorld(gx);
        if ((wx - cx) * (wx - cx) + (wz - cz) * (wz - cz) > rSq) continue;
        total++;
        if (this.depth[idx] <= 0.24) cleared++;
      }
    }
    if (total === 0) return 0;
    return Math.round((cleared / total) * 100);
  }

  public redustRandomRoadCell(depthAdd = 0.55): boolean {
    if (this.totalRoadCells <= 0) return false;
    for (let tries = 0; tries < 42; tries++) {
      const gx = Math.floor(Math.random() * SNOW_GRID_SIZE);
      const gz = Math.floor(Math.random() * SNOW_GRID_SIZE);
      const idx = gz * SNOW_GRID_SIZE + gx;
      if (!this.isRoad[idx]) continue;
      const prev = this.depth[idx];
      if (prev >= 0.94) continue;
      const next = Math.min(1.0, prev + depthAdd);
      this.depth[idx] = next;
      if (prev <= 0.16 && next > 0.16) {
        this.clearedRoadCells = Math.max(0, this.clearedRoadCells - 1);
      }
      this.stampGridDepthToHeight(gx, gz, next);
      return true;
    }
    return false;
  }

  public respawnOneGoldenDrift(): boolean {
    const collected = this.goldenDrifts.filter((g) => g.collected);
    if (collected.length === 0) return false;
    const pick = collected[Math.floor(Math.random() * collected.length)];
    pick.collected = false;
    pick.mesh.visible = true;
    return true;
  }

  public clearUnderBlade(
    bladeX: number,
    bladeZ: number,
    heading: number,
    halfWidth: number,
    saltX: number,
    saltZ: number,
    saltRadius: number,
    outResult: ClearResult,
    magnetRadius = 1.1,
    strength = 0.04,
    minDepthFloor = 0,
  ): void {
    outResult.cellsCleared = 0;
    outResult.snowVolume = 0;
    outResult.goldenHit = null;

    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);

    if (strength > 0) {
      const samples = Math.max(6, Math.ceil(halfWidth * 3.4));
      for (let s = 0; s < samples; s++) {
        const t = samples === 1 ? 0 : (s / (samples - 1)) * 2 - 1;
        const sx = bladeX + rightX * (t * halfWidth);
        const sz = bladeZ + rightZ * (t * halfWidth);
        const res = this.clearAtCircle(sx, sz, SNOW_CELL_SIZE * 0.72, strength, minDepthFloor);
        outResult.cellsCleared += res.cleared;
        outResult.snowVolume += res.volume;
      }

      // Carve crisp 3D trench & push snowberm ridges up cleanly on BOTH outer shoulders of the blade!
      const trenchBite = minDepthFloor > 0 ? strength * 3.8 : strength * 6.5;
      this.carveHeightTrench(bladeX, bladeZ, rightX, rightZ, halfWidth, trenchBite, minDepthFloor * 0.52);
    }

    if (saltRadius > 0) {
      const sRes = this.clearAtCircle(saltX, saltZ, saltRadius, Math.max(0.025, strength * 0.45), 0);
      outResult.cellsCleared += sRes.cleared;
      outResult.snowVolume += sRes.volume * 0.35;
      this.carveHeightCircle(saltX, saltZ, saltRadius, Math.max(0.025, strength * 0.65), 0);
    }

    for (let i = 0; i < this.goldenDrifts.length; i++) {
      const gd = this.goldenDrifts[i];
      if (gd.collected) continue;
      if (Math.hypot(bladeX - gd.x, bladeZ - gd.z) < halfWidth + magnetRadius) {
        gd.collected = true;
        gd.mesh.visible = false;
        outResult.goldenHit = gd;
        break;
      }
    }
  }

  public sampleSnowDepthAt(x: number, z: number): number {
    const gx = this.worldToGrid(x);
    const gz = this.worldToGrid(z);
    if (gx < 0 || gx >= SNOW_GRID_SIZE || gz < 0 || gz >= SNOW_GRID_SIZE) return 0;
    return this.depth[gz * SNOW_GRID_SIZE + gx];
  }

  public animateGoldenDrifts(elapsed: number): void {
    for (let i = 0; i < this.goldenDrifts.length; i++) {
      const gd = this.goldenDrifts[i];
      if (!gd.mesh.visible) continue;
      const gem = gd.mesh.children[0];
      gem.rotation.y = elapsed * 2.2 + i * 0.9;
      gem.position.y = 0.98 + Math.sin(elapsed * 3.1 + i) * 0.16;
      const ring = gd.mesh.children[1];
      const pulse = 1 + Math.sin(elapsed * 3.5 + i) * 0.12;
      ring.scale.set(pulse, pulse, 1);
    }
  }

  public flushTexture(): void {
    if (!this.mapsDirty) return;

    const minX = Math.max(0, this.dirtyMinX - 1);
    const maxX = Math.min(MAP_RES - 1, this.dirtyMaxX + 1);
    const minZ = Math.max(0, this.dirtyMinZ - 1);
    const maxZ = Math.min(MAP_RES - 1, this.dirtyMaxZ + 1);

    for (let mz = minZ; mz <= maxZ; mz++) {
      const row = mz * MAP_RES;
      const upRow = Math.max(0, mz - 1) * MAP_RES;
      const dnRow = Math.min(MAP_RES - 1, mz + 1) * MAP_RES;
      for (let mx = minX; mx <= maxX; mx++) {
        const mi = row + mx;
        const p = mi * 4;
        const h = this.heightField[mi];
        const berm = this.bermField[mi];

        // 1. Displacement height map (0..255)
        const hByte = Math.max(0, Math.min(255, Math.round(h * 255)));
        this.heightData[p] = hByte;
        this.heightData[p + 1] = hByte;
        this.heightData[p + 2] = hByte;
        this.heightData[p + 3] = 255;

        // 2. Sculpted normal map directly from heightfield gradient (warm lit crests / cool shadow trenches!)
        const hL = this.heightField[row + Math.max(0, mx - 1)];
        const hR = this.heightField[row + Math.min(MAP_RES - 1, mx + 1)];
        const hU = this.heightField[upRow + mx];
        const hD = this.heightField[dnRow + mx];
        const strength = 8.6;
        let nx = (hL - hR) * strength;
        let ny = (hD - hU) * strength;
        let nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;
        this.normalData[p] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
        this.normalData[p + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
        this.normalData[p + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
        this.normalData[p + 3] = 255;

        // 3. Rich snow albedo grading: cool blue trench base, crisp sunlit white powder & warm berm crests
        const grain =
          Math.sin(mx * 0.85 + mz * 0.63) * 5.0 + Math.cos(mx * 0.41 - mz * 0.91) * 4.0;
        const t = Math.min(1, h / 0.56);
        const rv = Math.round(176 + t * 68 + berm * 14 + grain);
        const gv = Math.round(198 + t * 50 + berm * 9 + grain);
        const bv = Math.round(224 + t * 28 + berm * 2 + grain * 0.6);
        this.albedoData[p] = Math.max(0, Math.min(255, rv));
        this.albedoData[p + 1] = Math.max(0, Math.min(255, gv));
        this.albedoData[p + 2] = Math.max(0, Math.min(255, bv));
        this.albedoData[p + 3] = 255;
      }
    }

    this.heightTex.needsUpdate = true;
    this.normalTex.needsUpdate = true;
    this.albedoTex.needsUpdate = true;
    this.mapsDirty = false;
    this.dirtyMinX = MAP_RES;
    this.dirtyMaxX = -1;
    this.dirtyMinZ = MAP_RES;
    this.dirtyMaxZ = -1;
  }

  private markDirty(minX: number, maxX: number, minZ: number, maxZ: number): void {
    if (minX < this.dirtyMinX) this.dirtyMinX = minX;
    if (maxX > this.dirtyMaxX) this.dirtyMaxX = maxX;
    if (minZ < this.dirtyMinZ) this.dirtyMinZ = minZ;
    if (maxZ > this.dirtyMaxZ) this.dirtyMaxZ = maxZ;
    this.mapsDirty = true;
  }

  private smoothHeightRect(minX: number, maxX: number, minZ: number, maxZ: number): void {
    const tmp = this.smoothBuffer;
    tmp.set(this.heightField);
    for (let mz = Math.max(1, minZ); mz < Math.min(MAP_RES - 1, maxZ); mz++) {
      const row = mz * MAP_RES;
      for (let mx = Math.max(1, minX); mx < Math.min(MAP_RES - 1, maxX); mx++) {
        const mi = row + mx;
        if (!this.roadMask[mi]) continue;
        this.heightField[mi] =
          (tmp[mi] * 4 + tmp[mi - 1] + tmp[mi + 1] + tmp[mi - MAP_RES] + tmp[mi + MAP_RES]) / 8;
      }
    }
  }

  private stampGridDepthToHeight(gx: number, gz: number, depth: number): void {
    const bx = gx * 2;
    const bz = gz * 2;
    for (let dz = 0; dz < 2; dz++) {
      const mz = bz + dz;
      if (mz < 0 || mz >= MAP_RES) continue;
      for (let dx = 0; dx < 2; dx++) {
        const mx = bx + dx;
        if (mx < 0 || mx >= MAP_RES) continue;
        const mi = mz * MAP_RES + mx;
        if (!this.roadMask[mi]) continue;
        const drift = 0.04 * Math.sin(mx * 0.14 + mz * 0.09);
        this.heightField[mi] = depth <= 0.04 ? 0 : Math.min(1.0, Math.max(0.12, depth * 0.56 + drift) * this.padMask[mi]);
        if (depth > 0.25) this.bermField[mi] *= 0.85;
      }
    }
    this.markDirty(bx - 1, bx + 2, bz - 1, bz + 2);
  }

  private carveHeightTrench(
    bladeX: number,
    bladeZ: number,
    rightX: number,
    rightZ: number,
    halfWidth: number,
    strength: number,
    heightFloor: number,
  ): void {
    const samples = Math.max(8, Math.ceil(halfWidth * 4.5));
    let removedTotal = 0;
    for (let s = 0; s < samples; s++) {
      const t = (s / (samples - 1)) * 2 - 1;
      const sx = bladeX + rightX * (t * halfWidth * 0.96);
      const sz = bladeZ + rightZ * (t * halfWidth * 0.96);
      const mx = this.worldToMap(sx);
      const mz = this.worldToMap(sz);
      if (mx < 1 || mx >= MAP_RES - 1 || mz < 1 || mz >= MAP_RES - 1) continue;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = mx + dx;
          const pz = mz + dz;
          const mi = pz * MAP_RES + px;
          if (!this.roadMask[mi]) continue;
          const falloff = dx === 0 && dz === 0 ? 1.0 : 0.62;
          const prev = this.heightField[mi];
          if (prev <= heightFloor) continue;
          const next = Math.max(heightFloor, prev - strength * falloff);
          removedTotal += prev - next;
          this.heightField[mi] = next < 0.08 && heightFloor <= 0 ? 0 : next;
          this.bermField[mi] = Math.max(0, this.bermField[mi] - strength * 0.8);
          this.markDirty(px - 1, px + 1, pz - 1, pz + 1);
        }
      }
    }

    // Pile displaced snow up into crisp tactile berms on the outer blade shoulders!
    if (removedTotal > 0.008) {
      const bermAdd = Math.min(0.18, removedTotal * 0.09);
      for (const side of [-1, 1]) {
        const bx = bladeX + rightX * side * (halfWidth + 0.85);
        const bz = bladeZ + rightZ * side * (halfWidth + 0.85);
        const mx = this.worldToMap(bx);
        const mz = this.worldToMap(bz);
        if (mx < 1 || mx >= MAP_RES - 1 || mz < 1 || mz >= MAP_RES - 1) continue;
        const mi = mz * MAP_RES + mx;
        if (!this.roadMask[mi]) continue;
        const cap = 1.0 * this.padMask[mi];
        if (cap < 0.25) continue;
        this.bermField[mi] = Math.min(1.0, this.bermField[mi] + bermAdd * 2.5);
        this.heightField[mi] = Math.min(cap, Math.max(this.heightField[mi], 0.48) + bermAdd);
        this.markDirty(mx - 1, mx + 1, mz - 1, mz + 1);
      }
    }
  }

  private carveHeightCircle(wx: number, wz: number, radius: number, strength: number, heightFloor: number): void {
    const minX = Math.max(0, this.worldToMap(wx - radius));
    const maxX = Math.min(MAP_RES - 1, this.worldToMap(wx + radius));
    const minZ = Math.max(0, this.worldToMap(wz - radius));
    const maxZ = Math.min(MAP_RES - 1, this.worldToMap(wz + radius));
    const span = WORLD_PLAYABLE_RADIUS * 2;
    const rSq = radius * radius;
    for (let mz = minZ; mz <= maxZ; mz++) {
      const pz = -WORLD_PLAYABLE_RADIUS + ((mz + 0.5) / MAP_RES) * span;
      const dz = pz - wz;
      for (let mx = minX; mx <= maxX; mx++) {
        const mi = mz * MAP_RES + mx;
        if (!this.roadMask[mi]) continue;
        const px = -WORLD_PLAYABLE_RADIUS + ((mx + 0.5) / MAP_RES) * span;
        const dx = px - wx;
        if (dx * dx + dz * dz > rSq) continue;
        const prev = this.heightField[mi];
        if (prev <= heightFloor) continue;
        const next = Math.max(heightFloor, prev - strength);
        this.heightField[mi] = next < 0.08 && heightFloor <= 0 ? 0 : next;
        this.markDirty(mx - 1, mx + 1, mz - 1, mz + 1);
      }
    }
  }

  private clearAtCircle(
    wx: number,
    wz: number,
    radius: number,
    strength: number,
    minDepthFloor = 0,
  ): { cleared: number; volume: number } {
    const minGx = Math.max(0, this.worldToGrid(wx - radius));
    const maxGx = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(wx + radius));
    const minGz = Math.max(0, this.worldToGrid(wz - radius));
    const maxGz = Math.min(SNOW_GRID_SIZE - 1, this.worldToGrid(wz + radius));
    const rSq = radius * radius;

    let cleared = 0;
    let volume = 0;

    for (let gz = minGz; gz <= maxGz; gz++) {
      const cz = this.gridToWorld(gz);
      const dz = cz - wz;
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * SNOW_GRID_SIZE + gx;
        if (!this.isRoad[idx]) continue;
        const prev = this.depth[idx];
        if (prev <= minDepthFloor + 0.01) continue;

        const cx = this.gridToWorld(gx);
        const dx = cx - wx;
        if (dx * dx + dz * dz > rSq) continue;

        const next = Math.max(minDepthFloor, prev - strength);
        const actualNext = next < 0.16 && minDepthFloor <= 0 ? 0 : next;
        const delta = prev - actualNext;
        if (delta <= 0) continue;

        this.depth[idx] = actualNext;
        volume += delta;
        if (prev > 0.16 && actualNext === 0) {
          this.clearedRoadCells++;
          cleared++;
        }
      }
    }
    return { cleared, volume };
  }

  public dispose(): void {
    this.overlayMesh.geometry.dispose();
    (this.overlayMesh.material as THREE.Material).dispose();
    this.heightTex.dispose();
    this.albedoTex.dispose();
    this.normalTex.dispose();
    this.moundMesh.geometry.dispose();
    (this.moundMesh.material as THREE.Material).dispose();
    this.trackMesh.geometry.dispose();
    (this.trackMesh.material as THREE.Material).dispose();
    this.bankMesh.geometry.dispose();
    (this.bankMesh.material as THREE.Material).dispose();
  }
}
