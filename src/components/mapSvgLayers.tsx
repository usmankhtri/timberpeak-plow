import { memo } from 'react';
import {
  BUILDINGS,
  DEPOT_YARD,
  EAST_MAIN_X,
  GAZEBO_CENTER,
  HIGHWAY_CORNER_R,
  HIGHWAY_HALF_WIDTH,
  HIGHWAY_LOOP_R,
  INNER_CORNER_R,
  INNER_LOOP_HALF_WIDTH,
  INNER_LOOP_R,
  NORTH_CROSS_Z,
  PLAZA_INNER_R,
  PLAZA_OUTER_R,
  POND_CENTER,
  REBIRTH_ZONE,
  RESORT_YARD,
  SAWMILL_YARD,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  SOUTH_MAIN_Z,
  UPGRADE_ZONE,
  WEST_AVE_X,
  generateTownTrees,
} from '../game/townLayout';
import { WORLD_PLAYABLE_RADIUS } from '../game/types';

export const MAP_SIZE = 560;
export const MAP_SPAN = WORLD_PLAYABLE_RADIUS * 2;
export const toMap = (v: number) => ((v + WORLD_PLAYABLE_RADIUS) / MAP_SPAN) * MAP_SIZE;
export const toWorld = (px: number) => (px / MAP_SIZE) * MAP_SPAN - WORLD_PLAYABLE_RADIUS;
export const scaleLen = (meters: number) => (meters / MAP_SPAN) * MAP_SIZE;

// Pre-sampled deterministic tree pips inside the valley for rich alpine cartography
const ALL_TREES = generateTownTrees();
export const MAP_TREE_PIPS = ALL_TREES.filter(
  (t, i) => i % 2 === 0 && Math.abs(t.x) < 92 && Math.abs(t.z) < 92,
);

export const DISTRICT_LABELS: ReadonlyArray<{ label: string; x: number; z: number; sub?: boolean }> = [
  { label: 'SUMMIT OBSERVATORY', x: 0, z: -80 },
  { label: 'PINE RIDGE RESORT', x: -37, z: -48.5 },
  { label: 'MOUNTAIN SAWMILL', x: 37, z: -48.5 },
  { label: 'VILLAGE SQUARE', x: 0, z: -19.5, sub: true },
  { label: 'FROZEN LAKE', x: POND_CENTER.x, z: POND_CENTER.z + 1.2, sub: true },
  { label: 'TIMBERPEAK DEPOT', x: 32, z: 28.6, sub: true },
];

export const QUICK_PINS: ReadonlyArray<{
  id: string;
  label: string;
  x: number;
  z: number;
  color: string;
  badge: string;
}> = [
  { id: 'sell', label: 'Sell Snow', x: SELL_ZONE.x, z: SELL_ZONE.z, color: '#10b981', badge: '$' },
  { id: 'silo', label: 'Bulk Silo', x: SILO_ZONE.x, z: SILO_ZONE.z, color: '#f59e0b', badge: 'S' },
  { id: 'upgrades', label: 'Upgrades', x: UPGRADE_ZONE.x, z: UPGRADE_ZONE.z, color: '#f97316', badge: 'U' },
  { id: 'trucks', label: 'Truck Shop', x: SHOP_ZONE.x, z: SHOP_ZONE.z, color: '#0ea5e9', badge: 'T' },
  { id: 'rebirth', label: 'Rebirth', x: REBIRTH_ZONE.x, z: REBIRTH_ZONE.z, color: '#a855f7', badge: 'R' },
  { id: 'resort', label: 'Ski Resort', x: -37, z: -28, color: '#60a5fa', badge: '❄' },
  { id: 'sawmill', label: 'Sawmill', x: 37, z: -28, color: '#fbbf24', badge: 'M' },
  { id: 'observatory', label: 'Observatory', x: 0, z: -HIGHWAY_LOOP_R, color: '#cbd5e1', badge: '★' },
];

interface TerrainLayersProps {
  detailed?: boolean;
}

