import { useState } from 'react';
import { Warehouse, Truck } from 'lucide-react';
import { Depot, Meter, dollars } from './Depot';
import type { DriveProps } from './HudOverlay';
import { inTraining } from '../game/hauls';

export function SellModal({snap:s, game}: DriveProps) {
  const [bulk,setBulk] = useState(s.siloStored > 0 && s.snowLoad === 0);
  const [receipt,setReceipt] = useState('');
  const load = bulk ? s.siloStored : s.snowLoad;
  const capacity = bulk ? s.siloCapacity : s.hopperCapacity;
  const space = Math.max(0, s.siloCapacity - s.siloStored);
  return <Depot snap={s} game={game} title="Storage silo" subtitle="Snow exchange">
    <nav>
      <button aria-pressed={!bulk} onClick={()=>setBulk(false)}><Truck/>Truck</button>
      <button aria-pressed={bulk} onClick={()=>setBulk(true)}><Warehouse/>Silo</button>
    </nav>
    <div className="inventory">
      <small>{bulk?'Stored snow':'Snow on board'}</small>
      <h3>{load} / {capacity} m³</h3>
      <Meter label="Snow volume" value={load} max={capacity}/>
      <p>{bulk ? 'Stored snow stays here between drives. Trade it when the price suits you.' :
        inTraining(s.lesson) ? 'Finish your first delivery to use storage.' :
        'For a delivery bonus, fill the bag and choose Sell on the road. Storing snow here saves it for later.'}</p>
      <div className="price-row"><span>{s.marketLabel} · {s.marketTrend}</span><b>{dollars(Number(s.marketPrice.toFixed(2)))}/m³</b></div>
      {bulk ? <button className="primary" disabled={!s.siloQuote} onClick={()=>{
        game.sellSiloStock();
        setReceipt('Traded '+load+' m³ · +'+dollars(s.siloQuote));
      }}>{s.siloQuote?'Trade stock · +'+dollars(s.siloQuote):'Silo empty'}</button> :
      <button className="primary" disabled={inTraining(s.lesson) || !load || space<1} onClick={()=>{
        game.storeTruckHopperInSilo();
        setReceipt('Moved '+Math.min(space,load)+' m³ into storage');
        setBulk(true);
      }}>{!space?'Silo full':'Store '+Math.min(space,load)+' m³ in silo'}</button>}
      <b role="status">{receipt}</b>
    </div>
  </Depot>;
}
