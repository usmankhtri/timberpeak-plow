import { useState } from 'react';
import { canUnlockRig, FLEET_RIGS, getRigDef } from '../game/fleet';
import { Depot, dollars, Meter } from './Depot';
import type { DriveProps } from './HudOverlay';

export function FleetShopModal({snap:s,game}:DriveProps) {
  const [selected,select] = useState(s.activeRig);
  const truck=getRigDef(selected);
  const owned=s.unlockedRigs.includes(selected), active=s.activeRig===selected;
  const eligible=canUnlockRig(truck,s.cash,s.rebirths,s.unlockedRigs);
  const threshold=truck.minRebirths > s.rebirths ? Math.ceil(truck.cost*1.15) : truck.cost;
  return <Depot snap={s} game={game} title="Truck Shop" subtitle="Fleet showroom" rig={selected}>
    <nav>{FLEET_RIGS.map(rig=><button key={rig.id} aria-pressed={rig.id===selected} onClick={()=>select(rig.id)}>{rig.id}</button>)}</nav>
    <div className="inventory">
      <small>{active ? 'Equipped' : owned ? 'Owned' : 'Available for '+dollars(truck.cost)}</small>
      <h3>{truck.name}</h3>
      <p>{truck.tagline}</p>
      {([['Speed',truck.speedMult,1.3],['Blade',truck.bladeScaleX,1.45],['Hopper',truck.hopperMult,1.9],['Boost',truck.boostMult,1.45]] as const)
        .map(([label,value,max])=><div key={label} className="spec">{label}<Meter label={label} value={value} max={max}/><b>×{value}</b></div>)}
      {!owned && threshold>truck.cost && !eligible && <p>Requires rebirth {truck.minRebirths} or a balance of {dollars(threshold)}.</p>}
      <button className="primary" disabled={active || (!owned && !eligible)} onClick={()=>game.selectOrBuyRig(selected)}>
        {active?'Equipped':owned?'Equip truck':eligible?'Buy · '+dollars(truck.cost):'Save '+dollars(threshold-s.cash)+' more'}
      </button>
    </div>
  </Depot>;
}
