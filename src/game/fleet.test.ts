import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildBodywork } from './bodywork';
import { FLEET_RIGS, canFitKit, canUnlockRig, getRigDef } from './fleet';
import { createDefaultSave, computePlowStats, parseSave, performRebirthReset, getRebirthCost } from './rules';

test('each rebirth opens a new tier only at the required level and price',()=>{
  assert.deepEqual(FLEET_RIGS.map(r=>r.minRebirths),[0,0,0,1,2,3,4,5]);
  let last=0;
  for(const r of FLEET_RIGS.slice(1)) {
    assert.ok(r.cost>last && r.cost<getRebirthCost(r.minRebirths));
    last=r.cost;
    const can=(cash=r.cost,rebirths=r.minRebirths,level=r.minLevel)=>canUnlockRig(r,cash,rebirths,['pickup'],level);
    assert.ok(can());
    assert.ok(!can(r.cost-1));
    assert.ok(!can(r.cost*100,r.minRebirths,r.minLevel-1));
    if(r.minRebirths) assert.ok(!can(r.cost*100,r.minRebirths-1));
    assert.ok(!canUnlockRig(r,r.cost,r.minRebirths,[r.id],r.minLevel));
  }
});

test('every permanent kit affects its own truck and survives a rebirth',()=>{
  for(const rig of FLEET_RIGS) {
    const save=createDefaultSave();
    save.cash=rig.kit.cost;
    save.level=rig.minLevel+1;
    save.rebirths=rig.minRebirths;
    save.activeRig=rig.id;
    assert.ok(!canFitKit(rig,{...save,unlockedRigs:[]}));
    if(rig.id!=='pickup') save.unlockedRigs.push(rig.id);
    assert.ok(!canFitKit(rig,{...save,level:rig.minLevel}));
    assert.ok(!canFitKit(rig,{...save,cash:save.cash-1}));
    assert.ok(canFitKit(rig,save));
    save.fittedKits.push(rig.id);
    assert.ok(!canFitKit(rig,save));
    const base=computePlowStats(save.upgrades,save.rebirths,rig.id);
    const fitted=computePlowStats(save.upgrades,save.rebirths,rig.id,save.fittedKits);
    const field=({speedMult:'maxSpeed',bladeScaleX:'bladeHalfWidth',boostMult:'boostCapacityMult',
      hopperMult:'hopperCapacity',valueMult:'snowValueMult',gripMult:'normalGrip'} as const)[rig.kit.stat];
    if(field==='hopperCapacity') {
      assert.equal(base[field],rig.id==='pickup'?45:104);
      assert.equal(fitted[field],rig.id==='pickup'?56:135);
    } else {
      assert.ok(Math.abs(fitted[field]-base[field]*(1+rig.kit.percent/100))<1e-8,rig.id);
    }
    assert.ok(fitted[field]>base[field]);
    assert.equal(getRigDef(rig.id)[rig.kit.stat],rig[rig.kit.stat]);
    save.cash=getRebirthCost(save.rebirths);
    const reset=performRebirthReset(save);
    assert.ok(reset.ok);
    const restored=parseSave(JSON.stringify(reset.save));
    assert.equal(restored.activeRig,rig.id);
    assert.deepEqual(restored.fittedKits,[rig.id]);
    assert.equal(restored.cash,0);
  }
});

test('older saves keep previously owned trucks, with no free or duplicate kits',()=>{
  const legacy={cash:25,level:1,rebirths:0,activeRig:'aurora',unlockedRigs:['pickup','aurora']};
  const read=(value:unknown)=>parseSave(JSON.stringify(value));
  assert.equal(read(legacy).activeRig,'aurora');
  assert.deepEqual(read(legacy).fittedKits,[]);
  assert.deepEqual(read({...legacy,fittedKits:['pickup','pickup','unknown','apex']}).fittedKits,['pickup']);
});

test('preview swaps reuse buffers, stay within instance limits and clear all previous bodywork',()=>{
  const parent=new THREE.Group();
  const apply=buildBodywork(parent,parent,parent);
  const batches=parent.children as THREE.InstancedMesh[];
  const count=batches.length;
  const profiles=new Set<string>();
  for(const rig of FLEET_RIGS) {
    for(const kit of [false,true]) {
      apply(rig,kit);
      assert.equal(batches.length,count);
      for(const b of batches) {
        assert.ok(b.count<=b.instanceMatrix.count);
        assert.equal(b.visible,b.count>0);
        if(b.visible) assert.ok(Number.isFinite(b.boundingSphere?.radius));
      }
      if(!kit) profiles.add(batches.map(b=>b.count).join(','));
    }
  }
  assert.equal(profiles.size,FLEET_RIGS.length);
  apply(FLEET_RIGS[0],false);
  assert.ok(batches.every(b=>!b.visible));
});
