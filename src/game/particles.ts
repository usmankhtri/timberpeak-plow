import * as THREE from 'three';
import { createLitSnowfallMaterial, LitSnowfallUniforms } from './headlightFX';

const SPRAY_CAP = 260;
const FALL_COUNT = 520;

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
}

export class ParticleSystem {
  public readonly sprayMesh: THREE.InstancedMesh;
  public readonly snowFallPoints: THREE.Points;
  public readonly snowFallUniforms: LitSnowfallUniforms;

  private readonly pool: Particle[] = [];
  private cursor = 0;
  private readonly _dummy = new THREE.Object3D();
  private readonly _color = new THREE.Color();
  private readonly fallPositions: Float32Array;
  private readonly fallSpeeds: Float32Array;

  constructor(snowflakeTex?: THREE.Texture) {
    // 1. Pooled snow spray, salt, smoke & confetti bursts (single draw call!)
    const puffGeo = new THREE.DodecahedronGeometry(0.24, 1);
    const puffMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02,
    });
    this.sprayMesh = new THREE.InstancedMesh(puffGeo, puffMat, SPRAY_CAP);
    this.sprayMesh.frustumCulled = false;

    for (let i = 0; i < SPRAY_CAP; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        gravity: 11,
      });
      this._dummy.position.set(0, -20, 0);
      this._dummy.scale.set(0.001, 0.001, 0.001);
      this._dummy.updateMatrix();
      this.sprayMesh.setMatrixAt(i, this._dummy.matrix);
      this.sprayMesh.setColorAt(i, this._color.setHex(0xffffff));
    }
    this.sprayMesh.instanceMatrix.needsUpdate = true;

    // 2. Soft feathery weather-driven snowfall wrapped around the truck/camera
    this.fallPositions = new Float32Array(FALL_COUNT * 3);
    this.fallSpeeds = new Float32Array(FALL_COUNT);
    for (let i = 0; i < FALL_COUNT; i++) {
      this.fallPositions[i * 3] = (Math.random() - 0.5) * 84;
      this.fallPositions[i * 3 + 1] = Math.random() * 24;
      this.fallPositions[i * 3 + 2] = (Math.random() - 0.5) * 84;
      this.fallSpeeds[i] = 1.2 + Math.random() * 1.6;
    }
    const fallGeo = new THREE.BufferGeometry();
    fallGeo.setAttribute('position', new THREE.BufferAttribute(this.fallPositions, 3));
    fallGeo.setDrawRange(0, Math.round(FALL_COUNT * 0.48));
    const { material: fallMat, uniforms: fallUniforms } = createLitSnowfallMaterial(snowflakeTex);
    this.snowFallUniforms = fallUniforms;
    this.snowFallPoints = new THREE.Points(fallGeo, fallMat);
    this.snowFallPoints.frustumCulled = false;
  }

  public spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    maxLife: number,
    hexColor: number,
    gravity = 11.5,
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % SPRAY_CAP;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.scale = scale;
    p.gravity = gravity;
    this.sprayMesh.setColorAt(this.cursor === 0 ? SPRAY_CAP - 1 : this.cursor - 1, this._color.setHex(hexColor));
    if (this.sprayMesh.instanceColor) this.sprayMesh.instanceColor.needsUpdate = true;
  }

  public emitPlowSpray(
    x: number,
    z: number,
    rightX: number,
    rightZ: number,
    speed: number,
    count: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const side = Math.random() < 0.82 ? 1 : -1;
      const spread = (Math.random() - 0.5) * 1.4;
      const eject = (3.4 + speed * 0.42 + Math.random() * 2.8) * side;
      this.spawn(
        x + rightX * spread,
        0.38 + Math.random() * 0.3,
        z + rightZ * spread,
        rightX * eject + (Math.random() - 0.5) * 1.7,
        3.2 + Math.random() * 3.4,
        rightZ * eject + (Math.random() - 0.5) * 1.7,
        0.78 + Math.random() * 1.15,
        0.52 + Math.random() * 0.42,
        i % 3 === 0 ? 0xd2e9ff : i % 5 === 0 ? 0xfffaf0 : 0xffffff,
        11.2,
      );
    }
  }

  public emitSaltSparkle(x: number, z: number): void {
    this.spawn(
      x + (Math.random() - 0.5) * 0.8,
      0.38,
      z + (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 2.6,
      1.6 + Math.random() * 1.2,
      (Math.random() - 0.5) * 2.6,
      0.42,
      0.38,
      0xfde68a,
      8.5,
    );
  }

  public emitGoldBurst(x: number, z: number): void {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 2.8 + Math.random() * 3.6;
      this.spawn(
        x,
        0.65,
        z,
        Math.cos(a) * spd,
        4.2 + Math.random() * 3.0,
        Math.sin(a) * spd,
        0.82 + Math.random() * 0.45,
        0.65 + Math.random() * 0.35,
        i % 2 === 0 ? 0xfbbf24 : 0xfff5c0,
        10.0,
      );
    }
  }

  public emitSmokeWisp(x: number, y: number, z: number): void {
    this.spawn(
      x + (Math.random() - 0.5) * 0.2,
      y,
      z + (Math.random() - 0.5) * 0.2,
      0.65 + (Math.random() - 0.5) * 0.3,
      1.4 + Math.random() * 0.5,
      -0.35 + (Math.random() - 0.5) * 0.25,
      0.85,
      1.8,
      0xe7edf2,
      -0.4,
    );
  }

  public emitExhaustPuff(x: number, y: number, z: number, intensity = 0.5): void {
    const isHeavy = intensity > 0.75;
    this.spawn(
      x + (Math.random() - 0.5) * 0.08,
      y,
      z + (Math.random() - 0.5) * 0.08,
      (Math.random() - 0.5) * 0.4,
      1.25 + intensity * 1.05,
      (Math.random() - 0.5) * 0.4,
      0.24 + intensity * 0.26,
      0.58 + intensity * 0.4,
      isHeavy ? 0x6b7b8e : 0xbac7d6,
      -0.65,
    );
  }

  public update(
    dt: number,
    elapsed: number,
    weatherFallRatio = 0.48,
    weatherFallSpeed = 1.0,
    windX = 1.4,
    windZ = 0.5,
    snowSize = 0.22,
    snowOpacity = 0.78,
    centerX = 0,
    centerZ = 0,
  ): void {
    let anyActive = false;
    for (let i = 0; i < SPRAY_CAP; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      anyActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._dummy.position.set(0, -20, 0);
        this._dummy.scale.set(0.001, 0.001, 0.001);
        this._dummy.updateMatrix();
        this.sprayMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.06 && p.gravity > 0) {
        p.y = 0.06;
        p.vy *= -0.22;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      const ratio = p.life / p.maxLife;
      const s = p.scale * (p.gravity < 0 ? 1.4 - ratio * 0.6 : Math.min(1, ratio * 1.45));
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(ratio * 4, ratio * 3, 0);
      this._dummy.scale.set(s, s, s);
      this._dummy.updateMatrix();
      this.sprayMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (anyActive) {
      this.sprayMesh.instanceMatrix.needsUpdate = true;
    }

    // Update weather-driven falling snow flakes wrapped smoothly around the truck/camera
    const activeCount = Math.max(0, Math.min(FALL_COUNT, Math.round(FALL_COUNT * weatherFallRatio)));
    if (!activeCount && !this.snowFallPoints.visible) return;
    const fallGeo = this.snowFallPoints.geometry;
    fallGeo.setDrawRange(0, activeCount);
    this.snowFallUniforms.uSize.value = snowSize;
    this.snowFallUniforms.uOpacity.value = snowOpacity;
    this.snowFallUniforms.uTime.value = elapsed;

    const halfSpan = 42;
    const span = halfSpan * 2;
    const posAttr = fallGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < activeCount; i++) {
      let x = this.fallPositions[i * 3] + (windX + Math.sin(elapsed * 0.9 + i) * 0.45) * dt;
      let y = this.fallPositions[i * 3 + 1] - this.fallSpeeds[i] * weatherFallSpeed * dt;
      let z = this.fallPositions[i * 3 + 2] + (windZ + Math.cos(elapsed * 0.7 + i) * 0.35) * dt;

      if (y < 0) {
        y = 21 + Math.random() * 4;
        x = centerX + (Math.random() - 0.5) * span;
        z = centerZ + (Math.random() - 0.5) * span;
      } else {
        if (x < centerX - halfSpan) x += span;
        else if (x > centerX + halfSpan) x -= span;
        if (z < centerZ - halfSpan) z += span;
        else if (z > centerZ + halfSpan) z -= span;
      }
      this.fallPositions[i * 3] = x;
      this.fallPositions[i * 3 + 1] = y;
      this.fallPositions[i * 3 + 2] = z;
    }
    if (activeCount) {
      posAttr.clearUpdateRanges();
      posAttr.addUpdateRange(0, activeCount * 3);
      posAttr.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.sprayMesh.geometry.dispose();
    (this.sprayMesh.material as THREE.Material).dispose();
    this.snowFallPoints.geometry.dispose();
    (this.snowFallPoints.material as THREE.Material).dispose();
  }
}
