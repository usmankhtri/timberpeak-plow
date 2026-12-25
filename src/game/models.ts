import * as THREE from 'three';
import { BuildingBlueprint } from './types';
import { ProceduralTextures } from './textures';
import { createVolumetricHeadlightGroup, HeadlightBeamUniforms } from './headlightFX';

export interface TruckRig {
  root: THREE.Group;
  bodyTilt: THREE.Group;
  bladePivot: THREE.Group;
  bladeMeshGroup: THREE.Group;
  beaconPivot: THREE.Group;
  bladeSnowWave: THREE.Mesh;
  hopperSnowPile: THREE.Mesh;
  truckSnowCaps: THREE.Mesh[];
  saltHopper: THREE.Group;
  saltSpinner: THREE.Mesh;
  brakeLightMat: THREE.MeshStandardMaterial;
  reverseLightMat: THREE.MeshStandardMaterial;
  headlightConeGroup: THREE.Group;
  headlightBeamUniforms: HeadlightBeamUniforms;
  headlightSpotLight: THREE.SpotLight;
  headlightGlowSprites: THREE.Sprite[];
  brakeGlowSprites: THREE.Sprite[];
  wiperPivots: THREE.Group[];
  cabInteriorGroup: THREE.Group;
  cabWiperPivots: THREE.Group[];
  cabExteriorHidden: THREE.Object3D[];
  steeringWheel: THREE.Group;
  wheelMeshes: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  shadowDisc: THREE.Mesh;
  setUpgrades: (bladeLevel: number, saltLevel: number, hopperLevel: number, rebirths?: number) => void;
  setRigPreset: (bodyHex: number, trimHex: number, bladeScaleX: number, rebirths?: number) => void;
}

