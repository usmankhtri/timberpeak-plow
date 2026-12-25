import { crystals,type Run } from '../game/rush';
import { InputDeviceKind } from '../game/types';
import {
  REBIRTH_ZONE,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  UPGRADE_ZONE,
} from '../game/townLayout';
import { MAP_SIZE, ValleyTerrainLayers, toMap } from './mapSvgLayers';

const dots=crystals.map(({x,z})=>'M'+toMap(x)+' '+toMap(z)+'h.01');

interface MinimapProps {
  area?: import('../game/contracts').WorkArea;
  run?: Run|null;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  goldenCoords: Array<{ x: number; z: number }>;
  activeOrderX: number;
  activeOrderZ: number;
  waypoint: { x: number; z: number } | null;
  stormEventActive?: boolean;
  stormEventX?: number;
  stormEventZ?: number;
  stormEventRadius?: number;
  inputDevice: InputDeviceKind;
  onOpenMap: () => void;
}

export function Minimap({
  area, run,
  playerX,
  playerZ,
  playerHeading,
  goldenCoords,
  activeOrderX,
  activeOrderZ,
  waypoint,
  stormEventActive,
  stormEventX = 0,
  stormEventZ = 0,
  stormEventRadius = 12,
  inputDevice,
  onOpenMap,
}: MinimapProps) {
  const mapLabel = inputDevice === 'keyboard' ? 'Map (M)' : inputDevice === 'gamepad' ? 'Map (View)' : 'Map';
  const px = toMap(playerX);
  const pz = toMap(playerZ);
  const rotDeg = (-playerHeading * 180) / Math.PI + 180;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenMap();
      }}
      className="hidden sm:block pointer-events-auto relative rounded-2xl p-1.5 shadow-xl border border-white/15 hover:border-[#38bdf8]/70 transition-colors cursor-pointer group"
      style={{ backgroundColor: 'rgba(13, 21, 30, 0.9)' }}
      aria-label={`Open Valley ${mapLabel}`}
      title={`Open Valley ${mapLabel}`}
    >
      <div className="relative overflow-hidden rounded-xl border border-white/10">
        <svg viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} className="w-[136px] h-[136px] block">
          <ValleyTerrainLayers detailed={false} />

          {run ? <path d={dots.filter((_,i)=>!run.readyAt[i]).join('')} strokeLinecap="round"
            strokeWidth="15" stroke={run.fever?'#ffc538':'#70f6ff'}/> : <>
          <circle cx={toMap(SELL_ZONE.x)} cy={toMap(SELL_ZONE.z)} r="16" fill="#10b981" stroke="#052e16" strokeWidth="4" />
          <circle cx={toMap(SILO_ZONE.x)} cy={toMap(SILO_ZONE.z)} r="12" fill="#f59e0b" />
          <circle cx={toMap(UPGRADE_ZONE.x)} cy={toMap(UPGRADE_ZONE.z)} r="13" fill="#f97316" />
          <circle cx={toMap(SHOP_ZONE.x)} cy={toMap(SHOP_ZONE.z)} r="12" fill="#0ea5e9" />
          <circle cx={toMap(REBIRTH_ZONE.x)} cy={toMap(REBIRTH_ZONE.z)} r="15" fill="#a855f7" stroke="#fde047" strokeWidth="4" />

          {/* Golden Drift Pips */}
          {goldenCoords.map((g, i) => (
            <circle key={i} cx={toMap(g.x)} cy={toMap(g.z)} r="8.5" fill="#fde047" />
          ))}

          </>}
          {area ? <circle cx={toMap(area.x)} cy={toMap(area.z)} r={toMap(area.radius)-toMap(0)}
            stroke="#ffb923" strokeWidth="8" fill="#ffb92344"/> : <>
          <line
            x1={px}
            y1={pz}
            x2={toMap(activeOrderX)}
            y2={toMap(activeOrderZ)}
            stroke={run ? '#ffbe32' : '#22d3ee'}
            strokeWidth="7"
            strokeDasharray="16 14"
            opacity="0.7"
          />
          <circle cx={toMap(activeOrderX)} cy={toMap(activeOrderZ)} r="20" fill="none" stroke={run ? '#ffbe32' : '#22d3ee'} strokeWidth="7" />
          <circle cx={toMap(activeOrderX)} cy={toMap(activeOrderZ)} r="10" fill={run ? '#ffbe32' : '#22d3ee'} />

          {/* Optional Dynamic Storm Surge Zone */}
          {stormEventActive && (
            <circle
              cx={toMap(stormEventX)}
              cy={toMap(stormEventZ)}
              r={Math.max(24, stormEventRadius * 5.2)}
              fill="rgba(56, 189, 248, 0.22)"
              stroke="#f59e0b"
              strokeWidth="7"
              strokeDasharray="18 10"
            />
          )}

          {/* Custom Waypoint */}
          </>}
          {waypoint && (
            <g>
              <line
                x1={px}
                y1={pz}
                x2={toMap(waypoint.x)}
                y2={toMap(waypoint.z)}
                stroke="#fb7185"
                strokeWidth="7"
                strokeDasharray="14 14"
              />
              <circle cx={toMap(waypoint.x)} cy={toMap(waypoint.z)} r="17" fill="#f43f5e" stroke="#ffffff" strokeWidth="5" />
            </g>
          )}

          {/* Player Arrow + Heading Cone */}
          <g transform={`translate(${px}, ${pz}) rotate(${rotDeg})`}>
            <polygon points="0,0 -44,-82 44,-82" fill="#38bdf8" opacity="0.28" />
            <polygon points="0,-28 20,22 0,10 -20,22" fill="#ef4444" stroke="#ffffff" strokeWidth="6" />
          </g>
        </svg>
        <span className="absolute top-1 left-1.5 text-[9px] font-black text-[#e2e8f0] drop-shadow">
          N
        </span>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2 text-[9.5px] font-bold text-[#c2d4e6]">
        {!run && <span className="text-[#34d399]">● Sell</span>}
        <span style={{color:run ? '#ffbe32' : '#22d3ee'}}>● {area ? 'Job' : run ? 'Crystal' : 'Order'}</span>
        <span className="text-[#93c5fd] group-hover:text-white transition-colors">{mapLabel}</span>
      </div>
    </button>
  );
}
