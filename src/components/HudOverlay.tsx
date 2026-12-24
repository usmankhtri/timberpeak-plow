import {
  ClipboardList,
  CloudSnow,
  DollarSign,
  Map as MapIcon,
  Pause,
  Settings,
  Sparkles,
  Sun,
  Truck,
  Wind,
  Wrench,
} from 'lucide-react';
import { getZonePromptLabel } from '../game/device';
import { HudSnapshot } from '../game/types';
import { AnalogCluster } from './AnalogCluster';
import { Minimap } from './Minimap';
import { RadioTrackPopup, RadioWidget } from './RadioWidget';

interface HudOverlayProps {
  snap: HudSnapshot;
  onOpenSell: () => void;
  onOpenUpgrades: () => void;
  onOpenShop: () => void;
  onOpenRebirth: () => void;
  onOpenContracts: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onTogglePause: () => void;
  onCycleBlade: () => void;
  onCycleBladeHeight: () => void;
  onCycleCamera: () => void;
  onHonkHorn: () => void;
  onClaimOffline: () => void;
  onClaimQuest: (id: string) => void;
  onReturnDepot: () => void;
  onSellHopper: () => void;
  onStoreSilo: () => void;
  onToggleRadio: () => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onNextTrack: () => void;
  onSetRadioVolume: (v: number) => void;
  onTouchControl: (key: 'forward' | 'backward' | 'left' | 'right' | 'drift' | 'boost', pressed: boolean) => void;
}

