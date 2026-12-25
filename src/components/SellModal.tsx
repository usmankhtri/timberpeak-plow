import { useState } from 'react';
import { Warehouse, Truck, CheckCircle2, ArrowRight } from 'lucide-react';
import { Depot, Meter, dollars } from './Depot';
import type { DriveProps } from './HudOverlay';

export function SellModal({snap:s,game}:DriveProps) {
  const [bulk,setBulk] = useState(false);
  const [receipt,setReceipt] = useState('');
  const learning = s.lesson === 'sell';
  const sold = s.lesson === 'workshop';
  const load = bulk ? s.siloStored : s.snowLoad;
  const capacity = bulk ? s.siloCapacity : s.hopperCapacity;
  const quote = bulk ? s.siloQuote : s.hopperQuote;
  function sell() {
    if (bulk) game.sellSiloStock();
    else game.sellTruckHopper();
    setReceipt('Sold '+load+' m³  ·  +'+dollars(quote));
  }
  return <Depot snap={s} game={game} title="Sell Station" subtitle={learning ? 'First drive  /  03' : 'Snow exchange'}>
    {sold ? <div className="inventory guided-sale">
      <CheckCircle2 size={32}/><small>Load delivered</small>
      <h3>+{dollars(s.lastPayout)} earned</h3>
      <p>Your truck is empty again. Use cash to buy a wider blade and clear more snow with each pass.</p>
      <button data-lesson-action className="primary" onClick={()=>game.openUpgrades()}>Visit workshop <ArrowRight size={18}/></button>
    </div> : <>
      {!learning && <nav>
        <button aria-pressed={!bulk} onClick={()=>setBulk(false)}><Truck/>Truck</button>
        <button aria-pressed={bulk} onClick={()=>setBulk(true)}><Warehouse/>Silo</button>
      </nav>}
      <div className="inventory">
        <small>{learning ? '03 / 05   ·   Your first sale' : bulk ? 'Stored snow' : 'Snow on board'}</small>
        <h3>{load} / {capacity} m³</h3>
        <Meter label="Snow volume" value={load} max={capacity}/>
        {learning ? <p>Sell the snow you collected. You can use Sell on the road or slow down on the green pad.</p> :
          <p>{bulk ? 'Stored snow stays here between drives. Sell when the price suits you.' : 'Sell now for cash or store the load in your silo for later.'}</p>}
        <div className="price-row"><span>{s.marketLabel} · {s.marketTrend}</span><b>{dollars(Number(s.marketPrice.toFixed(2)))}/m³</b></div>
        {!bulk && s.pendingSaleBonus>0 && <div className="price-row">Bonus included<b>+{dollars(s.pendingSaleBonus)}</b></div>}
        <button data-lesson-action={learning || undefined} className="primary" disabled={!quote} onClick={sell}>
          {quote ? 'Sell '+(bulk?'stock':'load')+' · +'+dollars(quote) : bulk?'Silo empty':'Plow snow to sell'}
        </button>
        {!bulk && !learning && <button className="secondary" disabled={!load || s.siloStored>=s.siloCapacity}
          onClick={()=>{game.storeTruckHopperInSilo();setReceipt('Snow moved into storage');setBulk(true)}}>Store in silo · {s.siloCapacity-s.siloStored} m³ free</button>}
        <b role="status">{receipt}</b>
      </div>
    </>}
  </Depot>;
}
