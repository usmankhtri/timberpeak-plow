import * as THREE from 'three';
import type { RigDef } from './fleet';

// Reuse the same instance buffers when the player browses the fleet.
export function buildBodywork(body:THREE.Group, blade:THREE.Group, chassis:THREE.Group) {
  const steel = new THREE.MeshStandardMaterial({roughness:.39, metalness:.4});
  const lamps = new THREE.MeshBasicMaterial({toneMapped:false});
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5,.5,1,16);
  const pose = new THREE.Object3D();
  const color = new THREE.Color();
  function batch(parent:THREE.Group, shape:THREE.BufferGeometry, material:THREE.Material, size:number) {
    const mesh = new THREE.InstancedMesh(shape,material,size);
    mesh.count=0;
    mesh.castShadow=material===steel;
    parent.add(mesh);
    return mesh;
  }
  const panels=batch(body,cube,steel,100);
  const lights=batch(body,cube,lamps,30);
  const hardware=batch(body,drum,steel,32);
  const tracks=batch(chassis,cube,steel,100);
  const rollers=batch(chassis,drum,steel,28);
  const scoop=batch(blade,cube,steel,32);
  const batches=[panels,lights,hardware,tracks,rollers,scoop];
  function part(mesh:THREE.InstancedMesh) {
    return (paint:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0) => {
      pose.position.set(x,y,z);
      pose.rotation.set(rx,ry,rz);
      pose.scale.set(w,h,d);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count,pose.matrix);
      mesh.setColorAt(mesh.count++,color.setHex(paint));
    };
  }
  const box=part(panels), glow=part(lights), pipe=part(hardware);
  const belt=part(tracks), roller=part(rollers), fin=part(scoop);
  const dark=0x142131, black=0x0b111a, chrome=0xb6cbd3, gold=0xffbf42, ice=0x66faff;
  const half=Math.PI/2;
  let last='';
  return ({id,bodyHex:paint,trimHex:trim}:RigDef, fitted:boolean) => {
    const key=id+Number(fitted);
    if(last===key) return;
    last=key;
    for(const mesh of batches) mesh.count=0;
    const heavy=id==='forge' || id==='titan';
    const cat=id==='lynx' || id==='apex';
    if(id==='ranger' || id==='lynx') {
      box(dark,0,2.31,.71,1.98,.1,.23);
      for(let i=-2;i<=2;i++) {
        pipe(dark,i*.38,2.45,.79,.29,.2,.29,half);
        glow(0xffedac,i*.38,2.45,.9,.18,.15,.035);
      }
    }
    if(id==='lynx') {
      // Rescue cable drum, articulated boom and hanging pulley.
      pipe(dark,0,1.69,-1.18,.79,1.29,.79,0,0,half);
      for(let i=-4;i<=4;i++) pipe(chrome,i*.105,1.69,-1.18,.81,.066,.81,0,0,half);
      box(paint,0,2.27,-1.54,.28,.24,1.77,.65);
      box(dark,0,2.78,-2.42,.21,.18,.74,-.16);
      pipe(gold,0,2.71,-2.76,.29,.26,.29,0,0,half);
      box(chrome,0,2.35,-2.77,.04,.62,.04);
      box(0xec5125,0,2.03,-2.77,.19,.24,.19);
    }
    if(id==='tempest') {
      box(dark,0,2.13,-1.99,2.88,.095,.48,-.17);
      box(trim,0,2.18,-2.18,2.89,.055,.062);
      box(black,0,1.43,1.47,.87,.18,.52,-.1);
      glow(ice,0,1.45,1.738,.75,.05,.025);
    }
    if(id==='apex') {
      box(dark,0,2.38,.05,2.05,.21,1.24);
      box(trim,0,2.5,.08,1.89,.066,1.1);
      box(black,0,2.56,.09,1.58,.08,.94);
      glow(gold,0,2.42,.68,1.79,.072,.044);
      box(trim,0,1.48,1.44,.28,.09,1.04,-.08);
      fin(trim,0,.05,.34,.17,1.08,.21);
    }
    for(const s of [-1,1]) {
      if(id==='ranger') {
        box(dark,s*.86,1.85,-.65,.115,.96,.12,.42);
        box(trim,s*.87,1.84,-1.29,.11,.11,1.47,.46);
        box(trim,s*1.04,1.19,-1.28,.055,.19,1.48);
        box(dark,s*.77,1.63,1.73,.1,.09,.89,.17);
      }
      if(heavy) {
        const height=id==='forge' ? .89 : .55;
        box(paint,s*1.08,1.42,-1.29,.16,height+.54,2.18,0,0,-s*.15);
        box(trim,s*1.18,1.7+height*.5,-1.29,.22,.13,2.31);
        box(dark,s*1.19,1.12,-1.19,.42,.11,2.39);
        for(let j=0;j<5;j++) box(trim,s*1.2,1.42,-2.21+j*.45,.075,height+.5,.08,.11,0,-s*.15);
        box(paint,s*.57,1.44,-2.34,1.13,height+.46,.11);
        if(id==='forge') {
          pipe(dark,s*1.16,2.05,-.59,.25,1.76,.25);
          pipe(trim,s*1.16,2.14,-.59,.28,.69,.28);
          pipe(chrome,s*1.16,2.94,-.59,.31,.14,.31);
          pipe(black,s*1.16,3.016,-.59,.225,.02,.225);
          for(let j=0;j<4;j++) box(dark,s*1.16,1.74,1.11,.08,.08,.78,.22*j);
          box(black,s*.72,1.37,1.54,.17,.35,1.12,-.1);
          glow(gold,s*.72,1.43,2.11,.12,.09,.03);
        }
      }
      if(id==='aurora') {
        box(paint,s*.58,1.75,-1.28,1.16,1.27,1.95);
        box(trim,s*.58,2.4,-1.28,1.19,.12,2.01);
        box(dark,s*1.17,2,-1.29,.06,.49,1.76);
        for(let j=0;j<3;j++) box(0x397994,s*1.207,2,-1.84+j*.55,.02,.38,.47);
        glow(ice,s*1.18,1.57,-1.29,.05,.07,1.76);
        box(trim,s*.56,1.81,-2.27,1.02,1,.06);
        box(paint,s*.56,1.81,-2.31,.9,.88,.04);
        glow(ice,s*.91,2.46,-.37,.34,.16,.15);
      }
      if(cat) {
        // The drive wheels still turn inside the belts. Raised grousers follow
        // both end arcs of the track with smaller road wheels between them.
        const x=s*1.14;
        belt(dark,x,1.07,0,.8,.1,2.95);
        belt(paint,x,1.14,0,.82,.09,2.87);
        for(const end of [-1,1]) {
          belt(black,x,.5+end*.462,.02,.68,.075,2.2);
          for(let j=0;j<12;j++) belt(0x47545d,x,.5+end*.495,-.99+j*.183,.71,.05,.071);
          for(let j=0;j<9;j++) {
            const a=(j+.5)*Math.PI/9;
            belt(0x303c4b,x,.5+.467*Math.cos(a),.02+end*(1.1+.467*Math.sin(a)),.71,.09,.145,end*a);
          }
        }
        for(let j=-1;j<=1;j++) {
          roller(black,x,.347,j*.43,.49,.62,.49,0,0,half);
          roller(trim,x,.347,j*.43,.33,.64,.33,0,0,half);
          roller(dark,x,.347,j*.43,.2,.664,.2,0,0,half);
        }
        belt(trim,s*1.445,.62,0,.054,.083,1.54);
      }
      if(id==='tempest') {
        box(paint,s*.91,1.6,-1.29,.64,.68,1.94,.16);
        pipe(dark,s*.98,1.63,-1.36,.63,1.64,.63,half);
        for(const end of [-1,1]) {
          pipe(trim,s*.98,1.63,-1.36+end*.82,.66,.105,.66,half);
          pipe(black,s*.98,1.63,-1.36+end*.89,.49,.06,.49,half);
        }
        box(trim,s*.91,1.91,-1.85,.1,.54,.14,-.4);
        box(paint,s*1.42,2.13,-1.99,.07,.34,.61,-.27);
        glow(ice,s*.98,1.63,-2.291,.28,.077,.021);
        fin(paint,s*.78,.2,.28,1.56,.52,.074);
        fin(trim,s*.78,.43,.33,1.56,.052,.035);
      }
      if(id==='apex') {
        box(paint,s*1.13,1.53,-1.26,.49,.92,2.02);
        box(trim,s*1.2,2.09,-1.15,.37,.16,2.12,-.1);
        for(let j=0;j<5;j++) {
          box(trim,s*1.39,1.58,-2.01+j*.33,.067,.76,.1,.43);
          box(paint,s*1.16,2.08+j*.08,-2.03+j*.25,.26,.72,.165,-.57);
        }
        glow(gold,s*1.405,1.26,-1.19,.038,.063,1.97);
        box(trim,s*1.1,1.54,1.37,.33,.37,1.27,-.23);
        fin(paint,s*.8,.05,.32,1.48,.91,.18,0,s*.083);
        fin(trim,s*.8,.42,.43,1.48,.11,.081,0,s*.083);
        for(let i=0;i<4;i++) fin(trim,s*(.3+i*.34),-.04,.44-i*.03,.06,.72,.065,0,0,s*.26);
      }
      if(id!=='pickup') {
        fin(trim,s*1.58,.07,.28,.14,.91,.59,0,-s*.21);
        fin(paint,s*1.55,.55,.2,.21,.135,.44);
      }
      if(fitted) {
        box(dark,s*.64,2.37,.88,.68,.19,.18);
        for(let j=0;j<3;j++) glow(gold,s*(.42+j*.215),2.37,.978,.16,.107,.03);
        fin(gold,s*1.36,.595,.24,.39,.07,.18);
        if(id==='pickup' || id==='forge') box(trim,s*1.03,id==='pickup'?1.68:2.27,-1.32,.14,.28,1.7);
      }
    }
    for(const mesh of batches) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  };
}
