import { useState, useEffect } from 'react';
import { RefreshCw, Trophy, X, UserCircle2 } from 'lucide-react';
import { fetchLeaderboard, type LeaderboardSort } from '../firebase/players';
import type { HudSnapshot } from '../game/types';
import './profile.css';

interface Props {
  currentUid: string | null;
  currentUsername: string;
  snap: HudSnapshot;
  onOpenAccount: () => void;
  onClose: () => void;
}

const tabs=[['lifetimeCash','Earnings'],['rebirths','Rebirths'],['bestScore','Best shift'],['totalSnowCleared','Snow']] as const;
type Board=Awaited<ReturnType<typeof fetchLeaderboard>>;

function metric(key:LeaderboardSort,n:number) {
  const v=Math.floor(n).toLocaleString();
  return key==='totalSnowCleared' ? v+' m³' : key==='rebirths' ? v : '$'+v;
}

export function LeaderboardModal({currentUid,currentUsername,snap,onOpenAccount,onClose}:Props) {
  const [sort,select]=useState<LeaderboardSort>('lifetimeCash');
  const [reload,refresh]=useState(0);
  const [board,setBoard]=useState<Board>();
  const [offline,setOffline]=useState(false);
  useEffect(()=>{
    let active=true;
    setBoard(undefined);
    setOffline(false);
    const timeout=setTimeout(()=>{if(active) setOffline(true)},6500);
    fetchLeaderboard(sort).then(result=>{
      if(!active) return;
      setBoard(result);
      // Firestore may resolve an offline query from an empty local cache.
      setOffline(result.cached && result.rows.length===0);
    }).catch(()=>{if(active) setOffline(true)}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false; clearTimeout(timeout)};
  },[sort,reload]);
  const loading=!board && !offline;
  const place=board?.rows.findIndex(row=>row.uid===currentUid)??-1;
  const retry=()=>{setOffline(false);setBoard(undefined);refresh(r=>r+1)};
  return <div className="shade" role="dialog" aria-modal="true" aria-labelledby="board-title">
    <section className="driver-card board-card">
      <header><Trophy/><h2 id="board-title">Leaderboard</h2>
        <button aria-label="Refresh leaderboard" disabled={loading} onClick={retry}><RefreshCw/></button>
        <button aria-label="Close leaderboard" onClick={onClose}><X/></button>
      </header>
      <nav aria-label="Rank by">{tabs.map(([id,name])=>
        <button key={id} aria-pressed={sort===id} onClick={()=>{if(sort!==id){setBoard(undefined);setOffline(false);select(id)}}}>{name}</button>)}
      </nav>
      <div className="profile-scroll rankings" key={sort} aria-busy={loading}
        role="region" aria-label="Leaderboard results" tabIndex={0}>
        <div role="status" className="board-note">{loading ? 'Getting scores…' : offline ?
          'Rankings unavailable. Your stats are below.' : !board?.rows.length ?
          'No scores yet. Set a driver name to join.' :
          (board.sample ? 'Sample of public scores' : 'Top drivers · All time')+(board.cached ? ' · Cached' : '')}</div>
        {offline && <button className="text-action" onClick={retry}>Try again</button>}
        {board && board.rows.length>0 && <ol aria-label="Ranked drivers">{board.rows.map((row,i)=>
          <li key={row.uid} className={row.uid===currentUid?'mine':''}>
            <span>{i+1}</span><b>{row.username}{row.uid===currentUid && ' · You'}</b>
            <small>Lv {row.level}</small><strong>{metric(sort,row[sort])}</strong>
          </li>)}</ol>}
      </div>
      <footer>
        <div><span>{place>=0&&!board?.sample&&!board?.cached?'#'+(place+1)+' · ':''}{currentUsername||'Your stats'}</span>
        <b>{metric(sort,place>=0 ? board!.rows[place][sort] : snap[sort])}</b></div>
        <button className="glass" onClick={onOpenAccount}><UserCircle2/>{!currentUid?'Sign In':currentUsername?'Profile':'Set name'}</button>
      </footer>
    </section>
  </div>;
}
