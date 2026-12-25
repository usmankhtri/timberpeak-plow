import { Lamp, Home, RotateCcw } from 'lucide-react';
import { circuit, clock, type Run } from '../game/firstDrive';
import type { DriveProps } from './HudOverlay';

export function LanternResults({run,game}: {run:Run;game:DriveProps['game']}) {
  const change = run.seconds - run.previousBest;
  return <div role="dialog" aria-modal="true" aria-label="Lantern Run results" className="shade">
    <div className="lantern-score">
      <div>
        <span><Lamp size={20}/> Lantern Run · {run.lit}/{circuit.length}</span>
        <h2>{run.practice ? 'Practice complete' : run.record ? 'New best!' : 'Valley lit!'}</h2>
        <strong>{clock(run.seconds)}</strong>
        <p>{run.practice ? 'Truck reset used. Finish without a reset to set a record.'
          : !run.previousBest ? 'Your first route record' : change===0 ? 'Matched your best time'
          : Math.abs(change).toFixed(1)+'s '+(change<0?'faster than':'behind')+' your previous best'}</p>
      </div>
      <ol aria-label="Checkpoint times">
        {run.splits.map((time,i)=><li key={i}><span>{i+1}</span>{circuit[i].name}<time>{clock(time)}</time></li>)}
      </ol>
      <footer>
        <button data-lesson-action className="primary" onClick={()=>game.restartShift()}><RotateCcw size={16}/>Retry</button>
        <button className="glass" onClick={()=>game.returnToTitle()}><Home size={16}/>Main menu</button>
      </footer>
    </div>
  </div>;
}