export function buildSnowplowTruck(textures: ProceduralTextures): TruckRig {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const redPaint = new THREE.MeshPhysicalMaterial({
    color: 0xa41e18,
    roughness: 0.24,
    metalness: 0.34,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
  });
  const creamTrim = new THREE.MeshPhysicalMaterial({
    color: 0xf4ece0,
    roughness: 0.34,
    metalness: 0.1,
    clearcoat: 0.45,
    clearcoatRoughness: 0.26,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x252c34,
    roughness: 0.42,
    metalness: 0.74,
  });
  const chromeSteel = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0,
    roughness: 0.16,
    metalness: 0.9,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x1d2126,
    roughness: 0.92,
    metalness: 0.02,
  });
  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x215575,
    roughness: 0.1,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xffb324,
    emissive: 0xff9800,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xffe29e,
    emissiveIntensity: 2.2,
    roughness: 0.14,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xff2b20,
    emissive: 0xd91c1c,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xf8fafc,
    emissiveIntensity: 0.05,
    roughness: 0.18,
  });
  const bladeStripeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.bladeStripeAlbedo,
    roughness: 0.36,
    metalness: 0.52,
  });

  // Ground contact shadow
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 6.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, 0.085, 0.18);
  root.add(shadowDisc);

  // Heavy-duty steel chassis & front/rear bumpers
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.36, 4.15), darkSteel);
  chassis.position.set(0, 0.54, -0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyTilt.add(chassis);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.24), chromeSteel);
  rearBumper.position.set(0, 0.56, -2.14);
  bodyTilt.add(rearBumper);

  // Open Snow Hopper Dump Bed (sides + front bulkhead + tailgate)
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 2.2), darkSteel);
  bedFloor.position.set(0, 0.78, -1.0);
  bodyTilt.add(bedFloor);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 2.2), redPaint);
    wall.position.set(side * 0.94, 1.14, -1.0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    bodyTilt.add(wall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 2.24), creamTrim);
    rail.position.set(side * 0.94, 1.5, -1.0);
    bodyTilt.add(rail);

    // Side curved wheel arch fenders + chrome running-board step bars + rear mud flaps
    const archGeo = new THREE.TorusGeometry(0.56, 0.085, 7, 14, Math.PI);
    const frontArch = new THREE.Mesh(archGeo, darkSteel);
    frontArch.rotation.y = Math.PI / 2;
    frontArch.position.set(side * 1.0, 0.56, 1.12);
    frontArch.castShadow = true;
    bodyTilt.add(frontArch);

    const rearArch = new THREE.Mesh(archGeo, darkSteel);
    rearArch.rotation.y = Math.PI / 2;
    rearArch.position.set(side * 1.0, 0.56, -1.08);
    rearArch.castShadow = true;
    bodyTilt.add(rearArch);

    const stepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.28, 8), chromeSteel);
    stepBar.rotation.x = Math.PI / 2;
    stepBar.position.set(side * 1.02, 0.42, 0.16);
    bodyTilt.add(stepBar);

    const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), rubber);
    mudFlap.position.set(side * 1.04, 0.4, -1.66);
    bodyTilt.add(mudFlap);
  }
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.68, 0.14), redPaint);
  tailgate.position.set(0, 1.14, -2.06);
  tailgate.castShadow = true;
  bodyTilt.add(tailgate);

  // Dynamic rising 3D Soft Fluffy Snow Pile inside Hopper Bed!
  const pileGeo = new THREE.DodecahedronGeometry(0.84, 2);
  pileGeo.scale(0.95, 0.65, 1.08);
  const hopperSnowPile = new THREE.Mesh(
    pileGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      map: textures.snowTerrainAlbedo,
      bumpMap: textures.snowTerrainBump,
      bumpScale: 0.22,
      roughness: 0.84,
      metalness: 0.01,
    }),
  );
  hopperSnowPile.position.set(0, 1.0, -1.0);
  hopperSnowPile.scale.set(0.01, 0.01, 0.01);
  hopperSnowPile.visible = false;
  bodyTilt.add(hopperSnowPile);

  // Sculpted beveled sloped hood, grille & heavy front bumper
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.68, -0.32);
  hoodShape.lineTo(0.62, -0.32);
  hoodShape.quadraticCurveTo(0.7, -0.22, 0.68, 0.12);
  hoodShape.quadraticCurveTo(0.64, 0.28, 0.42, 0.31);
  hoodShape.lineTo(-0.68, 0.36);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  hoodGeo.center();
  hoodGeo.rotateY(-Math.PI / 2);
  const hood = new THREE.Mesh(hoodGeo, redPaint);
  hood.position.set(0, 1.04, 1.24);
  hood.castShadow = true;
  hood.receiveShadow = true;
  bodyTilt.add(hood);

  // Subtle hood power bulge
  const bulge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.92), redPaint);
  bulge.position.set(0, 1.38, 1.18);
  bulge.rotation.x = 0.06;
  bodyTilt.add(bulge);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.08), darkSteel);
  grille.position.set(0, 0.98, 1.98);
  bodyTilt.add(grille);
  for (let g = 0; g < 4; g++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.11), chromeSteel);
    slat.position.set(0, 0.84 + g * 0.095, 1.99);
    bodyTilt.add(slat);
  }
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.25, 0.28), darkSteel);
  frontBumper.position.set(0, 0.62, 2.02);
  frontBumper.castShadow = true;
  bodyTilt.add(frontBumper);
  for (const side of [-0.52, 0.52]) {
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.16), chromeSteel);
    hook.position.set(side, 0.58, 2.16);
    bodyTilt.add(hook);
  }

  // Dynamic volumetric dual headlight cones + ground/bank beam reflection pool
  const { group: headlightConeGroup, uniforms: headlightBeamUniforms } = createVolumetricHeadlightGroup();
  const makeLensGlowTex = (inner: string, mid: string) => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const cx = cv.getContext('2d');
    if (cx) {
      const g = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, inner);
      g.addColorStop(0.42, mid);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g;
      cx.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(cv);
  };
  const hlGlowMat = new THREE.SpriteMaterial({
    map: makeLensGlowTex('rgba(255,250,224,0.95)', 'rgba(255,222,130,0.45)'),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const brakeGlowMat = new THREE.SpriteMaterial({
    map: makeLensGlowTex('rgba(255,110,95,0.98)', 'rgba(235,30,30,0.52)'),
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const headlightGlowSprites: THREE.Sprite[] = [];
  const brakeGlowSprites: THREE.Sprite[] = [];

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 12), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(side * 0.68, 1.02, 1.94);
    bodyTilt.add(hl);

    const hlHalo = new THREE.Sprite(hlGlowMat);
    hlHalo.position.set(side * 0.68, 1.02, 2.06);
    hlHalo.scale.set(1.15, 1.15, 1);
    bodyTilt.add(hlHalo);
    headlightGlowSprites.push(hlHalo);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.09), brakeLightMat);
    tl.position.set(side * 0.76, 0.92, -2.14);
    bodyTilt.add(tl);

    const brHalo = new THREE.Sprite(brakeGlowMat);
    brHalo.position.set(side * 0.76, 0.92, -2.26);
    brHalo.scale.set(0.95, 0.95, 1);
    bodyTilt.add(brHalo);
    brakeGlowSprites.push(brHalo);

    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), reverseLightMat);
    rev.position.set(side * 0.46, 0.92, -2.14);
    bodyTilt.add(rev);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.12), darkSteel);
    mirror.position.set(side * 1.06, 1.66, 0.68);
    bodyTilt.add(mirror);
  }

  // Real forward headlight SpotLight illuminating snow ahead (intensity scaled by lighting/tier!)
  const headlightSpotLight = new THREE.SpotLight(0xffe9b5, 0, 26, Math.PI * 0.24, 0.55, 1.4);
  headlightSpotLight.position.set(0, 1.28, 2.0);
  headlightSpotLight.target.position.set(0, 0.1, 14.5);
  bodyTilt.add(headlightSpotLight);
  bodyTilt.add(headlightSpotLight.target);

  // Vertical chrome diesel exhaust stack behind cab passenger side
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.68, 10), chromeSteel);
  exhaustStack.position.set(0.88, 1.56, -0.34);
  exhaustStack.castShadow = true;
  bodyTilt.add(exhaustStack);
  const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 10), darkSteel);
  exhaustTip.position.set(0.9, 2.42, -0.38);
  exhaustTip.rotation.z = -0.35;
  bodyTilt.add(exhaustTip);

  bodyTilt.add(headlightConeGroup);

  // Sculpted beveled cab body, rounded cream roof, visor & recessed glazing
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.68, -0.5);
  cabShape.lineTo(0.68, -0.5);
  cabShape.lineTo(0.66, 0.05);
  cabShape.quadraticCurveTo(0.56, 0.48, 0.36, 0.52);
  cabShape.lineTo(-0.62, 0.52);
  cabShape.quadraticCurveTo(-0.7, 0.48, -0.68, 0.32);
  cabShape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.09,
  });
  cabGeo.center();
  cabGeo.rotateY(-Math.PI / 2);
  const cab = new THREE.Mesh(cabGeo, redPaint);
  cab.position.set(0, 1.62, 0.24);
  cab.castShadow = true;
  cab.receiveShadow = true;
  bodyTilt.add(cab);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.7, -0.06);
  roofShape.lineTo(0.62, -0.06);
  roofShape.quadraticCurveTo(0.7, 0.04, 0.54, 0.08);
  roofShape.lineTo(-0.56, 0.09);
  roofShape.quadraticCurveTo(-0.74, 0.05, -0.7, -0.06);
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.82,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  });
  roofGeo.center();
  roofGeo.rotateY(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, creamTrim);
  roof.position.set(0, 2.22, 0.22);
  roof.castShadow = true;
  bodyTilt.add(roof);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 0.32), darkSteel);
  visor.position.set(0, 2.09, 0.96);
  visor.rotation.x = 0.28;
  bodyTilt.add(visor);

  // Twin rear hopper work floodlights mounted on back edge of cab roof
  for (const wx of [-0.54, 0.54]) {
    const workHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.09), darkSteel);
    workHousing.position.set(wx, 2.16, -0.52);
    bodyTilt.add(workHousing);
    const workLens = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), headlightMat);
    workLens.position.set(wx, 2.16, -0.57);
    bodyTilt.add(workLens);
  }

  // Amber cab roof clearance marker lights
  for (const mx of [-0.62, -0.22, 0.22, 0.62]) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.08), amberGlow);
    marker.position.set(mx, 2.33, 0.8);
    bodyTilt.add(marker);
  }

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.07), windshieldMat);
  frontGlass.position.set(0, 1.75, 1.012);
  frontGlass.rotation.x = -0.22;
  bodyTilt.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.07), windshieldMat);
  rearGlass.position.set(0, 1.74, -0.55);
  bodyTilt.add(rearGlass);

  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.004, 0.44, 0.92), windshieldMat);
  sideGlass.position.set(0, 1.74, 0.24);
  bodyTilt.add(sideGlass);

  // Recessed window seals, steps, slatted bed extensions and reflectors.
  const fittings = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({roughness:.42,metalness:.39}),48);
  let count=0;
  function trim(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    fittings.setMatrixAt(count,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    fittings.setColorAt(count++,new THREE.Color(color));
  }
  const black=0x172836, silver=0x93a8b7;
  for(const side of [-1,1]) {
    trim(side*.978,1.74,.24,.04,.54,1.04,black);
    trim(side*1.012,1.4,-1.22,.05,.115,1.52,silver);
    trim(side*1.044,1.39,-1.87,.025,.08,.16,0xff7d25);
    trim(side*.97,1.37,-.077,.14,.062,.22,black);
    trim(side*.865,1.76,1.015,.097,.57,.079,black);
    trim(side*1.04,.5,.1,.29,.055,.94,black);
    for(let k=0;k<4;k++) trim(side*1.04,.534,-.22+k*.208,.25,.018,.043,silver);
  }
  trim(0,1.48,1.083,1.74,.07,.07,black);
  trim(0,2.01,.966,1.76,.075,.09,black);
  const baseCount=count;
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) trim(side*.937,1.75,-1.99+j*.71,.075,.54,.085,black);
    for(let j=0;j<2;j++) trim(side*.956,1.68+j*.206,-1.26,.075,.136,1.86,silver);
  }
  const largeCount=count;
  for(const side of [-1,1]) {
    trim(side*.89,2.06,-1.06,.102,.085,1.69,black);
    trim(side*.88,1.78,-1.97,.08,.36,.11,0x72deff);
  }
  fittings.computeBoundingSphere();
  fittings.count=baseCount;
  bodyTilt.add(fittings);
  // Dynamic soft snow accumulation caps on roof, hood & bumper (builds up in storms!)
  const truckSnowMat = new THREE.MeshStandardMaterial({
    color: 0xedf5fc,
    map: textures.snowTerrainAlbedo,
    bumpMap: textures.snowTerrainBump,
    bumpScale: 0.24,
    roughness: 0.84,
    metalness: 0.01,
  });
  const roofCapGeo = new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  roofCapGeo.scale(1.06, 0.19, 0.72);
  const roofSnowCap = new THREE.Mesh(roofCapGeo, truckSnowMat);
  roofSnowCap.position.set(0, 2.3, 0.16);
  roofSnowCap.visible = false;
  bodyTilt.add(roofSnowCap);

  const hoodCapGeo = new THREE.SphereGeometry(0.68, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
  hoodCapGeo.scale(1.12, 0.16, 0.76);
  const hoodSnowCap = new THREE.Mesh(hoodCapGeo, truckSnowMat);
  hoodSnowCap.position.set(0, 1.38, 1.24);
  hoodSnowCap.rotation.x = 0.08;
  hoodSnowCap.visible = false;
  bodyTilt.add(hoodSnowCap);

  const bumperCapGeo = new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  bumperCapGeo.scale(1.72, 0.16, 0.24);
  const bumperSnowCap = new THREE.Mesh(bumperCapGeo, truckSnowMat);
  bumperSnowCap.position.set(0, 0.72, 2.02);
  bumperSnowCap.visible = false;
  bodyTilt.add(bumperSnowCap);

  const truckSnowCaps: THREE.Mesh[] = [roofSnowCap, hoodSnowCap, bumperSnowCap];

  // Exterior animated windshield wipers
  const wiperPivots: THREE.Group[] = [];
  for (const wx of [-0.36, 0.28]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 1.46, 1.015);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.03), darkSteel);
    arm.position.set(0, 0.22, 0);
    pivot.add(arm);
    bodyTilt.add(pivot);
    wiperPivots.push(pivot);
  }

  // First-person cab interior overlay (visible only in 'hood' camera mode)
  const cabInteriorGroup = new THREE.Group();
  cabInteriorGroup.visible = false;
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.85, metalness: 0.15 });
  const dashBar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 0.3), dashMat);
  dashBar.position.set(0, 2.02, 1.32);
  cabInteriorGroup.add(dashBar);
  const gaugeGlow = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  // Facing +Z, +X is the driver's LEFT side (standard LHD alpine plow)
  const gaugeCluster = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.04), gaugeGlow);
  gaugeCluster.position.set(0.3, 2.16, 1.24);
  gaugeCluster.rotation.x = -0.35;
  cabInteriorGroup.add(gaugeCluster);
  const amberDash = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.05, 0.04),
    amberGlow,
  );
  amberDash.position.set(-0.22, 2.15, 1.24);
  amberDash.rotation.x = -0.35;
  cabInteriorGroup.add(amberDash);
  // Subtle A-pillar framing pushed cleanly to viewport edges
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.82, 0.08), dashMat);
    pillar.position.set(side * 0.96, 2.46, 1.32);
    pillar.rotation.z = side * 0.12;
    cabInteriorGroup.add(pillar);
  }
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.09, 0.1), dashMat);
  topHeader.position.set(0, 2.86, 1.28);
  cabInteriorGroup.add(topHeader);

  // Steering wheel on driver's left (+X) that turns with truck.steerAngle
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.3, 2.12, 1.14);
  steeringWheel.rotation.x = -0.42;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.021, 8, 20), dashMat);
  steeringWheel.add(wheelRim);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), chromeSteel);
  wheelHub.rotation.x = Math.PI / 2;
  steeringWheel.add(wheelHub);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.145, 0.02), darkSteel);
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    spoke.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0);
    spoke.rotation.z = a - Math.PI / 2;
    steeringWheel.add(spoke);
  }
  cabInteriorGroup.add(steeringWheel);

  // First-person windshield wipers sweeping cleanly across lower glass
  const cabWiperPivots: THREE.Group[] = [];
  for (const wx of [-0.32, 0.24]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 2.12, 1.42);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.42, 0.02), darkSteel);
    blade.position.set(0, 0.21, 0);
    pivot.add(blade);
    cabInteriorGroup.add(pivot);
    cabWiperPivots.push(pivot);
  }
  bodyTilt.add(cabInteriorGroup);

  // Rotating amber lightbar + dual roof foglamps
  const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.26), darkSteel);
  beaconBar.position.set(0, 2.34, 0.36);
  bodyTilt.add(beaconBar);

  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 2.45, 0.36);
  bodyTilt.add(beaconPivot);
  for (const side of [-1, 1]) {
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12), amberGlow);
    dome.position.set(side * 0.42, 0, 0);
    beaconPivot.add(dome);
  }

  // Dual chrome exhaust stacks
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.05, 8), chromeSteel);
    pipe.position.set(side * 0.94, 1.74, -0.44);
    pipe.castShadow = true;
    bodyTilt.add(pipe);
  }

  // Rear Salt Spreader attachment (visible when upgraded)
  const saltHopper = new THREE.Group();
  saltHopper.position.set(0, 0.72, -2.26);
  const spreaderBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.36), bladeStripeMat);
  spreaderBox.position.y = 0.28;
  saltHopper.add(spreaderBox);
  const saltSpinner = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), chromeSteel);
  saltSpinner.position.set(0, -0.18, -0.12);
  saltHopper.add(saltSpinner);
  saltHopper.visible = false;
  bodyTilt.add(saltHopper);

  // 4 Rugged Heavy-Duty Treaded Wheels with multi-lug chrome rims
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.42, 22);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.44, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.46, 6);
  lugGeo.rotateZ(Math.PI / 2);
  const treadGeo = new THREE.BoxGeometry(.428,.072,.078);
  const wheelMeshes: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelCoords: Array<[number, number, boolean]> = [
    [-1.06, 1.12, true],
    [1.06, 1.12, true],
    [-1.06, -1.08, false],
    [1.06, -1.08, false],
  ];
  for (const [wx, wz, isFront] of wheelCoords) {
    const tire = new THREE.Mesh(wheelGeo, rubber);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, creamTrim);
    tire.add(hub);
    const bolts = new THREE.InstancedMesh(lugGeo,darkSteel,6);
    const blocks = new THREE.InstancedMesh(treadGeo,rubber,20);
    const m = new THREE.Matrix4();
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      bolts.setMatrixAt(i,m.makeTranslation(0,Math.sin(a)*.157,Math.cos(a)*.157));
    }
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10;
      blocks.setMatrixAt(i,m.makeRotationX(a).setPosition(0,.493*Math.cos(a),.493*Math.sin(a)));
    }
    tire.add(bolts,blocks);
    wheelMeshes.push(tire);
    if (isFront) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.5, wz);
      pivot.add(tire);
      root.add(pivot);
      frontWheelPivots.push(pivot);
    } else {
      tire.position.set(wx, 0.5, wz);
      root.add(tire);
    }
  }

  // Hydraulic Adjustable Front Plow Blade Assembly (Q/Z swings left/center/right!)
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, 0.48, 2.08);
  bladePivot.rotation.y = -0.28;
  bodyTilt.add(bladePivot);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.72), darkSteel);
    arm.position.set(side * 0.52, 0.04, 0.14);
    bladePivot.add(arm);

    const cylBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 8), darkSteel);
    cylBody.rotation.x = Math.PI / 2 - 0.36;
    cylBody.position.set(side * 0.52, 0.26, 0.12);
    bladePivot.add(cylBody);

    const cylRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), chromeSteel);
    cylRod.rotation.x = Math.PI / 2 - 0.36;
    cylRod.position.set(side * 0.52, 0.16, 0.38);
    bladePivot.add(cylRod);
  }

  const bladeMeshGroup = new THREE.Group();
  bladeMeshGroup.position.set(0, 0.08, 0.52);
  bladePivot.add(bladeMeshGroup);

  const scoopShape = new THREE.Shape();
  scoopShape.moveTo(0, -0.4);
  scoopShape.quadraticCurveTo(-0.38, 0.08, -0.15, 0.62);
  scoopShape.lineTo(0.03, 0.6);
  scoopShape.quadraticCurveTo(-0.18, 0.12, 0.14, -0.4);
  scoopShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(scoopShape, {
    depth: 3.1,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  bladeGeo.center();
  bladeGeo.rotateY(Math.PI / 2);

  const bladeCurved = new THREE.Mesh(bladeGeo, darkSteel);
  bladeCurved.castShadow = true;
  bladeCurved.receiveShadow = true;
  bladeMeshGroup.add(bladeCurved);

  const stripePlate = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.26, 0.06), bladeStripeMat);
  stripePlate.position.set(0, 0.36, 0.263);
  stripePlate.rotation.x = -0.24;
  bladeMeshGroup.add(stripePlate);

  const edge = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.13, 0.16), chromeSteel);
  edge.position.set(0, -0.4, 0.16);
  bladeMeshGroup.add(edge);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.84, 0.48), redPaint);
    wing.position.set(side * 1.58, 0.02, 0.15);
    bladeMeshGroup.add(wing);

    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.96, 6), amberGlow);
    flagPole.position.set(side * 1.58, 0.78, 0.04);
    bladeMeshGroup.add(flagPole);
  }

  // Soft sculpted rolling snow wave curling inside the curved blade while plowing!
  const waveGeo = new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
  waveGeo.scale(2.85, 0.82, 0.92);
  const bladeSnowWave = new THREE.Mesh(
    waveGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      map: textures.snowTerrainAlbedo,
      bumpMap: textures.snowTerrainBump,
      bumpScale: 0.28,
      roughness: 0.82,
      metalness: 0.01,
    }),
  );
  bladeSnowWave.position.set(0, -0.34, 0.36);
  bladeSnowWave.rotation.x = 0.22;
  bladeSnowWave.scale.set(0.01, 0.01, 0.01);
  bladeSnowWave.visible = false;
  bladeMeshGroup.add(bladeSnowWave);

  let activeBladeScaleX = 1.0;
  let activeBodyHex = 0xa41e18;
  let activeTrimHex = 0xf4ece0;
  let lastBladeLevel = 0;

  const applyPaint = (rebirths = 0) => {
    if (rebirths >= 5) {
      redPaint.color.setHex(0xd90429);
      redPaint.metalness = 0.62;
      creamTrim.color.setHex(0xffd166);
      creamTrim.metalness = 0.55;
    } else if (rebirths >= 3) {
      redPaint.color.setHex(0x1d4ed8);
      redPaint.metalness = 0.55;
      creamTrim.color.setHex(0x7dd3fc);
      creamTrim.metalness = 0.5;
    } else {
      redPaint.color.setHex(activeBodyHex);
      redPaint.metalness = rebirths >= 1 ? 0.48 : 0.32;
      creamTrim.color.setHex(activeTrimHex);
      creamTrim.metalness = rebirths >= 1 ? 0.38 : 0.1;
    }
  };

  const setUpgrades = (bladeLevel: number, saltLevel: number, hopperLevel: number, rebirths = 0) => {
    lastBladeLevel = bladeLevel;
    bladeMeshGroup.scale.set(activeBladeScaleX * (1 + bladeLevel * 0.24), 1 + bladeLevel * 0.04, 1);
    saltHopper.visible = saltLevel > 0;
    bedFloor.scale.set(1 + hopperLevel * 0.055, 1, 1);
    applyPaint(rebirths);
  };

  const setRigPreset = (bodyHex: number, trimHex: number, bladeScaleX: number, rebirths = 0) => {
    activeBodyHex = bodyHex;
    activeTrimHex = trimHex;
    activeBladeScaleX = bladeScaleX;
    fittings.count = bladeScaleX > 1.3 ? count : bladeScaleX > 1.15 ? largeCount : baseCount;
    bladeMeshGroup.scale.set(activeBladeScaleX * (1 + lastBladeLevel * 0.24), 1 + lastBladeLevel * 0.04, 1);
    applyPaint(rebirths);
  };

  const cabExteriorHidden: THREE.Object3D[] = [roof, visor, frontGlass, rearGlass, sideGlass, beaconBar, beaconPivot, roofSnowCap];

  return {
    root,
    bodyTilt,
    bladePivot,
    bladeMeshGroup,
    beaconPivot,
    bladeSnowWave,
    hopperSnowPile,
    truckSnowCaps,
    saltHopper,
    saltSpinner,
    brakeLightMat,
    reverseLightMat,
    headlightConeGroup,
    headlightBeamUniforms,
    headlightSpotLight,
    headlightGlowSprites,
    brakeGlowSprites,
    wiperPivots,
    cabInteriorGroup,
    cabWiperPivots,
    cabExteriorHidden,
    steeringWheel,
    wheelMeshes,
    frontWheelPivots,
    shadowDisc,
    setUpgrades,
    setRigPreset,
  };
}

