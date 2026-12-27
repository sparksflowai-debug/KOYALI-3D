import * as THREE from 'three';

/** Deterministic pseudo-random generator for reproducible textures & foliage */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate normal map from grayscale height canvas (fast Sobel-like gradient) */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const [out, outCtx] = makeCanvas(w, h);
  const img = outCtx.createImageData(w, h);
  const dst = img.data;

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz / len * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(img, 0, 0);
  return out;
}

export interface PBRSet {
  map: THREE.CanvasTexture;
  normalMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

/** Lush manicured grass with realistic multi-tone mowing variation */
export function createGrassPBR(repeatX = 1, repeatY = 1, variant: 'lush' | 'meadow' | 'farmland' = 'lush'): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);
  const rng = mulberry32(variant === 'lush' ? 101 : variant === 'meadow' ? 202 : 303);

  const base =
    variant === 'lush' ? '#3d6b2d' : variant === 'meadow' ? '#497331' : '#4a6932';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  // Broad organic patches
  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 28 + rng() * 80;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const tone =
      variant === 'lush'
        ? rng() > 0.5 ? 'rgba(84,132,52,0.22)' : 'rgba(38,72,26,0.22)'
        : variant === 'meadow'
        ? rng() > 0.5 ? 'rgba(104,138,60,0.24)' : 'rgba(54,84,32,0.2)'
        : rng() > 0.5 ? 'rgba(122,132,68,0.26)' : 'rgba(48,74,34,0.24)';
    grad.addColorStop(0, tone);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle agricultural field bund grid for farmland surrounding terrain
  if (variant === 'farmland') {
    ctx.strokeStyle = 'rgba(72, 62, 42, 0.35)';
    ctx.lineWidth = 6;
    for (let g = 0; g < size; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
  }

  // Fine mowed stripes on lush lawn
  if (variant === 'lush') {
    for (let x = 0; x < size; x += 64) {
      ctx.fillStyle = x % 128 === 0 ? 'rgba(255,255,210,0.035)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(x, 0, 32, size);
    }
  }

  // Individual grass blade speckles & bump
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const l = 2 + rng() * 4;
    const g = 88 + Math.floor(rng() * 68);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.62)},${g},${Math.floor(g * 0.34)},0.48)`;
    ctx.fillRect(x, y, 1.5, l);

    const hv = 100 + Math.floor(rng() * 120);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 1.5, l);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 1.8), repeatX, repeatY, false),
    roughnessMap: configureTexture(r, repeatX, repeatY, false),
  };
}

/** Prepared sandy-beige compacted gravel/soil texture for alternating plots (Reference 1 style) */
export function createSandyPlotPBR(repeatX = 1, repeatY = 1): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const rng = mulberry32(404);

  ctx.fillStyle = '#c9b796';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  // Subtle paving / compacted grid impression
  for (let i = 0; i < 110; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 18 + rng() * 56;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(222,208,180,0.28)' : 'rgba(164,142,108,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Fine mineral gravel grain
  for (let i = 0; i < 9000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const sz = 1 + rng() * 2.2;
    const v = 148 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgba(${v},${v - 16},${v - 42},0.42)`;
    ctx.fillRect(x, y, sz, sz);
    const hv = 95 + Math.floor(rng() * 130);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, sz, sz);
  }

  // Delicate stone/paver joint texture like subtle compacted plot pad
  ctx.strokeStyle = 'rgba(155, 138, 110, 0.16)';
  ctx.lineWidth = 1;
  for (let g = 0; g < size; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(size, g);
    ctx.stroke();
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 1.5), repeatX, repeatY, false),
  };
}

