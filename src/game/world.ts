import { depotDetails } from './depot';
import * as THREE from 'three';
import {
  BUILDINGS,
  DEPOT_YARD,
  EAST_MAIN_X,
  HIGHWAY_CORNER_R,
  HIGHWAY_HALF_WIDTH,
  HIGHWAY_LOOP_R,
  INNER_CORNER_R,
  INNER_LOOP_HALF_WIDTH,
  INNER_LOOP_R,
  LAMP_POSITIONS,
  NORTH_CROSS_Z,
  PLAZA_INNER_R,
  PLAZA_OUTER_R,
  POND_CENTER,
  PYLON_POSITIONS,
  REBIRTH_ZONE,
  RESORT_YARD,
  SAWMILL_YARD,
  SELL_ZONE,
  SHOP_ZONE,
  SILO_ZONE,
  SNOWMAN_POSITIONS,
  SOUTH_MAIN_Z,
  UPGRADE_ZONE,
  WEST_AVE_X,
  generateTownTrees,
  groundHeightAt,
} from './townLayout';
import {
  buildChairliftPylon,
  buildChalet,
  buildDepotGantry,
  buildFestoonLights,
  buildGazebo,
  buildLogStack,
  buildSaltPallet,
  buildSnowSiloTower,
  buildSnowman,
  buildStreetLamp,
  buildStripedBollard,
  buildWoodFence,
  buildZonePad,
} from './models';
import { ProceduralTextures } from './textures';
import { applyFluffySnowShader, FluffySnowUniforms } from './snowShader';
import { ResolvedTier, WORLD_PLAYABLE_RADIUS } from './types';

export interface TownWorld {
  root: THREE.Group;
  skyMesh: THREE.Mesh;
  skyUniforms: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
  };
  terrainSnowUniforms: FluffySnowUniforms;
  sellRing: THREE.Mesh;
  siloRing: THREE.Mesh;
  upgradeRing: THREE.Mesh;
  shopRing: THREE.Mesh;
  rebirthRing: THREE.Mesh;
  chimneyTips: Array<{ x: number; y: number; z: number }>;
  lampGlows: THREE.Sprite[];
  setGraphicsTier: (tier: ResolvedTier) => void;
  dispose: () => void;
}

function makeZoneSignSprite(
  label: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
  disposables: Array<{ dispose: () => void }>,
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 12, 240, 56, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = textHex;
  ctx.font = '800 30px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.2, 1.32, 1);
  disposables.push(tex, mat);
  return sprite;
}

function makeWarmLampGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 244, 200, 0.96)');
  g.addColorStop(0.28, 'rgba(255, 198, 92, 0.58)');
  g.addColorStop(0.62, 'rgba(255, 148, 42, 0.18)');
  g.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBakedHighwayTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const span = WORLD_PLAYABLE_RADIUS * 2;
  const s = size / span;
  const toPx = (w: number) => (w + WORLD_PLAYABLE_RADIUS) * s;

  const drawRoadShapes = (extraPx: number) => {
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';

    // Outer Alpine Highway Loop
    ctx.lineWidth = HIGHWAY_HALF_WIDTH * 2 * s + extraPx;
    ctx.beginPath();
    ctx.roundRect(
      toPx(-HIGHWAY_LOOP_R),
      toPx(-HIGHWAY_LOOP_R),
      HIGHWAY_LOOP_R * 2 * s,
      HIGHWAY_LOOP_R * 2 * s,
      HIGHWAY_CORNER_R * s,
    );
    ctx.stroke();

    // Inner Valley Ring
    ctx.lineWidth = INNER_LOOP_HALF_WIDTH * 2 * s + extraPx;
    ctx.beginPath();
    ctx.roundRect(
      toPx(-INNER_LOOP_R),
      toPx(-INNER_LOOP_R),
      INNER_LOOP_R * 2 * s,
      INNER_LOOP_R * 2 * s,
      INNER_CORNER_R * s,
    );
    ctx.stroke();

    // Main Village Arteries
    ctx.lineWidth = 10.0 * s + extraPx;
    ctx.beginPath();
    ctx.moveTo(toPx(-24), toPx(SOUTH_MAIN_Z));
    ctx.lineTo(toPx(74), toPx(SOUTH_MAIN_Z));
    ctx.moveTo(toPx(-74), toPx(NORTH_CROSS_Z));
    ctx.lineTo(toPx(74), toPx(NORTH_CROSS_Z));
    ctx.moveTo(toPx(EAST_MAIN_X), toPx(-54));
    ctx.lineTo(toPx(EAST_MAIN_X), toPx(54));
    ctx.moveTo(toPx(0), toPx(-76.5));
    ctx.lineTo(toPx(0), toPx(76.5));
    ctx.moveTo(toPx(-76.5), toPx(0));
    ctx.lineTo(toPx(76.5), toPx(0));
    ctx.stroke();

    ctx.lineWidth = 9.6 * s + extraPx;
    ctx.beginPath();
    ctx.moveTo(toPx(WEST_AVE_X), toPx(-54));
    ctx.lineTo(toPx(WEST_AVE_X), toPx(27));
    ctx.stroke();

    // Central Town Square Roundabout Plaza
    ctx.beginPath();
    ctx.arc(toPx(0), toPx(0), PLAZA_OUTER_R * s + extraPx * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Depot, Resort & Sawmill aprons
    const pad = extraPx * 0.5;
    for (const yd of [DEPOT_YARD, RESORT_YARD, SAWMILL_YARD]) {
      ctx.beginPath();
      ctx.roundRect(
        toPx(yd.minX) - pad,
        toPx(yd.minZ) - pad,
        (yd.maxX - yd.minX) * s + extraPx,
        (yd.maxZ - yd.minZ) * s + extraPx,
        10,
      );
      ctx.fill();
    }
  };

  // 1. Crisp beveled concrete stone curb border (zero jagged pixelation!)
  ctx.strokeStyle = '#7f8c9b';
  ctx.fillStyle = '#7f8c9b';
  drawRoadShapes(14);

  // 2. Crisp dark wet slate alpine asphalt surface (bold realistic-arcade contrast vs fluffy snow)
  ctx.strokeStyle = '#1c232d';
  ctx.fillStyle = '#1c232d';
  drawRoadShapes(0);

  // 3. Subtle asphalt aggregate + damp sheen noise over painted road pixels
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 6500; i++) {
    const x = (i * 227) % size;
    const y = (i * 419) % size;
    const sz = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 152, 178, 0.08)' : 'rgba(10, 14, 20, 0.14)';
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();

  // 4. Cut out Gazebo island & Frozen Lake cleanly
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), PLAZA_INNER_R * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Crisp white edge shoulder stripes along the outer highway
  ctx.strokeStyle = 'rgba(226, 236, 248, 0.56)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.roundRect(
    toPx(-HIGHWAY_LOOP_R + HIGHWAY_HALF_WIDTH - 0.6),
    toPx(-HIGHWAY_LOOP_R + HIGHWAY_HALF_WIDTH - 0.6),
    (HIGHWAY_LOOP_R - HIGHWAY_HALF_WIDTH + 0.6) * 2 * s,
    (HIGHWAY_LOOP_R - HIGHWAY_HALF_WIDTH + 0.6) * 2 * s,
    Math.max(4, (HIGHWAY_CORNER_R - HIGHWAY_HALF_WIDTH + 0.6) * s),
  );
  ctx.stroke();

  // 6. Crisp amber-yellow dashed highway & artery centerlines
  ctx.strokeStyle = 'rgba(248, 198, 66, 0.92)';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([20, 18]);
  ctx.beginPath();
  ctx.moveTo(toPx(WEST_AVE_X), toPx(SOUTH_MAIN_Z));
  ctx.lineTo(toPx(HIGHWAY_LOOP_R), toPx(SOUTH_MAIN_Z));
  ctx.moveTo(toPx(-HIGHWAY_LOOP_R), toPx(NORTH_CROSS_Z));
  ctx.lineTo(toPx(HIGHWAY_LOOP_R), toPx(NORTH_CROSS_Z));
  ctx.moveTo(toPx(EAST_MAIN_X), toPx(-INNER_LOOP_R));
  ctx.lineTo(toPx(EAST_MAIN_X), toPx(INNER_LOOP_R));
  ctx.moveTo(toPx(WEST_AVE_X), toPx(-INNER_LOOP_R));
  ctx.lineTo(toPx(WEST_AVE_X), toPx(SOUTH_MAIN_Z));
  ctx.moveTo(toPx(0), toPx(-HIGHWAY_LOOP_R));
  ctx.lineTo(toPx(0), toPx(-PLAZA_OUTER_R));
  ctx.moveTo(toPx(0), toPx(PLAZA_OUTER_R));
  ctx.lineTo(toPx(0), toPx(HIGHWAY_LOOP_R));
  ctx.moveTo(toPx(-HIGHWAY_LOOP_R), toPx(0));
  ctx.lineTo(toPx(-PLAZA_OUTER_R), toPx(0));
  ctx.moveTo(toPx(PLAZA_OUTER_R), toPx(0));
  ctx.lineTo(toPx(HIGHWAY_LOOP_R), toPx(0));
  ctx.stroke();

  // Inner valley ring divider
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(
    toPx(-INNER_LOOP_R),
    toPx(-INNER_LOOP_R),
    INNER_LOOP_R * 2 * s,
    INNER_LOOP_R * 2 * s,
    INNER_CORNER_R * s,
  );
  ctx.stroke();

  // Outer highway bold centerline
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.roundRect(
    toPx(-HIGHWAY_LOOP_R),
    toPx(-HIGHWAY_LOOP_R),
    HIGHWAY_LOOP_R * 2 * s,
    HIGHWAY_LOOP_R * 2 * s,
    HIGHWAY_CORNER_R * s,
  );
  ctx.stroke();
  ctx.setLineDash([]);

  // 7. Crisp white pedestrian crosswalk zebra stripes at plaza entrances
  ctx.fillStyle = 'rgba(235, 242, 250, 0.78)';
  for (let i = -3; i <= 3; i++) {
    const off = i * 1.15;
    ctx.fillRect(toPx(off) - 3, toPx(PLAZA_OUTER_R + 0.8), 6, 16);
    ctx.fillRect(toPx(off) - 3, toPx(-PLAZA_OUTER_R - 2.2), 6, 16);
    ctx.fillRect(toPx(PLAZA_OUTER_R + 0.8), toPx(off) - 3, 16, 6);
    ctx.fillRect(toPx(-PLAZA_OUTER_R - 2.2), toPx(off) - 3, 16, 6);
  }

  // 8. Painted bay chevron markings under Sell & Shop stations
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(toPx(SELL_ZONE.x - 4.0), toPx(SELL_ZONE.z - 4.0), 8.0 * s, 8.0 * s);
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
  ctx.strokeRect(toPx(SHOP_ZONE.x - 3.6), toPx(SHOP_ZONE.z - 3.6), 7.2 * s, 7.2 * s);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function buildSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: TownWorld['skyUniforms'];
} {
  const uniforms: TownWorld['skyUniforms'] = {
    uTopColor: { value: new THREE.Color(0x28568e) },
    uMidColor: { value: new THREE.Color(0x6ea6dc) },
    uHorizonColor: { value: new THREE.Color(0xf0cba4) },
    uSunDir: { value: new THREE.Vector3(56, 30, 28).normalize() },
    uSunColor: { value: new THREE.Color(0xffe1a8) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
        float sunAmt = max(0.0, dot(normalize(vWorldDir), normalize(uSunDir)));
        col += uSunColor * pow(sunAmt, 14.0) * 0.35;
        col += uSunColor * smoothstep(0.996, 0.9994, sunAmt) * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 16), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

function buildWoodBench(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6c4226, roughness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x202830, roughness: 0.45, metalness: 0.72 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.88 });
  for (const sx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), iron);
    leg.position.set(sx, 0.24, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.48), wood);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.08), wood);
  back.position.set(0, 0.72, -0.22);
  back.rotation.x = -0.14;
  back.castShadow = true;
  g.add(back);
  const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.36), snow);
  snowCap.position.set(0, 0.52, 0.02);
  g.add(snowCap);
  return g;
}

