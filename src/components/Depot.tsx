import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getRigDef } from '../game/fleet';
import type { RigId } from '../game/types';
import type { DriveProps } from './HudOverlay';

export const dollars = (n:number) => '$'+n.toLocaleString('en-US');
export function Meter({value,max,label}:{value:number;max:number;label:string}) {
  return <progress className="bay-meter" aria-label={label} max={max} value={value}/>;
}

type BayProps = DriveProps & {
  title: string;
  subtitle: string;
  children: ReactNode;
  rig?: RigId;
  wider?: boolean;
  onClose?: () => void;
};

export function Depot({snap:s,game,title,subtitle,children,rig=s.activeRig,wider,onClose}:BayProps) {
  const [turn,setTurn] = useState(0);
  useLayoutEffect(() => { game.preview(turn,rig,wider); },[game,turn,rig,wider]);
  return <div className={'bay '+s.phase} role="dialog" aria-modal="true" aria-label={title}>
    <div className="showroom">
      <div><small>Timberpeak / Depot</small><h2>{title}</h2><p>{subtitle}</p></div>
      <div className="turntable">
        <button aria-label="Rotate truck left" onClick={() => setTurn(t=>t-1)}><ChevronLeft/></button>
        <span>{getRigDef(rig).name}<small>{wider ? 'Wider blade preview' : '3D preview'}</small></span>
        <button aria-label="Rotate truck right" onClick={() => setTurn(t=>t+1)}><ChevronRight/></button>
      </div>
    </div>
    <section className="counter">
      <header><b>Balance</b><strong>{dollars(s.cash)}</strong>
        <button aria-label={'Close '+title} onClick={onClose ?? (()=>game.closeOverlayModal())}><X/></button>
      </header>
      {children}
    </section>
  </div>;
}
