import { useState } from 'react';
import { Award, Check, Snowflake, Wrench, Truck, Coins, ClipboardList, Sparkles, Settings, Map, Home, RefreshCw, Play } from 'lucide-react';
import { ShiftSummary } from '../game/types';
import type { DriveProps } from './HudOverlay';
import { FullscreenButton } from './TitleOverlay';
import { AnalogCluster } from './AnalogCluster';

const milestones = [
  ['first_plow','Trailblazer','Plow 100 m³'],
  ['veteran','Alpine Pro','Reach level 5'],
  ['shift_ace','Shift Ace','Earn $600 in a shift'],
  ['tycoon','Depot Tycoon','Earn $2,500 in total'],
  ['snow_boss','Snow Baron','Plow 2,500 m³'],
  ['reborn','Glacier Legend','Complete a rebirth'],
];

function DriverLog({snap:s, game}: DriveProps) {
  const [receipt, setReceipt] = useState('');
  const [view,setView] = useState('Daily quests');
  return <div className="driver-log">
    <div className="log-tabs">
      {['Daily quests','Badges'].map(name => <button className="glass" key={name}
        aria-pressed={view===name} onClick={()=>setView(name)}>{name}
        <small>{name==='Badges' ? s.badges.length+'/'+milestones.length : s.quests.filter(q=>q.claimed).length+'/'+s.quests.length}</small>
      </button>)}
    </div>
    {view === 'Daily quests' ? <>
      <article className="delivery-goal">
        <Coins/><div><strong>Delivery {1+s.hauls%3} of 3 · +${s.haulBonus} next</strong>
          <small>Sell full bags for bonuses. Every third delivery pays an extra $80.</small>
        </div>
      </article>
      <p role="status">{receipt || 'Daily reset at midnight UTC. Claim rewards before the reset.'}</p>
      {s.quests.map(q=>{
        const ready = q.progress>=q.target;
        const xp = Math.round(q.rewardXp*s.rebirthMult);
        return <article key={q.id} className={ready?'complete':''}>
          <div><strong>{q.label}</strong>
            <div><progress aria-label={q.label} value={q.progress} max={q.target}/>
              <small>{Math.floor(q.progress)} / {q.target}</small></div>
            <small>+${q.rewardCash} · +{xp} XP</small>
          </div>
          {q.claimed ? <span><Check size={16}/> Claimed</span>
            : ready ? <button className="primary" onClick={()=>{
              setReceipt(game.claimQuest(q.id) ? 'Collected $'+q.rewardCash+' and '+xp+' XP' : 'New daily quests are ready.');
            }}>Claim</button> : <Snowflake/>}
        </article>;
      })}
    </> : <>
      <p>{s.rankTitle} · Level {s.level} · {s.totalSnowCleared.toLocaleString()} m³ plowed</p>
      <div className="milestones">{milestones.map(([id,title,goal])=>{
        const earned = s.badges.some(b=>b.id===id);
        return <article key={id} className={earned?'complete':''}>
          <Award/><div><strong>{title}</strong><small>{earned?'Earned · ':''}{goal}</small></div>
        </article>;
      })}</div>
    </>}
  </div>
}

