import { getContractDef } from '../game/contracts';
import { Award, RotateCw, ShoppingBag, PackageCheck, Star } from 'lucide-react';
import { Check, Truck, Coins, Wrench, Navigation } from 'lucide-react';
import { ArrowBigUp, ChevronLeft, ChevronRight, Map, Pause, Snowflake, Zap } from 'lucide-react';
import type { SnowplowGameEngine } from '../game/engine';
import type { HudSnapshot, InputState } from '../game/types';
import { crystals, CHARGE, CHAIN_WINDOW, RUSH_LENGTH } from '../game/rush';

import { Minimap } from './Minimap';

export interface DriveProps { snap: HudSnapshot; game: SnowplowGameEngine }

function Objective({ snap: s, game }: DriveProps) {
  const { lesson, run, inputDevice } = s;
  const touch = inputDevice === 'touch';
  const pad = inputDevice === 'gamepad';
  const throttle = touch ? 'Gas' : pad ? 'RT' : 'W or ↑';
  const distance = (point: {x: number; z: number}) => Math.round(Math.hypot(point.x - s.playerX, point.z - s.playerZ)) + ' m';
  if (lesson) {
    const steer = touch ? 'hold ◀ or ▶' : pad ? 'move the left stick' : 'press A or D';
    const steps = {
      drive: [1, Truck, 'First haul', 'Hold '+throttle+' to drive over the green arrows.'],
      collect: [2, Snowflake, 'Fill your training bag', s.bladeHeight==='up' ? 'Choose Lower blade.' : 'Keep holding '+throttle+'. Plow '+(s.hopperCapacity-s.snowLoad)+' more m³.'],
      sell: [3, Coins, 'Full bag!', (touch?'Tap Sell':pad?'Press A':'Press Enter or click Sell')+' to teleport to the scale and get paid.'],
      workshop: [4, Wrench, 'Paid +$'+s.lastPayout, 'Open Upgrades to fit a wider blade.'],
      steer: [5, Navigation, 'Leave the depot', 'Hold '+throttle+' and '+steer+' to turn.'],
      done: [5, Check, 'First haul complete!', 'Next, fill your '+s.hopperCapacity+' m³ bag. Earn a $'+s.haulBonus+' bonus on delivery.'],
    } as const;
    const [step,Icon,title,instruction] = steps[lesson];
    return <div className="objective guide">
      <div className="coach-icon"><Icon/></div>
      <span role="status"><b>{step} / 5 · {title}</b>{instruction}
        <span className="lesson-steps" aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={n<=step?'filled':''}/>)}</span>
      </span>
      <button className={lesson==='done'?'primary':'learn'} onClick={()=>game.finishGuide()}>{lesson==='done'?'Drive':'Skip'}</button>
    </div>;
  }
  if (run) {
    const fever=run.fever>0;
    return <div className={'objective rush'+(fever?' triple':'')}>
      <span><b>{Math.ceil(run.remaining)}s · {run.score.toLocaleString()} pts</b>
        {!run.seconds ? 'Hold '+throttle+' · Grab 5 crystals' : fever ? 'Triple points · Infinite boost' :
          run.charge+' / '+CHARGE+' crystals · '+(run.chain ? Math.ceil(run.chainTime)+'s to chain' : 'Chain for ×3')}
        <progress aria-label={fever?'Triple score time':'Chain time'} value={fever ? run.fever : run.chainTime}
          max={fever?RUSH_LENGTH:CHAIN_WINDOW}/>
      </span>
    </div>;
  }
  if (!s.freeRoam) {
    const area = getContractDef(s.activeContractId).area;
    const away = area && Math.hypot(area.x-s.playerX,area.z-s.playerZ)>area.radius+3;
    const instruction = s.snowLoad>=s.hopperCapacity ? 'Sell to keep plowing' :
      s.waypoint ? 'Pin · '+distance(s.waypoint) :
      away ? 'Gold zone · '+distance(area) : 'Plow the gold dots';
    return <div className="objective job">
      <span><b><time>{Math.ceil(s.timeRemaining)}s</time> · {s.activeContractName}</b>
        {instruction} · {s.clearedPct}% / {s.contractTargetPct}%
        <progress aria-label="Job progress" value={s.clearedPct} max={s.contractTargetPct}/>
      </span>
    </div>;
  }
  const full = s.hopperQuote>0;
  return <div className="objective"><span>
    {full ? <><b>Bag full</b>{touch?'Tap Sell':pad?'Press A':'Sell · Enter'} to teleport and unload</>
      : s.waypoint ? <><b>Waypoint</b>{distance(s.waypoint)} away</>
      : s.stormEventActive ? <><b>Storm · {s.stormSeconds}s · ${s.stormEventReward}</b>Plow {s.stormEventName} · {s.stormEventPct}% / 72%</>
      : <><b>Reach the blue marker · +${s.activeOrderTip}</b>{s.activeOrderName} · {s.activeOrderDistM} m</>}
  </span></div>;
}