/** Realistic weathered asphalt road texture with aggregate, wheel-track polish & damp roughness sheen */
export function createAsphaltPBR(repeatX = 1, repeatY = 1): PBRSet {
  const size = 1024;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);
  const rng = mulberry32(505);

  ctx.fillStyle = '#2d3136';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  // Roughness base (~0.76 for dry aggregate, dropping to ~0.34 in worn/damp wheel tracks for sunlit sheen!)
  rCtx.fillStyle = '#c4c4c4';
  rCtx.fillRect(0, 0, size, size);

  // Subtle broad tonal patches (repaired asphalt / moisture variation)
  for (let i = 0; i < 120; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 32 + rng() * 120;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    const darker = rng() > 0.48;
    g.addColorStop(0, darker ? 'rgba(22,24,28,0.28)' : 'rgba(68,72,78,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Occasional slightly damp/glossy specular patch for cinematic GTA-style road sheen
    if (rng() > 0.62) {
      const rg = rCtx.createRadialGradient(x, y, 6, x, y, rad * 0.85);
      rg.addColorStop(0, 'rgba(68,68,68,0.52)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(0, 0, size, size);
    }
  }

  // Subtle vertical tire-track polishing bands (lower roughness + slight darkening)
  for (const trackX of [size * 0.24, size * 0.41, size * 0.59, size * 0.76]) {
    const tGrad = ctx.createLinearGradient(trackX - 48, 0, trackX + 48, 0);
    tGrad.addColorStop(0, 'rgba(0,0,0,0)');
    tGrad.addColorStop(0.5, 'rgba(18,20,24,0.2)');
    tGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tGrad;
    ctx.fillRect(trackX - 48, 0, 96, size);

    const rGrad = rCtx.createLinearGradient(trackX - 42, 0, trackX + 42, 0);
    rGrad.addColorStop(0, 'rgba(0,0,0,0)');
    rGrad.addColorStop(0.5, 'rgba(92,92,92,0.55)');
    rGrad.addColorStop(1, 'rgba(0,0,0,0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(trackX - 42, 0, 84, size);
  }

  // Hairline sealed tar micro-cracks for realism
  ctx.strokeStyle = 'rgba(18,19,22,0.45)';
  ctx.lineWidth = 1.6;
  rCtx.strokeStyle = 'rgba(55,55,55,0.6)';
  rCtx.lineWidth = 2.2;
  for (let k = 0; k < 10; k++) {
    let cx = rng() * size;
    let cy = rng() * size;
    ctx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(cx, cy);
    rCtx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (rng() - 0.5) * 42;
      cy += (rng() - 0.3) * 42;
      ctx.lineTo(cx, cy);
      rCtx.lineTo(cx, cy);
    }
    ctx.stroke();
    rCtx.stroke();
  }

  // Fine mineral aggregate speckles (quartz/basalt flecks)
  for (let i = 0; i < 42000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const sz = 1 + rng() * 1.9;
    const v = 28 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, sz, sz);

    const hv = 65 + Math.floor(rng() * 155);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, sz, sz);

    const rv = 152 + Math.floor(rng() * 88);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.55)`;
    rCtx.fillRect(x, y, sz, sz);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.5), repeatX, repeatY, false),
    roughnessMap: configureTexture(r, repeatX, repeatY, false),
  };
}

/** Realistic fine-trowel exterior plaster / architectural stucco with subtle weathering patina */
export function createPlasterPBR(
  baseHex = '#ede7db',
  repeatX = 2,
  repeatY = 2
): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);
  const rng = mulberry32(baseHex.charCodeAt(1) * 97 + baseHex.charCodeAt(3) * 31);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d6d6d6';
  rCtx.fillRect(0, 0, size, size);

  // Subtle trowel clouding & sun-faded tonal patches
  for (let i = 0; i < 140; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 22 + rng() * 68;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, rng() > 0.5 ? 'rgba(255,252,244,0.14)' : 'rgba(65,58,48,0.1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle vertical rainwater micro-streaks for lived-in architectural realism
  for (let i = 0; i < 36; i++) {
    const x = rng() * size;
    const len = 60 + rng() * 180;
    const g = ctx.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, 'rgba(55,48,38,0.09)');
    g.addColorStop(1, 'rgba(55,48,38,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + rng() * 5, len);
  }

  // Micro sand-finish stucco grain
  for (let i = 0; i < 16000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const dark = rng() > 0.5;
    ctx.fillStyle = dark ? 'rgba(50,45,38,0.07)' : 'rgba(255,255,250,0.08)';
    ctx.fillRect(x, y, 1.5, 1.5);
    const hv = 104 + Math.floor(rng() * 52);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 1.5, 1.5);
    const rv = 185 + Math.floor(rng() * 58);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 1.9), repeatX, repeatY, false),
    roughnessMap: configureTexture(r, repeatX, repeatY, false),
  };
}

/** Architectural board-formed / fair-faced concrete with seams & tie-rod dots */
export function createConcretePBR(repeatX = 2, repeatY = 2): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const [r, rCtx] = makeCanvas(size, size);
  const rng = mulberry32(1212);

  ctx.fillStyle = '#8b8d8e';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  // Formwork panel variation
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const shade = 128 + Math.floor((rng() - 0.5) * 26);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 2})`;
      ctx.fillRect(col * 256, row * 128, 254, 126);
      ctx.strokeStyle = 'rgba(42,44,46,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * 256, row * 128, 256, 128);
      hCtx.strokeStyle = '#383838';
      hCtx.lineWidth = 2.5;
      hCtx.strokeRect(col * 256, row * 128, 256, 128);
      // Tie-rod holes
      for (const tx of [col * 256 + 44, col * 256 + 212]) {
        ctx.fillStyle = 'rgba(45,46,48,0.55)';
        ctx.beginPath();
        ctx.arc(tx, row * 128 + 64, 4, 0, Math.PI * 2);
        ctx.fill();
        hCtx.fillStyle = '#181818';
        hCtx.beginPath();
        hCtx.arc(tx, row * 128 + 64, 4.5, 0, Math.PI * 2);
        hCtx.fill();
      }
    }
  }

  for (let i = 0; i < 12000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(40,42,44,0.1)' : 'rgba(225,228,230,0.09)';
    ctx.fillRect(x, y, 2, 2);
    const rv = 175 + Math.floor(rng() * 70);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.0), repeatX, repeatY, false),
    roughnessMap: configureTexture(r, repeatX, repeatY, false),
  };
}

