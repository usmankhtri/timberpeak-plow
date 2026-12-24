import * as THREE from 'three';

export interface HeadlightBeamUniforms {
  [key: string]: THREE.IUniform<unknown>;
  uTime: { value: number };
  uIntensity: { value: number };
  uMistDensity: { value: number };
  uBeamColor: { value: THREE.Color };
}

export interface LitSnowfallUniforms {
  [key: string]: THREE.IUniform<unknown>;
  uMap: { value: THREE.Texture | null };
  uSize: { value: number };
  uOpacity: { value: number };
  uPixelRatio: { value: number };
  uBeamOrigin: { value: THREE.Vector3 };
  uBeamDir: { value: THREE.Vector3 };
  uBeamIntensity: { value: number };
  uBeamColor: { value: THREE.Color };
  uTime: { value: number };
}

export interface VolumetricHeadlightRig {
  group: THREE.Group;
  uniforms: HeadlightBeamUniforms;
}

const VOL_CONE_VERT = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vViewDir;
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vec4 mvPos = viewMatrix * worldPos;
  vNormalView = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`;

const VOL_CONE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform float uMistDensity;
uniform vec3 uBeamColor;
uniform float uCoreFactor;

varying vec3 vNormalView;
varying vec3 vViewDir;
varying vec3 vWorldPos;
varying vec2 vUv;

float hHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float hNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hHash(i), hHash(i + vec2(1.0, 0.0)), u.x),
    mix(hHash(i + vec2(0.0, 1.0)), hHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // vUv.y == 1.0 at cone apex (headlight lens), 0.0 at far open mouth
  float t = 1.0 - vUv.y;

  // Smooth fade-in near lens so geometry never slices harshly, then natural inverse-distance falloff
  float nearFade = smoothstep(0.0, 0.06, t);
  float distFade = pow(max(0.0, 1.0 - t), 1.55);

  // View-angle Fresnel attenuation eliminates hard polygon silhouette edges from any camera angle
  float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
  float edgeSoft = pow(ndv, mix(1.65, 2.55, uCoreFactor));

  // Subtle swirling wind-blown snow mist drifting through the volumetric cone
  vec2 mistUv1 = vWorldPos.xz * 0.42 + vec2(uTime * 0.55, uTime * 0.22);
  vec2 mistUv2 = vec2(vWorldPos.x * 0.85 - uTime * 0.35, vWorldPos.y * 1.1 + uTime * 0.42);
  float mist = 0.72 + (hNoise(mistUv1) * 0.62 + hNoise(mistUv2) * 0.38 - 0.5) * uMistDensity;

  // Faint floating snow-dust glints inside the beam volume
  vec2 sparkCell = floor(vWorldPos.xz * 5.2 + vec2(uTime * 1.35, -uTime * 0.85));
  float spark = smoothstep(0.92, 0.99, hHash(sparkCell)) * (1.0 - t) * uMistDensity * 0.48;

  // Keep floor clipping clean
  float heightFade = smoothstep(-0.15, 0.42, vWorldPos.y);

  float alpha = nearFade * distFade * edgeSoft * mist * heightFade * uIntensity * mix(0.16, 0.25, uCoreFactor);
  vec3 col = mix(uBeamColor, vec3(1.0, 0.94, 0.78), uCoreFactor * 0.38 + (1.0 - t) * 0.18);
  col += vec3(1.0, 0.95, 0.80) * spark * 1.1;

  if (alpha < 0.004) discard;
  // Three.js AdditiveBlending already multiplies rgb by alpha (SRC_ALPHA, ONE) — do not premultiply!
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.42));
}
`;

const GROUND_POOL_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const GROUND_POOL_FRAG = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform float uMistDensity;
uniform vec3 uBeamColor;

varying vec2 vUv;
varying vec3 vWorldPos;

float gHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.2);
  return fract(p.x * p.y);
}

