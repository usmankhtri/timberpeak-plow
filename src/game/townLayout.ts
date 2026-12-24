import {
  BuildingBlueprint,
  CircleCollider,
  RectCollider,
  WORLD_PLAYABLE_RADIUS,
} from './types';

// Single source of truth for the massive Timberpeak Valley (192m x 192m playable!).
// Every street is 9.6m - 13.0m wide so even Summit Titan & Aurora Hauler fit effortlessly.
// Pure TypeScript (no Three.js) so physics, snow grid, traffic, minimap, and tests agree 100%.

// Shared road network geometry constants (imported by world.ts, traffic.ts, Map UI, tests)
export const HIGHWAY_LOOP_R = 72.0;
export const HIGHWAY_HALF_WIDTH = 6.5; // 13.0m wide sweeping dual-lane highway!
export const HIGHWAY_CORNER_R = 22.0;

export const INNER_LOOP_R = 54.0;
export const INNER_LOOP_HALF_WIDTH = 5.0; // 10.0m wide inner valley ring!
export const INNER_CORNER_R = 16.0;

export const SOUTH_MAIN_Z = 22.0;
export const NORTH_CROSS_Z = -13.0;
export const WEST_AVE_X = -22.0;
export const EAST_MAIN_X = 22.0;
export const PLAZA_OUTER_R = 12.2;
export const PLAZA_INNER_R = 2.8;

export const DEPOT_YARD = { minX: 17.0, maxX: 46.5, minZ: 17.0, maxZ: 41.0 };
export const RESORT_YARD = { minX: -46.5, maxX: -27.0, minZ: -38.0, maxZ: -18.0 };
export const SAWMILL_YARD = { minX: 27.0, maxX: 46.5, minZ: -38.0, maxZ: -18.0 };

export const SPAWN_POINT = {
  x: 0.0,
  z: SOUTH_MAIN_Z,
  heading: Math.PI / 2, // facing +X down wide South Main toward Depot Sell Pad
};

// Depot Utility Zones — generous spacing so big plows drive right through!
export const SELL_ZONE = { x: 29.5, z: SOUTH_MAIN_Z, radius: 5.0 }; // Green Snow Weigh & Sell Pad
export const SILO_ZONE = { x: 41.5, z: SOUTH_MAIN_Z, radius: 4.5 }; // Amber Bulk Storage Silo Drop
export const UPGRADE_ZONE = { x: EAST_MAIN_X, z: 9.5, radius: 4.0 }; // Orange Upgrades Bay
export const SHOP_ZONE = { x: 36.5, z: 35.0, radius: 4.5 }; // Sky-Blue Truck Dealership Pad
export const REBIRTH_ZONE = { x: 0.0, z: -38.5, radius: 4.6 }; // Royal-Purple Rebirth Shrine

export const GAZEBO_CENTER = { x: 0, z: 0 };
export const POND_CENTER = { x: -31.5, z: 34.5, rx: 10.6, rz: 8.2 }; // Big Frozen Alpine Lake!

