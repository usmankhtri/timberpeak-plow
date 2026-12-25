import { getContractDef } from '../game/contracts';
import { circuit, type Run } from '../game/firstDrive';
import { SNOW_CELL_SIZE } from '../game/types';
import { useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { WORLD_PLAYABLE_RADIUS } from '../game/types';
import {
  DISTRICT_LABELS,
  MAP_SIZE,
  QUICK_PINS,
  ValleyTerrainLayers,
  scaleLen,
  toMap,
  toWorld,
} from './mapSvgLayers';

interface ValleyMapModalProps {
  jobId?: string;
  fromPause: boolean;
  run: Run | null;
  clearedRoads: () => Array<{x:number; z:number; width:number}>;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  districtName: string;
  goldenCoords: Array<{ x: number; z: number }>;
  activeOrderName: string;
  activeOrderX: number;
  activeOrderZ: number;
  activeOrderTip: number;
  activeOrderDistM: number;
  waypoint: { x: number; z: number } | null;
  stormEventActive?: boolean;
  stormEventName?: string;
  stormEventX?: number;
  stormEventZ?: number;
  stormEventRadius?: number;
  onSetWaypoint: (x: number, z: number) => void;
  onClearWaypoint: () => void;
  onClose: () => void;
}

const MAX_ZOOM = 2.8;
const MIN_ZOOM = 1;

function clampCenter(cx: number, cy: number, zoom: number): { x: number; y: number } {
  const half = MAP_SIZE / (2 * zoom);
  return {
    x: Math.max(half, Math.min(MAP_SIZE - half, cx)),
    y: Math.max(half, Math.min(MAP_SIZE - half, cy)),
  };
}

export function ValleyMapModal({
  jobId, fromPause, run, clearedRoads,
  playerX,
  playerZ,
  playerHeading,
  districtName,
  goldenCoords,
  activeOrderName,
  activeOrderX,
  activeOrderZ,
  activeOrderTip,
  activeOrderDistM,
  waypoint,
  stormEventActive,
  stormEventName,
  stormEventX = 0,
  stormEventZ = 0,
  stormEventRadius = 12,
  onSetWaypoint,
  onClearWaypoint,
  onClose,
}: ValleyMapModalProps) {
  const job = jobId ? getContractDef(jobId) : undefined;
  const area = job?.area;
  const [showCleared, setShowCleared] = useState(true);
  const [roadPath] = useState(() => clearedRoads().map(row =>
    'M' + toMap(row.x) + ' ' + toMap(row.z) + 'h' + scaleLen(row.width)
  ).join(' '));
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<{ x: number; y: number }>({
    x: MAP_SIZE / 2,
    y: MAP_SIZE / 2,
  });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origCx: number;
    origCy: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origCx: MAP_SIZE / 2, origCy: MAP_SIZE / 2 });

  const viewSize = MAP_SIZE / zoom;
  const clamped = clampCenter(center.x, center.y, zoom);
  const vx = clamped.x - viewSize / 2;
  const vy = clamped.y - viewSize / 2;

  const px = toMap(playerX);
  const pz = toMap(playerZ);
  const rotDeg = (-playerHeading * 180) / Math.PI + 180;
  const wpDist = waypoint ? Math.round(Math.hypot(waypoint.x - playerX, waypoint.z - playerZ)) : 0;
  const markerScale = 1 / Math.sqrt(zoom);

  const applyZoom = (nextZoom: number, focusX = clamped.x, focusY = clamped.y) => {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    setZoom(z);
    setCenter(clampCenter(focusX, focusY, z));
  };

  const handleCenterPlayer = () => {
    const z = Math.max(zoom, 1.7);
    setZoom(z);
    setCenter(clampCenter(px, pz, z));
  };

  const handleResetView = () => {
    setZoom(1);
    setCenter({ x: MAP_SIZE / 2, y: MAP_SIZE / 2 });
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    applyZoom(zoom + delta);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origCx: clamped.x,
      origCy: clamped.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
    if (zoom <= 1.01 || !dragRef.current.moved) return;

    const matrix = e.currentTarget.getScreenCTM()?.inverse();
    if (!matrix) return;
    const delta = new DOMPoint(dx, dy, 0, 0).matrixTransform(matrix);
    setCenter(clampCenter(dragRef.current.origCx - delta.x, dragRef.current.origCy - delta.y, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore release race
    }
    if (wasMoved) return;

    const matrix = e.currentTarget.getScreenCTM()?.inverse();
    if (!matrix) return;
    const {x:sx,y:sy} = new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);
    if (sx < vx || sx > vx+viewSize || sy < vy || sy > vy+viewSize) return;
    const maxCoord = WORLD_PLAYABLE_RADIUS - 4;
    const wx = Math.max(-maxCoord, Math.min(maxCoord, toWorld(sx)));
    const wz = Math.max(-maxCoord, Math.min(maxCoord, toWorld(sy)));
    onSetWaypoint(wx, wz);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(8, 13, 20, 0.86)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Timberpeak Valley Map"
    >
      <div
        className="atlas w-full max-w-5xl max-h-[94vh] flex flex-col rounded-2xl border border-white/15 p-3 sm:p-4 text-[#f7f2e8] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#131d28' }}
      >
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0ea5e9]/20 border border-[#38bdf8]/40 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#38bdf8]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#fdf8f0] leading-tight">
                Valley map
              </h2>
              <p className="text-[11px] sm:text-xs text-[#8fb0ce] truncate">
                {districtName} · Tap a road to set a pin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline text-[11px] font-bold text-[#7f9cb8] mr-1">
              M to close
            </span>
            <button
              type="button"
              aria-label="Close Map"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/8 hover:bg-[#b8372b] transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content: Large Map + Quick-Nav Sidebar */}
        <div className="map-body mt-3 flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-y-auto lg:overflow-hidden">
          {/* Interactive Map Frame */}
          <div className="relative flex-1 min-h-[300px] sm:min-h-[420px] flex items-center justify-center rounded-xl bg-[#101924] border border-white/10 overflow-hidden">
            <svg
              viewBox={`${vx} ${vy} ${viewSize} ${viewSize}`}
              role="img"
              aria-label="Interactive Timberpeak Valley Map"
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {dragRef.current.active = false;}}
              className={`w-full h-full max-h-[68vh] lg:max-h-full aspect-square select-none touch-none ${
                zoom > 1.05 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
              }`}
            >
              <ValleyTerrainLayers detailed />
              {showCleared && roadPath && <path d={roadPath} stroke="#54f7bd" strokeWidth={scaleLen(SNOW_CELL_SIZE)} fill="none"/>}

              {/* District Labels */}
              {DISTRICT_LABELS.map((lm) => (
                <text
                  key={lm.label}
                  x={toMap(lm.x)}
                  y={toMap(lm.z)}
                  textAnchor="middle"
                  fill={lm.sub ? '#dbeafe' : '#f1f5f9'}
                  fontSize={lm.sub ? 10.5 : 11.5}
                  fontWeight="800"
                  letterSpacing="0.8"
                  opacity={lm.sub ? 0.85 : 0.92}
                  stroke="#0f172a"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {lm.label}
                </text>
              ))}

              {area && <circle cx={toMap(area.x)} cy={toMap(area.z)} r={scaleLen(area.radius)}
                fill="#ffc04635" stroke="#ffc046" strokeWidth="5" pointerEvents="none"/>}
              {/* Active Town Order Route Line */}
              {!run && activeOrderName && (
                <g pointerEvents="none">
                  <line
                    x1={px}
                    y1={pz}
                    x2={toMap(activeOrderX)}
                    y2={toMap(activeOrderZ)}
                    stroke="#22d3ee"
                    strokeWidth={2.5 * markerScale}
                    strokeDasharray="7 7"
                    opacity="0.72"
                  />
                  <circle
                    cx={toMap(activeOrderX)}
                    cy={toMap(activeOrderZ)}
                    r={18 * markerScale}
                    fill="#22d3ee"
                    opacity="0.16"
                  />
                  <circle
                    cx={toMap(activeOrderX)}
                    cy={toMap(activeOrderZ)}
                    r={13 * markerScale}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth={2.5 * markerScale}
                  />
                  <circle
                    cx={toMap(activeOrderX)}
                    cy={toMap(activeOrderZ)}
                    r={6.5 * markerScale}
                    fill="#22d3ee"
                  />
                </g>
              )}

              {/* Active Dynamic Storm Surge Zone */}
              {stormEventActive && (
                <g pointerEvents="none">
                  <circle
                    cx={toMap(stormEventX)}
                    cy={toMap(stormEventZ)}
                    r={scaleLen(stormEventRadius)}
                    fill="rgba(56, 189, 248, 0.2)"
                    stroke="#f59e0b"
                    strokeWidth={3.5 * markerScale}
                    strokeDasharray="10 6"
                  />
                  {stormEventName && (
                    <text
                      x={toMap(stormEventX)}
                      y={toMap(stormEventZ) - scaleLen(stormEventRadius) - 8 * markerScale}
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize={12 * markerScale}
                      fontWeight="800"
                    >
                      {stormEventName}
                    </text>
                  )}
                </g>
              )}

              {/* Golden Bonus Drifts */}
              {goldenCoords.map((g, i) => {
                const gx = toMap(g.x);
                const gz = toMap(g.z);
                const s = 6 * markerScale;
                return (
                  <polygon
                    key={i}
                    points={`${gx},${gz - s} ${gx + s * 0.85},${gz} ${gx},${gz + s} ${gx - s * 0.85},${gz}`}
                    fill="#fde047"
                    stroke="#713f12"
                    strokeWidth={1.2 * markerScale}
                    pointerEvents="none"
                  />
                );
              })}

              {/* Station Pins */}
              {QUICK_PINS.map((pin) => {
                const sx = toMap(pin.x);
                const sy = toMap(pin.z);
                const r = (pin.id === 'sell' || pin.id === 'rebirth' ? 12 : 10) * markerScale;
                return (
                  <g key={pin.id} pointerEvents="none">
                    <circle
                      cx={sx}
                      cy={sy}
                      r={r}
                      fill={pin.color}
                      stroke={pin.id === 'rebirth' ? '#fde047' : '#0f172a'}
                      strokeWidth={2.2 * markerScale}
                    />
                    <text
                      x={sx}
                      y={sy + 4 * markerScale}
                      textAnchor="middle"
                      fill={pin.id === 'rebirth' ? '#fef08a' : '#0f172a'}
                      fontSize={11 * markerScale}
                      fontWeight="900"
                    >
                      {pin.badge}
                    </text>
                  </g>
                );
              })}

              {/* Custom Waypoint Line + Pin */}
              {waypoint && (
                <g pointerEvents="none">
                  <line
                    x1={px}
                    y1={pz}
                    x2={toMap(waypoint.x)}
                    y2={toMap(waypoint.z)}
                    stroke="#fb7185"
                    strokeWidth={2.8 * markerScale}
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx={toMap(waypoint.x)}
                    cy={toMap(waypoint.z)}
                    r={16 * markerScale}
                    fill="#f43f5e"
                    opacity="0.22"
                  />
                  <circle
                    cx={toMap(waypoint.x)}
                    cy={toMap(waypoint.z)}
                    r={10.5 * markerScale}
                    fill="#f43f5e"
                    stroke="#ffffff"
                    strokeWidth={2.2 * markerScale}
                  />
                </g>
              )}

              {run && <g aria-label="Lantern route">
                <polyline points={circuit.map(c => toMap(c.x)+','+toMap(c.z)).join(' ')} stroke="#ffb338" strokeWidth="3" fill="none" strokeDasharray="6 4"/>
                {circuit.map((c,i) => <g key={c.name} transform={'translate('+toMap(c.x)+' '+toMap(c.z)+')'}>
                  <circle r={i === run.lit ? 15 : 10} fill={i < run.lit ? '#52ffde' : '#ffbe32'} stroke="#081e35" strokeWidth="2"/>
                  <text y="5" textAnchor="middle" fill="#081e35" fontSize="15" fontWeight="900">{i+1}</text>
                </g>)}
              </g>}
              {/* Live Player Plow + Heading Cone */}
              <g transform={`translate(${px}, ${pz}) rotate(${rotDeg})`} pointerEvents="none">
                <polygon
                  points={`0,0 ${-24 * markerScale},${-46 * markerScale} ${24 * markerScale},${-46 * markerScale}`}
                  fill="#38bdf8"
                  opacity="0.22"
                />
                <circle r={16 * markerScale} fill="#ef4444" opacity="0.24" />
                <polygon
                  points={`0,${-14 * markerScale} ${10 * markerScale},${10 * markerScale} 0,${4.5 * markerScale} ${-10 * markerScale},${10 * markerScale}`}
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth={2.4 * markerScale}
                />
              </g>
            </svg>

            {/* Floating Compass Rose */}
            <div className="absolute top-2.5 left-2.5 pointer-events-none rounded-lg px-2 py-1 text-[11px] font-black tracking-widest text-[#e2e8f0] border border-white/15 bg-[#0f172a]/85">
              N ↑
            </div>

            {/* Floating Scale Bar */}
            <div className="absolute bottom-2.5 left-2.5 pointer-events-none flex flex-col gap-0.5 rounded-lg px-2 py-1 border border-white/10 bg-[#0f172a]/80">
              <div
                className="h-1.5 border-x border-b border-[#e2e8f0]"
                style={{ width: `${Math.round((scaleLen(50) / viewSize) * 180)}px`, minWidth: '38px', maxWidth: '110px' }}
              />
              <span className="text-[10px] font-bold text-[#cbd5e1] text-center">50m</span>
            </div>

            {/* Floating Zoom Controls */}
            <div className="absolute top-2.5 right-2.5 flex flex-col gap-1">
              <button
                type="button"
                aria-label="Zoom In"
                onClick={() => applyZoom(zoom + 0.45)}
                className="w-8 h-8 rounded-lg bg-[#0f172a]/90 hover:bg-[#1e293b] border border-white/15 flex items-center justify-center text-[#f1f5f9] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom Out"
                onClick={() => applyZoom(zoom - 0.45)}
                className="w-8 h-8 rounded-lg bg-[#0f172a]/90 hover:bg-[#1e293b] border border-white/15 flex items-center justify-center text-[#f1f5f9] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Center on Truck"
                title="Center on Truck"
                onClick={handleCenterPlayer}
                className="w-8 h-8 rounded-lg bg-[#0f172a]/90 hover:bg-[#0284c7] border border-white/15 flex items-center justify-center text-[#38bdf8] hover:text-white cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              {zoom > 1.01 && (
                <button
                  type="button"
                  aria-label="Reset View"
                  title="Reset View"
                  onClick={handleResetView}
                  className="w-8 h-8 rounded-lg bg-[#0f172a]/90 hover:bg-[#1e293b] border border-white/15 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Quick-Navigation Sidebar */}
          <div className="lg:w-[270px] shrink-0 flex flex-col gap-2.5 lg:overflow-y-auto">
            {area && <button className="glass job-pin" onClick={()=>applyZoom(MAX_ZOOM,toMap(area.x),toMap(area.z))}>
              <Crosshair size={16}/> Show job · {job?.clearTargetPct}% target
            </button>}
            {run && <b className="text-amber-300">Lantern Run · {circuit[run.lit]?.name ?? 'Complete'}</b>}
            <button className="glass" aria-pressed={showCleared} onClick={() => setShowCleared(!showCleared)}>
              <span className="text-emerald-300">━━</span> Cleared roads {showCleared ? 'on' : 'off'}
            </button>
            {!run && activeOrderName && (
              <div className="rounded-xl p-3 bg-[#083344]/60 border border-[#22d3ee]/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67e8f9]">
                    Active Order
                  </span>
                  <span className="text-xs font-black text-[#fde047]">+${activeOrderTip}</span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-[#ecfeff]">{activeOrderName}</p>
                <button
                  type="button"
                  onClick={() => onSetWaypoint(activeOrderX, activeOrderZ)}
                  className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold bg-[#0891b2] hover:bg-[#06b6d4] text-white cursor-pointer transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Pin Route ({activeOrderDistM}m)</span>
                </button>
              </div>
            )}

            {waypoint && (
              <div className="rounded-xl p-2.5 bg-[#4c0519]/50 border border-[#fb7185]/40 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#fb7185] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#ffe4e6]">Custom Pin Set</p>
                    <p className="text-[10px] text-[#fda4af]">{wpDist}m away</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearWaypoint}
                  className="px-2.5 py-1.5 rounded-lg bg-[#f43f5e]/30 hover:bg-[#f43f5e]/55 text-[#ffe4e6] text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            )}

            {/* Quick-Pin Station Grid */}
            <div className="rounded-xl p-2.5 bg-white/[0.04] border border-white/10">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9cb3c9] mb-2">
                Quick Destinations
              </p>
              <div className="quick-destinations grid grid-cols-2 gap-1.5">
                {QUICK_PINS.map((pin) => {
                  const d = Math.round(Math.hypot(pin.x - playerX, pin.z - playerZ));
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => onSetWaypoint(pin.x, pin.z)}
                      className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 bg-[#1b2938] hover:bg-[#24374a] border border-white/8 text-left transition-colors cursor-pointer"
                    >
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black text-[#0f172a] shrink-0"
                        style={{ backgroundColor: pin.color }}
                      >
                        {pin.badge}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-bold text-[#f1f5f9] truncate leading-tight">
                          {pin.label}
                        </span>
                        <span className="block text-[9.5px] font-semibold text-[#8ba5be] leading-tight">
                          {d}m
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Legend */}
            <div className="rounded-xl p-2.5 bg-white/[0.03] border border-white/8 grid grid-cols-2 gap-y-1.5 gap-x-2 text-[10.5px] font-semibold text-[#cbd5e1]">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" /> You</span>
              <span className="flex items-center gap-1.5"><span className={'w-2.5 h-2.5 rounded-full '+(area || run ? 'bg-amber-300' : 'bg-cyan-400')} />{area?'Job':run?'Lantern':'Order'}</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" /> Sell Pad</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rotate-45 bg-[#fde047]" /> Bonus Drift</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-auto w-full py-2.5 rounded-xl bg-[#b8372b] hover:bg-[#9e2b20] text-[#fdf8f0] text-sm font-extrabold tracking-wide shadow-md cursor-pointer transition-colors"
            >
              {fromPause ? 'Back to garage' : 'Back to driving'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
