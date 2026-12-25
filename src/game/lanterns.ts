import * as THREE from 'three';
import { circuit, radius } from './firstDrive';

// Built on the first run only. Shared geometry, emissive colors and billboards
// keep the beacons visible in snow without adding shadow maps or point lights.
export function makeLanterns() {
  const group = new THREE.Group();
  const glass = new THREE.CylinderGeometry(.81,.68,1.58,8);
  const bronze = new THREE.MeshBasicMaterial({color:0x5b3023});
  const roof = new THREE.CylinderGeometry(.26,1.05,.57,8);
  const base = new THREE.CylinderGeometry(.84,.68,.21,8);
  const loop = new THREE.TorusGeometry(.29,.08,5,12);
  const bar = new THREE.BoxGeometry(.09,1.59,.09);
  // One instanced string of lights switches on in sections as the route is driven.
  const bulbs = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.23),
    new THREE.MeshBasicMaterial({toneMapped:false}), circuit.length*18);
  const point = new THREE.Matrix4();
  const color = new THREE.Color();
  circuit.forEach((stop,i) => {
    const from = circuit[(i + circuit.length - 1) % circuit.length];
    const a = Math.atan2(stop.z-from.z,stop.x-from.x);
    for (let j=0; j<18; j++) {
      const t = Math.floor(j/2)/9, side = j%2 ? -4.3 : 4.3;
      point.makeTranslation(from.x+(stop.x-from.x)*t-Math.sin(a)*side, .85,
        from.z+(stop.z-from.z)*t+Math.cos(a)*side);
      bulbs.setMatrixAt(i*18+j,point);
      bulbs.setColorAt(i*18+j,color.setHex(j%4<2 ? 0xffc044 : 0x66ffda));
    }
  });
  bulbs.computeBoundingSphere();
  group.add(bulbs);
  const rim = new THREE.RingGeometry(radius - .35, radius, 48);
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const ctx = glow.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.38, 'rgba(255,255,255,.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(glow);
  const stops = circuit.map(({ x, z }) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffbd41, toneMapped: false });
    const ring = new THREE.Mesh(rim, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, .68, z);
    const gem = new THREE.Group();
    const light = new THREE.Mesh(glass, mat);
    const cap = new THREE.Mesh(roof,bronze);
    cap.position.y = 1.03;
    const hook = new THREE.Mesh(loop,bronze);
    hook.position.y = 1.5;
    const foot = new THREE.Mesh(base,bronze);
    foot.position.y = -.86;
    gem.add(light,cap,hook,foot);
    for (let k=0;k<4;k++) {
      const pillar = new THREE.Mesh(bar,bronze);
      pillar.position.set(.755*Math.sin(k*Math.PI/2),0,.755*Math.cos(k*Math.PI/2));
      gem.add(pillar);
    }
    gem.position.set(x, 3, z);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map, opacity: .54, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
    }));
    halo.position.copy(gem.position);
    group.add(ring, gem, halo);
    return { gem, halo, ring, mat };
  });
  return {
    group,
    update(lit: number, time: number) {
      bulbs.count = lit*18;
      stops.forEach(({ gem, halo, ring, mat }, i) => {
        const current = i === lit;
        ring.visible = current;
        gem.visible = halo.visible = current || i === lit-1;
        if (!gem.visible) return;
        mat.color.setHex(current ? 0xffbe32 : 0x52ffde);
        halo.material.color.copy(mat.color);
        gem.rotation.y = time;
        gem.position.y = halo.position.y = (current ? 3.1 : 5.6) + Math.sin(time * 2 + i) * .35;
        halo.scale.setScalar((current ? 8 : 5) + Math.sin(time * 3 + i));
      });
    },
  };
}