function TouchPads({snap, game}: DriveProps) {
  const basic = !!snap.lesson;
  const press = (key: keyof InputState, label: string, face: React.ReactNode) => {
    const release = () => game.setTouchInput({ [key]: false });
    return <button className={'glass pedal ' + key} aria-label={label}
      onContextMenu={e => e.preventDefault()}
      onPointerDown={e => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        game.setTouchInput({ [key]: true });
      }}
      onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>
      {face}
    </button>;
  };
  return <>
    <div data-testid="touch-steer-pad" className="drive-left">
      {!basic && press('drift','Drift','Drift')}
      {press('left','Steer left',<ChevronLeft/>)}{press('right','Steer right',<ChevronRight/>)}
    </div>
    <div data-testid="touch-drive-pad" className="drive-right">
      {!basic && press('boost','Boost',<><Zap size={15}/> {Math.round(snap.boostPct)}%</>)}
      {press('backward','Brake and reverse',<>Brake<small>Reverse</small></>)}
      {press('forward','Drive Forward',<><ArrowBigUp fill="currentColor"/>Gas</>)}
    </div>
  </>;
}

export function HudOverlay({snap, game}: DriveProps) {
  const touch = snap.inputDevice === 'touch';
  const light = snap.run && crystals[snap.run.target];
  const area = !snap.freeRoam ? getContractDef(snap.activeContractId).area : undefined;
  const load = Math.floor(snap.snowLoad);
  const canSell = snap.hopperQuote > 0;
  const hints = !!snap.lesson || !!snap.run;
  const caption = snap.settings.audioSubtitles && snap.audioCaption;
  const notice = caption || (!hints && snap.toastText);
  const shortcuts = !snap.run && (!snap.lesson || snap.lesson==='done' || snap.lesson==='workshop');
  const ready = snap.quests.some(q=>!q.claimed && q.progress>=q.target);
  return <div data-lesson={snap.lesson} className={'drive' + (snap.settings.tvSafeMargin ? ' safe' : '')}>
    <div className="drive-top">
      <div className={'hud-menu'+(ready && !hints?' reward-ready':'')}>
        <button className="glass" title="Menu and garage" aria-label="Pause Game" onClick={() => game.togglePause()}><Pause fill="currentColor"/><span>Menu</span></button>
        <button className="glass" aria-label="Valley map" title="Valley map" onClick={() => game.openMap()}><Map/></button>
      </div>
      <Objective snap={snap} game={game}/>
      {snap.run ? <div className="wallet">{snap.run.chain}<small>Chain</small></div> :
        <div className="wallet">${snap.cash.toLocaleString()}<small>{snap.freeRoam ? snap.clearedPct+'% clear' : 'Bank'}</small></div>}
    </div>
    {shortcuts && <nav className="garage-tools" aria-label="Truck shortcuts">
      <button className="tool-parts" title="Upgrades (B)" onClick={()=>game.openUpgrades()}><Wrench/>Upgrades</button>
      {snap.lesson!=='workshop' && <>
        <button className="tool-shop" title="Truck shop (G)" onClick={()=>game.openShop()}><ShoppingBag/>Shop</button>
        <button className="tool-rebirth" title="Rebirth (K)" onClick={()=>game.openRebirth()}><RotateCw/>Rebirth</button>
        <button className="tool-daily" title="Quests and badges (J)" onClick={()=>game.openDriverLog()}><Award/>Quests{ready && <i/>}</button>
      </>}
    </nav>}
    {!hints && !snap.payoutVisible && snap.floatingPopups.map(fp => <b key={fp.id} className="floating-gain"
      style={{left: fp.xPct + '%',top: fp.yPct + '%',color:fp.color}}>{fp.text}</b>)}
    {touch ? <TouchPads snap={snap} game={game}/> : <>
      {!snap.lesson && snap.settings.showMinimap && <div className="mini">
        <Minimap run={snap.run} area={area}
              playerX={snap.playerX}
              playerZ={snap.playerZ}
              playerHeading={snap.playerHeading}
              goldenCoords={snap.goldenCoords}
              activeOrderX={light?.x ?? snap.activeOrderX}
              activeOrderZ={light?.z ?? snap.activeOrderZ}
              waypoint={snap.waypoint}
              stormEventActive={snap.stormEventActive}
              stormEventX={snap.stormEventX}
              stormEventZ={snap.stormEventZ}
              stormEventRadius={snap.stormEventRadius}
              inputDevice={snap.inputDevice}
              onOpenMap={() => game.openMap()}
            />
      </div>}
      {!snap.lesson && <div className="road-keys">
        <b>{snap.inputDevice === 'gamepad' ? 'RT / LT  Drive · LS  Steer' : 'W A S D   Drive · Space  Drift'}</b>
        {snap.inputDevice === 'keyboard' && <span>Shift   Boost · C   Camera</span>}
        <progress aria-label="Boost" max="100" value={snap.boostPct}/>
      </div>}
    </>}
    <div className="dash">
      {snap.lesson && !touch && (snap.lesson==='drive' || snap.lesson==='steer') && <div className="key-hint">
        <kbd>{snap.inputDevice==='gamepad'?'RT':'W'}</kbd>{snap.lesson==='steer' && <b> + {snap.inputDevice==='gamepad'?'Left stick':'A / D'}</b>} Hold to drive
      </div>}
      {snap.run && snap.run.flash>0 && <div className="readout rush-gain">+{snap.run.lastGain} pts{snap.run.lastGain%100 ? ' · Drift' : ''}</div>}
      {canSell ? <button className="sell-ride" aria-label="Sell" onClick={e=>{
        e.currentTarget.blur();
        game.sellTruckHopper();
      }}><Coins/><span>Sell · ${snap.hopperQuote.toLocaleString()}<small>Teleport to scale{touch?'':snap.inputDevice==='gamepad'?' · A':' · Enter'}</small></span></button>
        : snap.payoutVisible && !snap.run ? <div className="sale-ticket" role="status"><PackageCheck/>
          <span>{!snap.lesson && snap.hauls>0 && snap.hauls%3===0 ? 'Triple haul!' : 'Weigh station'}<b>+${snap.lastPayout.toLocaleString()} paid</b></span>
        </div>
        : snap.bladeHeight === 'up' && !snap.run ? <button className="primary" onClick={() => game.setBladeHeight('down')}>Lower blade</button>
        : !hints && snap.zonePrompt==='silo' ? <button className="primary" onClick={()=>game.openSell()}>Storage silo</button>
        : notice && !(snap.run && snap.run.flash>0) ? <div className="readout">{notice}</div>
        : !hints && snap.comboMultiplier > 1 ? <div className="readout">Combo ×{snap.comboMultiplier}</div> : null}
      <div className={'instruments bag'+(canSell?' packed':'')}>
        <span aria-label={'Speed ' + snap.speedKmh + ' km/h'}>{snap.speedKmh} <small>km/h</small></span>
        {!snap.run && <div className="bag-meter">
          <span className="load"><Snowflake size={14}/>{canSell?'Full': 'Bag'} {load}/{snap.hopperCapacity}</span>
          <progress aria-label="Bag capacity" value={load} max={snap.hopperCapacity}/>
        </div>}
        {!hints && <div className="haul-chain" title="Three full loads earn increasing bonuses">
          <span>+${snap.haulBonus}</span>
          <span aria-label={(snap.hauls%3)+' of 3 deliveries'}>{[0,1,2].map(n=><Star key={n} size={12} fill={n<snap.hauls%3?'currentColor':'none'}/>)}</span>
        </div>}
      </div>
    </div>
  </div>;
}
