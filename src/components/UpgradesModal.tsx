import { useState } from 'react';
import { Gauge, Warehouse, RadioTower, Fuel, Cog, MoveHorizontal, Snowflake, ArrowRight } from 'lucide-react';
import { UPGRADE_DEFS, canPurchaseUpgrade, getUpgradeCost, computePlowStats } from '../game/rules';
import type { UpgradeId, UpgradeLevels } from '../game/types';
import type { DriveProps } from './HudOverlay';
import { TruckKit } from './FleetShopModal';
import { Depot, Meter, dollars } from './Depot';

function getMaxBuyPreview(id: UpgradeId, cash: number, upgrades: UpgradeLevels): { levels: number; cost: number } {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return { levels: 0, cost: 0 };
  let rem = cash;
  let lvl = upgrades[id];
  let bought = 0;
  let spent = 0;
  while (lvl < def.maxLevel) {
    const next = getUpgradeCost(id, lvl);
    if (rem < next) break;
    rem -= next;
    spent += next;
    lvl += 1;
    bought += 1;
  }
  return { levels: bought, cost: spent };
}


export function UpgradesModal({snap:s,game}:DriveProps) {
  const [tab,setTab] = useState('truck');
  const [wider,setWider] = useState(s.lesson==='workshop' && s.upgrades.blade<5);
  const [bought,setBought] = useState(false);
  const learning = s.lesson === 'workshop';
  const quest = s.quests.find(q=>!q.claimed && q.progress>=q.target);
  const blade = UPGRADE_DEFS.find(d=>d.id==='blade')!;
  const level = s.upgrades.blade;
  const cost = getUpgradeCost('blade',level);
  const maxed = level>=blade.maxLevel;
  const width = (extra:number)=> (2*computePlowStats({...s.upgrades,blade:level+extra},s.rebirths,s.activeRig,s.fittedKits).bladeHalfWidth).toFixed(2);
  return <Depot snap={s} game={game} title="Upgrades" wider={wider && !bought}
    subtitle={learning?'First drive  /  04':'Mountain workshop'}>
    {learning ? <div className="inventory guided-upgrade">
      <small>04 / 05   ·   First haul +{dollars(s.lastPayout)}</small>
      <h3>{bought ? 'Blade fitted' : blade.name}</h3>
      <p>{bought || maxed ? 'Your blade cuts a '+width(0)+' m path. Try it on the road.' : 'Clear '+width(1)+' m instead of '+width(0)+' m with each pass.'}</p>
      {!bought && !maxed && <>
        <button className="secondary" aria-pressed={wider} onClick={()=>setWider(v=>!v)}>
          <MoveHorizontal/>{wider?'Show current blade':'Preview wider blade'}
        </button>
        {cost>s.cash ? <><Meter label="Blade savings" value={s.cash} max={cost}/>
          <p>Earn {dollars(cost-s.cash)} more for the {dollars(cost)} blade. Return to Upgrades when ready.</p></>
          : <button data-lesson-action className="primary" onClick={()=>{game.purchaseUpgrade('blade');setBought(true)}}>Fit blade · {dollars(cost)}</button>}
      </>}
      <button data-lesson-action className={bought || maxed || cost>s.cash?'primary':'learn'} onClick={()=>game.practiceSteering()}>
        {bought || maxed || cost>s.cash?'Practice steering':'Keep current blade'} <ArrowRight size={18}/></button>
    </div> : <>
      <nav>
        {([['truck','Truck',Gauge],['depot','Depot',Warehouse],['towers','Towers',RadioTower]] as const).map(([id,label,Icon]) =>
          <button key={id} aria-pressed={tab===id} onClick={()=>{setWider(false);setTab(id)}}><Icon/>{label}</button>)}
      </nav>
      <div className="inventory" key={tab}>
        {tab==='truck' && <TruckKit snap={s} game={game}/>}
        {quest && <button className="secondary" onClick={()=>game.claimQuest(quest.id)}>Claim {dollars(quest.rewardCash)} · {quest.label}</button>}
        {UPGRADE_DEFS.filter(d=>d.tab===tab).map(def=>{
          const lvl=s.upgrades[def.id], max=lvl>=def.maxLevel;
          const price=getUpgradeCost(def.id,lvl);
          const canBuy=canPurchaseUpgrade(def.id,s.cash,s.upgrades);
          const more=getMaxBuyPreview(def.id,s.cash,s.upgrades);
          const Icon=def.id==='blade'? MoveHorizontal : def.id==='engine'? Fuel : tab==='towers'? RadioTower : tab==='depot'? Snowflake : Cog;
          return <article key={def.id}>
            <div className="part"><Icon/><div><h4>{def.name}</h4><small>Lv {lvl}/{def.maxLevel} · {def.perLevelLabel}</small></div></div>
            <p>{def.role}</p>
            {def.id==='blade' && !max && <button className="secondary mb-3 w-full" aria-pressed={wider}
              onClick={()=>setWider(v=>!v)}><MoveHorizontal/>{wider?'Show current blade':'Preview wider blade'} · {width(wider?0:1)} m</button>}
            <div className="purchase">
              <button className="primary" disabled={!canBuy} onClick={()=>{setWider(false);game.purchaseUpgrade(def.id)}}>
                {max?'Fully upgraded':'Buy · '+dollars(price)}
              </button>
              {more.levels>1 && <button className="secondary" onClick={()=>{setWider(false);game.purchaseUpgradeMax(def.id)}}>Max +{more.levels} · {dollars(more.cost)}</button>}
            </div>
          </article>;
        })}
      </div>
    </>}
  </Depot>;
}
