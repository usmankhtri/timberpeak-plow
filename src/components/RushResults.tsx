import { Zap, Home, RotateCcw } from 'lucide-react';
import { medals,rushMedal,type Run } from '../game/rush';
import type { DriveProps } from './HudOverlay';

export function RushResults({run,game}: {run:Run;game:DriveProps['game']}) {
  const next=medals.find(n=>n>run.score);
  return <div role="dialog" aria-modal="true" aria-label="Powder Rush results" className="shade">
    <div className="rush-score">
      <div>
        <span><Zap size={20}/>Powder Rush · {rushMedal(run.score)}</span>
        <h2>{run.record ? 'New best!' : 'Time’s up!'}</h2>
        <strong>{run.score.toLocaleString()} pts</strong>
        <p>{next ? (next-run.score).toLocaleString()+' more for '+rushMedal(next) : 'Gold earned!'} · Best {Math.max(run.score,run.previousBest).toLocaleString()}</p>
      </div>
      <ol aria-label="Run stats">
        <li>Crystals<time>{run.collected}</time></li>
        <li>Longest chain<time>{run.bestChain}</time></li>
        <li>Drift pickups<time>{run.drifts}</time></li>
        <li>Triple boosts<time>{run.bursts}</time></li>
        <li>Banked<time>+${run.earned.toLocaleString()}</time></li>
      </ol>
      <footer>
        <button data-lesson-action className="primary" onClick={()=>game.restartShift()}><RotateCcw size={16}/>Retry</button>
        <button className="glass" onClick={()=>game.returnToTitle()}><Home size={16}/>Main menu</button>
      </footer>
    </div>
  </div>;
}