// Group opaque box details within each static building to retain per-building
// frustum culling. Materials, UVs and shadow flags stay independent.
function batchChaletDetails(group:THREE.Group) {
  const buckets=new Map<string,THREE.Mesh<THREE.BoxGeometry,THREE.Material>[]>();
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh) || !(child.geometry instanceof THREE.BoxGeometry) ||
        child.children.length || Array.isArray(child.material) || child.material.transparent) continue;
    const key=child.material.uuid+'-'+child.castShadow+'-'+child.receiveShadow;
    if (!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key)!.push(child);
  }
  let cube:THREE.BoxGeometry | undefined;
  for (const items of buckets.values()) {
    if (items.length<3) continue;
    const first=items[0];
    const batch=new THREE.InstancedMesh(cube ??= new THREE.BoxGeometry(),first.material,items.length);
    batch.castShadow=first.castShadow;
    batch.receiveShadow=first.receiveShadow;
    items.forEach((part,i)=>{
      const {width,height,depth}=part.geometry.parameters;
      part.updateMatrix();
      batch.setMatrixAt(i,part.matrix.scale(new THREE.Vector3(width,height,depth)));
      group.remove(part);
    });
    group.add(batch);
  }
}

export function buildChalet(bp: BuildingBlueprint, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  group.position.set(bp.x, 0, bp.z);
  group.rotation.y = bp.rotY;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7b8591,
    map: textures.stoneAlbedo,
    roughness: 0.88,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: bp.wallColor,
    map: textures.timberAlbedo,
    bumpMap: textures.timberBump,
    bumpScale: 0.09,
    roughness: 0.78,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: bp.trimColor, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: bp.roofColor,
    bumpMap: textures.roofBump,
    bumpScale: 0.08,
    roughness: 0.66,
    metalness: 0.12,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.78, metalness: 0.02 });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffcf70,
    emissive: 0xff9420,
    emissiveIntensity: 2.15,
    roughness: 0.18,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(bp.w + 0.35, 0.58, bp.d + 0.35), stoneMat);
  plinth.position.y = 0.29;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const wallH = bp.h - 1.3;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(bp.w, wallH, bp.d), wallMat);
  walls.position.y = 0.58 + wallH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH + 0.06, 0.3), trimMat);
      post.position.set(sx * (bp.w * 0.5), 0.58 + wallH * 0.5, sz * (bp.d * 0.5));
      group.add(post);
    }
  }

  const roofShape = new THREE.Shape();
  const rw = bp.w * 0.5 + 0.74;
  const rh = bp.style === 'ski_lodge' ? 3.5 : bp.style === 'lodge' ? 2.9 : 2.2;
  roofShape.moveTo(-rw, 0);
  roofShape.lineTo(0, rh);
  roofShape.lineTo(rw, 0);
  roofShape.lineTo(rw - 0.36, -0.26);
  roofShape.lineTo(0, rh - 0.44);
  roofShape.lineTo(-rw + 0.36, -0.26);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: bp.d + 1.2, bevelEnabled: false });
  roofGeo.translate(0, 0, -(bp.d + 1.2) * 0.5);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 0.58 + wallH;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const capShape = new THREE.Shape();
  capShape.moveTo(-rw - 0.16, 0.02);
  capShape.lineTo(0, rh + 0.32);
  capShape.lineTo(rw + 0.16, 0.02);
  capShape.lineTo(rw - 0.04, -0.15);
  capShape.lineTo(0, rh - 0.04);
  capShape.lineTo(-rw + 0.04, -0.15);
  capShape.closePath();
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: bp.d + 1.32,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 2,
  });
  capGeo.translate(0, 0, -(bp.d + 1.32) * 0.5);
  const cap = new THREE.Mesh(capGeo, snowMat);
  cap.position.y = 0.65 + wallH;
  cap.castShadow = true;
  cap.receiveShadow = true;
  group.add(cap);

  // Chimney + stone rim cap + snow crown
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 1.0), stoneMat);
  chimney.position.set(bp.w * 0.28, 0.58 + wallH + rh * 0.58, -bp.d * 0.22);
  chimney.castShadow = true;
  group.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 1.24), trimMat);
  chimCap.position.set(bp.w * 0.28, 0.58 + wallH + rh * 0.58 + 1.22, -bp.d * 0.22);
  group.add(chimCap);
  const chimSnow = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.16), snowMat);
  chimSnow.position.set(bp.w * 0.28, 0.58 + wallH + rh * 0.58 + 1.38, -bp.d * 0.22);
  group.add(chimSnow);

  // Subtle hanging eave icicles along front and back rooflines
  const icicleMat = new THREE.MeshStandardMaterial({ color: 0xdcf2ff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const icicleGeo = new THREE.ConeGeometry(0.08, 0.42, 5);
  icicleGeo.rotateX(Math.PI);
  const icicleCount = Math.min(8, Math.floor(bp.w * 0.85));
  for (let i = 0; i < icicleCount; i++) {
    const ix = -bp.w * 0.42 + (i / Math.max(1, icicleCount - 1)) * bp.w * 0.84;
    const lenScale = 0.7 + ((i * 37) % 10) * 0.08;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    ic.scale.set(1, lenScale, 1);
    ic.position.set(ix, 0.48 + wallH, bp.d * 0.5 + 0.52);
    group.add(ic);
  }

  // Detailed windows with mullions, sills & shutter trim
  const winCount = bp.w > 8 ? 3 : 2;
  for (let i = 0; i < winCount; i++) {
    const wx = ((i - (winCount - 1) * 0.5) / winCount) * (bp.w - 1.4);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.14, 0.16), trimMat);
    frame.position.set(wx, 1.85, bp.d * 0.5 + 0.02);
    group.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.19), warmWinMat);
    glass.position.set(wx, 1.85, bp.d * 0.5 + 0.03);
    group.add(glass);
    // Cross mullions
    const mVert = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.22), trimMat);
    mVert.position.set(wx, 1.85, bp.d * 0.5 + 0.04);
    group.add(mVert);
    const mHorz = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.22), trimMat);
    mHorz.position.set(wx, 1.85, bp.d * 0.5 + 0.04);
    group.add(mHorz);
    // Window sill + snow puff
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.34), trimMat);
    sill.position.set(wx, 1.24, bp.d * 0.5 + 0.1);
    group.add(sill);
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.28), snowMat);
    sillSnow.position.set(wx, 1.33, bp.d * 0.5 + 0.11);
    group.add(sillSnow);

    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.84, 0.18), warmWinMat);
    backGlass.position.set(wx, 1.85, -bp.d * 0.5 - 0.03);
    group.add(backGlass);
    const backMull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.22), trimMat);
    backMull.position.set(wx, 1.85, -bp.d * 0.5 - 0.04);
    group.add(backMull);
  }

  // Depot garage double bay doors
  if (bp.style === 'depot' || bp.style === 'barn') {
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x343d46, roughness: 0.52, metalness: 0.35 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    for (const bx of bp.style === 'depot' ? [-2.4, 2.4] : [0]) {
      const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.2), trimMat);
      bayFrame.position.set(bx, 1.6, bp.d * 0.5 + 0.04);
      group.add(bayFrame);
      const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.3, 0.22), bayMat);
      bayDoor.position.set(bx, 1.5, bp.d * 0.5 + 0.05);
      group.add(bayDoor);
      const hazardTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.24), stripeMat);
      hazardTop.position.set(bx, 2.86, bp.d * 0.5 + 0.06);
      group.add(hazardTop);
    }
  } else {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.85, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x452b1c, roughness: 0.8 }),
    );
    door.position.set(0, 1.32, bp.d * 0.5 + 0.05);
    group.add(door);
    const awningColor = bp.style === 'bakery' ? 0xd94646 : bp.style === 'store' ? 0x2563eb : bp.roofColor;
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.16, 1.1),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 }),
    );
    awning.position.set(0, 2.42, bp.d * 0.5 + 0.54);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    group.add(awning);
    const awningSnow = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.09, 0.96), snowMat);
    awningSnow.position.set(0, 2.52, bp.d * 0.5 + 0.52);
    awningSnow.rotation.x = 0.24;
    group.add(awningSnow);
  }

  // Special Landmark Architecture: Alpine Clocktower & Summit Observatory
  if (bp.style === 'tower') {
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e1,
      emissive: 0xffc857,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(bp.w * 0.62, 5.2, 4), roofMat);
    spire.position.y = 0.58 + wallH + rh + 2.2;
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;
    group.add(spire);
    for (const side of [
      { x: 0, z: bp.d * 0.5 + 0.08, ry: 0 },
      { x: 0, z: -bp.d * 0.5 - 0.08, ry: Math.PI },
      { x: bp.w * 0.5 + 0.08, z: 0, ry: Math.PI / 2 },
      { x: -bp.w * 0.5 - 0.08, z: 0, ry: -Math.PI / 2 },
    ]) {
      const clock = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), faceMat);
      clock.position.set(side.x, 0.58 + wallH - 1.4, side.z);
      clock.rotation.y = side.ry;
      group.add(clock);
    }
  } else if (bp.style === 'observatory') {
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xd9e4ef,
      roughness: 0.24,
      metalness: 0.72,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(bp.w * 0.44, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
    dome.position.y = 0.58 + wallH + 0.55;
    dome.castShadow = true;
    group.add(dome);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.0, 12), stoneMat);
    scope.position.set(0, 0.58 + wallH + 2.4, 2.2);
    scope.rotation.x = Math.PI / 3;
    group.add(scope);
  }

  batchChaletDetails(group);
  return group;
}