export function buildTownWorld(textures: ProceduralTextures): TownWorld {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 0. Atmospheric gradient alpine sky dome
  const sky = buildSkyDome();
  root.add(sky.mesh);
  disposables.push(sky.mesh.geometry, sky.mesh.material as THREE.Material);

  // 1. Massive sculpted alpine valley terrain (360m x 360m!)
  const terrainGeo = new THREE.PlaneGeometry(360, 360, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, groundHeightAt(pos.getX(i), pos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xeef5fc,
    map: textures.snowTerrainAlbedo,
    bumpMap: textures.snowTerrainBump,
    bumpScale: 0.44,
    roughness: 0.8,
    metalness: 0.02,
    envMapIntensity: 0.58,
  });
  const terrainSnowUniforms = applyFluffySnowShader(
    terrainMat,
    textures.snowTerrainAlbedo,
    textures.snowTerrainBump,
    undefined,
    'fluffy-terrain-snow-v1',
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 2. Razor-sharp 2048x2048 vector-drawn wet alpine asphalt roads & stone curbs
  const span = WORLD_PLAYABLE_RADIUS * 2;
  const roadTex = createBakedHighwayTexture(textures.roadBaseAlbedo.anisotropy || 4);
  const roadBaseGeo = new THREE.PlaneGeometry(span, span);
  roadBaseGeo.rotateX(-Math.PI / 2);
  const roadBaseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roadTex,
    transparent: true,
    alphaTest: 0.4,
    roughness: 0.32, // subtle damp sheen reflecting golden sky & headlights!
    metalness: 0.16,
    envMapIntensity: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadBase = new THREE.Mesh(roadBaseGeo, roadBaseMat);
  roadBase.position.y = 0.04;
  roadBase.receiveShadow = true;
  root.add(roadBase);
  disposables.push(roadBaseGeo, roadBaseMat, roadTex);

  // 3. Frozen Alpine Lake with glossy clearcoat ice & wooden pier dock
  const pondGeo = new THREE.CircleGeometry(1, 40);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.pondIceAlbedo,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.25,
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.scale.set(POND_CENTER.rx, 1, POND_CENTER.rz);
  pond.position.set(POND_CENTER.x, 0.045, POND_CENTER.z);
  pond.receiveShadow = true;
  root.add(pond);
  disposables.push(pondGeo, pondMat);

  const dockWood = new THREE.MeshStandardMaterial({
    color: 0x6c4226,
    map: textures.timberAlbedo,
    bumpMap: textures.timberBump,
    bumpScale: 0.05,
    roughness: 0.84,
  });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.24, 2.3), dockWood);
  dock.position.set(POND_CENTER.x + POND_CENTER.rx - 1.2, 0.15, POND_CENTER.z - 1.2);
  dock.castShadow = true;
  dock.receiveShadow = true;
  root.add(dock);

  // 4. Centerpiece Town Square Gazebo + stone island apron + festoon lights
  const islandStoneMat = new THREE.MeshStandardMaterial({
    color: 0x8b98a6,
    map: textures.stoneAlbedo,
    roughness: 0.82,
    metalness: 0.04,
  });
  const gazeboIsland = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_INNER_R + 0.2, PLAZA_INNER_R + 0.45, 0.2, 24), islandStoneMat);
  gazeboIsland.position.y = 0.09;
  gazeboIsland.receiveShadow = true;
  root.add(gazeboIsland);
  const gazebo = buildGazebo(textures);
  gazebo.position.y = 0.14;
  gazebo.add(buildFestoonLights(2.15, 3.0, 14));
  root.add(gazebo);

  // 5. All Valley Buildings grounded on stone sidewalk aprons
  const chimneyTips: Array<{ x: number; y: number; z: number }> = [];
  for (const bp of BUILDINGS) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(bp.w + 1.8, 0.16, bp.d + 1.8), islandStoneMat);
    apron.position.set(bp.x, 0.07, bp.z);
    apron.rotation.y = bp.rotY;
    apron.receiveShadow = true;
    root.add(apron);

    root.add(buildChalet(bp, textures));
    const cos = Math.cos(bp.rotY);
    const sin = Math.sin(bp.rotY);
    const lx = bp.w * 0.28;
    const lz = -bp.d * 0.22;
    chimneyTips.push({
      x: bp.x + lx * cos + lz * sin,
      y: bp.h + 2.5,
      z: bp.z - lx * sin + lz * cos,
    });
  }

  // Cozy village benches around the Gazebo & plaza
  for (const [bx, bz, bry] of [
    [-7.8, 9.2, 0.72],
    [7.8, 9.2, -0.72],
    [-8.2, -5.8, -0.58],
    [8.2, -5.8, 0.58],
  ] as Array<[number, number, number]>) {
    const bench = buildWoodBench();
    bench.position.set(bx, 0.02, bz);
    bench.rotation.y = bry;
    root.add(bench);
  }

  // 6. Timberpeak Snow Silo Tower landmark right beside the expanded Depot!
  const siloTower = buildSnowSiloTower();
  siloTower.position.set(47.6, 0, 32.0);
  root.add(siloTower);

  // 7. Distinct Grounded Utility Station Pads + overhead gantry arches & bollards
  root.add(depotDetails());
  const sellPad = buildZonePad(0x10b981, SELL_ZONE.radius - 0.5);
  sellPad.group.position.set(SELL_ZONE.x, 0.04, SELL_ZONE.z);
  root.add(sellPad.group);

  const sellGantry = buildDepotGantry(0x10b981);
  sellGantry.position.set(SELL_ZONE.x, 0, SELL_ZONE.z);
  sellGantry.rotation.y = Math.PI / 2;
  root.add(sellGantry);

  for (const [bx, bz] of [
    [SELL_ZONE.x - 4.0, SELL_ZONE.z - 4.5],
    [SELL_ZONE.x - 4.0, SELL_ZONE.z + 4.5],
    [SELL_ZONE.x + 4.0, SELL_ZONE.z - 4.5],
    [SELL_ZONE.x + 4.0, SELL_ZONE.z + 4.5],
    [SHOP_ZONE.x - 3.6, SHOP_ZONE.z + 3.6],
    [SHOP_ZONE.x + 3.6, SHOP_ZONE.z + 3.6],
  ] as Array<[number, number]>) {
    const bol = buildStripedBollard();
    bol.position.set(bx, 0.04, bz);
    root.add(bol);
  }
  for (const [px, pz, ry] of [
    [45.5, 29.0, 0.2],
    [45.5, 31.2, -0.15],
    [35.0, 40.5, 0.5],
  ] as Array<[number, number, number]>) {
    const pal = buildSaltPallet();
    pal.position.set(px, 0.04, pz);
    pal.rotation.y = ry;
    root.add(pal);
  }
  for (const [fx, fz, len, ry] of [
    [POND_CENTER.x + 1, POND_CENTER.z - POND_CENTER.rz - 1.2, 12, 0],
    [47.5, 27.5, 11, Math.PI / 2],
    [-46.8, -32.0, 10, Math.PI / 2],
  ] as Array<[number, number, number, number]>) {
    const fence = buildWoodFence(len);
    fence.position.set(fx, 0, fz);
    fence.rotation.y = ry;
    root.add(fence);
  }

  const siloPad = buildZonePad(0xf59e0b, SILO_ZONE.radius - 0.4);
  siloPad.group.position.set(SILO_ZONE.x, 0.04, SILO_ZONE.z);
  root.add(siloPad.group);

  const upgradePad = buildZonePad(0xf97316, UPGRADE_ZONE.radius - 0.4);
  upgradePad.group.position.set(UPGRADE_ZONE.x, 0.04, UPGRADE_ZONE.z);
  root.add(upgradePad.group);

  const shopPad = buildZonePad(0x0ea5e9, SHOP_ZONE.radius - 0.4);
  shopPad.group.position.set(SHOP_ZONE.x, 0.04, SHOP_ZONE.z);
  root.add(shopPad.group);

  const rebirthPad = buildZonePad(0xa855f7, REBIRTH_ZONE.radius - 0.35);
  rebirthPad.group.position.set(REBIRTH_ZONE.x, 0.04, REBIRTH_ZONE.z);
  root.add(rebirthPad.group);

  const shrineArch = buildDepotGantry(0xa855f7);
  shrineArch.position.set(REBIRTH_ZONE.x, 0, REBIRTH_ZONE.z);
  root.add(shrineArch);

  const signSpecs: Array<{ x: number; y: number; z: number; label: string; bg: string; border: string; text: string }> = [
    { x: SELL_ZONE.x, y: 5.9, z: SELL_ZONE.z, label: 'SELL SNOW', bg: 'rgba(6, 42, 31, 0.94)', border: '#10b981', text: '#ecfdf5' },
    { x: SILO_ZONE.x, y: 6.35, z: SILO_ZONE.z, label: 'SILO', bg: 'rgba(42, 28, 8, 0.94)', border: '#f59e0b', text: '#fef3c7' },
    { x: UPGRADE_ZONE.x, y: 5.3, z: UPGRADE_ZONE.z, label: 'UPGRADES', bg: 'rgba(45, 22, 8, 0.94)', border: '#f97316', text: '#ffedd5' },
    { x: SHOP_ZONE.x, y: 5.2, z: SHOP_ZONE.z, label: 'TRUCKS', bg: 'rgba(10, 32, 52, 0.94)', border: '#0ea5e9', text: '#e0f2fe' },
    { x: REBIRTH_ZONE.x, y: 5.9, z: REBIRTH_ZONE.z, label: 'REBIRTH', bg: 'rgba(38, 16, 62, 0.95)', border: '#fbbf24', text: '#fef08a' },
  ];
  for (const s of signSpecs) {
    const sp = makeZoneSignSprite(s.label, s.bg, s.border, s.text, disposables);
    sp.position.set(s.x, s.y, s.z);
    root.add(sp);
  }

  // 8. Ski Resort Chairlift Pylons & Cable
  const cableMat = new THREE.LineBasicMaterial({ color: 0x202a36 });
  for (const p of PYLON_POSITIONS) {
    const pylon = buildChairliftPylon();
    pylon.position.set(p.x, groundHeightAt(p.x, p.z), p.z);
    pylon.rotation.y = 0.24;
    root.add(pylon);
  }
  if (PYLON_POSITIONS.length >= 2) {
    const p1 = PYLON_POSITIONS[0];
    const p2 = PYLON_POSITIONS[1];
    const pts = [
      new THREE.Vector3(p1.x - 2.2, 8.2 + groundHeightAt(p1.x, p1.z), p1.z),
      new THREE.Vector3(p2.x - 2.2, 8.2 + groundHeightAt(p2.x, p2.z), p2.z),
    ];
    const cGeo = new THREE.BufferGeometry().setFromPoints(pts);
    root.add(new THREE.Line(cGeo, cableMat));
    disposables.push(cGeo, cableMat);
  }

  // 9. Sawmill Log Stacks
  const logs1 = buildLogStack();
  logs1.position.set(45.8, 0, -44.2);
  root.add(logs1);
  const logs2 = buildLogStack();
  logs2.position.set(28.5, 0, -44.2);
  root.add(logs2);

  // 10. Streetlamps with warm additive radial glow halos & Snowmen
  const lampGlowTex = makeWarmLampGlowTexture();
  const lampGlowMat = new THREE.SpriteMaterial({
    map: lampGlowTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(lampGlowTex, lampGlowMat);
  const lampGlows: THREE.Sprite[] = [];
  for (const l of LAMP_POSITIONS) {
    const built = buildStreetLamp(lampGlowMat);
    built.group.position.set(l.x, 0, l.z);
    root.add(built.group);
    if (built.glowSprite) lampGlows.push(built.glowSprite);
  }
  for (const sm of SNOWMAN_POSITIONS) {
    const snowman = buildSnowman();
    snowman.position.set(sm.x, 0, sm.z);
    snowman.rotation.y = sm.x > 0 ? -0.7 : 0.6;
    root.add(snowman);
  }

  // 11. Granite Boulders + soft fluffy snowdrift collars nestled around props & landmarks
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x626c78,
    map: textures.stoneAlbedo,
    roughness: 0.88,
    metalness: 0.06,
  });
  const driftGeo = new THREE.SphereGeometry(1.0, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const driftMat = new THREE.MeshStandardMaterial({
    color: 0xecf4fc,
    map: textures.snowTerrainAlbedo,
    bumpMap: textures.snowTerrainBump,
    bumpScale: 0.34,
    roughness: 0.8,
    metalness: 0.01,
    envMapIntensity: 0.56,
  });
  const driftSnowUniforms = applyFluffySnowShader(
    driftMat,
    textures.snowTerrainAlbedo,
    textures.snowTerrainBump,
    undefined,
    'fluffy-drift-snow-v1',
  );
  const addDriftPillow = (dx: number, dz: number, sx: number, sy: number, sz: number, ry = 0) => {
    const d = new THREE.Mesh(driftGeo, driftMat);
    d.position.set(dx, groundHeightAt(dx, dz) - 0.06, dz);
    d.scale.set(sx, sy, sz);
    d.rotation.y = ry;
    d.receiveShadow = true;
    root.add(d);
  };

  for (const [rx, rz, rs] of [
    [-46.0, 36.0, 1.45],
    [-43.0, 44.0, 1.25],
    [83.5, -2.0, 1.5],
    [-83.5, 4.0, 1.45],
  ] as Array<[number, number, number]>) {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, rs * 0.44, rz);
    rock.scale.set(rs * 1.15, rs * 0.78, rs);
    rock.castShadow = true;
    rock.receiveShadow = true;
    root.add(rock);
    addDriftPillow(rx + 0.3, rz - 0.2, rs * 1.85, rs * 0.38, rs * 1.6, rx * 0.3);
  }
  // Soft seamless snow blanket mound nestled around Gazebo base (zero flower-petal scallops!)
  addDriftPillow(0, 0, PLAZA_INNER_R * 0.88, 0.24, PLAZA_INNER_R * 0.88, 0);
  for (const l of LAMP_POSITIONS) {
    addDriftPillow(l.x + 0.12, l.z - 0.1, 1.05, 0.18, 0.96, l.x + l.z);
  }
  for (const sm of SNOWMAN_POSITIONS) {
    addDriftPillow(sm.x, sm.z, 1.52, 0.2, 1.44, sm.x * 0.2);
  }
  for (const [cx, cz, sx, sz] of [
    [45.8, 34.4, 2.8, 2.2],
    [48.2, 29.8, 2.4, 2.0],
    [35.2, 42.2, 2.2, 1.7],
    [-46.2, -31.8, 2.5, 2.1],
    [46.5, -45.5, 2.6, 2.1],
    [27.5, -45.5, 2.4, 2.0],
  ] as Array<[number, number, number, number]>) {
    addDriftPillow(cx, cz, sx, 0.46, sz, cx * 0.17);
  }
  disposables.push(rockGeo, rockMat, driftGeo, driftMat, dockWood, islandStoneMat);
  // Keep drift snow shader sun & headlight beams aligned with terrainSnowUniforms by sharing refs
  driftSnowUniforms.uSunDir = terrainSnowUniforms.uSunDir;
  driftSnowUniforms.uBeamOrigin = terrainSnowUniforms.uBeamOrigin;
  driftSnowUniforms.uBeamDir = terrainSnowUniforms.uBeamDir;
  driftSnowUniforms.uBeamIntensity = terrainSnowUniforms.uBeamIntensity;
  driftSnowUniforms.uBeamColor = terrainSnowUniforms.uBeamColor;

  // 12. Instanced Rich 3-Tier Snow-Laden Alpine Spruce Forests
  const trees = generateTownTrees();
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.8, 7);
  trunkGeo.translate(0, 0.9, 0);
  const tier1Geo = new THREE.ConeGeometry(1.88, 2.75, 8);
  tier1Geo.translate(0, 2.25, 0);
  const tier2Geo = new THREE.ConeGeometry(1.42, 2.4, 8);
  tier2Geo.translate(0, 3.65, 0);
  const tier3Geo = new THREE.ConeGeometry(0.95, 1.9, 8);
  tier3Geo.translate(0, 4.95, 0);
  const snowCapGeo = new THREE.ConeGeometry(0.92, 1.35, 8);
  snowCapGeo.translate(0, 5.28, 0);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x462b1c, roughness: 0.92 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1d613f, roughness: 0.8 });
  const pineSnowMat = new THREE.MeshStandardMaterial({
    color: 0xeaf3fc,
    map: textures.snowTerrainAlbedo,
    bumpMap: textures.snowTerrainBump,
    bumpScale: 0.25,
    roughness: 0.8,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const tier1Inst = new THREE.InstancedMesh(tier1Geo, pineMat, trees.length);
  const tier2Inst = new THREE.InstancedMesh(tier2Geo, pineMat, trees.length);
  const tier3Inst = new THREE.InstancedMesh(tier3Geo, pineMat, trees.length);
  const capInst = new THREE.InstancedMesh(snowCapGeo, pineSnowMat, trees.length);
  tier1Inst.castShadow = true;
  tier2Inst.castShadow = true;
  tier3Inst.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    const gy = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, gy - 0.1, t.z);
    dummy.rotation.set(0, (i * 2.17) % (Math.PI * 2), 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    tier1Inst.setMatrixAt(i, dummy.matrix);
    tier2Inst.setMatrixAt(i, dummy.matrix);
    tier3Inst.setMatrixAt(i, dummy.matrix);
    capInst.setMatrixAt(i, dummy.matrix);
    color.setHex(0x1b4e38).multiplyScalar(t.tint);
    tier1Inst.setColorAt(i, color);
    tier2Inst.setColorAt(i, color);
    tier3Inst.setColorAt(i, color);
  }
  for (const inst of [trunkInst, tier1Inst, tier2Inst, tier3Inst, capInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }
  if (tier1Inst.instanceColor) tier1Inst.instanceColor.needsUpdate = true;
  if (tier2Inst.instanceColor) tier2Inst.instanceColor.needsUpdate = true;
  if (tier3Inst.instanceColor) tier3Inst.instanceColor.needsUpdate = true;
  root.add(trunkInst, tier1Inst, tier2Inst, tier3Inst, capInst);
  disposables.push(trunkGeo, tier1Geo, tier2Geo, tier3Geo, snowCapGeo, trunkMat, pineMat, pineSnowMat);

  // 13. Layered Two-Tone Jagged Alpine Mountain Massifs (exposed granite cliff + sunlit snow ridge!)
  const peakRockGeo = new THREE.ConeGeometry(44, 78, 7);
  const peakRockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4e66,
    map: textures.stoneAlbedo,
    roughness: 0.88,
    metalness: 0.06,
  });
  const peakSnowGeo = new THREE.ConeGeometry(28, 44, 7);
  const peakSnowMat = new THREE.MeshStandardMaterial({
    color: 0xedf4fc,
    map: textures.snowTerrainAlbedo,
    bumpMap: textures.snowTerrainBump,
    bumpScale: 0.25,
    roughness: 0.76,
    metalness: 0.02,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const dist = 156 + (i % 3) * 20;
    const ps = 1.05 + (i % 4) * 0.28;
    const peakGroup = new THREE.Group();
    peakGroup.position.set(Math.cos(a) * dist, 18 * ps, Math.sin(a) * dist);
    peakGroup.rotation.y = i * 0.85;
    peakGroup.scale.set(ps * 1.25, ps, ps);

    const rockBody = new THREE.Mesh(peakRockGeo, peakRockMat);
    peakGroup.add(rockBody);

    const snowCrown = new THREE.Mesh(peakSnowGeo, peakSnowMat);
    snowCrown.position.y = 20;
    peakGroup.add(snowCrown);

    root.add(peakGroup);
  }
  disposables.push(peakRockGeo, peakRockMat, peakSnowGeo, peakSnowMat);

  const setGraphicsTier = (tier: ResolvedTier) => {
    const showGlows = tier !== 'low';
    const glowScale = tier === 'ultra' ? 3.8 : tier === 'high' ? 3.0 : 2.3;
    lampGlowMat.opacity = tier === 'ultra' ? 0.48 : tier === 'high' ? 0.34 : 0.22;
    for (let i = 0; i < lampGlows.length; i++) {
      lampGlows[i].visible = showGlows;
      lampGlows[i].scale.set(glowScale, glowScale, 1);
    }
    const envInt = tier === 'low' ? 0.42 : tier === 'balanced' ? 0.72 : tier === 'high' ? 1.08 : 1.45;
    terrainMat.envMapIntensity = envInt * 0.55;
    roadBaseMat.envMapIntensity = envInt * 0.95;
    pondMat.envMapIntensity = envInt * 1.3;
  };

  return {
    root,
    skyMesh: sky.mesh,
    skyUniforms: sky.uniforms,
    terrainSnowUniforms,
    sellRing: sellPad.ring,
    siloRing: siloPad.ring,
    upgradeRing: upgradePad.ring,
    shopRing: shopPad.ring,
    rebirthRing: rebirthPad.ring,
    chimneyTips,
    lampGlows,
    setGraphicsTier,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
