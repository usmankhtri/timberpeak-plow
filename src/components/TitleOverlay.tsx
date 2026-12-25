import { Play, Settings, Trophy, UserCircle2, Timer, BookOpen, Lamp, Maximize, Minimize, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InputDeviceKind } from '../game/types';
import { clock } from '../game/firstDrive';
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
  return <button className="glass" title={full ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggle}>{full ? <Minimize/> : <Maximize/>}</button>;
}

export function TitleOverlay(p: TitleOverlayProps) {
  return <section className={'start-screen' + (p.tvSafeMargin ? ' safe' : '')}>
    <div className="title-actions">
      <h1><Crest/></h1>
      <button data-start="true" className="primary launch" onClick={p.onStart}>
        <Play fill="currentColor"/><span>Play</span>
        <small>{p.guideDone ? 'Free drive' : 'Guided first drive'}</small><ChevronRight/>
      </button>
      <div className="modes">
        <button className="glass" onClick={p.onTimed}><Timer/><span><span>Timed Shift</span><small>Clear the roads</small></span></button>
        <button className="glass" onClick={p.onRun}><Lamp/><span><span>Lantern Run</span><small>{p.best ? 'Best ' + clock(p.best) : 'Light the valley'}</small></span></button>
      </div>
      <button className="learn" onClick={p.onGuide}><BookOpen size={18}/>{p.guideDone ? 'Replay tutorial' : 'How to play'}{p.inputDevice === 'gamepad' && '  /  A to drive'}</button>
    </div>
    <nav className="title-nav" aria-label="Game options">
      {p.accountsEnabled && <button className="glass" onClick={p.onOpenAccount}><UserCircle2/>{p.username || 'Sign In'}</button>}
      {p.accountsEnabled && <button className="glass" title="Leaderboard" onClick={p.onOpenLeaderboard}><Trophy/></button>}
      <FullscreenButton/>
      <button className="glass" aria-label="Settings" title="Settings" onClick={p.onOpenSettings}><Settings/></button>
    </nav>
    <aside className="driver">
      {__PLATFORM__ === 'standalone' && <PWAInstallButton compact/>}
      <div className="glass"><b>LV {p.level}</b>{p.rankTitle}<i/>${p.cash.toLocaleString()}</div>
    </aside>
  </section>;
}