export function buildGazebo(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x72472b, bumpMap: textures.timberBump, bumpScale: 0.04, roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334452, roughness: 0.68 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.88 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe4a1, emissive: 0xffa834, emissiveIntensity: 2.0, roughness: 0.2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.54, 8), woodMat);
  base.position.y = 0.27;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const rail = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.14, 8, 1, true), creamMat);
  rail.position.y = 1.08;
  g.add(rail);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.6, 8), creamMat);
    p.position.set(Math.cos(a) * 1.98, 1.78, Math.sin(a) * 1.98);
    p.castShadow = true;
    g.add(p);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.05, 1.95, 8), roofMat);
  roof.position.y = 3.88;
  roof.castShadow = true;
  g.add(roof);

  const snow = new THREE.Mesh(new THREE.ConeGeometry(2.96, 1.44, 8), snowMat);
  snow.position.y = 4.28;
  g.add(snow);

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), lanternMat);
  star.position.y = 5.25;
  g.add(star);

  const centerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), lanternMat);
  centerLamp.position.y = 2.7;
  g.add(centerLamp);

  return g;
}

export function buildSnowSiloTower(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb6c2cf, roughness: 0.34, metalness: 0.72 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2c3642, roughness: 0.48, metalness: 0.65 });
  const greenGlow = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.5, roughness: 0.2 });

  // 4 steel support legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), darkSteel);
      leg.position.set(sx * 1.45, 1.6, sz * 1.45);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  // Massive cylindrical storage tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 6.2, 18), steelMat);
  tank.position.y = 6.2;
  tank.castShadow = true;
  tank.receiveShadow = true;
  g.add(tank);

  // Conical funnel base + roof cap
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.8, 1.8, 18), darkSteel);
  funnel.position.y = 2.3;
  g.add(funnel);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.8, 18), darkSteel);
  cap.position.y = 10.2;
  cap.castShadow = true;
  g.add(cap);

  // Glowing emerald beacon ring & sign top
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.16, 0.32, 18), greenGlow);
  band.position.y = 8.4;
  g.add(band);

  return g;
}