/** Interlocking sandstone/grey paver blocks for house driveways, parking aprons & walkways */
export function createPaverPBR(repeatX = 3, repeatY = 3): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const rng = mulberry32(1414);

  ctx.fillStyle = '#5a5650';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#282828';
  hCtx.fillRect(0, 0, size, size);

  const bw = 64;
  const bh = 32;
  for (let row = 0; row < size / bh; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= size / bw; col++) {
      const x = col * bw + offset;
      const y = row * bh;
      const base = 152 + Math.floor((rng() - 0.5) * 34);
      const warm = Math.floor((rng() - 0.5) * 14);
      ctx.fillStyle = `rgb(${base + warm},${base + Math.round(warm * 0.4)},${base - 6})`;
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      hCtx.fillStyle = `rgb(${165 + Math.floor(rng() * 45)},${165 + Math.floor(rng() * 45)},${165 + Math.floor(rng() * 45)})`;
      hCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(30,28,25,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.4), repeatX, repeatY, false),
  };
}

/** Realistic window interior depth texture (soft curtains, warm ceiling cove & room depth!) */
export function createWindowInteriorTexture(night = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  if (night) {
    bg.addColorStop(0, '#fff2c2');
    bg.addColorStop(0.32, '#f5ba63');
    bg.addColorStop(0.75, '#b87433');
    bg.addColorStop(1, '#5d3a1a');
  } else {
    bg.addColorStop(0, '#44586a');
    bg.addColorStop(0.45, '#2b3b49');
    bg.addColorStop(1, '#1a242c');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle recessed room ceiling light glow / cove
  if (night) {
    const g = ctx.createRadialGradient(128, 42, 8, 128, 42, 120);
    g.addColorStop(0, 'rgba(255,252,232,0.9)');
    g.addColorStop(1, 'rgba(255,190,92,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  // Sheer side drapery folds
  const drapeCol = night ? 'rgba(92,56,28,0.42)' : 'rgba(195,212,226,0.18)';
  ctx.fillStyle = drapeCol;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(i * 14, 0, 8, 256);
    ctx.fillRect(256 - (i + 1) * 14, 0, 8, 256);
  }

  // Subtle horizontal venetian / floor furniture band silhouette
  ctx.fillStyle = night ? 'rgba(54,32,14,0.48)' : 'rgba(14,20,26,0.38)';
  ctx.fillRect(36, 182, 184, 74);
  ctx.fillStyle = night ? 'rgba(255,235,180,0.42)' : 'rgba(120,165,205,0.14)';
  ctx.fillRect(92, 128, 72, 22);

  // Diagonal exterior sky reflection streak (daytime crisp glass!)
  if (!night) {
    ctx.save();
    ctx.fillStyle = 'rgba(210,235,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.lineTo(190, 0);
    ctx.lineTo(240, 0);
    ctx.lineTo(40, 256);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Premium travertine / warm sandstone architectural cladding (for KOYALI gate & villa) */
export function createTravertinePBR(repeatX = 1, repeatY = 1): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const rng = mulberry32(606);

  ctx.fillStyle = '#ddd3c0';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#888888';
  hCtx.fillRect(0, 0, size, size);

  // Travertine horizontal veining
  for (let y = 0; y < size; y += 2) {
    const v = Math.sin(y * 0.08) * 10 + (rng() - 0.5) * 16;
    const base = 214 + v;
    ctx.fillStyle = `rgba(${Math.round(base)},${Math.round(base - 11)},${Math.round(base - 29)},0.26)`;
    ctx.fillRect(0, y, size, 2 + rng() * 2);
  }

  // Subtle ashlar stone joints
  ctx.strokeStyle = 'rgba(130, 118, 98, 0.35)';
  ctx.lineWidth = 2;
  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 2.5;
  const rowH = 64;
  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.lineTo(size, y);
    hCtx.stroke();

    const offset = row % 2 === 0 ? 0 : 64;
    for (let x = offset; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
      hCtx.beginPath();
      hCtx.moveTo(x, y);
      hCtx.lineTo(x, y + rowH);
      hCtx.stroke();
    }
  }

  // Subtle mineral pitting
  for (let i = 0; i < 4000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const dark = rng() > 0.4;
    ctx.fillStyle = dark ? 'rgba(110,98,80,0.12)' : 'rgba(255,250,238,0.12)';
    ctx.fillRect(x, y, 2 + rng() * 4, 1);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.1), repeatX, repeatY, false),
  };
}

