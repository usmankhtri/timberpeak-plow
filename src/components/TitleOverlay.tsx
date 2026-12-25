import { ArrowLeft, Snowflake, Coins, Wrench, Play, Settings, Trophy, UserCircle2, Timer, BookOpen, Zap, Maximize, Minimize, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InputDeviceKind } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';
import { Crest } from './LoadingScreen';

interface TitleOverlayProps {
  accountsEnabled: boolean;
  cash: number;
  level: number;
  rebirths: number;
  rankTitle: string;
  username: string;
  inputDevice: InputDeviceKind;
  tvSafeMargin: boolean;
  guideDone: boolean;
  best: number;
  onGuide: () => void;
  onRun: () => void;
  onStart: () => void;
  onTimed: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenAccount: () => void;
}


export function FullscreenButton() {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  if (!document.fullscreenEnabled) return null;
  async function toggle() {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen();
      if (matchMedia('(pointer:coarse)').matches) {
        await (screen.orientation as ScreenOrientation & {lock?: (mode: string) => Promise<void>})?.lock?.('landscape');
      }
    } catch { /* Orientation and fullscreen are optional on embedded browsers. */ }
  }
  return <button className="glass" aria-label={full ? 'Exit fullscreen' : 'Fullscreen'} title={full ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggle}>{full ? <Minimize/> : <Maximize/>}</button>;
}

export function TitleOverlay(p: TitleOverlayProps) {
  const [learn, setLearn] = useState(false);
  const gas = p.inputDevice === 'touch' ? 'Gas' : p.inputDevice === 'gamepad' ? 'RT' : 'W or ↑';
  useEffect(() => {
    if (!learn) return;
    const back = (e: KeyboardEvent) => { if (e.key === 'Escape') setLearn(false); };
    window.addEventListener('keydown', back);
    return () => window.removeEventListener('keydown', back);
  }, [learn]);
  return <section className={'start-screen' + (p.tvSafeMargin ? ' safe' : '')}>
    {learn ? <div className="field-guide">
      <header>
        <button className="glass" aria-label="Back to main menu" onClick={() => setLearn(false)}><ArrowLeft/></button>
        <h1>Your first drive</h1>
      </header>
      <ol>
        <li><Snowflake/><div><b>Plow the road</b>Hold {gas} to fill the 5 m³ training bag with fresh snow.</div></li>
        <li><Coins/><div><b>Sell your load</b>When full, choose Sell to teleport to the scale and get paid.</div></li>
        <li><Wrench/><div><b>Upgrade the truck</b>Fit a wider blade. Every third full delivery earns an $80 bonus.</div></li>
      </ol>
      <button autoFocus className="primary" onClick={p.onGuide}><Play size={18} fill="currentColor"/>Start guided drive</button>
    </div> : <div className="title-actions">
      <h1><Crest/></h1>
      <p className="sr-only">Free 3D snowplow game. Clear roads, sell snow and unlock eight trucks. Play a timed shift or collect crystals in Powder Rush.</p>
      <button data-start="true" className="primary launch" onClick={p.onStart}>
        <Play fill="currentColor"/><span>Play</span>
        <small>{p.guideDone ? 'Free drive' : 'Guided first drive'}</small><ChevronRight/>
      </button>
      <div className="modes">
        <button className="glass" onClick={p.onTimed}><Timer/><span><span>Timed Shift</span><small>Clear the roads</small></span></button>
        <button className="glass" onClick={p.onRun}><Zap/><span><span>Powder Rush</span><small>{p.best ? 'Best ' + p.best.toLocaleString() : '60s crystal chase'}</small></span></button>
      </div>
      <button className="learn" onClick={() => setLearn(true)}><BookOpen size={18}/>{p.guideDone ? 'Replay tutorial' : 'How to play'}{p.inputDevice === 'gamepad' && '  /  A to drive'}</button>
    </div>}
    <nav className="title-nav" aria-label="Game options">
      {p.accountsEnabled && <button className="glass" data-account title={p.username || 'Sign In'} onClick={p.onOpenAccount}><UserCircle2/><span className="truncate">{p.username || 'Sign In'}</span></button>}
      {p.accountsEnabled && <button className="glass" data-board aria-label="Leaderboard" title="Leaderboard" onClick={p.onOpenLeaderboard}><Trophy/></button>}
      <FullscreenButton/>
      <button className="glass" aria-label="Settings" title="Settings" onClick={p.onOpenSettings}><Settings/></button>
    </nav>
    <aside className="driver">
      {__PLATFORM__ === 'standalone' && <PWAInstallButton compact/>}
      <div className="glass"><b>LV {p.level}</b>{p.rankTitle}<i/>${p.cash.toLocaleString()}</div>
    </aside>
  </section>;
}