export function buildChairliftPylon(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a4654, roughness: 0.45, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 8.8, 8), steel);
  pole.position.y = 4.4;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.34), steel);
  arm.position.y = 8.4;
  arm.castShadow = true;
  g.add(arm);

  for (const sx of [-2.4, 2.4]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 6, 12), steel);
    wheel.position.set(sx, 8.2, 0);
    g.add(wheel);
  }
  return g;
}

export function buildLogStack(): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x5d3d26, roughness: 0.92 });
  const logGeo = new THREE.CylinderGeometry(0.32, 0.32, 4.2, 8);
  logGeo.rotateZ(Math.PI / 2);
  const rows = [
    [0.32, -0.64], [0.32, 0], [0.32, 0.64],
    [0.86, -0.32], [0.86, 0.32],
    [1.36, 0],
  ];
  for (const [ry, rz] of rows) {
    const log = new THREE.Mesh(logGeo, bark);
    log.position.set(0, ry, rz);
    log.castShadow = true;
    g.add(log);
  }
  return g;
}

export function buildStreetLamp(glowSpriteMat?: THREE.SpriteMaterial): { group: THREE.Group; glowSprite?: THREE.Sprite } {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x262f38, roughness: 0.48, metalness: 0.72 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xffe8a6, emissive: 0xffb338, emissiveIntensity: 2.1, roughness: 0.2 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.88 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.5, 8), iron);
  base.position.y = 0.25;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), iron);
  pole.position.y = 2.1;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), glow);
  head.position.y = 4.05;
  g.add(head);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 4), iron);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 4.44;
  g.add(cap);
  const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.18, 4), snow);
  capSnow.rotation.y = Math.PI / 4;
  capSnow.position.y = 4.6;
  g.add(capSnow);

  let glowSprite: THREE.Sprite | undefined;
  if (glowSpriteMat) {
    glowSprite = new THREE.Sprite(glowSpriteMat);
    glowSprite.position.y = 4.05;
    glowSprite.scale.set(3.8, 3.8, 1);
    g.add(glowSprite);
  }
  return { group: g, glowSprite };
}

