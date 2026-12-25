import { useState } from 'react';
import { Wrench, Truck, Coins, ClipboardList, Sparkles, Settings, Map, Home, RefreshCw, Play } from 'lucide-react';
import { ShiftSummary } from '../game/types';
import type { DriveProps } from './HudOverlay';
import { FullscreenButton } from './TitleOverlay';
import { AnalogCluster } from './AnalogCluster';

export function PauseModal({ snap: s, game }: DriveProps) {
  const [tab, setTab] = useState('Garage');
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
          {['Garage','Truck','Radio','Controls'].map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
          <button onClick={() => game.openSettings()}><Settings size={16}/>Settings</button>
        </nav>
        <section key={tab}>
          {tab === 'Garage' && <>
            {s.offlineEarned > 0 && <button className="primary mb-3" onClick={() => game.claimOfflineEarnings()}>Claim ${s.offlineEarned} earned away</button>}
            <div className="hub-grid">
              <button className="glass" onClick={() => game.openUpgrades()}><Wrench/>{rewards ? 'Claim quest' : 'Upgrades'}</button>
              <button className="glass" onClick={() => game.openShop()}><Truck/>Trucks</button>
              <button className="glass" onClick={() => game.openSell()}><Coins/>Sell & store</button>
              <button className="glass" onClick={() => game.openContracts()}><ClipboardList/>Contracts</button>
              <button className="glass" onClick={() => game.openMap()}><Map/>Map</button>
              <button className="glass" onClick={() => game.openRebirth()}><Sparkles/>Rebirth</button>
            </div>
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
            <p>Drive through fresh snow with the blade down. Sell a load from the dashboard or slow on the green pad. Spend cash in Garage → Upgrades.</p>
            <p>The blue marker points to a delivery. Plow around it for a tip. In Lantern Run, follow gold rings in order to beat your time.</p>
            {!touch && !pad && <p>M map · C camera · Q blade angle · X height · E interact · P pause · U unstick</p>}
            <button className="primary" onClick={() => game.startShift(true,false,'lesson')}>Restart with tutorial</button>
          </>}
        </section>
      </div>
    </div>
  </div>;
}

interface SummaryModalProps {
  summary: ShiftSummary;
  onNext: () => void;
  onRetry: () => void;
  onTitle: () => void;
  onOpenShop: () => void;
}

export function SummaryModal({ summary, onNext, onRetry, onOpenShop, onTitle }: SummaryModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 25, 34, 0.74)' }}
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Shift Complete' : 'Shift Ended'}
    >
      <div
        className="w-full max-w-md max-h-full overflow-y-auto rounded-2xl border-2 border-[#f5b027]/50 p-6 text-center text-[#f7f2e8] shadow-2xl"
        style={{ backgroundColor: '#1f2a36' }}
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#fcd34d]">
          Storm {summary.stormLevel} {summary.rebirths > 0 ? `· Rebirth ${summary.rebirths}` : ''}
        </div>
        <h2 className="mt-1 text-3xl font-extrabold text-[#fdf8f0]">
          {summary.victory ? 'Roads Cleared!' : 'Shift Complete'}
        </h2>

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
          Bonus +${summary.bonusCash.toLocaleString()} · Bank ${summary.totalCash.toLocaleString()} · Best ${summary.bestScore.toLocaleString()}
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