/** Warm architectural teak wood slats texture */
export function createWoodPBR(repeatX = 1, repeatY = 1): PBRSet {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const rng = mulberry32(707);

  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  const plankW = 64;
  for (let p = 0; p < size / plankW; p++) {
    const x0 = p * plankW;
    const tint = (rng() - 0.5) * 28;
    ctx.fillStyle = `rgb(${Math.round(145 + tint)},${Math.round(98 + tint * 0.7)},${Math.round(52 + tint * 0.4)})`;
    ctx.fillRect(x0, 0, plankW - 2, size);

    // Wood grain lines
    for (let g = 0; g < 18; g++) {
      const gx = x0 + rng() * (plankW - 4);
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(72,42,18,0.22)' : 'rgba(205,152,96,0.14)';
      ctx.lineWidth = 0.8 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= size; y += 32) {
        ctx.lineTo(gx + Math.sin(y * 0.025 + g) * 2.5, y);
      }
      ctx.stroke();
    }

    // Seam shadow
    ctx.fillStyle = 'rgba(28,16,8,0.75)';
    ctx.fillRect(x0 + plankW - 2, 0, 2, size);
    hCtx.fillStyle = '#202020';
    hCtx.fillRect(x0 + plankW - 2, 0, 2, size);
  }

  return {
    map: configureTexture(c, repeatX, repeatY, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.0), repeatX, repeatY, false),
  };
}

/** Realistic furrowed tree bark texture */
export function createBarkPBR(): PBRSet {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [h, hCtx] = makeCanvas(size, size);
  const rng = mulberry32(808);

  ctx.fillStyle = '#5a4a3c';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#707070';
  hCtx.fillRect(0, 0, size, size);

  // Palm / tropical trunk rings + vertical bark furrows
  for (let y = 0; y < size; y += 12) {
    ctx.fillStyle = 'rgba(38,30,22,0.42)';
    ctx.fillRect(0, y, size, 3);
    ctx.fillStyle = 'rgba(130,114,94,0.28)';
    ctx.fillRect(0, y + 3, size, 3);
    hCtx.fillStyle = '#383838';
    hCtx.fillRect(0, y, size, 3);
  }

  for (let i = 0; i < 1200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const l = 6 + rng() * 14;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(42,32,24,0.3)' : 'rgba(128,110,90,0.22)';
    ctx.fillRect(x, y, 2, l);
  }

  return {
    map: configureTexture(c, 1, 5, true),
    normalMap: configureTexture(heightToNormalCanvas(h, 2.4), 1, 5, false),
  };
}