void main() {
  // After rotateX(-PI/2), vUv.y == 1.0 is at the bumper (near) and 0.0 is at the far end
  float t = 1.0 - vUv.y;
  float x = (vUv.x - 0.5) * 2.0; // -1..1 across width

  // Dual overlapping automotive beam lobes widening forward across asphalt & snow banks
  float spread = mix(0.24, 0.96, t);
  float lobeOffset = mix(0.24, 0.34, t);
  float leftLobe = exp(-pow((x + lobeOffset) / (spread * 0.52), 2.0));
  float rightLobe = exp(-pow((x - lobeOffset) / (spread * 0.52), 2.0));
  float beam = clamp((leftLobe + rightLobe) * 0.82, 0.0, 1.35);

  float nearFade = smoothstep(0.0, 0.1, t);
  float farFade = pow(max(0.0, 1.0 - t), 1.45);

  // Shimmering wet-road / ice-crystal retro-reflection glints inside the projected beam
  vec2 cell = floor(vWorldPos.xz * 7.8);
  float rnd = gHash(cell);
  float glint = 0.0;
  if (rnd > 0.895) {
    float pulse = 0.5 + 0.5 * sin(uTime * 3.8 + rnd * 28.0);
    glint = pow(pulse, 6.0) * 0.65;
  }

  // Slight bank highlight along the outer edges of the forward sweep
  float bankEdge = smoothstep(0.32, 0.72, abs(x)) * smoothstep(1.0, 0.72, abs(x)) * smoothstep(0.12, 0.65, t) * (1.0 - t);

  float mistBoost = 1.0 + (uMistDensity - 0.4) * 0.28;
  float strength = (beam * nearFade * farFade * (0.20 + glint * 0.36) + bankEdge * 0.10) * uIntensity * mistBoost;
  vec3 col = mix(uBeamColor, vec3(1.0, 0.94, 0.78), clamp(beam * 0.3 + glint * 0.6, 0.0, 1.0));
  if (strength < 0.004) discard;
  // Three.js AdditiveBlending multiplies rgb by alpha — output un-premultiplied color
  gl_FragColor = vec4(col, clamp(strength, 0.0, 0.34));
}
`;

export function createVolumetricHeadlightGroup(): VolumetricHeadlightRig {
  const group = new THREE.Group();
  const uniforms: HeadlightBeamUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.25 },
    uMistDensity: { value: 0.65 },
    uBeamColor: { value: new THREE.Color(0xffe3a8) },
  };

  // Outer atmospheric scattering cone (open-ended, apex positioned at lens, opens toward +Z)
  const outerGeo = new THREE.ConeGeometry(3.25, 16.5, 24, 1, true);
  outerGeo.translate(0, -16.5 * 0.5, 0);
  outerGeo.rotateX(-Math.PI / 2); // (0, -16.5, 0) -> (0, 0, +16.5) forward!

  const outerMat = new THREE.ShaderMaterial({
    vertexShader: VOL_CONE_VERT,
    fragmentShader: VOL_CONE_FRAG,
    uniforms: {
      ...uniforms,
      uCoreFactor: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // Inner focused halogen core cone
  const coreGeo = new THREE.ConeGeometry(1.42, 11.4, 20, 1, true);
  coreGeo.translate(0, -11.4 * 0.5, 0);
  coreGeo.rotateX(-Math.PI / 2);

  const coreMat = new THREE.ShaderMaterial({
    vertexShader: VOL_CONE_VERT,
    fragmentShader: VOL_CONE_FRAG,
    uniforms: {
      ...uniforms,
      uCoreFactor: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  for (const side of [-1, 1]) {
    const outerCone = new THREE.Mesh(outerGeo, outerMat);
    outerCone.position.set(side * 0.68, 1.02, 2.04);
    outerCone.rotation.x = 0.085; // tilt slightly downward onto road & snow banks
    outerCone.rotation.y = side * 0.055; // slight outward fan illuminating roadside banks
    outerCone.renderOrder = 14;
    group.add(outerCone);

    const coreCone = new THREE.Mesh(coreGeo, coreMat);
    coreCone.position.set(side * 0.68, 1.02, 2.06);
    coreCone.rotation.x = 0.075;
    coreCone.rotation.y = side * 0.032;
    coreCone.renderOrder = 15;
    group.add(coreCone);
  }

  // Ground-projected dual headlight reflection pool across wet asphalt & snow banks
  const poolGeo = new THREE.PlaneGeometry(9.6, 18.2, 1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  poolGeo.translate(0, 0.14, 10.6); // starts just past bumper, reaches ~19.7m ahead
  const poolMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_POOL_VERT,
    fragmentShader: GROUND_POOL_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.renderOrder = 12;
  group.add(poolMesh);

  return { group, uniforms };
}

const LIT_SNOW_VERT = /* glsl */ `
uniform float uSize;
uniform float uPixelRatio;
uniform vec3 uBeamOrigin;
uniform vec3 uBeamDir;
uniform float uBeamIntensity;
uniform float uTime;

