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
  const steer = touch ? 'Use the arrows to steer' : pad ? 'Steer with the left stick' : 'Steer with A and D';
  const distance = (point: {x: number; z: number}) => Math.round(Math.hypot(point.x - s.playerX, point.z - s.playerZ)) + ' m';
  if (lesson) {
    const steps = {
      drive: ['1 / 3   First drive', 'Hold ' + (touch ? 'GAS' : pad ? 'RT' : 'W or ↑') + ' to drive forward'],
      collect: ['2 / 3   Collect snow', s.bladeHeight === 'up' ? 'Lower your blade to plow' : 'Keep driving. Your blade collects snow.'],
      sell: ['3 / 3   Cash in', (touch ? 'Tap Sell' : pad ? 'Press A' : 'Press Enter') + ' or slow on green · ' + distance(SELL_ZONE)],
      done: ['First sale complete!', steer + (pad ? '. Press A to finish.' : '. Try a blue delivery.')],
    };
    return <div className="objective guide">
      <span><span className="sr-only" role="status">{steps[lesson][0]} {lesson === 'sell' ? 'Sell your load or slow on the green pad' : steps[lesson][1]}</span>
        <span aria-hidden="true"><b>{steps[lesson][0]}</b>{steps[lesson][1]}</span>
      </span>
      {lesson === 'collect' && s.bladeHeight === 'up'
        ? <button className="primary" onClick={() => game.setBladeHeight('down')}>Lower</button>
        : <button className={lesson === 'done' ? 'primary' : 'learn'} onClick={() => game.finishGuide()}>{lesson === 'done' ? 'Got it' : 'Skip'}</button>}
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
  const canSell = load >= 1 && snap.lesson !== 'drive' && snap.lesson !== 'collect';
  const hints = !!snap.lesson || !!snap.run;
  const zoneActions = {
    upgrade: ['Upgrade', () => game.openUpgrades()],
    shop: ['Trucks', () => game.openShop()],
    silo: ['Silo', () => game.openSell()],
    rebirth: ['Rebirth', () => game.openRebirth()],
    sell: null, none: null,
  } as const;
  const zone = zoneActions[snap.zonePrompt];
  return <div className={'drive' + (snap.settings.tvSafeMargin ? ' safe' : '')}>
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
      {snap.settings.showMinimap && <div className="mini">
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
      <div className="road-keys">
        <b>{snap.inputDevice === 'gamepad' ? 'RT / LT  Drive · LS  Steer' : 'W A S D   Drive · Space  Drift'}</b>
        {snap.inputDevice === 'keyboard' && <span>Shift   Boost · C   Camera</span>}
        <progress aria-label="Boost" max="100" value={snap.boostPct}/>
      </div>
    </>}
    <div className="dash">
      {snap.bladeHeight === 'up' && !snap.run && snap.lesson !== 'collect' &&
        <button className="primary" onClick={() => game.setBladeHeight('down')}>Lower blade</button>}
      {snap.settings.audioSubtitles && snap.audioCaption && <div className="readout">{snap.audioCaption}</div>}
      {!hints && (zone ? <button className="primary" onClick={zone[1]}>{zone[0]}</button>
        : snap.toastText ? <div className="readout">{snap.toastText}</div>
        : snap.comboMultiplier > 1 ? <div className="readout">Combo ×{snap.comboMultiplier.toFixed(1)}</div> : null)}
      <div className="instruments">
        <span aria-label={'Speed ' + snap.speedKmh + ' km/h'}>{snap.speedKmh} <small>km/h</small></span>
        <span className="load"><Snowflake size={16}/>{load}/{snap.hopperCapacity}</span>
        {canSell && <button className={snap.lesson === 'sell' ? 'primary' : 'quick-sell'} onClick={() => game.sellTruckHopper()}>Sell</button>}
      </div>
    </div>
  </div>;
}
