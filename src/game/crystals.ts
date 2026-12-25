import * as THREE from 'three';
import { crystals,type Run } from './rush';

// Three shared draws for the entire field. Update positions only on a pickup
// or respawn, using the same buffers across retries.
export function makeCrystals() {
  const group=new THREE.Group();
  const core=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshStandardMaterial({roughness:.24,metalness:.28,flatShading:true}),crystals.length);
  const ringGeo=new THREE.RingGeometry(1.27,1.54,20);
  ringGeo.rotateX(-Math.PI/2);
  const rim=new THREE.InstancedMesh(ringGeo,new THREE.MeshBasicMaterial({toneMapped:false}),crystals.length);
  const stripe=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({toneMapped:false}),crystals.length);
  const m=new THREE.Matrix4();
  const meshes=[core,rim,stripe];
  group.add(...meshes);
  let count=-1, respawn=0, gold=false;
  return {
    group,
    update(run:Run, reduced:boolean) {
      if(!run.seconds || count!==run.collected || run.seconds>=respawn) {
        let n=0;
        respawn=Infinity;
        count=run.collected;
        for(let i=0;i<crystals.length;i++) {
          if(run.readyAt[i]) {
            respawn=Math.min(respawn,run.readyAt[i]);
            continue;
          }
          const {x,z}=crystals[i];
          core.setMatrixAt(n,m.makeScale(.87,1.56,.87).setPosition(x,2.09,z));
          stripe.setMatrixAt(n,m.makeScale(.97,.35,.97).setPosition(x,2.09,z));
          rim.setMatrixAt(n++,m.makeTranslation(x,.63,z));
        }
        for(const mesh of meshes) {
          mesh.count=n;
          mesh.instanceMatrix.needsUpdate=true;
          mesh.computeBoundingSphere();
        }
      }
      if(!run.seconds || gold!==!!run.fever) {
        gold=!!run.fever;
        core.material.color.setHex(gold?0xffa008:0x00cddd);
        core.material.emissive.setHex(gold?0xd35400:0x0063be);
        rim.material.color.setHex(gold?0xffba26:0x41f9ff);
        stripe.material.color.setHex(gold?0xfffc9c:0xe5fffe);
      }
      core.position.y=stripe.position.y=reduced ? 0 : Math.sin(run.seconds*3)*.16;
    }
  };
}