/** High-resolution alpha-cutout pinnate Palm Frond texture */
export function createPalmFrondTexture(): THREE.CanvasTexture {
  const frondRandom=mulberry32(564);
  const w = 256;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  // Central rachis stem
  const gradStem = ctx.createLinearGradient(0, h, 0, 0);
  gradStem.addColorStop(0, '#5a6b2e');
  gradStem.addColorStop(1, '#718d36');
  ctx.strokeStyle = gradStem;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 16);
  ctx.stroke();

  // Pairs of pointed pinnate leaflets
  const pairs = 28;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = h - 24 - t * (h - 48);
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 116 + 10;
    const droop = 18 + (1 - t) * 24;

    for (const side of [-1, 1]) {
      const tipX = w / 2 + side * span;
      const tipY = y - droop * 0.45 + 16;
      const shade = 82 + Math.floor((t * 0.6 + frondRandom() * 0.4) * 58);
      ctx.fillStyle = `rgb(${Math.floor(shade * 0.56)},${shade},${Math.floor(shade * 0.28)})`;
      ctx.beginPath();
      ctx.moveTo(w / 2, y + 3);
      ctx.quadraticCurveTo(w / 2 + side * span * 0.45, y - 14, tipX, tipY);
      ctx.quadraticCurveTo(w / 2 + side * span * 0.48, y + 6, w / 2, y - 2);
      ctx.closePath();
      ctx.fill();

      // Highlight rib
      ctx.strokeStyle = 'rgba(162, 198, 86, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** High-resolution alpha-cutout broadleaf / flowering foliage cluster texture */
export function createLeafClusterTexture(variant: 'neem' | 'gulmohar' | 'shrub'): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rng = mulberry32(variant === 'neem' ? 901 : variant === 'gulmohar' ? 902 : 903);
  ctx.clearRect(0, 0, size, size);

  const count = variant === 'shrub' ? 75 : 95;
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * (size * 0.41);
    const x = size / 2 + Math.cos(angle) * dist;
    const y = size / 2 + Math.sin(angle) * dist;
    const lw = 11 + rng() * 14;
    const lh = 5 + rng() * 7;
    const rot = angle + (rng() - 0.5) * 1.4;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    const isFlower = variant === 'gulmohar' && rng() < 0.34;
    if (isFlower) {
      const r = 212 + Math.floor(rng() * 40);
      const g = 58 + Math.floor(rng() * 54);
      const b = 22 + Math.floor(rng() * 22);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    } else if (variant === 'neem') {
      const g = 88 + Math.floor(rng() * 64);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.5)},${g},${Math.floor(g * 0.3)})`;
    } else if (variant === 'gulmohar') {
      const g = 96 + Math.floor(rng() * 58);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.58)},${g},${Math.floor(g * 0.25)})`;
    } else {
      const g = 84 + Math.floor(rng() * 72);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.52)},${g},${Math.floor(g * 0.32)})`;
    }

    // Pointed botanical leaf silhouette
    ctx.beginPath();
    ctx.moveTo(-lw, 0);
    ctx.quadraticCurveTo(0, -lh, lw, 0);
    ctx.quadraticCurveTo(0, lh, -lw, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle pink/white accent blossoms on shrubs
  if (variant === 'shrub') {
    for (let i = 0; i < 14; i++) {
      const x = size / 2 + (rng() - 0.5) * size * 0.62;
      const y = size / 2 + (rng() - 0.5) * size * 0.62;
      ctx.fillStyle = rng() > 0.5 ? '#f5b8c2' : '#fff5d6';
      ctx.beginPath();
      ctx.arc(x, y, 3.2 + rng() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** High-voltage electrical warning decal for Red DP Boxes */
export function createDPWarningTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);

  // Inner door seam
  ctx.strokeStyle = '#600c0c';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);

  // Hazard triangle
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 42);
  ctx.lineTo(186, 138);
  ctx.lineTo(70, 138);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lightning bolt
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(134, 68);
  ctx.lineTo(116, 104);
  ctx.lineTo(130, 104);
  ctx.lineTo(120, 130);
  ctx.lineTo(144, 96);
  ctx.lineTo(128, 96);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DANGER', 128, 174);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('440V • DP BOX', 128, 200);

  // Bottom vent louvers
  ctx.fillStyle = '#5b0b0b';
  for (let y = 216; y <= 236; y += 6) {
    ctx.fillRect(36, y, 184, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp ground-aligned plot label texture (high-res canvas with transparent bg) */
export function createPlotLabelTexture(
  plotLabel: string,
  dimsLabel: string,
  areaLabel: string,
  showNumbers: boolean,
  showDims: boolean,
  showAreas: boolean,
  isSelected: boolean,
  isHouse: boolean
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.clearRect(0, 0, 512, 320);

  // Soft dark halo for effortless legibility on both green lawn & sandy gravel
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines: { text: string; size: number; color: string; weight: string }[] = [];
  if (showNumbers) {
    lines.push({
      text: plotLabel,
      size: 72,
      color: isSelected ? '#ebd18a' : '#ffffff',
      weight: '800',
    });
  }
  if (showDims) {
    lines.push({
      text: dimsLabel,
      size: 40,
      color: isSelected ? '#fff8df' : 'rgba(255,255,255,0.92)',
      weight: '600',
    });
  }
  if (showAreas) {
    lines.push({
      text: areaLabel,
      size: 34,
      color: isHouse ? '#ebd18a' : 'rgba(232,245,228,0.92)',
      weight: '600',
    });
  }
  if (lines.length === 0) {
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  const totalH = lines.reduce((acc, l) => acc + l.size * 1.18, 0);
  let y = 160 - totalH / 2 + lines[0].size * 0.56;
  for (const line of lines) {
    ctx.font = `${line.weight} ${line.size}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.lineWidth = Math.max(8, line.size * 0.16);
    ctx.strokeStyle = isSelected ? 'rgba(15,31,24,0.92)' : 'rgba(12,20,16,0.78)';
    ctx.lineJoin = 'round';
    ctx.strokeText(line.text, 256, y);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 256, y);
    y += line.size * 1.18;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Brand signage panel for KOYALI entrance wall */
