import * as THREE from 'three';
import { HIGHWAY_CORNER_R, HIGHWAY_LOOP_R } from './townLayout';
import { TrafficDensity } from './types';

export interface TrafficCar {
  angle: number;
  speed: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
  honkFlash: number;
  mesh: THREE.Group;
  beamMat: THREE.MeshBasicMaterial;
}

const CAR_COLORS = [0x3b82f6, 0xe11d48, 0x10b981, 0xf59e0b, 0x64748b, 0x8b5cf6];

function sampleRoundedSquareLoop(angle: number, radiusOffset: number): { x: number; z: number; tx: number; tz: number } {
  const half = HIGHWAY_LOOP_R + radiusOffset;
  const cr = HIGHWAY_CORNER_R;
  const straight = (half - cr) * 2;
  const arc = (Math.PI / 2) * cr;
  const perim = straight * 4 + arc * 4;
  let d = (((angle / (Math.PI * 2)) % 1) + 1) % 1 * perim;

  // Segment helper: 4 straight sides + 4 rounded corners clockwise
  const inner = half - cr;
  if (d < straight) {
    const t = d / straight;
    return { x: -inner + t * straight, z: -half, tx: 1, tz: 0 };
  }
  d -= straight;
  if (d < arc) {
    const a = -Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return { x: inner + Math.cos(a) * cr, z: -inner + Math.sin(a) * cr, tx: -Math.sin(a), tz: Math.cos(a) };
  }
  d -= arc;
  if (d < straight) {
    const t = d / straight;
    return { x: half, z: -inner + t * straight, tx: 0, tz: 1 };
  }
  d -= straight;
  if (d < arc) {
    const a = (d / arc) * (Math.PI / 2);
    return { x: inner + Math.cos(a) * cr, z: inner + Math.sin(a) * cr, tx: -Math.sin(a), tz: Math.cos(a) };
  }
  d -= arc;
  if (d < straight) {
    const t = d / straight;
    return { x: inner - t * straight, z: half, tx: -1, tz: 0 };
  }
  d -= straight;
  if (d < arc) {
    const a = Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return { x: -inner + Math.cos(a) * cr, z: inner + Math.sin(a) * cr, tx: -Math.sin(a), tz: Math.cos(a) };
  }
  d -= arc;
  if (d < straight) {
    const t = d / straight;
    return { x: -half, z: inner - t * straight, tx: 0, tz: -1 };
  }
  d -= straight;
  const a = Math.PI + (d / arc) * (Math.PI / 2);
  return { x: -inner + Math.cos(a) * cr, z: -inner + Math.sin(a) * cr, tx: -Math.sin(a), tz: Math.cos(a) };
}

export class TrafficSystem {
  public readonly group = new THREE.Group();
  public readonly cars: TrafficCar[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];
  private activeCount = 3;

