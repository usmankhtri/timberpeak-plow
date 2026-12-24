import { Camera, RotateCcw } from 'lucide-react';
import { getBladeHeightLabel, getCameraLabel } from '../game/rules';
import { BladeAngleMode, BladeHeightMode, CameraAngleMode, InputDeviceKind } from '../game/types';

interface AnalogClusterProps {
  speedKmh: number;
  boostPct: number;
  isBoosting: boolean;
  snowLoad: number;
  hopperCapacity: number;
  autoCashRate: number;
  pendingSaleBonus: number;
  bladeMode: BladeAngleMode;
  bladeHeight: BladeHeightMode;
  snowDepthPct: number;
  cameraMode: CameraAngleMode;
  inputDevice: InputDeviceKind;
  onCycleBlade: () => void;
  onCycleBladeHeight: () => void;
  onCycleCamera: () => void;
  onReturnDepot: () => void;
}

const SPEED_MAX = 80;
const ARC_START_DEG = 135;
const ARC_SWEEP_DEG = 270;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function AnalogCluster({
  speedKmh,
  boostPct,
  isBoosting,
  snowLoad,
  hopperCapacity,
  autoCashRate,
  pendingSaleBonus,
  bladeMode,
  bladeHeight,
  snowDepthPct,
  cameraMode,
  inputDevice,
  onCycleBlade,
  onCycleBladeHeight,
  onCycleCamera,
  onReturnDepot,
}: AnalogClusterProps) {
  const isKb = inputDevice === 'keyboard';
  const isPad = inputDevice === 'gamepad';
  const speedRatio = Math.max(0, Math.min(1, speedKmh / SPEED_MAX));
  const needleDeg = ARC_START_DEG + speedRatio * ARC_SWEEP_DEG;
  const hopperRatio = Math.max(0, Math.min(1, snowLoad / Math.max(1, hopperCapacity)));
  const hopperFull = hopperRatio >= 0.99;
  const boostRatio = Math.max(0, Math.min(1, boostPct / 100));

  const speedBgPath = describeArc(54, 54, 42, ARC_START_DEG, ARC_START_DEG + ARC_SWEEP_DEG);
  const speedValPath =
    speedRatio > 0.005 ? describeArc(54, 54, 42, ARC_START_DEG, ARC_START_DEG + speedRatio * ARC_SWEEP_DEG) : '';

  const boostBgPath = describeArc(54, 54, 33, 215, 325);
  const boostValPath =
    boostRatio > 0.01 ? describeArc(54, 54, 33, 215, 215 + boostRatio * 110) : '';

  const hopperBgPath = describeArc(40, 40, 30, ARC_START_DEG, ARC_START_DEG + ARC_SWEEP_DEG);
  const hopperValPath =
    hopperRatio > 0.005 ? describeArc(40, 40, 30, ARC_START_DEG, ARC_START_DEG + hopperRatio * ARC_SWEEP_DEG) : '';

  const tipPoint = polarToCartesian(54, 54, 34, needleDeg);
  const tailPoint = polarToCartesian(54, 54, 9, needleDeg + 180);

  const heightColor =
    bladeHeight === 'down'
      ? 'text-[#34d399] border-[#10b981]/50 bg-[#0b241d]/90 hover:bg-[#11362c]'
      : bladeHeight === 'skim'
        ? 'text-[#fde68a] border-[#f59e0b]/50 bg-[#2a1f0e]/90 hover:bg-[#3c2d14]'
        : 'text-[#94a3b8] border-white/15 bg-[#121a24]/90 hover:bg-[#1f2c3d]';

  const bladeIconY = bladeHeight === 'up' ? 4 : bladeHeight === 'skim' ? 9 : 13;
  const tiltDeg = bladeMode === 'left' ? -22 : bladeMode === 'right' ? 22 : 0;

  return (
    <div
      className="hidden sm:flex flex-col gap-1.5 rounded-2xl border border-white/10 p-2.5 shadow-2xl pointer-events-auto"
      style={{ backgroundColor: 'rgba(13, 20, 29, 0.88)' }}
    >
      {/* Dials Row */}
      <div className="flex items-center gap-2">
        {/* Hopper Load Dial */}
        <div className="relative flex flex-col items-center">
          <svg width="80" height="80" viewBox="0 0 80 80" aria-label={`Snow load ${Math.round(snowLoad)} of ${hopperCapacity} cubic meters`}>
            <circle cx="40" cy="40" r="37" fill="#0b121b" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
            <path d={hopperBgPath} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" strokeLinecap="round" />
            {hopperValPath && (
              <path
                d={hopperValPath}
                fill="none"
                stroke={hopperFull ? '#fb923c' : '#38bdf8'}
                strokeWidth="6"
                strokeLinecap="round"
              />
            )}
            <text
              x="40"
              y="39"
              textAnchor="middle"
              fill={hopperFull ? '#fb923c' : '#f8fafc'}
              fontSize="16"
              fontWeight="800"
              className="tabular-nums"
            >
              {Math.round(snowLoad)}
            </text>
            <text x="40" y="51" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700" className="tabular-nums">
              /{hopperCapacity} m³
            </text>
            <text
              x="40"
              y="66"
              textAnchor="middle"
              fill={hopperFull ? '#fb923c' : '#7dd3fc'}
              fontSize="7"
              fontWeight="800"
              letterSpacing="0.8"
            >
              {hopperFull ? 'FULL!' : 'HOPPER'}
            </text>
          </svg>
          {(pendingSaleBonus > 0 || autoCashRate > 0) && (
            <div className="mt-0.5 flex items-center gap-1.5 text-[9px] font-bold tabular-nums leading-none">
              {pendingSaleBonus > 0 && <span className="text-[#4ade80]">+${pendingSaleBonus}</span>}
              {autoCashRate > 0 && <span className="text-[#38bdf8]">+${autoCashRate}/s</span>}
            </div>
          )}
        </div>

        {/* Analog Speedometer */}
        <svg width="108" height="108" viewBox="0 0 108 108" aria-label={`Speed ${speedKmh} km/h`}>
          <circle cx="54" cy="54" r="51" fill="#0b121b" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
          <path d={speedBgPath} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5" strokeLinecap="round" />
          {speedValPath && (
            <path
              d={speedValPath}
              fill="none"
              stroke={isBoosting ? '#38bdf8' : '#f59e0b'}
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}

          {/* Tick Marks */}
          {[0, 10, 20, 30, 40, 50, 60, 70, 80].map((v) => {
            const deg = ARC_START_DEG + (v / SPEED_MAX) * ARC_SWEEP_DEG;
            const major = v % 20 === 0;
            const p1 = polarToCartesian(54, 54, major ? 34 : 37, deg);
            const p2 = polarToCartesian(54, 54, 42, deg);
            return (
              <line
                key={v}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={v >= 60 ? '#f87171' : major ? '#e2e8f0' : 'rgba(226,232,240,0.45)'}
                strokeWidth={major ? 1.8 : 1}
              />
            );
          })}

          {/* Inner Boost Arc */}
          <path d={boostBgPath} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" strokeLinecap="round" />
          {boostValPath && (
            <path
              d={boostValPath}
              fill="none"
              stroke={isBoosting ? '#38bdf8' : '#facc15'}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Analog Needle */}
          <line
            x1={tailPoint.x}
            y1={tailPoint.y}
            x2={tipPoint.x}
            y2={tipPoint.y}
            stroke={isBoosting ? '#38bdf8' : '#ef4444'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="54" cy="54" r="4.5" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.5" />

          {/* Digital Readout */}
          <text
            x="54"
            y="77"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="17"
            fontWeight="800"
            className="tabular-nums"
          >
            {speedKmh}
          </text>
          <text x="54" y="88" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700" letterSpacing="0.8">
            KM/H
          </text>
        </svg>
      </div>

      {/* Compact Blade Controls + Snow Depth */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          tabIndex={-1}
          title={isKb ? 'Raise/Lower Blade (X or 1/2/3)' : isPad ? 'Raise/Lower Blade (D-Pad Up)' : 'Raise/Lower Blade'}
          onClick={(e) => {
            e.currentTarget.blur();
            onCycleBladeHeight();
          }}
          className={`flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer transition-colors ${heightColor}`}
        >
          <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
            <line x1="1" y1="16" x2="15" y2="16" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
            <rect x="3" y={bladeIconY} width="10" height="3" rx="1" fill="currentColor" />
            <line x1="8" y1="2" x2="8" y2={bladeIconY} stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.5 1.5" />
          </svg>
          <span>{getBladeHeightLabel(bladeHeight)}{isKb ? ' (X)' : isPad ? ' (↑)' : ''}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          title={isKb ? 'Tilt Blade Angle (Q)' : isPad ? 'Tilt Blade Angle (D-Pad Down)' : 'Tilt Blade Angle'}
          onClick={(e) => {
            e.currentTarget.blur();
            onCycleBlade();
          }}
          className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg border border-white/12 bg-[#141e2b]/90 hover:bg-[#223247] text-[10px] font-extrabold text-[#e2e8f0] cursor-pointer transition-colors"
        >
          <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
            <rect
              x="2"
              y="5"
              width="12"
              height="4"
              rx="1.2"
              fill="#f59e0b"
              transform={`rotate(${tiltDeg} 8 7)`}
            />
          </svg>
          <span className="uppercase">{bladeMode}{isKb ? ' (Q)' : isPad ? ' (↓)' : ''}</span>
        </button>
      </div>

      {/* Depth Bar + Quick Cam/Depot Row */}
      <div className="flex items-center justify-between gap-2 pt-0.5 text-[9.5px] font-bold text-[#94a3b8]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 uppercase tracking-wide">Snow</span>
          <div className="h-1.5 w-12 rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full bg-[#cbd5e1] origin-left transition-transform duration-100"
              style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, snowDepthPct / 100))})` }}
            />
          </div>
          <span className="tabular-nums text-[#e2e8f0]">{snowDepthPct}%</span>
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            tabIndex={-1}
            title={isKb ? `Camera: ${getCameraLabel(cameraMode)} (C)` : isPad ? `Camera: ${getCameraLabel(cameraMode)} (RB)` : `Camera: ${getCameraLabel(cameraMode)}`}
            aria-label="Cycle Camera"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/18 text-[9.5px] font-bold text-[#7dd3fc] cursor-pointer"
          >
            <Camera className="w-3 h-3" />
            {isKb && <span>C</span>}
            {isPad && <span>RB</span>}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title={isKb ? 'Return to Depot (T)' : 'Return to Depot'}
            aria-label="Return to Depot"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnDepot();
            }}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/18 text-[9.5px] font-bold text-[#34d399] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {isKb && <span>T</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
