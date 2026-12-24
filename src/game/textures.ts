import * as THREE from 'three';

export interface ProceduralTextures {
  roadBaseAlbedo: THREE.CanvasTexture;
  roadBaseBump: THREE.CanvasTexture;
  timberAlbedo: THREE.CanvasTexture;
  timberBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  snowTerrainAlbedo: THREE.CanvasTexture;
  snowTerrainBump: THREE.CanvasTexture;
  bladeStripeAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  pondIceAlbedo: THREE.CanvasTexture;
  snowflakeSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureColorTex(tex: THREE.CanvasTexture, repeat = 1, maxAniso = 4): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(tex: THREE.CanvasTexture, repeat = 1, maxAniso = 4): THREE.CanvasTexture {
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  // 1. Rich wet dark alpine asphalt / cobblestone revealed beneath cleared snow
  const [rc, rctx] = makeCanvas(256, 256);
  const [rbc, rbctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#242b35';
  rctx.fillRect(0, 0, 256, 256);
  rbctx.fillStyle = '#787878';
  rbctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 6;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = row * rh;
      const shade = 34 + ((row * 17 + col * 31) & 15);
      rctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
      rctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      const bVal = 148 + ((row * 29 + col * 13) & 35);
      rbctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      rbctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 151) % 256;
    const light = i % 3 === 0 ? 'rgba(195,212,232,0.16)' : 'rgba(10,14,20,0.22)';
    rctx.fillStyle = light;
    rctx.fillRect(x, y, 2, 2);
  }
  const roadBaseAlbedo = configureColorTex(new THREE.CanvasTexture(rc), 10, maxAniso);
  const roadBaseBump = configureDataTex(new THREE.CanvasTexture(rbc), 10, maxAniso);

  // 2. Warm alpine cedar timber planks (albedo + bump for chalets & lodges)
  const [tac, tactx] = makeCanvas(256, 256);
  const [tc, tctx] = makeCanvas(256, 256);
  tactx.fillStyle = '#c4a88b';
  tactx.fillRect(0, 0, 256, 256);
  tctx.fillStyle = '#8e8e8e';
  tctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const tone = 200 + (((y * 7) % 3) - 1) * 18;
    const warm = 172 + (((y * 13) % 3) - 1) * 14;
    const cool = 146 + (((y * 5) % 3) - 1) * 12;
    tactx.fillStyle = `rgb(${tone},${warm},${cool})`;
    tactx.fillRect(0, y + 2, 256, 29);
    // Plank shadow seam
    tactx.fillStyle = 'rgba(28,18,12,0.48)';
    tactx.fillRect(0, y, 256, 3);
    tactx.fillStyle = 'rgba(255,244,228,0.18)';
    tactx.fillRect(0, y + 3, 256, 2);

    // Bump
    tctx.fillStyle = '#383838';
    tctx.fillRect(0, y, 256, 3);
    tctx.fillStyle = '#d4d4d4';
    tctx.fillRect(0, y + 3, 256, 2);

