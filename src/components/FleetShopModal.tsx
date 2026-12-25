import { useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, LockKeyhole, Wrench } from 'lucide-react';
import { canFitKit, canUnlockRig, FLEET_RIGS, getRigDef, kitEffect, rigRequirement } from '../game/fleet';
import { computePlowStats } from '../game/rules';
import { Depot, dollars } from './Depot';
import type { DriveProps } from './HudOverlay';

export function TruckKit({snap:s, game}:DriveProps) {
  const rig=getRigDef(s.activeRig);
  const fitted=s.fittedKits.includes(rig.id);
  const required=rigRequirement({...rig,minLevel:rig.minLevel+1},s.rebirths,s.level);
  return <article className="truck-kit">
    <div className="part"><Wrench/><div><small>{rig.id} · Permanent kit</small><h4>{rig.kit.name}{!fitted && ' · '+dollars(rig.kit.cost)}</h4></div></div>
    <p>{kitEffect(rig)} on this truck. Stays fitted after rebirth.</p>
    <button className="primary w-full" disabled={!canFitKit(rig,s)} onClick={()=>game.fitKit(rig.id)}>
      {fitted ? <><Check/>Kit fitted</> : required ? required
        : s.cash<rig.kit.cost ? 'Save '+dollars(rig.kit.cost-s.cash)+' more' : 'Fit kit · '+dollars(rig.kit.cost)}
    </button>
  </article>;
}

export function FleetShopModal({snap:s,game}:DriveProps) {
  const [selected,select] = useState(s.activeRig);
  const index=FLEET_RIGS.findIndex(r=>r.id===selected);
  const truck=getRigDef(selected,s.fittedKits);
  const owned=s.unlockedRigs.includes(selected), active=s.activeRig===selected;
  const eligible=canUnlockRig(truck,s.cash,s.rebirths,s.unlockedRigs,s.level);
  const required=rigRequirement(truck,s.rebirths,s.level);
  const shelf=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const row=shelf.current;
    const item=row?.children[index] as HTMLElement|undefined;
    if(!row || !item) return;
    const align=()=>{
      const visible=Math.max(1,Math.round((row.clientWidth+5)/(item.offsetWidth+5)));
      row.scrollLeft=(row.children[Math.floor(index/visible)*visible] as HTMLElement).offsetLeft;
    };
    align();
    const observer=new ResizeObserver(align);
    observer.observe(row);
    return ()=>observer.disconnect();
  },[index]);
  const stats=computePlowStats(s.upgrades,s.rebirths,selected,s.fittedKits);
  const current=computePlowStats(s.upgrades,s.rebirths,s.activeRig,s.fittedKits);
  const equipped=getRigDef(s.activeRig,s.fittedKits);
  const compare=[
    ['Top speed',stats.maxSpeed*3.6,current.maxSpeed*3.6,0,' km/h'],
    ['Blade',stats.bladeHalfWidth*2,current.bladeHalfWidth*2,2,' m'],
    ['Bag',stats.hopperCapacity,current.hopperCapacity,0,' m³'],
    ['Snow value',truck.valueMult,equipped.valueMult,2,'×'],
    ['Grip',truck.gripMult,equipped.gripMult,2,'×'],
    ['Boost',stats.boostCapacityMult,current.boostCapacityMult,2,'×'],
  ] as const;
  return <Depot snap={s} game={game} title="Truck Shop" subtitle={s.unlockedRigs.length+' / '+FLEET_RIGS.length+' owned · Level '+s.level+' · Rebirth '+s.rebirths} rig={selected}>
    <nav className="fleet-picker" aria-label="Browse trucks">
      <button aria-label="Previous truck" disabled={!index} onClick={()=>select(FLEET_RIGS[index-1].id)}><ChevronLeft/></button>
      <div ref={shelf}>{FLEET_RIGS.map(rig=><button key={rig.id} aria-pressed={rig.id===selected}
        onClick={()=>select(rig.id)}>
        <span>{rig.id}</span>
        <small>{s.unlockedRigs.includes(rig.id) ? rig.id===s.activeRig?'Equipped':'Owned'
          : rig.minRebirths ? 'R'+rig.minRebirths+' · Lv '+rig.minLevel : 'Lv '+rig.minLevel}</small>
      </button>)}</div>
      <button aria-label="Next truck" disabled={index===FLEET_RIGS.length-1} onClick={()=>select(FLEET_RIGS[index+1].id)}><ChevronRight/></button>
    </nav>
    <div className="inventory fleet-info" key={selected}>
      <small>Truck {index+1} / {FLEET_RIGS.length} · {!owned && required && <span className="fleet-rank">You · Lv {s.level} / R{s.rebirths} · </span>}{active ? 'Equipped' : owned ? 'Owned' : dollars(truck.cost)}</small>
      <h3>{truck.name}</h3>
      <p>{truck.tagline}</p>
      <div className="rig-stats">{compare.map(([name,value,base,precision,unit])=>{
        const delta=+(+value.toFixed(precision)-Number(base.toFixed(precision))).toFixed(precision);
        return <div key={name}>{name}<b>{value.toFixed(precision)}{unit}</b>
          {!!delta && <em className={delta>0?'better':'lower'}>{delta>0?'+':''}{delta}</em>}
        </div>;
      })}</div>
      {!active && <p>Compared with your {s.activeRig} using the same workshop upgrades.</p>}
      {active ? <TruckKit snap={s} game={game}/> :
        <article className="kit-summary"><small>Permanent kit · Level {truck.minLevel+1}</small>
          <h4>{truck.kit.name}</h4>{kitEffect(truck)} · {dollars(truck.kit.cost)}
          {s.fittedKits.includes(selected) && ' · Fitted'}
        </article>}
    </div>
    <div className="rig-action">
      <button className="primary w-full" disabled={active || (!owned && !eligible)} onClick={()=>game.selectOrBuyRig(selected)}>
        {active ? <><Check/>Equipped</> : owned ? 'Equip truck' : required ? <><LockKeyhole/>{required}</>
          : eligible ? 'Buy · '+dollars(truck.cost) : 'Save '+dollars(truck.cost-s.cash)+' more'}
      </button>
    </div>
  </Depot>;
}