export function createGateSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.clearRect(0,0,1024,512)
  ctx.shadowColor='rgba(22,13,6,.48)'
  ctx.shadowOffsetX=4;ctx.shadowOffsetY=6;ctx.shadowBlur=4
  // Minimal luxury architectural emblem (stylized gold arch + green leaves)
  ctx.save();
  ctx.translate(512, 138);
  ctx.strokeStyle = '#0f1f18';
  ctx.lineWidth = 10;
  ctx.strokeRect(-62, -62, 124, 124);
  ctx.fillStyle = '#1f5338';
  ctx.beginPath();
  ctx.moveTo(-42, 42);
  ctx.quadraticCurveTo(-8, -32, 42, -32);
  ctx.quadraticCurveTo(18, 22, -42, 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(-26, 42);
  ctx.quadraticCurveTo(16, 4, 42, 16);
  ctx.lineTo(42, 42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main brand text
  ctx.fillStyle = '#111815';
  ctx.font = '700 108px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOYALI', 512, 290);

  // Subtle gold divider line
  ctx.fillStyle = '#b89428';
  ctx.fillRect(262, 344, 500, 4);

  // Subtitle
  ctx.fillStyle = '#1f362b';
  ctx.font = '600 32px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('PREMIUM RESIDENTIAL PLOTS', 512, 392);

  // Micro location tag
  ctx.fillStyle = '#5a5343';
  ctx.font = '500 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('GAT NO. 41 (PART)  •  KHED, PUNE', 512, 438);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Backlit botanical leaf motif panel for entrance secondary wing */
export function createBotanicalPanelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, 512, 512);

  // Warm backlit recessed leaf veins silhouette
  ctx.save();
  ctx.translate(256, 360);
  const drawLeaf = (angle: number, scale: number) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#334232';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-55, -80, 0, -180);
    ctx.quadraticCurveTo(55, -80, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ebd18a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -160);
    ctx.stroke();
    ctx.restore();
  };
  drawLeaf(0, 1.15);
  drawLeaf(-0.55, 0.92);
  drawLeaf(0.55, 0.92);
  drawLeaf(-1.05, 0.65);
  drawLeaf(1.05, 0.65);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
