import * as THREE from 'three';
import { buildSnowplowTruck } from './models';
import type { ProceduralTextures } from './textures';
import type { RigDef } from './fleet';
import type { UpgradeLevels } from './types';

export type Bay = 'sell' | 'shop' | 'upgrades' | 'rebirth';
export const bayColor = { sell: 0x52f3b5, shop: 0x47caff, upgrades: 0xffb338, rebirth: 0xd5a1ff };

// This scene borrows the game renderer and its environment. Render only on
// changes to the model, viewport or selection, never a second animation loop.
export function makeShowroom(textures: ProceduralTextures, environment: THREE.Texture | null) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1928);
  scene.environment = environment;
  scene.environmentIntensity = .72;
  const camera = new THREE.OrthographicCamera(-8,8,4,-4,.1,100);
  camera.position.set(0,5.7,13);
  camera.lookAt(0,1.23,0);

  const rig = buildSnowplowTruck(textures);
  rig.headlightConeGroup.visible = false;
  rig.headlightSpotLight.visible = false;
  rig.bladePivot.rotation.y = -.09;
  scene.add(rig.root);
  const sun = new THREE.DirectionalLight(0xffecd2,2.15);
  sun.position.set(-4,7,5);
  const rim = new THREE.DirectionalLight(0x69ceff,3.2);
  rim.position.set(2,4,-4);
  scene.add(sun,rim,new THREE.HemisphereLight(0xe4f6ff,0x787da4,.78));
  const trim = new THREE.MeshBasicMaterial({toneMapped:false});
  const matte = new THREE.MeshStandardMaterial({color:0x1a3044,metalness:.23,roughness:.75});
  const dark = new THREE.MeshStandardMaterial({color:0x081625,roughness:.96});
  const floor = new THREE.MeshStandardMaterial({color:0x304a60,roughness:.6,metalness:.32});
  const cube = new THREE.BoxGeometry();
  function add(shape:THREE.BufferGeometry, mat:THREE.Material, x:number,y:number,z:number) {
    const mesh = new THREE.Mesh(shape,mat);
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  }
  const block = (mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number) =>
    add(cube,mat,x,y,z).scale.set(w,h,d);

  block(dark,0,-.43,0,100,.3,100);
  block(dark,0,6,-6,68,13,1);
  for(let i=-6;i<=9;i++) {
    const x=i*2;
    block(matte,x,3.4,-5.37,1.95,7,.14);
    block(dark,x,3.6,-5.21,1.54,6,.18);
    block(trim,x-.76,3.3,-5.08,.056,4.4,.06);
    for(let j=0;j<5;j++) block(matte,x,1.6+j*.68,-5.1,1.35,.034,.08);
    block(matte,x,.6,-5.08,1.92,.23,.32);
    block(trim,x,1.18,-5.03,1.84,.048,.06);
    block(matte,x,-.265,0,.022,.035,24);
  }
  for(let i=-3;i<=4;i++) block(matte,0,-.265,2*i,48,.035,.022);
  add(new THREE.CylinderGeometry(4.4,4.44,.23,72),matte,0,-.14,0);
  add(new THREE.CylinderGeometry(4.41,4.41,.047,72),trim,0,-.114,0);
  add(new THREE.CylinderGeometry(4.14,4.2,.07,72),floor,0,-.028,0);
  const accent = add(new THREE.RingGeometry(3.77,3.82,80),trim,0,.016,0);
  accent.rotation.x=-Math.PI/2;
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24;
    const marker=add(cube,i%6 ? dark : trim,Math.sin(a)*3.96,.025,Math.cos(a)*3.96);
    marker.scale.set(.036,.012,i%6?.12:.24);
    marker.rotation.y=a;
  }
  const contact = new THREE.MeshBasicMaterial({color:0x07131d, transparent:true,opacity:.42,depthWrite:false});
  for(let i=0;i<3;i++) {
    const shadow = add(new THREE.CircleGeometry(1,48),contact,0,.03+i*.003,0);
    shadow.scale.set(3.35-i*.29,1.93-i*.24,1);
    shadow.rotation.x=-Math.PI/2;
  }
  return {
    scene,
    render(renderer:THREE.WebGLRenderer, aspect:number, bay:Bay, model:RigDef, levels:UpgradeLevels,
      rebirths:number, turn:number, fill:number, fitted:boolean) {
      const span = Math.max(8.25,aspect*4.75,model.bladeScaleX*(5+levels.blade*.93));
      // A narrow desktop embed stacks the showroom above the inventory.
      const stacked = aspect < 1;
      const width = stacked ? Math.max(span, aspect * 18) : span / .48;
      const h = width / aspect;
      camera.left = stacked ? -width / 2 : -span / 2;
      camera.right = width + camera.left;
      camera.top = h * (stacked ? .195 : .5);
      camera.bottom = camera.top - h;
      camera.updateProjectionMatrix();
      trim.color.setHex(bay==='shop' ? model.trimHex : bayColor[bay]);
      rig.setRigPreset(model,fitted);
      rig.setUpgrades(levels.blade,levels.salt,levels.hopper,rebirths);
      rig.root.rotation.y = -.83 + turn * Math.PI/4;
      rig.hopperSnowPile.visible = fill > 0;
      rig.hopperSnowPile.scale.set(.5+fill*.55,.25+fill*1.15,.55+fill*.55);
      rig.hopperSnowPile.position.y=.92+fill*.52;
      const exposure=renderer.toneMappingExposure;
      try {
        renderer.toneMappingExposure = 1.06;
        renderer.render(scene,camera);
      } finally {
        renderer.toneMappingExposure = exposure;
      }
    },
  };
}