export function PauseModal({ snap: s, game }: DriveProps) {
  const [tab, setTab] = useState(game.startOnLog ? 'Driver log' : 'Garage');
  const touch = s.inputDevice === 'touch';
  const pad = s.inputDevice === 'gamepad';
  const rewards = s.quests.some(q => !q.claimed && q.progress >= q.target);
  return <div className="shade" role="dialog" aria-modal="true" aria-label="Game paused">
    <div className="panel">
      <header>
        <h2>Paused</h2>
        <span>{s.districtName} · ${s.cash.toLocaleString()}</span>
        <FullscreenButton/>
        <button className="primary" onClick={() => game.resume()}><Play size={16} fill="currentColor"/>Resume</button>
      </header>
      <div className="panel-content">
        <nav aria-label="Pause menu">
          {['Garage','Driver log','Truck','Radio','Controls'].map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}{name==='Driver log' && rewards && <i className="log-dot" aria-label="Rewards ready"/>}</button>)}
          <button onClick={() => game.openSettings()}><Settings size={16}/>Settings</button>
        </nav>
        <section key={tab}>
          {tab === 'Driver log' && <DriverLog snap={s} game={game}/>}
          {tab === 'Garage' && <>
            {s.offlineEarned > 0 && <button className="primary mb-3" onClick={() => game.claimOfflineEarnings()}>Claim ${s.offlineEarned} earned away</button>}
            <div className="hub-grid">
              <button className="glass" onClick={() => game.openUpgrades()}><Wrench/>Upgrades</button>
              <button className="glass" onClick={() => game.openShop()}><Truck/>Trucks</button>
              {!s.run && <button className="glass" onClick={() => game.openSell()}><Coins/>Storage silo</button>}
              <button className="glass" onClick={() => game.openContracts()}><ClipboardList/>Contracts</button>
              <button className="glass" onClick={() => game.openMap()}><Map/>Map</button>
              <button className="glass" onClick={() => game.openRebirth()}><Sparkles/>Rebirth</button>
            </div>
            {s.run && <p>Chain five crystals for triple points. Drift through one for +50. Boost is unlimited while the crystals are gold.</p>}
            <p>Level {s.level} · {s.xp} / {s.xpForNext} XP · {s.clearedPct}% cleared · +${s.shiftCash} this drive</p>
            <div className="pair">
              <button className="glass" onClick={() => game.restartShift()}><RefreshCw/>Restart</button>
              <button className="glass" onClick={() => game.returnToTitle()}><Home/>Main menu</button>
            </div>
          </>}
          {tab === 'Truck' && <div className="cab">
            <AnalogCluster speedKmh={s.speedKmh} boostPct={s.boostPct} isBoosting={s.isBoosting}
              snowLoad={s.snowLoad} hopperCapacity={s.hopperCapacity} autoCashRate={s.autoCashRate}
              pendingSaleBonus={s.pendingSaleBonus} bladeMode={s.bladeMode} bladeHeight={s.bladeHeight}
              snowDepthPct={s.snowDepthPct} cameraMode={s.cameraMode} inputDevice={s.inputDevice}
              onCycleBlade={() => game.cycleBlade()} onCycleBladeHeight={() => game.cycleBladeHeight()}
              onCycleCamera={() => game.cycleCamera()} onReturnDepot={() => {game.returnToDepot(); game.resume();}}/>
            <div>
              <b>{s.weatherLabel} · {s.weatherGripPct}% grip</b>
              <button className="glass" onClick={() => game.toggleWipers()}>Wipers {s.wipersOn ? 'on' : 'auto'}</button>
              <button className="glass" onClick={() => game.honkHorn()}>Horn</button>
              <button className="glass" onClick={() => {game.unstuckTruck(); game.resume();}}>Unstick truck</button>
            </div>
          </div>}
          {tab === 'Radio' && <>
            <h3>{s.radioFreq} · {s.radioStationName}</h3>
            <p>{s.radioTrackTitle}</p>
            <div className="pair">
              <button className="glass" onClick={() => game.prevRadioStation()}>Previous station</button>
              <button className="glass" onClick={() => game.nextRadioStation()}>Next station</button>
              <button className="glass" onClick={() => game.toggleRadio()}>{s.radioPlaying ? 'Stop' : 'Play'} radio</button>
              <button className="glass" onClick={() => game.nextRadioTrack()}>Next track</button>
            </div>
            <button className="learn" onClick={() => game.toggleMute()}>{s.muted ? 'Unmute game' : 'Mute game'}</button>
          </>}
          {tab === 'Controls' && <>
            <h3>First drive</h3>
            <p>{touch ? 'Hold Gas and steer with your left thumb. Hold Brake to reverse.' : pad ? 'Use RT to drive, LT to reverse and the left stick to steer.' : 'Drive with WASD or arrow keys. Hold Space to drift or Shift to boost.'}</p>
            <p>Fill the bag, then choose Sell to teleport to the scale and get paid. The first full bag earns a $145 bonus. Regular deliveries earn $20, $40 and $80 in a repeating cycle.</p>
            <p>Use Upgrades for parts, Shop for trucks and Rebirth for a permanent multiplier. Reach a blue marker for a tip. For timed jobs, clear the dots in the gold zone. In Powder Rush, grab five crystals with less than five seconds between them for eight seconds of triple points and unlimited boost.</p>
            {!touch && !pad && <p>Enter sell · B upgrades · G shop · K rebirth · J quests · M map · C camera · Q blade angle · X height · E interact · P pause · U unstick</p>}
            <button className="primary" onClick={() => game.startShift(true,false,'lesson')}>Restart with tutorial</button>
          </>}
        </section>
      </div>
    </div>
  </div>;
}

interface SummaryModalProps {
  target: number;
  summary: ShiftSummary;
  onNext: () => void;
  onRetry: () => void;
  onTitle: () => void;
  onOpenShop: () => void;
}

export function SummaryModal({ target, summary, onNext, onRetry, onOpenShop, onTitle }: SummaryModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 25, 34, 0.74)' }}
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Shift Complete' : 'Shift Ended'}
    >
      <div
        className="job-result w-full max-w-md max-h-full overflow-y-auto rounded-2xl border-2 border-[#f5b027]/50 p-6 text-center text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#fcd34d]">
          Storm {summary.stormLevel} {summary.rebirths > 0 ? `· Rebirth ${summary.rebirths}` : ''}
        </div>
        <h2 className="mt-1 text-3xl font-extrabold text-[#fdf8f0]">
          {summary.victory ? 'Job complete!' : 'Time’s up'}
        </h2>

        <p className="result-tip">{summary.victory ? 'Target reached' : 'Target '+target+'% · Clear the gold dots inside the ring'}</p>
        <div className="mt-5 grid grid-cols-3 gap-2.5 tabular-nums">
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9ec5e6]">
              Cleared
            </div>
            <div className="text-2xl font-extrabold">{summary.clearedPct}%</div>
          </div>
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#fcd34d]">
              Earned
            </div>
            <div className="text-2xl font-extrabold text-[#fde68a]">${summary.shiftCash.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-[#283545] py-3 px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#f8a5a5]">
              Best Combo
            </div>
            <div className="text-2xl font-extrabold">×{summary.bestCombo}</div>
          </div>
        </div>

        <div className="mt-3 text-xs text-[#adc2d6] tabular-nums">
          Sold {summary.snowSold} m³ · +{summary.xpGained} XP · Lv.{summary.level}
        </div>
        <div className="mt-1 text-xs text-[#9ec5e6] tabular-nums">
          Final sale +${summary.finalSale ?? 0} · Bonus +${summary.bonusCash.toLocaleString()} · Bank ${summary.totalCash.toLocaleString()} · Best ${summary.bestScore.toLocaleString()}
        </div>

        <div className="summary-actions mt-6 grid grid-cols-2 gap-2.5">
          {summary.victory ? (
            <button
              type="button"
              data-start="true"
              onClick={onNext}
              className="primary col-span-2"
            >
              Next Storm
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="primary col-span-2"
            >
              Try Again
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShop}
            className="glass"
          >
            Upgrades
          </button>
          <button className="glass" onClick={onTitle}>
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}