export function buildDepotGantry(colorHex = 0x10b981): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x24303c, roughness: 0.42, metalness: 0.72 });
  const hazard = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.48 });
  const signGlow = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  for (const sx of [-3.6, 3.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.2, 0.42), steel);
    leg.position.set(sx, 2.6, 0);
    leg.castShadow = true;
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.46, 0.84), hazard);
    foot.position.set(sx, 0.23, 0);
    g.add(foot);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.56, 0.56), steel);
  beam.position.set(0, 5.2, 0);
  beam.castShadow = true;
  g.add(beam);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 0.62), signGlow);
  strip.position.set(0, 5.2, 0);
  g.add(strip);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.6), hazard);
  trim.position.set(0, 4.86, 0);
  g.add(trim);
  return g;
}

export function buildSaltPallet(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a613a, roughness: 0.9 });
  const bag = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6 });
  const label = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.1), wood);
  pallet.position.y = 0.08;
  g.add(pallet);
  for (let row = 0; row < 2; row++) {
    for (const bx of [-0.36, 0.36]) {
      const sack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.82), bag);
      sack.position.set(bx, 0.29 + row * 0.27, 0);
      sack.castShadow = true;
      g.add(sack);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.3), label);
      tag.position.set(bx, 0.43 + row * 0.27, 0);
      g.add(tag);
    }
  }
  return g;
}