export const BUILDINGS: BuildingBlueprint[] = [
  // District 1: Village Square (clean dry blocks between wide spokes & avenues!)
  { id: 'bakery', x: -12.0, z: -25.0, w: 8.2, d: 5.8, h: 4.6, rotY: 0, style: 'bakery', wallColor: 0x9b5438, trimColor: 0xf4ead8, roofColor: 0x32404e },
  { id: 'lodge', x: 11.2, z: -37.5, w: 9.0, d: 6.0, h: 5.8, rotY: 0, style: 'lodge', wallColor: 0x764329, trimColor: 0xf1e6d2, roofColor: 0x4b2a26 },
  { id: 'store', x: 11.2, z: -25.0, w: 8.0, d: 5.6, h: 4.4, rotY: -0.06, style: 'store', wallColor: 0x486655, trimColor: 0xf1e8d6, roofColor: 0x2f3b45 },
  { id: 'cabin_west', x: -11.5, z: -34.2, w: 7.0, d: 5.4, h: 4.0, rotY: Math.PI / 2, style: 'cabin', wallColor: 0x865d3d, trimColor: 0xf3e8d5, roofColor: 0x364656 },

  // District 2: Timberpeak Depot & Bulk Silo (South-East)
  { id: 'depot_garage', x: 35.0, z: 45.0, w: 11.2, d: 5.4, h: 5.4, rotY: Math.PI, style: 'depot', wallColor: 0x9e2b20, trimColor: 0xf5ecdc, roofColor: 0x28313b },
  { id: 'depot_warehouse', x: 85.0, z: 32.0, w: 8.2, d: 11.0, h: 5.8, rotY: 0, style: 'barn', wallColor: 0x624c3b, trimColor: 0xebe0cb, roofColor: 0x2c3640 },

  // District 3: Pine Ridge Ski Resort (North-West)
  { id: 'ski_lodge', x: -37.0, z: -43.2, w: 11.8, d: 6.4, h: 7.0, rotY: 0.14, style: 'ski_lodge', wallColor: 0x6c422c, trimColor: 0xf4ece0, roofColor: 0x2b3e50 },
  { id: 'ski_rental', x: -84.8, z: -16.0, w: 7.4, d: 6.0, h: 4.4, rotY: Math.PI / 2, style: 'cabin', wallColor: 0x455f78, trimColor: 0xf1e8d6, roofColor: 0x2a3642 },

  // District 4: Mountain Sawmill & Quarry Yard (North-East)
  { id: 'sawmill', x: 37.0, z: -43.2, w: 11.2, d: 6.4, h: 5.4, rotY: -0.14, style: 'sawmill', wallColor: 0x7a482c, trimColor: 0xe6d6be, roofColor: 0x353b42 },
  { id: 'mill_office', x: 84.8, z: -15.0, w: 7.2, d: 6.0, h: 4.2, rotY: -Math.PI / 2, style: 'store', wallColor: 0x5d6d66, trimColor: 0xeee5d2, roofColor: 0x2e3740 },

  // District 5: Grand Valley Landmarks (Clocktower, Observatory, South Lodge, East Barn)
  { id: 'clocktower', x: -12.0, z: -42.5, w: 5.4, d: 5.4, h: 11.5, rotY: 0, style: 'tower', wallColor: 0x7e4d34, trimColor: 0xf6eedf, roofColor: 0x243444 },
  { id: 'observatory', x: 0.0, z: -85.2, w: 10.2, d: 8.0, h: 8.2, rotY: 0, style: 'observatory', wallColor: 0xe6edf4, trimColor: 0x304254, roofColor: 0x355c7d },
  { id: 'south_lodge', x: -21.0, z: 85.0, w: 10.8, d: 6.8, h: 5.8, rotY: 0.12, style: 'ski_lodge', wallColor: 0x6f3e2b, trimColor: 0xf4ead8, roofColor: 0x2f3e4d },
  { id: 'east_barn', x: 85.0, z: 12.0, w: 8.4, d: 6.8, h: 5.4, rotY: -Math.PI / 2, style: 'barn', wallColor: 0x8f3428, trimColor: 0xf2e8d7, roofColor: 0x2a333c },
];

export function getDistrictName(x: number, z: number): string {
  const r = Math.hypot(x, z);
  if (r <= 25 && z < 26 && z > -20) return 'Village Square';
  if (x >= 14 && z >= 14 && x <= 50 && z <= 48) return 'Timberpeak Depot';
  if (x <= -22 && z <= -10) return 'Pine Ridge Resort';
  if (x >= 22 && z <= -10) return 'Mountain Sawmill';
  if (z <= -64) return 'Summit Observatory';
  if (x <= -14 && z >= 20 && z <= 50) return 'Frozen Lake Overlook';
  return 'Alpine Highway Loop';
}

