import { isRoadAt } from './townLayout';

export const DURATION = 60;
export const CHAIN_WINDOW = 5;
export const RUSH_LENGTH = 8;
export const CHARGE = 5;

// Cover interconnected roads, including two faster outside loops. Reject any
// spawn inside a building and keep enough space to see approaching pickups.
const gems: {x:number; z:number}[]=[];
function place(x:number,z:number) {
  if (isRoadAt(x,z) && Math.hypot(x,z-22)>6 && gems.every(g=>Math.hypot(g.x-x,g.z-z)>6))
    gems.push({x,z});
}
for(let x=-22;x<=72;x+=9) place(x,22);
for(let x=-72;x<=72;x+=9) place(x,-13);
for(const x of [-22,0,22]) for(let z=-54;z<=54;z+=9) place(x,z);
for(const r of [54,72]) {
  for(let v=-36;v<=36;v+=9) for(const side of [-1,1]) {
    place(v,r*side);
    place(r*side,v);
  }
  const corner=r===54 ? 16 : 22;
  for(let i=0;i<4;i++) for(let j=0;j<=4;j++) {
    const a=i*Math.PI/2+j*Math.PI/8;
    place((i===1||i===2 ? -1:1)*(r-corner)+corner*Math.cos(a),
      (i>=2 ? -1:1)*(r-corner)+corner*Math.sin(a));
  }
}
export const crystals: ReadonlyArray<Readonly<{x:number;z:number}>>=gems;

export function newRun(previousBest=0) {
  return {seconds:0, remaining:DURATION, score:0, chain:0, bestChain:0, chainTime:0, charge:0,
    fever:0, bursts:0, collected:0, drifts:0, earned:0, record:false, previousBest, finished:false,
    readyAt:crystals.map(()=>0), target:crystals.findIndex(g=>g.x>0 && g.z===22),
    lastGain:0, flash:0};
}
export type Run=ReturnType<typeof newRun>;

export function tickRush(run:Run, elapsed:number, driving:boolean) {
  if(run.finished || (!driving && run.seconds===0)) return false;
  const dt=Math.min(run.remaining,Math.max(0,elapsed));
  run.seconds+=dt;
  run.remaining-=dt;
  run.chainTime=Math.max(0,run.chainTime-dt);
  run.flash=Math.max(0,run.flash-dt);
  run.fever=Math.max(0,run.fever-dt);
  if(!run.chainTime) run.chain=run.charge=0;
  if(run.remaining>0) return false;
  run.finished=true;
  run.record=run.score>run.previousBest;
  run.earned=Math.floor(run.score/22);
  return true;
}

export function collectRush(run:Run, x:number,z:number, heading:number, drifting:boolean) {
  if(run.finished || !run.seconds) return 0;
  const fx=Math.sin(heading), fz=Math.cos(heading);
  let nearest=Infinity, target=-1, gained=0;
  const radius=run.fever>0 ? 6 : 3.8;
  for(let i=0;i<crystals.length;i++) {
    const dx=crystals[i].x-x, dz=crystals[i].z-z;
    const d2=dx*dx+dz*dz;
    if(run.readyAt[i]>run.seconds) continue;
    if(d2<=radius*radius) {
      // A parked truck cannot score from respawns.
      if(run.readyAt[i]!==0) continue;
      run.readyAt[i]=run.seconds+16;
      run.chain++;
      run.bestChain=Math.max(run.chain,run.bestChain);
      run.chainTime=CHAIN_WINDOW;
      run.collected++;
      if(drifting) run.drifts++;
      if(!run.fever && ++run.charge===CHARGE) {
        run.fever=RUSH_LENGTH;
        run.bursts++;
        run.charge=0;
      }
      gained+=(100+(drifting?50:0))*(run.fever ? 3:1);
    } else {
      run.readyAt[i]=0;
      const weighted=d2*(dx*fx+dz*fz < -1 ? 4 : 1);
      if(weighted<nearest) {nearest=weighted;target=i;}
    }
  }
  run.target=target;
  if(gained) {
    run.score+=gained;
    run.lastGain=gained;
    run.flash=.85;
  }
  return gained;
}

export const medals=[1000,3000,6000] as const;
export function rushMedal(score:number) {
  return ['Rookie','Bronze','Silver','Gold'][medals.filter(n=>score>=n).length];
}