export function buildStripedBollard(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.92, 10), yellow);
  base.position.y = 0.46;
  base.castShadow = true;
  g.add(base);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.22, 10), black);
  stripe.position.y = 0.62;
  g.add(stripe);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 8, 6), yellow);
  cap.position.y = 0.92;
  g.add(cap);
  return g;
}

export function buildWoodFence(length: number): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6f4a2d, roughness: 0.88 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf1f6fc, roughness: 0.9 });
  const posts = Math.max(2, Math.round(length / 2.2) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -length * 0.5 + (i / (posts - 1)) * length;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.18), wood);
    p.position.set(x, 0.47, 0);
    p.castShadow = true;
    g.add(p);
    const sc = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), snow);
    sc.position.set(x, 0.98, 0);
    g.add(sc);
  }
  for (const ry of [0.38, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.11, 0.09), wood);
    rail.position.set(0, ry, 0);
    g.add(rail);
  }
  return g;
}

export function buildFestoonLights(radius: number, y: number, count = 16): THREE.Group {
  const g = new THREE.Group();
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb347,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const bulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const sag = Math.abs(Math.sin(i * 1.5)) * 0.22;
    const px = Math.cos(a) * radius;
    const pz = Math.sin(a) * radius;
    pts.push(new THREE.Vector3(px, y - sag, pz));
    if (i < count) {
      const b = new THREE.Mesh(bulbGeo, bulbMat);
      b.position.set(px, y - sag - 0.1, pz);
      g.add(b);
    }
  }
  const wire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x1e293b }),
  );
  g.add(wire);
  return g;
}

