import * as THREE from 'three';
import type { WorkArea } from './contracts';
import type { SnowField } from './snowField';
import { SNOW_GRID_SIZE } from './types';
import { isRoadAt } from './townLayout';

// Score only road cells. The map, marker positions and timer all refer to
// these same cell centers, including when snowfall covers a cleared lane.
export function workCells(area: WorkArea, field: Pick<SnowField,'gridToWorld'>) {
  const cells: {x:number; z:number}[] = [];
  for (let i = 0; i < SNOW_GRID_SIZE; i++) {
    const x = field.gridToWorld(i);
    if (Math.abs(area.x - x) > area.radius) continue;
    for (let j = 0; j < SNOW_GRID_SIZE; j++) {
      const z = field.gridToWorld(j);
      if (Math.hypot(area.x-x,area.z-z) <= area.radius && isRoadAt(x,z)) cells.push({x,z});
    }
  }
  return cells;
}

export class JobMarkers {
  readonly group = new THREE.Group();
  private dots = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.23,.23,.06,8),
    new THREE.MeshBasicMaterial({color:0xff9f00,toneMapped:false}), 512);
  private ring = new THREE.Mesh(new THREE.RingGeometry(.975,1,80),
    new THREE.MeshBasicMaterial({color:0xffb317,transparent:true,opacity:.88,toneMapped:false}));
  private cells: ReturnType<typeof workCells> = [];
  private matrix = new THREE.Matrix4();

  constructor() {
    this.dots.frustumCulled = false;
    this.ring.rotation.x = -Math.PI/2;
    this.group.add(this.dots,this.ring);
  }

  start(area: WorkArea, field: SnowField) {
    this.group.visible = true;
    this.ring.position.set(area.x,.48,area.z);
    this.ring.scale.setScalar(area.radius);
    this.cells = workCells(area,field);
    this.dots.count = this.cells.length;
    this.cells.forEach(({x,z},i) => this.dots.setMatrixAt(i,this.matrix.makeTranslation(x,.51,z)));
    this.dots.instanceMatrix.needsUpdate = true;
  }

  update(field: SnowField) {
    for (let i=0; i<this.cells.length; i++) {
      const {x,z} = this.cells[i];
      const y = field.sampleSnowDepthAt(x,z) > .24 ? .51 : -5;
      const array = this.dots.instanceMatrix.array;
      if (Math.abs(array[i*16+13]-y) < .001) continue;
      array[i*16+13] = y;
      this.dots.instanceMatrix.needsUpdate = true;
    }
  }
}