export function roundedLoopSdf(x: number, z: number, halfR: number, cornerR: number): number {
  const qx = Math.max(0, Math.abs(x) - (halfR - cornerR));
  const qz = Math.max(0, Math.abs(z) - (halfR - cornerR));
  return Math.hypot(qx, qz) + Math.min(0, Math.max(Math.abs(x), Math.abs(z)) - (halfR - cornerR)) - cornerR;
}

// Huge, sweeping, interconnected drivable street & highway network!
// Every corridor is 9.6m - 13.0m wide for effortless plowing & passing.
export function isRoadAt(x: number, z: number): boolean {
  const bound = WORLD_PLAYABLE_RADIUS - 3.5;
  if (Math.abs(x) > bound || Math.abs(z) > bound) return false;

  // Exclude Gazebo deck
  const distGazebo = Math.hypot(x - GAZEBO_CENTER.x, z - GAZEBO_CENTER.z);
  if (distGazebo < PLAZA_INNER_R) return false;

  // Exclude Frozen Lake interior
  const pdx = (x - POND_CENTER.x) / (POND_CENTER.rx + 1.0);
  const pdz = (z - POND_CENTER.z) / (POND_CENTER.rz + 1.0);
  if (pdx * pdx + pdz * pdz < 1.0) return false;

  // Exclude building footprints with generous sidewalk buffer
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    if (
      Math.abs(x - b.x) < b.w * 0.5 + 0.9 &&
      Math.abs(z - b.z) < b.d * 0.5 + 0.9
    ) {
      return false;
    }
  }

  // 1. Central Town Square Roundabout Plaza (24.4m diameter!)
  if (distGazebo >= PLAZA_INNER_R && distGazebo <= PLAZA_OUTER_R) return true;

  // 2. Wide Inner Village Streets (9.6m - 10.0m wide!)
  if (Math.abs(z - SOUTH_MAIN_Z) <= 5.0 && x >= -24.0 && x <= 74.0) return true; // South Main -> Depot -> East Highway
  if (Math.abs(z - NORTH_CROSS_Z) <= 5.0 && x >= -74.0 && x <= 74.0) return true; // North Cross-Valley Road
  if (Math.abs(x - WEST_AVE_X) <= 4.8 && z >= -54.0 && z <= 27.0) return true; // West Ave
  if (Math.abs(x - EAST_MAIN_X) <= 5.0 && z >= -54.0 && z <= 54.0) return true; // East Main N-S Artery

  // Cardinal Spokes from Gazebo Plaza (10.0m wide, reaching all the way to the 72m highway!)
  if (Math.abs(x) <= 5.0 && z >= -76.5 && z <= -2.5) return true; // North Highway Connector to Observatory
  if (Math.abs(x) <= 5.0 && z >= 2.5 && z <= 76.5) return true; // South Highway Connector
  if (Math.abs(z) <= 5.0 && x >= -76.5 && x <= -2.5) return true; // West Connector
  if (Math.abs(z) <= 5.0 && x >= 2.5 && x <= 76.5) return true; // East Connector

  // 3. Sweeping Outer Alpine Highway Loop (13.0m wide!)
  if (Math.abs(roundedLoopSdf(x, z, HIGHWAY_LOOP_R, HIGHWAY_CORNER_R)) <= HIGHWAY_HALF_WIDTH) {
    return true;
  }

  // Inner Valley Ring (10.0m wide!)
  if (Math.abs(roundedLoopSdf(x, z, INNER_LOOP_R, INNER_CORNER_R)) <= INNER_LOOP_HALF_WIDTH) {
    return true;
  }

  // 4. Timberpeak Depot Yard Apron (Sell, Silo, Truck Shop — 29.5m x 24m!)
  if (x >= DEPOT_YARD.minX && x <= DEPOT_YARD.maxX && z >= DEPOT_YARD.minZ && z <= DEPOT_YARD.maxZ) return true;

  // 5. Pine Ridge Ski Resort Parking Lot (NW)
  if (x >= RESORT_YARD.minX && x <= RESORT_YARD.maxX && z >= RESORT_YARD.minZ && z <= RESORT_YARD.maxZ) return true;

  // 6. Mountain Sawmill Loading Yard (NE)
  if (x >= SAWMILL_YARD.minX && x <= SAWMILL_YARD.maxX && z >= SAWMILL_YARD.minZ && z <= SAWMILL_YARD.maxZ) return true;

  return false;
}