    // Fine wood grain streaks + vertical joint
    for (let g = 0; g < 7; g++) {
      const alpha = g % 2 === 0 ? 0.1 : 0.08;
      tactx.fillStyle = g % 2 === 0 ? `rgba(255,246,232,${alpha})` : `rgba(42,26,14,${alpha})`;
      tactx.fillRect(0, y + 6 + g * 3.5, 256, 1.5);
      tctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
      tctx.fillRect(0, y + 6 + g * 3.5, 256, 1.5);
    }
    const jointX = ((y * 11 + 48) % 210) + 20;
    tactx.fillStyle = 'rgba(30,20,12,0.36)';
    tactx.fillRect(jointX, y + 2, 2, 29);
  }
  const timberAlbedo = configureColorTex(new THREE.CanvasTexture(tac), 2, maxAniso);
  const timberBump = configureDataTex(new THREE.CanvasTexture(tc), 2, maxAniso);

  // 3. Rugged alpine river-stone / granite masonry texture
  const [stc, stctx] = makeCanvas(256, 256);
  stctx.fillStyle = '#474f59';
  stctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 22;
    for (let col = -1; col < 7; col++) {
      const bx = col * 42 + off;
      const by = row * 32;
      const bw = 38 + ((row * 5 + col * 3) & 3);
      const bh = 27;
      const base = 92 + ((row * 23 + col * 37) & 31);
      const tint = (row + col) % 3 === 0 ? 6 : -4;
      stctx.fillStyle = `rgb(${base + tint}, ${base + 4}, ${base + 10})`;
      stctx.beginPath();
      stctx.roundRect(bx + 2, by + 2, bw, bh, 5);
      stctx.fill();
      stctx.fillStyle = 'rgba(255,255,255,0.08)';
      stctx.fillRect(bx + 5, by + 4, bw - 8, 4);
    }
  }
  const stoneAlbedo = configureColorTex(new THREE.CanvasTexture(stc), 2, maxAniso);

  // 4. Slate shingle roof bump pattern
  const [rfc, rfctx] = makeCanvas(256, 256);
  rfctx.fillStyle = '#808080';
  rfctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) {
    const y = row * (256 / 12);
    rfctx.fillStyle = '#323232';
    rfctx.fillRect(0, y, 256, 3);
    const off = (row % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      const sh = 128 + ((row * 17 + x) & 31);
      rfctx.fillStyle = `rgb(${sh},${sh},${sh})`;
      rfctx.fillRect(x + off + 1, y + 3, 29, 17);
    }
  }
  const roofBump = configureDataTex(new THREE.CanvasTexture(rfc), 3, maxAniso);

  // 5. Crisp sculpted sparkling alpine snow terrain albedo + deep drift bump
  const [sc, sctx] = makeCanvas(512, 512);
  const [sbc, sbctx] = makeCanvas(512, 512);
  sctx.fillStyle = '#e5eef8';
  sctx.fillRect(0, 0, 512, 512);
  sbctx.fillStyle = '#7e7e7e';
  sbctx.fillRect(0, 0, 512, 512);

  // Sweeping wind-carved snow sastrugi drifts (strong warm-white crest vs cool-blue trough contrast)
  for (let i = 0; i < 240; i++) {
    const x = (i * 137) % 512;
    const y = (i * 89) % 512;
    const rx = 38 + (i % 34);
    const ry = 13 + (i % 16);
    const grad = sctx.createRadialGradient(x, y, 2, x, y, rx);
    if (i % 2 === 0) {
      grad.addColorStop(0, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(235,244,252,0)');
    } else {
      grad.addColorStop(0, 'rgba(176,200,228,0.42)');
      grad.addColorStop(1, 'rgba(229,238,248,0)');
    }
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.ellipse(x, y, rx, ry, 0.28, 0, Math.PI * 2);
    sctx.fill();

    const bgrad = sbctx.createRadialGradient(x, y, 2, x, y, rx);
    bgrad.addColorStop(0, i % 2 === 0 ? 'rgba(245,245,245,0.65)' : 'rgba(56,56,56,0.58)');
    bgrad.addColorStop(1, 'rgba(126,126,126,0)');
    sbctx.fillStyle = bgrad;
    sbctx.beginPath();
    sbctx.ellipse(x, y, rx, ry, 0.28, 0, Math.PI * 2);
    sbctx.fill();
  }
  // Micro-crystal sparkle glints
  for (let i = 0; i < 1400; i++) {
    const sx = (i * 197 + 13) % 512;
    const sy = (i * 311 + 29) % 512;
    sctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(190,214,240,0.42)';
    sctx.fillRect(sx, sy, 2, 2);
  }
  const snowTerrainAlbedo = configureColorTex(new THREE.CanvasTexture(sc), 14, maxAniso);
  const snowTerrainBump = configureDataTex(new THREE.CanvasTexture(sbc), 14, maxAniso);

  // 6. Plow blade hazard chevron stripe texture
  const [bc, bctx] = makeCanvas(256, 64);
  bctx.fillStyle = '#f5a51c';
  bctx.fillRect(0, 0, 256, 64);
  bctx.fillStyle = '#1b2026';
  for (let x = -64; x < 320; x += 36) {
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x + 18, 0);
    bctx.lineTo(x - 10, 64);
    bctx.lineTo(x - 28, 64);
    bctx.closePath();
    bctx.fill();
  }
  bctx.fillStyle = '#b4bfcc';
  bctx.fillRect(0, 0, 256, 6);
  const bladeStripeAlbedo = configureColorTex(new THREE.CanvasTexture(bc), 1, maxAniso);

  // 7. Grounded soft radial contact shadow disc
  const [cc, cctx] = makeCanvas(128, 128);
  const cg = cctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  cg.addColorStop(0, 'rgba(12, 22, 36, 0.72)');
  cg.addColorStop(0.55, 'rgba(14, 24, 38, 0.34)');
  cg.addColorStop(1, 'rgba(14, 24, 38, 0.0)');
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cc);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 8. Frozen alpine lake translucent cracked ice texture
  const [ic, ictx] = makeCanvas(512, 512);
  const ig = ictx.createRadialGradient(256, 256, 24, 256, 256, 256);
  ig.addColorStop(0, '#62add6');
  ig.addColorStop(0.45, '#428ab8');
  ig.addColorStop(0.82, '#8ec2e2');
  ig.addColorStop(1, '#dcebf7');
  ictx.fillStyle = ig;
  ictx.fillRect(0, 0, 512, 512);
  ictx.strokeStyle = 'rgba(235,248,255,0.62)';
  ictx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const x0 = 120 + ((i * 67) % 270);
    const y0 = 120 + ((i * 89) % 270);
    ictx.beginPath();
    ictx.moveTo(x0, y0);
    ictx.lineTo(x0 + Math.cos(i * 1.4) * 95, y0 + Math.sin(i * 1.4) * 75);
    ictx.lineTo(x0 + Math.cos(i * 1.4 + 0.5) * 145, y0 + Math.sin(i * 1.4 + 0.5) * 120);
    ictx.stroke();
  }
  const pondIceAlbedo = new THREE.CanvasTexture(ic);
  pondIceAlbedo.colorSpace = THREE.SRGBColorSpace;
  pondIceAlbedo.anisotropy = maxAniso;
  pondIceAlbedo.needsUpdate = true;

  // 9. Soft radial feathery snowflake sprite texture
  const [fc, fctx] = makeCanvas(64, 64);
  const fg = fctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  fg.addColorStop(0, 'rgba(255,255,255,1)');
  fg.addColorStop(0.35, 'rgba(244,250,255,0.88)');
  fg.addColorStop(0.7, 'rgba(216,236,255,0.32)');
  fg.addColorStop(1, 'rgba(216,236,255,0)');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 64, 64);
  const snowflakeSprite = new THREE.CanvasTexture(fc);
  snowflakeSprite.colorSpace = THREE.SRGBColorSpace;
  snowflakeSprite.needsUpdate = true;

  return {
    roadBaseAlbedo,
    roadBaseBump,
    timberAlbedo,
    timberBump,
    stoneAlbedo,
    roofBump,
    snowTerrainAlbedo,
    snowTerrainBump,
    bladeStripeAlbedo,
    contactShadow,
    pondIceAlbedo,
    snowflakeSprite,
    dispose: () => {
      roadBaseAlbedo.dispose();
      roadBaseBump.dispose();
      timberAlbedo.dispose();
      timberBump.dispose();
      stoneAlbedo.dispose();
      roofBump.dispose();
      snowTerrainAlbedo.dispose();
      snowTerrainBump.dispose();
      bladeStripeAlbedo.dispose();
      contactShadow.dispose();
      pondIceAlbedo.dispose();
      snowflakeSprite.dispose();
    },
  };
}