export function HudOverlay({
  snap,
  onOpenSell,
  onOpenUpgrades,
  onOpenShop,
  onOpenRebirth,
  onOpenContracts,
  onOpenMap,
  onOpenSettings,
  onTogglePause,
  onCycleBlade,
  onCycleBladeHeight,
  onCycleCamera,
  onHonkHorn,
  onClaimOffline,
  onClaimQuest,
  onReturnDepot,
  onSellHopper,
  onStoreSilo,
  onToggleRadio,
  onPrevStation,
  onNextStation,
  onNextTrack,
  onSetRadioVolume,
  onTouchControl,
}: HudOverlayProps) {
  const readyQuest = snap.quests.find((q) => !q.claimed && q.progress >= q.target);
  const showCombo = snap.comboMultiplier > 1 || snap.comboPool > 0;
  const urgentTime = !snap.freeRoam && snap.timeRemaining <= 10;
  const hopperPct = Math.min(100, Math.round((snap.snowLoad / Math.max(1, snap.hopperCapacity)) * 100));
  const hopperFull = hopperPct >= 99;

  const handleZoneClick = () => {
    if (snap.zonePrompt === 'sell') onSellHopper();
    else if (snap.zonePrompt === 'silo') onStoreSilo();
    else if (snap.zonePrompt === 'upgrade') onOpenUpgrades();
    else if (snap.zonePrompt === 'rebirth') onOpenRebirth();
    else if (snap.zonePrompt === 'shop') onOpenShop();
  };

  const isTouch = snap.inputDevice === 'touch';
  const isKb = snap.inputDevice === 'keyboard';
  return (
    <div
      className={`fixed inset-0 z-10 pointer-events-none select-none flex flex-col justify-between p-2.5 sm:p-4 ${
        snap.settings.tvSafeMargin ? 'a11y-tv-safe' : ''
      }`}
      style={
        snap.settings.tvSafeMargin
          ? undefined
          : {
              paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
              paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
              paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
              paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
            }
      }
    >
      {/* 3D-Projected Floating Popups */}
      {snap.floatingPopups.length > 0 && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-20">
          {snap.floatingPopups.map((fp) => (
            <div
              key={fp.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 font-extrabold text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] tabular-nums"
              style={{
                left: `${Math.max(6, Math.min(94, fp.xPct))}%`,
                top: `${Math.max(8, Math.min(88, fp.yPct))}%`,
                color: fp.color,
              }}
            >
              {fp.text}
            </div>
          ))}
        </div>
      )}

      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Minimal Progress & Timer */}
        <div
          className="rounded-xl px-3 py-2 text-[#f7f2e8] shadow-lg shrink-0"
          style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
        >
          <div className="flex items-baseline gap-3 tabular-nums">
            <span className="text-lg sm:text-2xl 2xl:text-3xl font-extrabold leading-none">{snap.clearedPct}%</span>
            <span
              className={`text-sm sm:text-base 2xl:text-lg font-bold leading-none ${
                urgentTime ? 'text-[#f87171]' : snap.freeRoam ? 'text-[#fde68a]' : 'text-[#cbd5e1]'
              }`}
            >
              {snap.freeRoam ? 'Endless Snow' : `${snap.timeRemaining}s`}
            </span>
          </div>

          <div className="mt-1.5 h-1.5 w-24 sm:w-36 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#38bdf8] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.01, Math.min(1, snap.clearedPct / Math.max(1, snap.contractTargetPct)))})` }}
            />
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-[#cbd5e1] tabular-nums">
            {snap.weatherKind === 'sunny' ? (
              <Sun className="w-3 h-3 text-[#fde047] shrink-0" />
            ) : snap.weatherKind === 'blizzard' ? (
              <Wind className="w-3 h-3 text-[#7dd3fc] shrink-0" />
            ) : (
              <CloudSnow className="w-3 h-3 text-[#cbd5e1] shrink-0" />
            )}
            <span className="truncate">{snap.weatherLabel}</span>
            <span className="hidden sm:inline text-[#7dd3fc]">· {snap.weatherGripPct}% grip</span>
          </div>

          {snap.activeOrderName && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="mt-1.5 pointer-events-auto hidden sm:flex items-center justify-between gap-2 w-full text-[10px] font-bold text-[#67e8f9] border-t border-white/10 pt-1 cursor-pointer hover:text-[#cffafe]"
            >
              <span className="truncate">{snap.activeOrderName}</span>
              <span className="shrink-0 tabular-nums">{snap.activeOrderDistM}m · +${snap.activeOrderTip}</span>
            </button>
          )}
        </div>

        {/* Top-Center: Contextual Only */}
        <div className="hidden sm:flex flex-col items-center gap-1.5">
          {showCombo && (
            <div
              className="rounded-xl px-3.5 py-1 text-center shadow-lg tabular-nums"
              style={{ backgroundColor: 'rgba(184, 55, 43, 0.92)' }}
            >
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-xl font-extrabold text-[#fde047]">×{snap.comboMultiplier}</span>
                <span className="text-sm font-bold text-[#fdf8f0]">+${snap.comboPool}</span>
              </div>
              <div className="mt-0.5 h-1 w-24 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full bg-[#fde047] origin-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, snap.comboTimerRatio))})` }}
                />
              </div>
            </div>
          )}

          {snap.zonePrompt !== 'none' && (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleZoneClick}
              className={`pointer-events-auto px-4 py-1.5 rounded-xl font-bold text-xs shadow-lg cursor-pointer ${
                snap.zonePrompt === 'sell'
                  ? 'bg-[#10b981] text-[#052e16] hover:bg-[#34d399]'
                  : snap.zonePrompt === 'silo'
                    ? 'bg-[#f59e0b] text-[#1a222c]'
                    : snap.zonePrompt === 'upgrade'
                      ? 'bg-[#f97316] text-[#1a140c]'
                      : snap.zonePrompt === 'rebirth'
                        ? 'bg-[#9333ea] text-[#fef08a]'
                        : snap.zonePrompt === 'shop'
                          ? 'bg-[#0ea5e9] text-[#082f49]'
                          : 'bg-[#38bdf8] text-[#082f49]'
              }`}
            >
              {getZonePromptLabel(snap.zonePrompt, snap.inputDevice, snap.snowLoad, false)}
            </button>
          )}

          {snap.offlineEarned > 0 && (
            <button
              type="button"
              tabIndex={-1}
              onClick={onClaimOffline}
              className="pointer-events-auto px-3 py-1 rounded-xl bg-[#f59e0b] text-[#1a222c] font-bold text-xs shadow cursor-pointer"
            >
              Claim +${snap.offlineEarned}
            </button>
          )}

          {readyQuest && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onClaimQuest(readyQuest.id)}
              className="pointer-events-auto px-3 py-1 rounded-xl bg-[#10b981] text-[#052e16] font-bold text-xs shadow cursor-pointer"
            >
              Quest +${readyQuest.rewardCash} · Claim
            </button>
          )}

          {snap.stormEventActive && (
            <div
              className="rounded-xl px-3.5 py-1.5 text-center shadow-lg border border-[#38bdf8]/40 text-[#f8fafc] tabular-nums"
              style={{ backgroundColor: 'rgba(15, 29, 44, 0.9)' }}
            >
              <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold">
                <Wind className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span className="text-[#fde68a]">Storm Surge:</span>
                <span>{snap.stormEventName}</span>
                <span className="text-[#34d399]">+${snap.stormEventReward}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[9.5px] font-bold text-[#93c5fd]">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[#38bdf8] origin-left transition-transform duration-150"
                    style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, snap.stormEventPct / 72))})` }}
                  />
                </div>
                <span>{snap.stormEventPct}%</span>
                <span className="text-[#cbd5e1]">· {snap.stormEventDistM}m</span>
              </div>
            </div>
          )}

          {snap.audioCaption && (
            <div
              role="status"
              className="px-3 py-1 rounded-lg text-xs font-extrabold text-[#f8fafc] border border-white/20 shadow"
              style={{ backgroundColor: 'rgba(12, 18, 26, 0.92)' }}
            >
              {snap.audioCaption}
            </div>
          )}

          {snap.toastText && (
            <div
              key={snap.toastKey}
              className="px-3 py-1 rounded-lg text-xs font-bold text-[#1e2935] shadow"
              style={{ backgroundColor: 'rgba(253, 230, 138, 0.94)' }}
            >
              {snap.toastText}
            </div>
          )}
        </div>

        {/* Top-Right: Cash + Minimal Actions */}
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <div
            className="rounded-xl px-3 py-1.5 text-right text-[#fde68a] shadow-lg tabular-nums font-extrabold text-base sm:text-xl 2xl:text-2xl leading-none flex items-center h-9 sm:h-10 2xl:h-11"
            style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
          >
            ${snap.cash.toLocaleString()}
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Contracts"
            title="Contracts"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenContracts();
            }}
            className="hidden sm:flex h-10 w-10 rounded-xl items-center justify-center text-[#7dd3fc] shadow-lg cursor-pointer hover:bg-[#243140]"
            style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
          >
            <ClipboardList className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl flex items-center justify-center text-[#9ec5e6] shadow-lg cursor-pointer hover:bg-[#243140]"
            style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl flex items-center justify-center text-[#f7f2e8] shadow-lg cursor-pointer hover:bg-[#243140]"
            style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right-Edge Station Action Dock */}
      <nav
        aria-label="Station Menus"
        className="station-dock-compact fixed right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 sm:gap-2 pointer-events-auto"
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Sell Station"
          title="Sell Station"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSell();
          }}
          className={`relative w-[54px] h-[48px] sm:w-[62px] sm:h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 font-extrabold text-[9.5px] sm:text-[10px] shadow-[0_3px_0_rgba(0,0,0,0.48)] transition-all active:translate-y-0.5 cursor-pointer ${
            hopperFull
              ? 'bg-[#10b981] text-[#052e16] ring-2 ring-[#fde047]'
              : 'bg-[#0e261f]/92 hover:bg-[#10b981] text-[#6ee7b7] hover:text-[#052e16] border border-[#10b981]/50'
          }`}
        >
          <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="leading-none">Sell</span>
          {hopperFull && (
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-[#fb923c] text-[#1a140c] text-[10px] font-black flex items-center justify-center shadow">
              !
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Upgrades"
          title={isKb ? 'Upgrades (B)' : 'Upgrades'}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenUpgrades();
          }}
          className="w-[54px] h-[48px] sm:w-[62px] sm:h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 font-extrabold text-[9.5px] sm:text-[10px] shadow-[0_3px_0_rgba(0,0,0,0.48)] transition-all active:translate-y-0.5 cursor-pointer bg-[#2a1f12]/92 hover:bg-[#f59e0b] text-[#fde68a] hover:text-[#1a140c] border border-[#f59e0b]/50"
        >
          <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="leading-none">Upgrade</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Truck Shop"
          title={isKb ? 'Truck Shop (G)' : 'Truck Shop'}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop();
          }}
          className="w-[54px] h-[48px] sm:w-[62px] sm:h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 font-extrabold text-[9.5px] sm:text-[10px] shadow-[0_3px_0_rgba(0,0,0,0.48)] transition-all active:translate-y-0.5 cursor-pointer bg-[#0f2438]/92 hover:bg-[#0ea5e9] text-[#7dd3fc] hover:text-[#082f49] border border-[#0ea5e9]/50"
        >
          <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="leading-none">Trucks</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Rebirth Shrine"
          title={isKb ? 'Rebirth Shrine (K)' : 'Rebirth Shrine'}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRebirth();
          }}
          className={`relative w-[54px] h-[48px] sm:w-[62px] sm:h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 font-extrabold text-[9.5px] sm:text-[10px] shadow-[0_3px_0_rgba(0,0,0,0.48)] transition-all active:translate-y-0.5 cursor-pointer ${
            snap.canRebirth
              ? 'bg-[#9333ea] text-[#fef08a] ring-2 ring-[#fbbf24]'
              : 'bg-[#211535]/92 hover:bg-[#9333ea] text-[#d8b4fe] hover:text-[#fef08a] border border-[#a855f7]/50'
          }`}
        >
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="leading-none">Rebirth</span>
          {snap.canRebirth && (
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-[#fbbf24] text-[#1a140c] text-[10px] font-black flex items-center justify-center shadow">
              !
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Valley Map"
          title={isKb ? 'Valley Map (M)' : 'Valley Map'}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenMap();
          }}
          className={`${isTouch ? '' : 'sm:hidden '}w-[54px] h-[48px] sm:w-[62px] sm:h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 font-extrabold text-[9.5px] sm:text-[10px] shadow-[0_3px_0_rgba(0,0,0,0.48)] transition-all active:translate-y-0.5 cursor-pointer bg-[#122634]/92 text-[#67e8f9] border border-[#22d3ee]/50`}
        >
          <MapIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="leading-none">Map</span>
        </button>
      </nav>

      {/* Radio Popup */}
      <div className="fixed top-[62px] right-2.5 sm:right-4 z-20 flex flex-col items-end">
        <RadioTrackPopup
          visible={snap.radioPopupVisible}
          popupKey={snap.radioPopupKey}
          freq={snap.radioFreq}
          stationName={snap.radioStationName}
          trackTitle={snap.radioTrackTitle}
          accent={snap.radioAccent}
        />
      </div>

      {/* Touch Radio & Telemetry Pill (Tucked neatly top-left so both bottom thumbs stay clear) */}
      <div
        className={`${
          isTouch ? 'flex' : 'sm:hidden flex'
        } fixed top-[84px] sm:top-[116px] left-2.5 sm:left-4 z-20 flex-col items-start gap-1.5`}
      >
        <RadioWidget
          snap={snap}
          onTogglePlay={onToggleRadio}
          onPrevStation={onPrevStation}
          onNextStation={onNextStation}
          onNextTrack={onNextTrack}
          onSetVolume={onSetRadioVolume}
        />
        <div
          className="flex items-center gap-2 rounded-lg px-2.5 py-1 text-[10px] font-extrabold tabular-nums text-[#f8fafc] shadow pointer-events-none"
          style={{ backgroundColor: 'rgba(13, 20, 29, 0.82)' }}
        >
          <span>{snap.speedKmh} <span className="text-[#94a3b8]">km/h</span></span>
          <span className="text-white/25">|</span>
          <span className={hopperFull ? 'text-[#fb923c]' : 'text-[#7dd3fc]'}>
            {Math.round(snap.snowLoad)}/{snap.hopperCapacity} m³
          </span>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left: Minimap + Radio (Desktop/Tablet) / Steering (Touch Devices) */}
        <div className="flex items-end gap-2">
          {snap.settings.showMinimap && !isTouch && (
            <Minimap
              playerX={snap.playerX}
              playerZ={snap.playerZ}
              playerHeading={snap.playerHeading}
              goldenCoords={snap.goldenCoords}
              activeOrderX={snap.activeOrderX}
              activeOrderZ={snap.activeOrderZ}
              waypoint={snap.waypoint}
              stormEventActive={snap.stormEventActive}
              stormEventX={snap.stormEventX}
              stormEventZ={snap.stormEventZ}
              stormEventRadius={snap.stormEventRadius}
              inputDevice={snap.inputDevice}
              onOpenMap={onOpenMap}
            />
          )}
          {!isTouch && (
          <div className="hidden sm:block">
            <RadioWidget
              snap={snap}
              onTogglePlay={onToggleRadio}
              onPrevStation={onPrevStation}
              onNextStation={onNextStation}
              onNextTrack={onNextTrack}
              onSetVolume={onSetRadioVolume}
            />
          </div>
          )}

          {isTouch && (
          <div
            data-testid="touch-steer-pad"
            className="touch-pad-compact flex items-center gap-2 pointer-events-auto"
          >
            <button
              type="button"
              aria-label="Steer Left"
              onPointerDown={() => onTouchControl('left', true)}
              onPointerUp={() => onTouchControl('left', false)}
              onPointerCancel={() => onTouchControl('left', false)}
              onPointerLeave={() => onTouchControl('left', false)}
              className="touch-none w-13 h-13 sm:w-15 sm:h-15 rounded-2xl font-extrabold text-xl text-[#f7f2e8] border border-white/15 active:bg-[#f59e0b] active:text-[#111827] shadow-lg"
              style={{ backgroundColor: 'rgba(18, 25, 34, 0.84)' }}
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Steer Right"
              onPointerDown={() => onTouchControl('right', true)}
              onPointerUp={() => onTouchControl('right', false)}
              onPointerCancel={() => onTouchControl('right', false)}
              onPointerLeave={() => onTouchControl('right', false)}
              className="touch-none w-13 h-13 sm:w-15 sm:h-15 rounded-2xl font-extrabold text-xl text-[#f7f2e8] border border-white/15 active:bg-[#f59e0b] active:text-[#111827] shadow-lg"
              style={{ backgroundColor: 'rgba(18, 25, 34, 0.84)' }}
            >
              ▶
            </button>
          </div>
          )}
        </div>

        {/* Mobile Center Zone Prompt */}
        {snap.zonePrompt !== 'none' && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleZoneClick}
            className="sm:hidden pointer-events-auto mb-1 px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-[#10b981] text-[#052e16] shadow"
          >
            {getZonePromptLabel(snap.zonePrompt, snap.inputDevice, snap.snowLoad, true)}
          </button>
        )}

        {/* Touch Driving Controls (Phones portrait/landscape + Tablets/iPads) */}
        {isTouch && (
        <div
          data-testid="touch-drive-pad"
          className="touch-pad-compact flex flex-col items-end gap-1.5 pointer-events-auto"
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Blade Height"
              onClick={onCycleBladeHeight}
              className={`touch-none px-2.5 h-9 rounded-lg font-extrabold text-[10px] border border-white/12 ${
                snap.bladeHeight === 'down'
                  ? 'text-[#34d399]'
                  : snap.bladeHeight === 'skim'
                    ? 'text-[#fde68a]'
                    : 'text-[#cbd5e1]'
              }`}
              style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
            >
              {snap.bladeHeight.toUpperCase()}
            </button>
            <button
              type="button"
              aria-label="Honk Horn"
              onClick={onHonkHorn}
              className="touch-none px-2.5 h-9 rounded-lg font-bold text-[10px] text-[#fde68a] border border-white/12"
              style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
            >
              HORN
            </button>
            <button
              type="button"
              aria-label="Cycle Camera"
              onClick={onCycleCamera}
              className="touch-none px-2.5 h-9 rounded-lg font-bold text-[10px] text-[#7dd3fc] border border-white/12"
              style={{ backgroundColor: 'rgba(18, 25, 34, 0.86)' }}
            >
              CAM
            </button>
            <button
              type="button"
              aria-label="Reverse"
              onPointerDown={() => onTouchControl('backward', true)}
              onPointerUp={() => onTouchControl('backward', false)}
              onPointerCancel={() => onTouchControl('backward', false)}
              onPointerLeave={() => onTouchControl('backward', false)}
              className="touch-none px-2.5 h-9 rounded-lg font-bold text-[10px] text-[#f7f2e8] border border-white/15"
              style={{ backgroundColor: 'rgba(51, 65, 85, 0.92)' }}
            >
              REV
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Drift"
              onPointerDown={() => onTouchControl('drift', true)}
              onPointerUp={() => onTouchControl('drift', false)}
              onPointerCancel={() => onTouchControl('drift', false)}
              onPointerLeave={() => onTouchControl('drift', false)}
              className="touch-none px-3.5 h-12 sm:h-14 rounded-2xl font-bold text-xs sm:text-sm text-[#1e2935] bg-[#f59e0b]/95 shadow-lg"
            >
              DRIFT
            </button>
            <button
              type="button"
              aria-label="Drive Forward"
              onPointerDown={() => onTouchControl('forward', true)}
              onPointerUp={() => onTouchControl('forward', false)}
              onPointerCancel={() => onTouchControl('forward', false)}
              onPointerLeave={() => onTouchControl('forward', false)}
              className="touch-none px-5 h-12 sm:h-14 rounded-2xl font-extrabold text-sm sm:text-base text-[#f7f2e8] bg-[#b8372b]/95 shadow-lg"
            >
              GAS
            </button>
          </div>
        </div>
        )}

        {/* Bottom-Right Desktop/Controller: Minimal Analog Simulator Gauges & Blade Controls */}
        {!isTouch && (
        <AnalogCluster
          speedKmh={snap.speedKmh}
          boostPct={snap.boostPct}
          isBoosting={snap.isBoosting}
          snowLoad={snap.snowLoad}
          hopperCapacity={snap.hopperCapacity}
          autoCashRate={snap.autoCashRate}
          pendingSaleBonus={snap.pendingSaleBonus}
          bladeMode={snap.bladeMode}
          bladeHeight={snap.bladeHeight}
          snowDepthPct={snap.snowDepthPct}
          cameraMode={snap.cameraMode}
          inputDevice={snap.inputDevice}
          onCycleBlade={onCycleBlade}
          onCycleBladeHeight={onCycleBladeHeight}
          onCycleCamera={onCycleCamera}
          onReturnDepot={onReturnDepot}
        />
        )}
      </div>
    </div>
  );
}