export function buildSnowman(): THREE.Group {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.86 });
  const scarf = new THREE.MeshStandardMaterial({ color: 0xb8372b, roughness: 0.72 });
  const carrot = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.78 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), snow);
  b1.position.y = 0.44;
  b1.castShadow = true;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), snow);
  b2.position.y = 1.08;
  g.add(b2);
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), snow);
  b3.position.y = 1.56;
  g.add(b3);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 6, 12), scarf);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.33;
  g.add(ring);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), carrot);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.56, 0.34);
  g.add(nose);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 10), hatMat);
  brim.position.y = 1.78;
  g.add(brim);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.3, 10), hatMat);
  top.position.y = 1.94;
  g.add(top);
  return g;
}

export function buildZonePad(
  colorHex: number,
  radius: number,
): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();

  // Grounded industrial steel curb collar resting flush on the clean heated bay asphalt
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x26313f,
    roughness: 0.45,
    metalness: 0.68,
  });
  const collar = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.18, radius + 0.34, 36),
    collarMat,
  );
  collar.rotation.x = -Math.PI / 2;
  collar.position.y = 0.03;
  group.add(collar);

  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.52, radius - 0.08, 36), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.52, 36),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.05;
  group.add(fill);

  // Subtle vertical glowing beacon pillar visible from across the huge valley
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.38, 6.2, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = 3.1;
  group.add(beam);

  return { group, ring };
}
