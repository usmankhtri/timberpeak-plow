import * as THREE from 'three';

interface Villager {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
}

interface Skier {
  group: THREE.Group;
  progress: number;
  speed: number;
  laneOffset: number;
  carvePhase: number;
  carveAmp: number;
}

const JACKET_COLORS = [0xc0392b, 0x2563eb, 0xd97706, 0x059669, 0x7c3aed, 0xdb2777];
const BEANIE_COLORS = [0xfbbf24, 0xf8fafc, 0xef4444, 0x38bdf8, 0x10b981];

export class ValleyLifeSystem {
  public readonly root = new THREE.Group();
  private readonly villagers: Villager[] = [];
  private readonly skiers: Skier[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4ccb0, roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x26323f, roughness: 0.85 });
    const skiMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.3, metalness: 0.6 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
    this.disposables.push(skinMat, pantsMat, skiMat, poleMat, scarfMat);

    const torsoGeo = new THREE.BoxGeometry(0.42, 0.56, 0.26);
    const headGeo = new THREE.SphereGeometry(0.17, 8, 8);
    const hatGeo = new THREE.SphereGeometry(0.185, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const limbGeo = new THREE.BoxGeometry(0.13, 0.44, 0.13);
    const armGeo = new THREE.BoxGeometry(0.11, 0.4, 0.11);
    const skiGeo = new THREE.BoxGeometry(0.12, 0.04, 1.35);
    const poleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.92, 5);
    const scarfGeo = new THREE.TorusGeometry(0.16, 0.055, 6, 10);
    scarfGeo.rotateX(Math.PI / 2);
    this.disposables.push(torsoGeo, headGeo, hatGeo, limbGeo, armGeo, skiGeo, poleGeo, scarfGeo);

    const jacketMats = JACKET_COLORS.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 }));
    const beanieMats = BEANIE_COLORS.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.88 }));
    this.disposables.push(...jacketMats, ...beanieMats);

    const buildPerson = (jacketMat: THREE.MeshStandardMaterial, beanieMat: THREE.MeshStandardMaterial) => {
      const group = new THREE.Group();
      const leftLeg = new THREE.Mesh(limbGeo, pantsMat);
      leftLeg.position.set(-0.1, 0.24, 0);
      leftLeg.castShadow = true;
      const rightLeg = new THREE.Mesh(limbGeo, pantsMat);
      rightLeg.position.set(0.1, 0.24, 0);
      rightLeg.castShadow = true;

      const torso = new THREE.Mesh(torsoGeo, jacketMat);
      torso.position.set(0, 0.72, 0);
      torso.castShadow = true;

      const leftArm = new THREE.Mesh(armGeo, jacketMat);
      leftArm.position.set(-0.28, 0.72, 0);
      const rightArm = new THREE.Mesh(armGeo, jacketMat);
      rightArm.position.set(0.28, 0.72, 0);

      const scarf = new THREE.Mesh(scarfGeo, scarfMat);
      scarf.position.set(0, 1.0, 0);

      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.set(0, 1.18, 0);

      const beanie = new THREE.Mesh(hatGeo, beanieMat);
      beanie.position.set(0, 1.22, 0);

      group.add(leftLeg, rightLeg, torso, leftArm, rightArm, scarf, head, beanie);
      return { group, leftLeg, rightLeg, leftArm, rightArm };
    };

    // 10 cozy strolling villagers around Village Square, Gazebo, Bakery, Resort & Depot sidewalks
    const routes: Array<{ cx: number; cz: number; rx: number; rz: number; speed: number }> = [
      { cx: 0, cz: 0, rx: 4.8, rz: 4.8, speed: 0.28 },
      { cx: 0, cz: 0, rx: 6.2, rz: 6.2, speed: -0.22 },
      { cx: -12.0, cz: -20.5, rx: 3.0, rz: 0.6, speed: 0.52 },
      { cx: 11.2, cz: -20.5, rx: 3.0, rz: 0.5, speed: -0.44 },
      { cx: 11.2, cz: -32.8, rx: 2.6, rz: 0.6, speed: 0.48 },
      { cx: -17.0, cz: 34.5, rx: 0.7, rz: 2.8, speed: 0.36 },
      { cx: -37.0, cz: -38.8, rx: 3.5, rz: 0.9, speed: 0.5 },
      { cx: 37.0, cz: -38.8, rx: 3.2, rz: 0.8, speed: -0.42 },
      { cx: 35.0, cz: 41.8, rx: 3.2, rz: 0.5, speed: 0.38 },
      { cx: -21.0, cz: 80.5, rx: 3.0, rz: 0.6, speed: -0.4 },
    ];

    routes.forEach((r, i) => {
      const p = buildPerson(
        jacketMats[i % jacketMats.length],
        beanieMats[(i * 2) % beanieMats.length],
      );
      p.group.scale.setScalar(0.95);
      this.root.add(p.group);
      this.villagers.push({
        ...p,
        cx: r.cx,
        cz: r.cz,
        rx: r.rx,
        rz: r.rz,
        speed: r.speed,
        phase: i * 1.15,
      });
    });

    // 4 animated alpine skiers carving down the Pine Ridge Resort west slope!
    for (let i = 0; i < 4; i++) {
      const p = buildPerson(
        jacketMats[(i + 2) % jacketMats.length],
        beanieMats[(i + 1) % beanieMats.length],
      );
      for (const side of [-1, 1]) {
        const ski = new THREE.Mesh(skiGeo, skiMat);
        ski.position.set(side * 0.14, 0.04, 0.05);
        p.group.add(ski);

        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(side * 0.34, 0.42, -0.18);
        pole.rotation.x = 0.52;
        p.group.add(pole);
      }
      p.group.rotation.order = 'YXZ';
      this.root.add(p.group);
      this.skiers.push({
        group: p.group,
        progress: i * 0.25,
        speed: 0.13 + i * 0.018,
        laneOffset: (i - 1.5) * 3.1,
        carvePhase: i * 1.8,
        carveAmp: 2.0 + (i % 2) * 0.9,
      });
    }
  }

  public update(dt: number, elapsed: number): void {
    // Strolling villagers with bouncy walk swing
    for (let i = 0; i < this.villagers.length; i++) {
      const v = this.villagers[i];
      v.phase += dt * v.speed;
      const x = v.cx + Math.cos(v.phase) * v.rx;
      const z = v.cz + Math.sin(v.phase) * v.rz;
      const dx = -Math.sin(v.phase) * v.rx * v.speed;
      const dz = Math.cos(v.phase) * v.rz * v.speed;
      const stride = Math.sin(elapsed * 6.5 + i * 1.7);

      v.group.position.set(x, Math.abs(stride) * 0.045, z);
      v.group.rotation.y = Math.atan2(dx, dz);
      v.leftLeg.rotation.x = stride * 0.42;
      v.rightLeg.rotation.x = -stride * 0.42;
      v.leftArm.rotation.x = -stride * 0.32;
      v.rightArm.rotation.x = stride * 0.32;
    }

    // Carving skiers looping down the snowy Pine Ridge west hill toward the ski lodge!
    for (let i = 0; i < this.skiers.length; i++) {
      const s = this.skiers[i];
      s.progress = (s.progress + dt * s.speed) % 1.0;
      const t = s.progress;
      const sway = Math.sin(t * Math.PI * 5.0 + s.carvePhase) * s.carveAmp;
      const nextSway = Math.cos(t * Math.PI * 5.0 + s.carvePhase) * s.carveAmp * Math.PI * 5.0;

      // Descend from far NW mountain slope (-104, -76) toward Pine Ridge Chairlift (-83, -42)
      const x = -104 + t * 21 + sway * 0.7;
      const z = -76 + t * 34 + s.laneOffset - sway * 0.45;
      const y = (1 - t) * (1 - t) * 10.5;

      const dirX = 21 + nextSway * 0.7 * 0.04;
      const dirZ = 34 - nextSway * 0.45 * 0.04;
      s.group.position.set(x, y, z);
      s.group.rotation.y = Math.atan2(dirX, dirZ);
      s.group.rotation.x = 0.14;
      s.group.rotation.z = THREE.MathUtils.clamp(-Math.cos(t * Math.PI * 5.0 + s.carvePhase) * 0.28, -0.32, 0.32);
      s.group.visible = t > 0.03 && t < 0.96;
    }
  }

  public dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