varying float vBeamLit;
varying float vFlakeSeed;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * wp;

  // Compute whether this falling snowflake is inside the forward headlight cone
  vec3 toFlake = wp.xyz - uBeamOrigin;
  float fwd = dot(toFlake, uBeamDir);
  float lit = 0.0;
  if (fwd > 0.25 && fwd < 21.0 && uBeamIntensity > 0.01) {
    vec3 proj = uBeamDir * fwd;
    float lat = length(toFlake.xz - proj.xz);
    float vert = abs(toFlake.y - (uBeamOrigin.y - fwd * 0.055));
    float maxR = 1.05 + fwd * 0.28;
    float radial = 1.0 - smoothstep(maxR * 0.35, maxR, lat);
    float vertical = 1.0 - smoothstep(0.6 + fwd * 0.14, 1.85 + fwd * 0.22, vert);
    float axial = smoothstep(0.25, 1.6, fwd) * pow(max(0.0, 1.0 - fwd / 21.0), 1.25);
    lit = radial * vertical * axial * uBeamIntensity;
  }

  vBeamLit = clamp(lit, 0.0, 1.6);
  vFlakeSeed = fract(sin(dot(position.xz * 0.37, vec2(12.9898, 78.233))) * 43758.5453);

  float dist = max(1.0, -mv.z);
  float flareScale = 1.0 + clamp(vBeamLit, 0.0, 1.0) * 0.95;
  gl_PointSize = clamp((uSize * flareScale * uPixelRatio * 240.0) / dist, 1.5, 42.0);
  gl_Position = projectionMatrix * mv;
}
`;

const LIT_SNOW_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
uniform vec3 uBeamColor;

varying float vBeamLit;
varying float vFlakeSeed;

void main() {
  vec4 tex = texture2D(uMap, gl_PointCoord);
  float mask = tex.a * tex.r;
  if (mask < 0.04) discard;

  // Crisp cool-white flake outside beams; glowing warm forward-scattered Mie glare inside beams!
  vec3 baseCol = vec3(0.95, 0.98, 1.0);
  vec3 beamGlint = mix(uBeamColor, vec3(1.0, 0.99, 0.94), 0.52);
  float litMix = clamp(vBeamLit * 1.15, 0.0, 1.0);
  vec3 col = mix(baseCol, beamGlint * 1.55, litMix);

  float alpha = mask * min(1.0, uOpacity + litMix * 0.42);
  gl_FragColor = vec4(col, alpha);
}
`;

export function createLitSnowfallMaterial(snowflakeTex?: THREE.Texture): {
  material: THREE.ShaderMaterial;
  uniforms: LitSnowfallUniforms;
} {
  const uniforms: LitSnowfallUniforms = {
    uMap: { value: snowflakeTex ?? null },
    uSize: { value: 0.46 },
    uOpacity: { value: 0.88 },
    uPixelRatio: { value: 1.0 },
    uBeamOrigin: { value: new THREE.Vector3(0, 1.02, 2.0) },
    uBeamDir: { value: new THREE.Vector3(0, 0, 1) },
    uBeamIntensity: { value: 0.0 },
    uBeamColor: { value: new THREE.Color(0xffe3a8) },
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: LIT_SNOW_VERT,
    fragmentShader: LIT_SNOW_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  return { material, uniforms };
}
