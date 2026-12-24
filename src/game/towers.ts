import * as THREE from 'three';
import { UpgradeLevels } from './types';

interface TowerNode {
  id: 'tower_thermal' | 'tower_salt' | 'tower_radar' | 'tower_silo';
  group: THREE.Group;
  padMesh: THREE.Mesh;
  structure: THREE.Group;
  spinner: THREE.Object3D;
  beaconMat: THREE.MeshStandardMaterial;
  haloSprite: THREE.Sprite;
  lastLevel: number;
}

function makeRadialGlowTexture(hex: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, hex);
  grad.addColorStop(0.28, `${hex}cc`);
  grad.addColorStop(0.65, `${hex}33`);
  grad.addColorStop(1, `${hex}00`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TowerSystem {
  public readonly group = new THREE.Group();
  private readonly nodes: TowerNode[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private glowMult = 0.65;

  constructor() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x525d6b, roughness: 0.9, metalness: 0.08 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.34, metalness: 0.72 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x242e3b, roughness: 0.48, metalness: 0.68 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    const coneGeo = new THREE.ConeGeometry(0.24, 0.55, 6);
    const padGeo = new THREE.CylinderGeometry(2.6, 2.9, 0.42, 8);
    this.disposables.push(concreteMat, steelMat, darkSteel, hazardMat, coneGeo, padGeo);

    const defs: Array<{
      id: TowerNode['id'];
      x: number;
      z: number;
      colorHex: number;
      glowHex: string;
    }> = [
      { id: 'tower_thermal', x: 38.0, z: 11.0, colorHex: 0xf97316, glowHex: '#fb923c' },
      { id: 'tower_salt', x: -38.0, z: 11.0, colorHex: 0x38bdf8, glowHex: '#38bdf8' },
      { id: 'tower_radar', x: -12.0, z: 36.5, colorHex: 0xa855f7, glowHex: '#c084fc' },
      { id: 'tower_silo', x: 11.0, z: -45.2, colorHex: 0x10b981, glowHex: '#34d399' },
    ];

    for (const def of defs) {
      const g = new THREE.Group();
      g.position.set(def.x, 0, def.z);

      const pad = new THREE.Mesh(padGeo, concreteMat);
      pad.position.y = 0.21;
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);

      // Corner hazard cones when unbuilt / framing the pad
      for (const sx of [-1.7, 1.7]) {
        for (const sz of [-1.7, 1.7]) {
          const cone = new THREE.Mesh(coneGeo, hazardMat);
          cone.position.set(sx, 0.68, sz);
          g.add(cone);
        }
      }

      const structure = new THREE.Group();
      const beaconMat = new THREE.MeshStandardMaterial({
        color: def.colorHex,
        emissive: def.colorHex,
        emissiveIntensity: 1.6,
        roughness: 0.22,
      });
      this.disposables.push(beaconMat);

      let spinner: THREE.Object3D;
      if (def.id === 'tower_thermal') {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 6.2, 8), darkSteel);
        core.position.y = 3.5;
        core.castShadow = true;
        structure.add(core);
        for (const y of [2.1, 4.0, 5.8]) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.16, 8, 20), beaconMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.y = y;
          structure.add(coil);
        }
        const crown = new THREE.Group();
        crown.position.y = 7.1;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), beaconMat);
        crown.add(orb);
        structure.add(crown);
        spinner = crown;
      } else if (def.id === 'tower_salt') {
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.7, 4.6, 12), steelMat);
        dome.position.y = 2.7;
        dome.castShadow = true;
        structure.add(dome);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.0, 12), darkSteel);
        cap.position.y = 6.0;
        structure.add(cap);
        const rotor = new THREE.Group();
        rotor.position.y = 7.3;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.28), beaconMat);
        rotor.add(bar);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 3.8), steelMat);
        rotor.add(fin);
        structure.add(rotor);
        spinner = rotor;
      } else if (def.id === 'tower_radar') {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 7.6, 6), darkSteel);
        mast.position.y = 4.2;
        mast.castShadow = true;
        structure.add(mast);
        const dishGroup = new THREE.Group();
        dishGroup.position.y = 8.4;
        const dish = new THREE.Mesh(
          new THREE.SphereGeometry(1.55, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
          steelMat,
        );
        dish.rotation.x = Math.PI * 0.65;
        dishGroup.add(dish);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), beaconMat);
        tip.position.set(0, 0.4, 0.9);
        dishGroup.add(tip);
        structure.add(dishGroup);
        spinner = dishGroup;
      } else {
        // Twin upgraded mega silos!
        for (const sx of [-0.95, 0.95]) {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 6.8, 14), steelMat);
          t.position.set(sx, 3.8, 0);
          t.castShadow = true;
          structure.add(t);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.4, 14), darkSteel);
          roof.position.set(sx, 7.9, 0);
          structure.add(roof);
        }
        const ring = new THREE.Group();
        ring.position.y = 6.2;
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.14, 8, 24), beaconMat);
        band.rotation.x = Math.PI / 2;
        ring.add(band);
        structure.add(ring);
        spinner = ring;
      }

      const glowTex = makeRadialGlowTexture(def.glowHex);
      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloSprite = new THREE.Sprite(spriteMat);
      haloSprite.position.y = 7.6;
      haloSprite.scale.set(5.5, 5.5, 1);
      structure.add(haloSprite);
      this.disposables.push(glowTex, spriteMat);

      structure.visible = false;
      g.add(structure);
      this.group.add(g);

      this.nodes.push({
        id: def.id,
        group: g,
        padMesh: pad,
        structure,
        spinner,
        beaconMat,
        haloSprite,
        lastLevel: -1,
      });
    }
  }

  public setGlowMultiplier(mult: number): void {
    this.glowMult = mult;
    for (const n of this.nodes) {
      n.haloSprite.visible = n.lastLevel > 0 && mult > 0.05;
    }
  }

  public syncLevels(upgrades: UpgradeLevels): void {
    for (const n of this.nodes) {
      const lvl = upgrades[n.id] ?? 0;
      if (lvl === n.lastLevel) continue;
      n.lastLevel = lvl;
      if (lvl <= 0) {
        n.structure.visible = false;
        n.haloSprite.visible = false;
      } else {
        n.structure.visible = true;
        const scaleY = 0.72 + lvl * 0.14;
        const scaleXZ = 0.88 + lvl * 0.06;
        n.structure.scale.set(scaleXZ, scaleY, scaleXZ);
        n.beaconMat.emissiveIntensity = 1.2 + lvl * 0.35;
        n.haloSprite.visible = this.glowMult > 0.05;
        const s = 4.2 + lvl * 0.9;
        n.haloSprite.scale.set(s, s, 1);
      }
    }
  }

  public update(dt: number, elapsed: number): void {
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (!n.structure.visible) continue;
      const lvl = Math.max(1, n.lastLevel);
      n.spinner.rotation.y += dt * (0.8 + lvl * 0.35);
      const pulse = 0.88 + Math.sin(elapsed * 2.8 + i) * 0.14;
      (n.haloSprite.material as THREE.SpriteMaterial).opacity = Math.min(0.95, 0.34 * this.glowMult * pulse + lvl * 0.04);
    }
  }

  public dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