  constructor() {
    const bodyGeo = new THREE.BoxGeometry(1.62, 0.56, 3.25);
    const cabinGeo = new THREE.BoxGeometry(1.42, 0.48, 1.65);
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 8);
    wheelGeo.rotateZ(Math.PI / 2);
    const lampGeo = new THREE.BoxGeometry(0.26, 0.14, 0.08);
    const beamGeo = new THREE.ConeGeometry(0.85, 3.2, 8, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(bodyGeo, cabinGeo, wheelGeo, lampGeo, beamGeo);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x7ab4d8, roughness: 0.15, metalness: 0.3 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1f24, roughness: 0.9 });
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff7dc, emissive: 0xffe49c, emissiveIntensity: 2.0 });
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xdc2626, emissiveIntensity: 1.5 });
    this.sharedMats.push(glassMat, tireMat, hlMat, tlMat);

    const count = 6;
    for (let i = 0; i < count; i++) {
      const carGroup = new THREE.Group();
      const paint = new THREE.MeshStandardMaterial({
        color: CAR_COLORS[i % CAR_COLORS.length],
        roughness: 0.32,
        metalness: 0.35,
      });
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffe9b0,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.sharedMats.push(paint, beamMat);

      const body = new THREE.Mesh(bodyGeo, paint);
      body.position.y = 0.56;
      carGroup.add(body);

      const cabin = new THREE.Mesh(cabinGeo, glassMat);
      cabin.position.set(0, 1.0, -0.15);
      carGroup.add(cabin);

      for (const sx of [-0.78, 0.78]) {
        for (const sz of [-0.95, 0.95]) {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(sx, 0.28, sz);
          carGroup.add(w);
        }
        const hl = new THREE.Mesh(lampGeo, hlMat);
        hl.position.set(sx * 0.7, 0.6, 1.63);
        carGroup.add(hl);
        const tl = new THREE.Mesh(lampGeo, tlMat);
        tl.position.set(sx * 0.7, 0.6, -1.63);
        carGroup.add(tl);
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(sx * 0.7, 0.52, 3.2);
        carGroup.add(beam);
      }

      const angle = (i / count) * Math.PI * 2;
      const laneOffset = i % 2 === 0 ? -3.1 : 3.1;
      const dir = i % 2 === 0 ? 1 : -1;
      const sample = sampleRoundedSquareLoop(angle, laneOffset);
      carGroup.position.set(sample.x, 0, sample.z);
      this.group.add(carGroup);

      this.cars.push({
        angle,
        speed: dir * (0.015 + (i % 3) * 0.004),
        laneOffset,
        x: sample.x,
        z: sample.z,
        heading: Math.atan2(sample.tx * dir, sample.tz * dir),
        honkFlash: 0,
        mesh: carGroup,
        beamMat,
      });
    }
  }

  public setDensity(density: TrafficDensity): void {
    this.activeCount = density === 'off' ? 0 : density === 'light' ? 3 : this.cars.length;
    for (let i = 0; i < this.cars.length; i++) {
      this.cars[i].mesh.visible = i < this.activeCount;
    }
  }

  public update(dt: number, beamOpacity: number, weatherSpeedScale: number): void {
    for (let i = 0; i < this.activeCount; i++) {
      const c = this.cars[i];
      c.angle += c.speed * weatherSpeedScale * dt;
      const dir = c.speed >= 0 ? 1 : -1;
      const s = sampleRoundedSquareLoop(c.angle, c.laneOffset);
      c.x = s.x;
      c.z = s.z;
      c.heading = Math.atan2(s.tx * dir, s.tz * dir);
      c.mesh.position.set(c.x, c.honkFlash > 0 ? Math.sin(c.honkFlash * 28) * 0.08 : 0, c.z);
      c.mesh.rotation.y = c.heading;
      if (c.honkFlash > 0) c.honkFlash = Math.max(0, c.honkFlash - dt);
      c.beamMat.opacity = Math.max(0.03, Math.min(0.4, beamOpacity * 0.9));
    }
  }

  public triggerHonkNear(px: number, pz: number, radius = 14): boolean {
    let any = false;
    for (let i = 0; i < this.activeCount; i++) {
      const c = this.cars[i];
      if (Math.hypot(px - c.x, pz - c.z) <= radius) {
        c.honkFlash = 0.45;
        any = true;
      }
    }
    return any;
  }

  public resolveTruckBump(truckX: number, truckZ: number): { hit: boolean; nx: number; nz: number } {
    const minDist = 2.65;
    for (let i = 0; i < this.activeCount; i++) {
      const c = this.cars[i];
      const dx = truckX - c.x;
      const dz = truckZ - c.z;
      const d = Math.hypot(dx, dz);
      if (d < minDist && d > 0.001) {
        c.honkFlash = 0.35;
        return { hit: true, nx: dx / d, nz: dz / d };
      }
    }
    return { hit: false, nx: 0, nz: 0 };
  }

  public dispose(): void {
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
  }
}