export const ValleyTerrainLayers = memo(function ValleyTerrainLayers({ detailed = false }: TerrainLayersProps) {
  const hwSize = scaleLen(HIGHWAY_LOOP_R * 2);
  const hwW = scaleLen(HIGHWAY_HALF_WIDTH * 2);
  const innerSize = scaleLen(INNER_LOOP_R * 2);
  const innerW = scaleLen(INNER_LOOP_HALF_WIDTH * 2);
  const mainW = scaleLen(10.0);
  const westW = scaleLen(9.6);

  return (
    <g>
      {/* Topographic alpine snowfield background */}
      <rect x="0" y="0" width={MAP_SIZE} height={MAP_SIZE} fill="#182635" />

      {/* Subtle foothill elevation contours around the 192m bowl */}
      <rect
        x={toMap(-90)}
        y={toMap(-90)}
        width={scaleLen(180)}
        height={scaleLen(180)}
        rx={scaleLen(28)}
        fill="#1e2f42"
        stroke="#273c53"
        strokeWidth="1.5"
      />
      <rect
        x={toMap(-80)}
        y={toMap(-80)}
        width={scaleLen(160)}
        height={scaleLen(160)}
        rx={scaleLen(24)}
        fill="#22354a"
        stroke="#2b425c"
        strokeWidth="1"
      />

      {/* Subtle cartographic coordinate grid */}
      {detailed && (
        <g stroke="#2c435c" strokeWidth="0.7" opacity="0.45">
          {[-64, -32, 0, 32, 64].map((v) => (
            <g key={v}>
              <line x1={toMap(v)} y1={0} x2={toMap(v)} y2={MAP_SIZE} />
              <line x1={0} y1={toMap(v)} x2={MAP_SIZE} y2={toMap(v)} />
            </g>
          ))}
        </g>
      )}

      {/* Subtle alpine spruce tree clusters */}
      {detailed && (
        <g opacity="0.58">
          {MAP_TREE_PIPS.map((t, i) => (
            <circle
              key={i}
              cx={toMap(t.x)}
              cy={toMap(t.z)}
              r={1.7 + t.scale * 1.15}
              fill={i % 3 === 0 ? '#1b4b3d' : '#163f33'}
            />
          ))}
        </g>
      )}

      {/* Road curb / plowed snowbank casing */}
      <g fill="none" stroke="#556b82" strokeLinecap="round" strokeLinejoin="round">
        <rect
          x={toMap(-HIGHWAY_LOOP_R)}
          y={toMap(-HIGHWAY_LOOP_R)}
          width={hwSize}
          height={hwSize}
          rx={scaleLen(HIGHWAY_CORNER_R)}
          strokeWidth={hwW + 4.5}
        />
        <rect
          x={toMap(-INNER_LOOP_R)}
          y={toMap(-INNER_LOOP_R)}
          width={innerSize}
          height={innerSize}
          rx={scaleLen(INNER_CORNER_R)}
          strokeWidth={innerW + 4}
        />
        <line x1={toMap(-72)} y1={toMap(0)} x2={toMap(72)} y2={toMap(0)} strokeWidth={mainW + 4} />
        <line x1={toMap(0)} y1={toMap(-72)} x2={toMap(0)} y2={toMap(72)} strokeWidth={mainW + 4} />
        <line x1={toMap(-22)} y1={toMap(SOUTH_MAIN_Z)} x2={toMap(72)} y2={toMap(SOUTH_MAIN_Z)} strokeWidth={mainW + 4} />
        <line x1={toMap(-72)} y1={toMap(NORTH_CROSS_Z)} x2={toMap(72)} y2={toMap(NORTH_CROSS_Z)} strokeWidth={mainW + 4} />
        <line x1={toMap(EAST_MAIN_X)} y1={toMap(-54)} x2={toMap(EAST_MAIN_X)} y2={toMap(54)} strokeWidth={mainW + 4} />
        <line x1={toMap(WEST_AVE_X)} y1={toMap(-54)} x2={toMap(WEST_AVE_X)} y2={toMap(22)} strokeWidth={westW + 4} />
      </g>

      {/* Road Asphalt Interior */}
      <g fill="none" stroke="#36485d" strokeLinecap="round" strokeLinejoin="round">
        <rect
          x={toMap(-HIGHWAY_LOOP_R)}
          y={toMap(-HIGHWAY_LOOP_R)}
          width={hwSize}
          height={hwSize}
          rx={scaleLen(HIGHWAY_CORNER_R)}
          strokeWidth={hwW}
        />
        <rect
          x={toMap(-INNER_LOOP_R)}
          y={toMap(-INNER_LOOP_R)}
          width={innerSize}
          height={innerSize}
          rx={scaleLen(INNER_CORNER_R)}
          strokeWidth={innerW}
        />
        <line x1={toMap(-72)} y1={toMap(0)} x2={toMap(72)} y2={toMap(0)} strokeWidth={mainW} />
        <line x1={toMap(0)} y1={toMap(-72)} x2={toMap(0)} y2={toMap(72)} strokeWidth={mainW} />
        <line x1={toMap(-22)} y1={toMap(SOUTH_MAIN_Z)} x2={toMap(72)} y2={toMap(SOUTH_MAIN_Z)} strokeWidth={mainW} />
        <line x1={toMap(-72)} y1={toMap(NORTH_CROSS_Z)} x2={toMap(72)} y2={toMap(NORTH_CROSS_Z)} strokeWidth={mainW} />
        <line x1={toMap(EAST_MAIN_X)} y1={toMap(-54)} x2={toMap(EAST_MAIN_X)} y2={toMap(54)} strokeWidth={mainW} />
        <line x1={toMap(WEST_AVE_X)} y1={toMap(-54)} x2={toMap(WEST_AVE_X)} y2={toMap(22)} strokeWidth={westW} />
      </g>

      {/* Paved District Yards & Gazebo Plaza */}
      <g fill="#36485d" stroke="#556b82" strokeWidth="1.5">
        <rect
          x={toMap(DEPOT_YARD.minX)}
          y={toMap(DEPOT_YARD.minZ)}
          width={scaleLen(DEPOT_YARD.maxX - DEPOT_YARD.minX)}
          height={scaleLen(DEPOT_YARD.maxZ - DEPOT_YARD.minZ)}
          rx="6"
        />
        <rect
          x={toMap(RESORT_YARD.minX)}
          y={toMap(RESORT_YARD.minZ)}
          width={scaleLen(RESORT_YARD.maxX - RESORT_YARD.minX)}
          height={scaleLen(RESORT_YARD.maxZ - RESORT_YARD.minZ)}
          rx="6"
        />
        <rect
          x={toMap(SAWMILL_YARD.minX)}
          y={toMap(SAWMILL_YARD.minZ)}
          width={scaleLen(SAWMILL_YARD.maxX - SAWMILL_YARD.minX)}
          height={scaleLen(SAWMILL_YARD.maxZ - SAWMILL_YARD.minZ)}
          rx="6"
        />
        <circle cx={toMap(GAZEBO_CENTER.x)} cy={toMap(GAZEBO_CENTER.z)} r={scaleLen(PLAZA_OUTER_R)} />
      </g>

      {/* Dashed Gold Highway & Artery Centerlines */}
      <g
        fill="none"
        stroke="#f5c852"
        strokeWidth={detailed ? 2.1 : 1.6}
        strokeDasharray={detailed ? '9 8' : '6 6'}
        opacity={detailed ? 0.72 : 0.45}
      >
        <rect
          x={toMap(-HIGHWAY_LOOP_R)}
          y={toMap(-HIGHWAY_LOOP_R)}
          width={hwSize}
          height={hwSize}
          rx={scaleLen(HIGHWAY_CORNER_R)}
        />
        <rect
          x={toMap(-INNER_LOOP_R)}
          y={toMap(-INNER_LOOP_R)}
          width={innerSize}
          height={innerSize}
          rx={scaleLen(INNER_CORNER_R)}
          opacity="0.55"
        />
        <line x1={toMap(-HIGHWAY_LOOP_R)} y1={toMap(0)} x2={toMap(-PLAZA_OUTER_R)} y2={toMap(0)} />
        <line x1={toMap(PLAZA_OUTER_R)} y1={toMap(0)} x2={toMap(HIGHWAY_LOOP_R)} y2={toMap(0)} />
        <line x1={toMap(0)} y1={toMap(-HIGHWAY_LOOP_R)} x2={toMap(0)} y2={toMap(-PLAZA_OUTER_R)} />
        <line x1={toMap(0)} y1={toMap(PLAZA_OUTER_R)} x2={toMap(0)} y2={toMap(HIGHWAY_LOOP_R)} />
        <line x1={toMap(WEST_AVE_X)} y1={toMap(SOUTH_MAIN_Z)} x2={toMap(HIGHWAY_LOOP_R)} y2={toMap(SOUTH_MAIN_Z)} />
        <line x1={toMap(-HIGHWAY_LOOP_R)} y1={toMap(NORTH_CROSS_Z)} x2={toMap(HIGHWAY_LOOP_R)} y2={toMap(NORTH_CROSS_Z)} />
      </g>

      {/* Gazebo island */}
      <circle cx={toMap(GAZEBO_CENTER.x)} cy={toMap(GAZEBO_CENTER.z)} r={scaleLen(PLAZA_INNER_R)} fill="#d4b483" stroke="#6c5234" strokeWidth="1.8" />

      {/* Frozen Alpine Lake */}
      <ellipse
        cx={toMap(POND_CENTER.x)}
        cy={toMap(POND_CENTER.z)}
        rx={scaleLen(POND_CENTER.rx)}
        ry={scaleLen(POND_CENTER.rz)}
        fill="#4d9fd1"
        stroke="#93d5f5"
        strokeWidth={detailed ? 2.5 : 1.8}
        opacity="0.92"
      />
      {detailed && (
        <ellipse
          cx={toMap(POND_CENTER.x - 1.8)}
          cy={toMap(POND_CENTER.z - 1.5)}
          rx={scaleLen(POND_CENTER.rx * 0.58)}
          ry={scaleLen(POND_CENTER.rz * 0.42)}
          fill="#8ad0f5"
          opacity="0.28"
        />
      )}

      {/* Exact Rotated Building Footprints directly from BUILDINGS */}
      {BUILDINGS.map((b) => {
        const bw = scaleLen(b.w);
        const bd = scaleLen(b.d);
        const deg = (-b.rotY * 180) / Math.PI;
        return (
          <g key={b.id} transform={`translate(${toMap(b.x)}, ${toMap(b.z)}) rotate(${deg})`}>
            <rect
              x={-bw / 2}
              y={-bd / 2}
              width={bw}
              height={bd}
              rx="2.5"
              fill={b.style === 'depot' ? '#b83b2f' : b.style === 'observatory' ? '#cbd5e1' : '#6e4e3a'}
              stroke="#e8edf2"
              strokeWidth={detailed ? 1.5 : 1.0}
              opacity={detailed ? 0.96 : 0.8}
            />
            {detailed && (
              <line
                x1={-bw * 0.42}
                y1={0}
                x2={bw * 0.42}
                y2={0}
                stroke="#ffffff"
                strokeWidth="1"
                opacity="0.32"
              />
            )}
          </g>
        );
      })}
    </g>
  );
});
