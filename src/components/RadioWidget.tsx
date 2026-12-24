import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Radio, SkipForward, Volume2 } from 'lucide-react';
import { RADIO_STATIONS } from '../game/radio';
import { HudSnapshot } from '../game/types';

interface RadioWidgetProps {
  snap: HudSnapshot;
  onTogglePlay: () => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onNextTrack: () => void;
  onSetVolume: (v: number) => void;
}

export function RadioWidget({
  snap,
  onTogglePlay,
  onPrevStation,
  onNextStation,
  onNextTrack,
  onSetVolume,
}: RadioWidgetProps) {
  const [expanded, setExpanded] = useState(false);
  const activePlaying = snap.radioPlaying && !snap.muted;

  return (
    <div className="relative pointer-events-auto flex flex-col items-start">
      {/* Expandable station & volume drawer above the widget */}
      {expanded && (
        <div
          className="mb-1.5 w-56 rounded-xl border border-white/12 p-3 text-[#f7f2e8] shadow-xl"
          style={{ backgroundColor: 'rgba(20, 28, 37, 0.96)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: snap.radioAccent }}
                />
                <span className="text-[11px] font-extrabold truncate text-[#fdf8f0]">
                  {snap.radioStationName}
                </span>
              </div>
              <div className="text-[10px] font-semibold text-[#9ec5e6] truncate mt-0.5">
                {snap.radioTrackTitle}
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Skip Track"
              title="Next Track"
              onClick={(e) => {
                e.currentTarget.blur();
                onNextTrack();
              }}
              className="h-7 w-7 shrink-0 rounded-lg bg-[#283545] hover:bg-[#36475c] flex items-center justify-center cursor-pointer text-[#fde68a]"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-[#9ec5e6] shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={snap.radioVolume}
              aria-label="Radio Volume"
              onChange={(e) => onSetVolume(parseFloat(e.target.value))}
              className="w-full h-1.5 accent-[#f5b027] cursor-pointer"
            />
            <span className="w-7 text-right text-[10px] font-bold text-[#c2d4e6] tabular-nums">
              {Math.round(snap.radioVolume * 100)}%
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-1 text-[9px] font-bold text-[#7f95ab]">
            <span>{snap.radioStationMood} · {RADIO_STATIONS.length} stations</span>
            {snap.inputDevice === 'keyboard' && <span>Press N</span>}
            {snap.inputDevice === 'gamepad' && <span>D-Pad ◄►</span>}
          </div>
        </div>
      )}

      {/* Sleek compact cab radio deck */}
      <div
        className="flex items-center gap-1 rounded-xl border border-white/10 px-1.5 py-1.5 text-[#f7f2e8] shadow-lg"
        style={{ backgroundColor: 'rgba(22, 30, 39, 0.92)' }}
        role="region"
        aria-label="Cab Lofi Radio"
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={snap.radioPlaying ? 'Pause Radio' : 'Play Radio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePlay();
          }}
          className="h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:bg-[#314152]"
          style={{ backgroundColor: activePlaying ? snap.radioAccent : '#283545', color: activePlaying ? '#161e27' : '#f7f2e8' }}
        >
          {snap.radioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Previous Radio Station"
          onClick={(e) => {
            e.currentTarget.blur();
            onPrevStation();
          }}
          className="h-7 w-6 rounded-md flex items-center justify-center text-[#adc2d6] hover:text-white hover:bg-[#283545] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-expanded={expanded}
          aria-label="Toggle Radio Details"
          onClick={(e) => {
            e.currentTarget.blur();
            setExpanded((v) => !v);
          }}
          className="flex items-center gap-2 px-1.5 h-7 rounded-md hover:bg-[#283545] cursor-pointer min-w-0"
        >
          {/* Animated equalizer bars */}
          <span className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
            <span
              className={`w-[2.5px] h-full rounded-full origin-bottom ${activePlaying ? 'animate-eq-1' : 'scale-y-[0.28] opacity-50'}`}
              style={{ backgroundColor: snap.radioAccent }}
            />
            <span
              className={`w-[2.5px] h-full rounded-full origin-bottom ${activePlaying ? 'animate-eq-2' : 'scale-y-[0.4] opacity-50'}`}
              style={{ backgroundColor: snap.radioAccent }}
            />
            <span
              className={`w-[2.5px] h-full rounded-full origin-bottom ${activePlaying ? 'animate-eq-3' : 'scale-y-[0.25] opacity-50'}`}
              style={{ backgroundColor: snap.radioAccent }}
            />
          </span>

          <span className="flex flex-col items-start leading-none text-left">
            <span className="text-[11px] font-extrabold tabular-nums text-[#fdf8f0] whitespace-nowrap">
              {snap.radioFreq} FM
            </span>
            <span className="text-[9px] font-semibold text-[#9ec5e6] truncate max-w-22 hidden sm:block">
              {snap.radioStationName}
            </span>
          </span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Next Radio Station"
          onClick={(e) => {
            e.currentTarget.blur();
            onNextStation();
          }}
          className="h-7 w-6 rounded-md flex items-center justify-center text-[#adc2d6] hover:text-white hover:bg-[#283545] cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface RadioTrackPopupProps {
  visible: boolean;
  popupKey: number;
  freq: string;
  stationName: string;
  trackTitle: string;
  accent: string;
}

export function RadioTrackPopup({
  visible,
  popupKey,
  freq,
  stationName,
  trackTitle,
  accent,
}: RadioTrackPopupProps) {
  if (!visible || popupKey === 0) return null;

  return (
    <div
      key={popupKey}
      role="status"
      aria-live="polite"
      className="animate-radio-pop pointer-events-none flex items-center gap-2.5 rounded-xl border border-white/15 pl-2.5 pr-3.5 py-2 text-[#f7f2e8] shadow-xl max-w-64"
      style={{ backgroundColor: 'rgba(20, 28, 37, 0.94)' }}
    >
      <div
        className="w-1 self-stretch rounded-full shrink-0"
        style={{ backgroundColor: accent }}
      />
      <Radio className="w-4 h-4 shrink-0" style={{ color: accent }} />
      <div className="min-w-0 leading-tight">
        <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#9ec5e6] truncate">
          Now Playing · {freq} FM
        </div>
        <div className="text-xs font-extrabold text-[#fdf8f0] truncate">
          {trackTitle}
        </div>
        <div className="text-[10px] font-semibold text-[#c2d4e6] truncate">
          {stationName}
        </div>
      </div>
    </div>
  );
}
