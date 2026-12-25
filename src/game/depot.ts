import * as THREE from 'three';
import { SELL_ZONE, SHOP_ZONE, SILO_ZONE, UPGRADE_ZONE } from './townLayout';

// The service bays stay open along the driving axis. Colored instances share
// a mesh per finish, including their fasteners, curb markings and gantry trim.
export function depotDetails() {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .23 });
  const lit = new THREE.MeshBasicMaterial({toneMapped:false});
  const box = new THREE.BoxGeometry();
  const round = new THREE.CylinderGeometry(.5,.5,1,16);
  const tool = new THREE.Object3D();
  type Part = { matrix:THREE.Matrix4; color:number };
  const steel: Part[] = [], lamps: Part[] = [], drums: Part[] = [];
  const beam = (x:number,y:number,z:number,w:number,h:number,d:number,color:number,
    tilt=0, parts=steel,roll=0) => {
    tool.position.set(x,y,z);
    tool.scale.set(w,h,d);
    tool.rotation.set(tilt,0,roll);
    tool.updateMatrix();
    parts.push({matrix:tool.matrix.clone(),color});
  };
  const navy = 0x233745, dark = 0x11212d, alloy = 0x8899a6, snow = 0xe6f4ff, amber = 0xffb12a;
  const mint = 0x40ffc6, blue = 0x38c6ff;
  // A drive-through scale with grated wheel tracks and traffic signals.
  const {x:sx,z:sz}=SELL_ZONE;
  for (const side of [-1,1]) {
    beam(sx,.135,sz+side*1.32,8.2,.12,.76,navy);
    for(let i=-7;i<=7;i++) beam(sx+i*.53,.21,sz+side*1.32,.12,.05,.73,alloy);
    beam(sx,.19,sz+side*2.8,8.4,.24,.22,dark);
    for(let i=-4;i<=4;i++) beam(sx+i*.9,.32,sz+side*2.8,.51,.045,.18,mint,0,lamps);
    beam(sx- .32,3,sz+side*3.6,.45,1.35,.66,dark);
    for(let i=0;i<3;i++) beam(sx-.56,3.44-i*.43,sz+side*3.6,.085,.3,.3,i===2?mint:0x63332a,0,lamps);
    beam(sx,4.17,sz+side*3.06,.37,1.68,.31,alloy,side*.75);
    beam(sx,2.4,sz+side*3.6,5.8,.24,.28,navy);
    for(const v of [-1,1]) {
      beam(sx+v*2.86,1.24,sz+side*3.6,.3,2.45,.3,navy);
      for(let j=0;j<3;j++) beam(sx+v*2.86,.45+j*.42,sz+side*3.6,.33,.18,.33,amber);
    }
  }
  // Workshop lift, hydraulic arms, safety stripes and a tool chest.
  const {x:ux,z:uz}=UPGRADE_ZONE;
  for(const side of [-1,1]) {
    const x=ux+3.95*side;
    beam(x,.37,uz,1.24,.6,2.6,navy);
    beam(x,2.32,uz,.77,4.25,.89,0xd8511b);
    beam(x-side*.41,2.58,uz,.1,3.32,.39,alloy);
    beam(x,4.5,uz,1.02,.24,1.14,dark);
    beam(x,4.72,uz,.42,.27,.42,amber,0,lamps);
    beam(x,1.65,uz+.51,.55,.85,.22,dark);
    for(let j=0;j<3;j++) beam(x,1.87-j*.21,uz+.635,.3,.09,.06,j===1?mint:amber,0,lamps);
    for(const sign of [-1,1]) {
      beam(x-side*.74,.22,uz+sign*.96,1.65,.21,.39,amber);
      beam(x-side*1.47,.38,uz+sign*.96,.48,.19,.48,navy,0,drums);
    }
  }
  beam(ux,4.36,uz,8.2,.29,.55,navy);
  beam(ux,4.29,uz+.3,6.3,.11,.08,amber,0,lamps);
  beam(ux+4.4,.85,uz-2.4,1.18,1.52,2.12,0xb82724);
  for(let i=0;i<5;i++) beam(ux+3.8,.37+i*.26,uz-2.4,.1,.057,1.8,alloy);
  // Showroom apron and blue-lit dealer pylons.
  const {x:tx,z:tz}=SHOP_ZONE;
  for(const side of [-1,1]) {
    const x=tx+side*4.25;
    beam(x,2.15,tz, .55,4.25,.82, navy);
    beam(x,2.22,tz-.445,.22,3.7,.08,blue,0,lamps);
    beam(x,4.27,tz,.8,.13,1.15,snow);
    beam(x,3.81,tz,.45,.34,5.3,navy);
    for(let i=-2;i<=2;i++) beam(x-side*.25,3.78,tz+i,.08,.18,.75,blue,0,lamps);
    for(let i=-3;i<=3;i++) beam(x-side*.68,.21,tz+i,.37,.1,.61,i%2?blue:snow);
  }
  beam(tx,4.04,tz,8.6,.29,.48,navy);
  beam(tx,4.22,tz,8.6,.11,.57,snow);
  // Ducting and fill chute between the storage pad and the existing silo.
  const {x:bx,z:bz}=SILO_ZONE;
  beam(bx+3.65,2.7,bz,1.05,5.35,1.05,alloy,0,drums);
  beam(bx+1.84,5.22,bz,4.4,.82,.82,alloy,0,drums,Math.PI/2);
  beam(bx,4.94,bz,1.22,.82,1.22,amber,0,drums);
  for(let j=0;j<5;j++) beam(bx+3.65,1+j*.82,bz,1.15,.14,1.15,dark,0,drums);
  for (const [parts,geometry,material] of [[steel,box,paint],[lamps,box,lit],[drums,round,paint]] as const) {
    const mesh = new THREE.InstancedMesh(geometry,material,parts.length);
    parts.forEach(({matrix,color},i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new THREE.Color(color));
    });
    mesh.castShadow = mesh.receiveShadow = material===paint;
    group.add(mesh);
  }
  return group;
}

// Ground-level route cues use a single instanced draw in the lesson.
export function trainingLane() {
  const path = new THREE.Shape();
  path.moveTo(-.75,-1.15);
  for(const [x,y] of [[.06,-1.15],[.9,0],[.06,1.15],[-.75,1.15],[.06,0]]) path.lineTo(x,y);
  path.closePath();
  const arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(path),
    new THREE.MeshBasicMaterial({color:0x007c68, toneMapped:false}),5);
  const transform = new THREE.Matrix4().makeRotationX(-Math.PI/2);
  for(let i=0;i<5;i++) arrows.setMatrixAt(i,transform.setPosition(23-i*4,.57,SELL_ZONE.z));
  arrows.visible=false;
  return arrows;
}
