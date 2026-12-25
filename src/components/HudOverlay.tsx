import { getUpgradeCost } from '../game/rules';
import { Check, Truck, Coins, Wrench, Navigation } from 'lucide-react';
import { ArrowBigUp, ChevronLeft, ChevronRight, Map, Pause, Snowflake, Zap } from 'lucide-react';
import type { SnowplowGameEngine } from '../game/engine';
import type { HudSnapshot, InputState } from '../game/types';
import { circuit, clock } from '../game/firstDrive';
import { SELL_ZONE } from '../game/townLayout';
import { Minimap } from './Minimap';

export interface DriveProps { snap: HudSnapshot; game: SnowplowGameEngine }

function Objective({ snap: s, game }: DriveProps) {
  const { lesson, run, inputDevice } = s;
  const touch = inputDevice === 'touch';
  const pad = inputDevice === 'gamepad';
  const throttle = touch ? 'Gas' : pad ? 'RT' : 'W or ↑';
  const distance = (point: {x: number; z: number}) => Math.round(Math.hypot(point.x - s.playerX, point.z - s.playerZ)) + ' m';
  if (lesson) {
    const steer = touch ? 'tap ◀ or ▶' : pad ? 'move the left stick' : 'press A or D';
    const steps = {
      drive: [1, Truck, 'Start your truck', 'Hold '+throttle+' to drive along the green arrows.'],
      collect: [2, Snowflake, 'Collect fresh snow', s.bladeHeight==='up' ? 'Lower your blade first.' : 'Keep driving. Your blade fills the truck automatically.'],
      sell: [3, Coins, 'Turn snow into cash', (touch?'Tap Sell':pad?'Press A':'Press Enter')+' to open the weigh station.'],
      workshop: [4, Wrench, 'First sale complete!', 'Visit the workshop to see what your cash can buy.'],
      steer: [5, Navigation, 'Make a turn', 'Hold '+throttle+' and '+steer+' while moving.'],
      done: [5, Check, 'Ready for the valley', 'Follow the blue arrow to earn a delivery tip. Sell your snow to collect it.'],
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
    const target = circuit[run.lit];
    if (!target) return <div className="objective finish">
      <span role="status"><b>{run.practice ? 'Practice complete' : run.record ? 'New best!' : 'Valley lit!'}</b>{clock(run.seconds)} {run.practice ? '· Reset used' : '· Best ' + clock(s.lanternBest)}</span>
      <button className="primary" onClick={() => game.restartShift()}>Retry</button>
      <button className="learn" onClick={() => game.returnToTitle()}>Menu</button>
    </div>;
    return <div className="objective lantern">
      <span><b>{run.practice && 'Practice · '}{run.lit} / {circuit.length} lit · {clock(run.seconds)}</b>
        <span role="status">{run.lit ? target.name : 'Drive through the gold ring'}</span> · {distance(target)}
      </span>
    </div>;
  }
  if (!s.freeRoam) return <div className="objective"><span><b><time>{Math.ceil(s.timeRemaining)}s</time> · {s.activeContractName}</b>
    Roads cleared {s.clearedPct}% / {s.contractTargetPct}%</span></div>;
  const full = s.snowLoad >= .8 * s.hopperCapacity;
  return <div className="objective"><span>
    {full ? <><b>Sell your snow</b>Green pad · {distance(SELL_ZONE)}</>
      : s.waypoint ? <><b>Waypoint</b>{distance(s.waypoint)} away</>
      : s.stormEventActive ? <><b>Storm · {s.stormEventPct}%</b>{s.stormEventName} · {s.stormEventDistM} m</>
      : <><b>Deliver for a ${s.activeOrderTip} tip</b>{s.activeOrderName} · {s.activeOrderDistM} m</>}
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
  const light = snap.run && circuit[snap.run.lit];
  const load = Math.floor(snap.snowLoad);
  const canSell = load >= 1 && (!snap.lesson || snap.lesson === 'sell');
  const target = getUpgradeCost('blade',0);
  const saving = snap.freeRoam && !snap.run && !snap.lesson && snap.guideDone && !snap.upgrades.blade;
  const hints = !!snap.lesson || !!snap.run;
  const zoneActions = {
    upgrade: ['Upgrade', () => game.openUpgrades()],
    shop: ['Trucks', () => game.openShop()],
    silo: ['Silo', () => game.openSell()],
    rebirth: ['Rebirth', () => game.openRebirth()],
    sell: null, none: null,
  } as const;
  const zone = zoneActions[snap.zonePrompt];
  return <div data-lesson={snap.lesson} className={'drive' + (snap.settings.tvSafeMargin ? ' safe' : '')}>
    <div className="drive-top">
      <div className="hud-menu">
        <button className="glass" title="Menu and garage" aria-label="Pause Game" onClick={() => game.togglePause()}><Pause fill="currentColor"/><span>Menu</span></button>
        <button className="glass" aria-label="Valley map" title="Valley map" onClick={() => game.openMap()}><Map/></button>
      </div>
      <Objective snap={snap} game={game}/>
      <div className="wallet">${snap.cash.toLocaleString()}<small>{snap.clearedPct}% clear</small></div>
    </div>
    {!hints && snap.floatingPopups.map(fp => <b key={fp.id} className="floating-gain"
      style={{left: fp.xPct + '%',top: fp.yPct + '%',color:fp.color}}>{fp.text}</b>)}
    {touch ? <TouchPads snap={snap} game={game}/> : <>
      {!snap.lesson && snap.settings.showMinimap && <div className="mini">
        <Minimap lantern={!!light}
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
      {snap.lesson==='workshop' && <button className="primary" onClick={()=>game.openUpgrades()}>Visit workshop</button>}
      {saving && <button className={snap.cash>=target?'primary':'readout'} onClick={()=>game.openUpgrades()}>
        {snap.cash>=target?'Upgrade your blade':'Blade goal · $'+snap.cash+' / $'+target}
      </button>}
      {snap.bladeHeight === 'up' && !snap.run &&
        <button className="primary" onClick={() => game.setBladeHeight('down')}>Lower blade</button>}
      {snap.settings.audioSubtitles && snap.audioCaption && <div className="readout">{snap.audioCaption}</div>}
      {!hints && (zone ? <button className="primary" onClick={zone[1]}>{zone[0]}</button>
        : snap.toastText ? <div className="readout">{snap.toastText}</div>
        : snap.comboMultiplier > 1 ? <div className="readout">Combo ×{snap.comboMultiplier.toFixed(1)}</div> : null)}
      <div className="instruments">
        <span aria-label={'Speed ' + snap.speedKmh + ' km/h'}>{snap.speedKmh} <small>km/h</small></span>
        <span className="load"><Snowflake size={16}/>{load}/{snap.hopperCapacity}</span>
        {canSell && <button className={snap.lesson === 'sell' ? 'primary' : 'quick-sell'} onClick={() => snap.lesson==='sell'?game.openSell():game.sellTruckHopper()}>Sell</button>}
      </div>
    </div>
  </div>;
}
