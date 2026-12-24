import * as THREE from 'three';

export interface FluffySnowUniforms {
  uDetailMap: { value: THREE.Texture };
  uDetailBump: { value: THREE.Texture };
  uSunDir: { value: THREE.Vector3 };
  uBeamOrigin: { value: THREE.Vector3 };
  uBeamDir: { value: THREE.Vector3 };
  uBeamIntensity: { value: number };
  uBeamColor: { value: THREE.Color };
}

/**
 * Extends a standard PBR material with world-space multi-scale soft snow drifts,
 * finite-difference powder ripple shading, glacial subsurface blue troughs,
 * sun-catching ice-crystal sparkles, and live truck headlight beam reflections
 * against snow and freshly pushed roadside banks (WebGL2 & SwiftShader safe).
 */
export function applyFluffySnowShader(
  mat: THREE.MeshStandardMaterial,
  detailAlbedo: THREE.Texture,
  detailBump: THREE.Texture,
  sunDir?: THREE.Vector3,
  cacheKey = 'fluffy-snow-v2',
): FluffySnowUniforms {
  const uniforms: FluffySnowUniforms = {
    uDetailMap: { value: detailAlbedo },
    uDetailBump: { value: detailBump },
    uSunDir: { value: (sunDir ?? new THREE.Vector3(64, 24, 32)).clone().normalize() },
    uBeamOrigin: { value: new THREE.Vector3(0, 1.02, 2.0) },
    uBeamDir: { value: new THREE.Vector3(0, 0, 1) },
    uBeamIntensity: { value: 0.0 },
    uBeamColor: { value: new THREE.Color(0xffe3a8) },
  };

  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDetailMap = uniforms.uDetailMap;
    shader.uniforms.uDetailBump = uniforms.uDetailBump;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uBeamOrigin = uniforms.uBeamOrigin;
    shader.uniforms.uBeamDir = uniforms.uBeamDir;
    shader.uniforms.uBeamIntensity = uniforms.uBeamIntensity;
    shader.uniforms.uBeamColor = uniforms.uBeamColor;

    shader.vertexShader =
      `varying vec3 vSnowWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vSnowWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader =
      `varying vec3 vSnowWorldPos;
uniform sampler2D uDetailMap;
uniform sampler2D uDetailBump;
uniform vec3 uSunDir;
uniform vec3 uBeamOrigin;
uniform vec3 uBeamDir;
uniform float uBeamIntensity;
uniform vec3 uBeamColor;
float snowHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 swp = vSnowWorldPos.xz;
        // Multi-scale organic wind-blown powder sampling (soft pillowy real snow, zero flat plains!)
        vec2 uvDrift = swp * 0.036;
        vec2 uvBroad = swp * 0.072 + vec2(0.51, 0.23);
        vec2 uvMed = swp * 0.21 + vec2(0.37, 0.71);
        vec2 uvFine = swp * 0.68 + vec2(0.19, 0.43);

        float bDrift = texture2D(uDetailBump, uvDrift).r;
        float bBroad = texture2D(uDetailBump, uvBroad).r;
        float bMed = texture2D(uDetailBump, uvMed).r;
        float bFine = texture2D(uDetailBump, uvFine).r;
        float dMed = texture2D(uDetailMap, uvMed).r;
        float dFine = texture2D(uDetailMap, uvFine).r;
        // Soft rounded powder cushion curve (fluffy peaks & gentle valleys)
        float hRaw = bDrift * 0.30 + bBroad * 0.28 + bMed * 0.26 + bFine * 0.16;
        float hCombined = smoothstep(0.16, 0.86, hRaw);

        // Soft finite-difference powder slope catching warm sun vs cool alpine shadow
        float dx = texture2D(uDetailBump, uvDrift + vec2(0.014, 0.0)).r - bDrift;
        float dz = texture2D(uDetailBump, uvDrift + vec2(0.0, 0.014)).r - bDrift;
        float bx = texture2D(uDetailBump, uvBroad + vec2(0.016, 0.0)).r - bBroad;
        float bz = texture2D(uDetailBump, uvBroad + vec2(0.0, 0.016)).r - bBroad;
        float hx = texture2D(uDetailBump, uvMed + vec2(0.022, 0.0)).r - bMed;
        float hz = texture2D(uDetailBump, uvMed + vec2(0.0, 0.022)).r - bMed;
        float fx = texture2D(uDetailBump, uvFine + vec2(0.036, 0.0)).r - bFine;
        float fz = texture2D(uDetailBump, uvFine + vec2(0.0, 0.036)).r - bFine;
        vec3 microN = normalize(vec3(-(dx * 2.6 + bx * 2.8 + hx * 4.2 + fx * 2.2), 1.0, -(dz * 2.6 + bz * 2.8 + hz * 4.2 + fz * 2.2)));
        float sunSlope = clamp(dot(microN, normalize(uSunDir)) * 0.88 + 0.50, 0.18, 1.32);

        // Lush glacial subsurface powder-blue tint inside soft drift hollows, warm sunlit ivory on crests
        vec3 hollowTint = vec3(0.64, 0.77, 0.98);
        vec3 crestTint = vec3(1.06, 1.03, 0.99);
        vec3 powderTint = mix(hollowTint, crestTint, hCombined);

        // Soft velvety powder micro-grain variation so it feels genuinely fluffy up close & far
        float grain = mix(0.84, 1.12, dMed) * mix(0.90, 1.08, dFine);
        diffuseColor.rgb *= powderTint * grain * mix(0.72, 1.22, clamp(sunSlope - 0.16, 0.0, 1.0));

        // Delicate sun-catching crystalline diamond snow sparkles as camera/truck moves
        vec2 sCell = floor(swp * 7.5);
        float sRand = snowHash21(sCell);
        if (sRand > 0.885) {
          vec3 vDir = normalize(cameraPosition - vSnowWorldPos);
          float specView = abs(sin(dot(sCell, vec2(1.7, 2.9)) + (vDir.x + vDir.z) * 16.0));
          float glint = pow(specView, 14.0) * smoothstep(0.24, 0.68, hCombined);
          diffuseColor.rgb += vec3(1.0, 0.99, 0.94) * glint * 0.72;
        }

        // Dynamic truck headlight beam reflection across road snow & freshly pushed snow banks!
        if (uBeamIntensity > 0.01) {
          vec3 toPx = vSnowWorldPos - uBeamOrigin;
          float fwd = dot(toPx.xz, uBeamDir.xz);
          if (fwd > 0.15 && fwd < 21.5) {
            vec2 rightDir = vec2(uBeamDir.z, -uBeamDir.x);
            float lat = dot(toPx.xz, rightDir);
            float maxW = 1.65 + fwd * 0.34;
            // Dual-beam lateral profile wrapping tightly onto roadside banks
            float lDist = abs(lat + 0.65);
            float rDist = abs(lat - 0.65);
            float latEnv = max(
              1.0 - smoothstep(maxW * 0.25, maxW, lDist),
              1.0 - smoothstep(maxW * 0.25, maxW, rDist)
            );
            float axEnv = smoothstep(0.15, 1.8, fwd) * pow(max(0.0, 1.0 - fwd / 21.5), 1.38);
            float bankBoost = 1.0 + smoothstep(0.08, 0.62, vSnowWorldPos.y) * 1.15;
            vec3 lightVec = normalize(vec3(-toPx.x, 1.35, -toPx.z));
            float bankFace = clamp(dot(microN, lightVec) * 0.95 + 0.46, 0.25, 1.38);
            float beamFill = latEnv * axEnv * uBeamIntensity * bankBoost * bankFace;
            diffuseColor.rgb += uBeamColor * beamFill * 0.44;

            // Retro-reflective crystalline ice glints triggered by headlight beams
            if (sRand > 0.805) {
              vec3 bView = normalize(cameraPosition - vSnowWorldPos);
              float retro = pow(max(0.0, dot(bView, lightVec)), 3.2) * 0.78 + 0.22;
              diffuseColor.rgb += vec3(1.0, 0.95, 0.78) * beamFill * retro * 0.95;
            }
          }
        }`,
      );
  };

  return uniforms;
}