export const CIRCLE_COLLIDERS: CircleCollider[] = [
  { id: 'gazebo', x: GAZEBO_CENTER.x, z: GAZEBO_CENTER.z, radius: 2.45, kind: 'gazebo' },
  // Village plaza corner lamps (well outside the 12.2m plaza & 5m spokes!)
  { id: 'lamp_nw', x: -10.4, z: -6.8, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_ne', x: 10.4, z: -6.8, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_sw', x: -10.4, z: 10.4, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_se', x: 10.4, z: 10.4, radius: 0.36, kind: 'lamp' },
  // Highway corner lamps (cleanly outside the sweeping 13m rounded highway corners!)
  { id: 'lamp_hnw', x: -76.0, z: -76.0, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_hne', x: 76.0, z: -76.0, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_hsw', x: -76.0, z: 76.0, radius: 0.36, kind: 'lamp' },
  { id: 'lamp_hse', x: 76.0, z: 76.0, radius: 0.36, kind: 'lamp' },
  // Depot yard lamp
  { id: 'lamp_depot', x: 47.6, z: 15.6, radius: 0.36, kind: 'lamp' },
  // Ski Chairlift Pylons (on the NW mountain slope outside the 13m highway!)
  { id: 'pylon_1', x: -83.5, z: -42.0, radius: 0.72, kind: 'pylon' },
  { id: 'pylon_2', x: -91.0, z: -56.0, radius: 0.72, kind: 'pylon' },
  // Snowmen around town & resort (cleanly off the roads!)
  { id: 'snowman_1', x: -12.0, z: 12.2, radius: 0.65, kind: 'snowman' },
  { id: 'snowman_2', x: 11.8, z: 12.2, radius: 0.65, kind: 'snowman' },
  { id: 'snowman_3', x: -29.0, z: -43.0, radius: 0.65, kind: 'snowman' },
  // Scenic boulders outside road shoulders
  { id: 'rock_1', x: -46.0, z: 36.0, radius: 1.45, kind: 'rock' },
  { id: 'rock_2', x: -43.0, z: 44.0, radius: 1.25, kind: 'rock' },
  { id: 'rock_3', x: 83.5, z: -2.0, radius: 1.5, kind: 'rock' },
  { id: 'rock_4', x: -83.5, z: 4.0, radius: 1.45, kind: 'rock' },
];

export const RECT_COLLIDERS: RectCollider[] = [
  ...BUILDINGS.map((b) => ({
    id: b.id,
    x: b.x,
    z: b.z,
    halfW: b.w * 0.5 + 0.15,
    halfD: b.d * 0.5 + 0.15,
    kind: 'building' as const,
  })),
  // Frozen lake safety barrier
  { id: 'pond_barrier', x: POND_CENTER.x, z: POND_CENTER.z, halfW: POND_CENTER.rx - 0.8, halfD: POND_CENTER.rz - 0.8, kind: 'fence' },
  // Sawmill log stacks (in clear space north-east of sawmill yard)
  { id: 'logs_1', x: 45.8, z: -44.2, halfW: 2.2, halfD: 1.2, kind: 'logs' },
  { id: 'logs_2', x: 28.5, z: -44.2, halfW: 2.2, halfD: 1.2, kind: 'logs' },
];

export const LAMP_POSITIONS = CIRCLE_COLLIDERS.filter((c) => c.kind === 'lamp');
export const SNOWMAN_POSITIONS = CIRCLE_COLLIDERS.filter((c) => c.kind === 'snowman');
export const PYLON_POSITIONS = CIRCLE_COLLIDERS.filter((c) => c.kind === 'pylon');

// Sparkling Golden Bonus Drifts spread across ALL districts & wide Highway Loops!
export const GOLDEN_DRIFT_SPOTS: ReadonlyArray<{ x: number; z: number }> = [
  { x: 11.5, z: SOUTH_MAIN_Z },
  { x: 0.0, z: -8.5 },
  { x: EAST_MAIN_X, z: 2.0 },
  { x: WEST_AVE_X, z: -2.0 },
  { x: 0.0, z: INNER_LOOP_R },
  { x: INNER_LOOP_R, z: 0.0 },
  { x: 0.0, z: -INNER_LOOP_R },
  { x: -INNER_LOOP_R, z: 0.0 },
  { x: -37.0, z: -28.0 },
  { x: 37.0, z: -28.0 },
  { x: -49.3, z: -49.3 },
  { x: 49.3, z: 49.3 },
  { x: 0.0, z: -HIGHWAY_LOOP_R },
  { x: HIGHWAY_LOOP_R, z: 0.0 },
  { x: 0.0, z: HIGHWAY_LOOP_R },
  { x: -HIGHWAY_LOOP_R, z: 0.0 },
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

export function generateTownTrees(): TreePlacement[] {
  const rng = mulberry32(20261221);
  const trees: TreePlacement[] = [];

  const canPlace = (x: number, z: number, minBuildDist: number): boolean => {
    if (isRoadAt(x, z)) return false;
    // Keep clear of road shoulder buffers (check 4 neighbours 2.4m away)
    if (
      isRoadAt(x + 2.4, z) ||
      isRoadAt(x - 2.4, z) ||
      isRoadAt(x, z + 2.4) ||
      isRoadAt(x, z - 2.4)
    ) {
      return false;
    }
    // Keep clear of pond
    const pdx = (x - POND_CENTER.x) / (POND_CENTER.rx + 2.8);
    const pdz = (z - POND_CENTER.z) / (POND_CENTER.rz + 2.8);
    if (pdx * pdx + pdz * pdz < 1.0) return false;
    // Keep clear of depot apron & gazebo
    if (x >= 14 && x <= 49 && z >= 14 && z <= 47) return false;
    if (Math.hypot(x, z) < 15.5) return false;
    for (const b of BUILDINGS) {
      if (Math.hypot(x - b.x, z - b.z) < minBuildDist) return false;
    }
    return true;
  };

  // Scattered scenic pines inside the big alpine valley medians & parks
  for (let i = 0; i < 200; i++) {
    const x = (rng() - 0.5) * 168;
    const z = (rng() - 0.5) * 168;
    if (!canPlace(x, z, 7.2)) continue;
    trees.push({ x, z, scale: 0.95 + rng() * 0.58, tint: 0.85 + rng() * 0.28 });
  }

  // Dense majestic perimeter pine forest hugging the mountain foothills (92m..158m)
  for (let i = 0; i < 360; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 92 + rng() * 66;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (isRoadAt(x, z)) continue;
    trees.push({ x, z, scale: 1.35 + rng() * 1.15, tint: 0.82 + rng() * 0.3 });
  }

  return trees;
}

export function groundHeightAt(x: number, z: number): number {
  const r = Math.max(Math.abs(x), Math.abs(z));
  if (r <= 90.0) return 0; // crisp flat valley bowl for all 192m roads, highway & outer landmarks!
  const t = Math.min(1, (r - 90.0) / 68);
  const smooth = t * t * (3 - 2 * t);
  const ridge =
    Math.sin(x * 0.036) * Math.cos(z * 0.032) * 14.5 +
    Math.sin((x + z) * 0.02) * 9.5 +
    Math.cos(x * 0.015 - z * 0.019) * 16.0;
  return smooth * (18.0 + Math.max(0, ridge));
}
