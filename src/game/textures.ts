import * as THREE from 'three';
import { BattleMapId } from './types';

// Procedural PBR Canvas textures (albedo, bump, roughness — zero external 404 files)

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createGroundTextureSet(mapId: BattleMapId, maxAnisotropy: number): PBRTextureSet {
  const size = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rCtx = rough.getContext('2d')!;

  const rand = seededRand(mapId === 'steppe' ? 401 : mapId === 'siege' ? 911 : 127);

  ctx.fillStyle = mapId === 'steppe' ? '#957d4a' : mapId === 'siege' ? '#525b37' : '#4d6330';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  // Broad soil, moss, wild grass & sunlit loam patches
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 28 + rand() * 115;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    const kind = rand();
    if (mapId === 'steppe') {
      grad.addColorStop(
        0,
        kind < 0.42
          ? 'rgba(110, 84, 44, 0.36)'
          : kind < 0.78
          ? 'rgba(196, 168, 108, 0.30)'
          : 'rgba(84, 70, 38, 0.28)'
      );
    } else if (mapId === 'siege') {
      grad.addColorStop(
        0,
        kind < 0.38
          ? 'rgba(72, 60, 44, 0.38)'
          : kind < 0.72
          ? 'rgba(46, 56, 28, 0.36)'
          : 'rgba(128, 132, 68, 0.26)'
      );
    } else {
      grad.addColorStop(
        0,
        kind < 0.38
          ? 'rgba(44, 58, 24, 0.38)'
          : kind < 0.74
          ? 'rgba(132, 146, 66, 0.28)'
          : 'rgba(88, 74, 46, 0.26)'
      );
    }
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Damp soil spots are slightly glossier on roughness map
    const rg = rCtx.createRadialGradient(x, y, 4, x, y, r);
    rg.addColorStop(0, kind < 0.2 ? 'rgba(165,165,165,0.45)' : 'rgba(240,240,240,0.35)');
    rg.addColorStop(1, 'rgba(232,232,232,0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();

    const bg = bCtx.createRadialGradient(x, y, 4, x, y, r);
    bg.addColorStop(0, kind < 0.5 ? 'rgba(60,60,60,0.35)' : 'rgba(175,175,175,0.35)');
    bg.addColorStop(1, 'rgba(112,112,112,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Dense individual grass blades catching golden-hour grazing light
  for (let i = 0; i < 9500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 5 + rand() * 14;
    const lean = (rand() - 0.5) * 6;
    const bright = rand() > 0.44;
    ctx.strokeStyle =
      mapId === 'steppe'
        ? bright
          ? 'rgba(212, 184, 118, 0.34)'
          : 'rgba(84, 66, 34, 0.38)'
        : bright
        ? 'rgba(154, 176, 86, 0.32)'
        : 'rgba(36, 48, 20, 0.38)';
    ctx.lineWidth = bright ? 1.1 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lean, y - h);
    ctx.stroke();

    if (i % 2 === 0) {
      bCtx.strokeStyle = bright ? 'rgba(230,230,230,0.45)' : 'rgba(45,45,45,0.4)';
      bCtx.lineWidth = 1.4;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + lean, y - h);
      bCtx.stroke();
    }
  }

  // Fine pebbles & occasional tiny wildflowers for cinematic micro-detail
  for (let i = 0; i < 650; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 1.5 + rand() * 3.8;
    const tone = rand();
    if (mapId === 'valley' && tone > 0.91) {
      ctx.fillStyle = tone > 0.955 ? 'rgba(240, 224, 148, 0.72)' : 'rgba(232, 228, 214, 0.65)';
    } else {
      ctx.fillStyle = tone > 0.5 ? 'rgba(134, 124, 102, 0.44)' : 'rgba(72, 66, 54, 0.44)';
    }
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = 'rgba(245,245,245,0.65)';
    bCtx.beginPath();
    bCtx.arc(px, py, pr, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(22, 22);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(22, 22);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

export function createGroundTexture(mapId: BattleMapId, maxAnisotropy: number): THREE.CanvasTexture {
  return createGroundTextureSet(mapId, maxAnisotropy).map;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

export function createStoneTextureSet(maxAnisotropy: number): PBRTextureSet {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rCtx = rough.getContext('2d')!;

  const rand = seededRand(77);

  // Dark recessed mortar base
  ctx.fillStyle = '#3b3730';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f2f2f2';
  rCtx.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 34;
    let x = -offset;
    while (x < size) {
      const w = 52 + Math.floor(rand() * 42);
      const tone = Math.floor(118 + (rand() - 0.5) * 44);
      const warm = Math.floor((rand() - 0.35) * 14);

      // Ashlar stone face
      ctx.fillStyle = `rgb(${tone + warm + 4}, ${tone + warm}, ${tone - 10})`;
      ctx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);

      // Stone chiseled top bevel highlight & bottom shadow
      ctx.fillStyle = 'rgba(255, 248, 232, 0.12)';
      ctx.fillRect(x + 3, r * rowH + 3, w - 6, 4);
      ctx.fillStyle = 'rgba(20, 17, 13, 0.24)';
      ctx.fillRect(x + 3, r * rowH + rowH - 7, w - 6, 4);

      // Subtle mineral speckling on each block
      for (let k = 0; k < 28; k++) {
        const px = x + 5 + rand() * (w - 10);
        const py = r * rowH + 5 + rand() * (rowH - 10);
        const pSize = 2 + rand() * 5;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(235, 228, 212, 0.08)' : 'rgba(28, 25, 20, 0.14)';
        ctx.fillRect(px, py, pSize, pSize);
      }

      // Bump block height
      const bTone = Math.floor(175 + (rand() - 0.5) * 65);
      bCtx.fillStyle = `rgb(${bTone},${bTone},${bTone})`;
      bCtx.fillRect(x + 4, r * rowH + 4, w - 8, rowH - 8);
      for (let k = 0; k < 22; k++) {
        const bv = Math.floor(130 + rand() * 110);
        bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
        bCtx.fillRect(x + 5 + rand() * (w - 10), r * rowH + 5 + rand() * (rowH - 10), 4, 4);
      }

      // Roughness per block
      const rTone = Math.floor(195 + (rand() - 0.5) * 48);
      rCtx.fillStyle = `rgb(${rTone},${rTone},${rTone})`;
      rCtx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);

      x += w;
    }
  }

  // Vertical rain weathering & moss stains
  for (let i = 0; i < 36; i++) {
    const sx = rand() * size;
    const sw = 8 + rand() * 28;
    const sg = ctx.createLinearGradient(sx, 0, sx, size * (0.4 + rand() * 0.6));
    const mossy = rand() > 0.62;
    sg.addColorStop(0, mossy ? 'rgba(66, 78, 42, 0.22)' : 'rgba(28, 24, 20, 0.20)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, sw, size);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

export function createPlateArmorTextureSet(maxAnisotropy: number, tint = 0xbac3cd): PBRTextureSet {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const baseColor = new THREE.Color(tint);
  const rBase = Math.round(baseColor.r * 255);
  const gBase = Math.round(baseColor.g * 255);
  const bBase = Math.round(baseColor.b * 255);
  ctx.fillStyle = `rgb(${rBase},${gBase},${bBase})`;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(303);

  // Brushed directional forged steel streaks
  for (let i = 0; i < 650; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 18 + rand() * 75;
    const bright = rand() > 0.5;
    ctx.strokeStyle = bright ? 'rgba(255,255,255,0.09)' : 'rgba(20,24,30,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 2);
    ctx.stroke();

    bCtx.strokeStyle = bright ? 'rgba(210,210,210,0.18)' : 'rgba(65,65,65,0.18)';
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len, y);
    bCtx.stroke();
  }

  // Subtle hammered micro-dents
  for (let i = 0; i < 80; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 5 + rand() * 12;
    const grad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    grad.addColorStop(0, 'rgba(60,60,60,0.22)');
    grad.addColorStop(1, 'rgba(144,144,144,0)');
    bCtx.fillStyle = grad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Riveted horizontal armor lames
  [52, 128, 204].forEach((ly) => {
    ctx.fillStyle = 'rgba(20, 22, 26, 0.35)';
    ctx.fillRect(0, ly, size, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(0, ly + 3, size, 2);

    bCtx.fillStyle = '#2a2a2a';
    bCtx.fillRect(0, ly, size, 3);

    for (let rx = 14; rx < size; rx += 32) {
      ctx.fillStyle = 'rgba(245, 240, 228, 0.5)';
      ctx.beginPath();
      ctx.arc(rx, ly - 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#f2f2f2';
      bCtx.beginPath();
      bCtx.arc(rx, ly - 7, 3, 0, Math.PI * 2);
      bCtx.fill();
    }
  });

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createChainmailTextureSet(maxAnisotropy: number): PBRTextureSet {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  ctx.fillStyle = '#2c3036';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, size, size);

  const step = 12;
  for (let y = 0; y < size + step; y += step * 0.75) {
    const offset = Math.round(y / (step * 0.75)) % 2 === 0 ? 0 : step * 0.5;
    for (let x = -step; x < size + step; x += step) {
      ctx.strokeStyle = '#9aa3ad';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x + offset, y, step * 0.42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#d4dbe2';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(x + offset - 1, y - 1, step * 0.42, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      bCtx.strokeStyle = '#dcdcdc';
      bCtx.lineWidth = 2.6;
      bCtx.beginPath();
      bCtx.arc(x + offset, y, step * 0.42, 0, Math.PI * 2);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createRoofSlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(88);

  ctx.fillStyle = '#383430';
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const h = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 14;
    for (let x = -offset; x < size + 28; x += 28) {
      const tone = 56 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${tone + 14}, ${tone + 2}, ${tone - 6})`;
      ctx.beginPath();
      ctx.roundRect(x + 1, r * h, 26, h + 3, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18, 15, 12, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(212);

  ctx.fillStyle = '#4e3521';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let p = 0; p < planks; p++) {
    const v = Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${78 + v}, ${53 + v}, ${33 + Math.round(v * 0.6)})`;
    ctx.fillRect(p * pw + 1, 0, pw - 2, size);

    for (let g = 0; g < 18; g++) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(30,18,10,0.28)' : 'rgba(130,96,62,0.18)';
      ctx.lineWidth = 1;
      const gx = p * pw + rand() * pw;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + (rand() - 0.5) * 4, size);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(18, 12, 8, 0.65)';
    ctx.fillRect(p * pw, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBannerTexture(
  primaryHex: string,
  secondaryHex: string,
  pattern = 'chevron',
  emblem = 'diamond'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 128, 256);

  // Field pattern
  ctx.fillStyle = secondaryHex;
  if (pattern === 'splitV') {
    ctx.fillRect(64, 0, 64, 256);
  } else if (pattern === 'splitH') {
    ctx.fillRect(0, 128, 128, 128);
  } else if (pattern === 'quarter') {
    ctx.fillRect(64, 0, 64, 128);
    ctx.fillRect(0, 128, 64, 128);
  } else if (pattern === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(0, 152);
    ctx.lineTo(64, 98);
    ctx.lineTo(128, 152);
    ctx.lineTo(128, 182);
    ctx.lineTo(64, 128);
    ctx.lineTo(0, 182);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'saltire') {
    ctx.strokeStyle = secondaryHex;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(128, 0);
    ctx.lineTo(0, 256);
    ctx.stroke();
  } else if (pattern === 'crossField') {
    ctx.fillRect(50, 0, 28, 256);
    ctx.fillRect(0, 108, 128, 28);
  } else if (pattern === 'stripes') {
    for (let y = 0; y < 256; y += 52) {
      ctx.fillRect(0, y, 128, 22);
    }
  }

  // Subtle woven linen grain
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, 128, 1);
  }

  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 116, 244);

  // Center emblem contrast medallion + silhouette
  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.arc(64, 108, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = secondaryHex;
  ctx.strokeStyle = secondaryHex;
  if (emblem === 'crown') {
    ctx.beginPath();
    ctx.moveTo(42, 120);
    ctx.lineTo(38, 98);
    ctx.lineTo(52, 108);
    ctx.lineTo(64, 88);
    ctx.lineTo(76, 108);
    ctx.lineTo(90, 98);
    ctx.lineTo(86, 120);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === 'crescent') {
    ctx.beginPath();
    ctx.arc(66, 108, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.arc(74, 105, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (emblem === 'swords') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(46, 90);
    ctx.lineTo(82, 126);
    ctx.moveTo(82, 90);
    ctx.lineTo(46, 126);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(64, 82);
    ctx.lineTo(88, 108);
    ctx.lineTo(64, 134);
    ctx.lineTo(40, 108);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = secondaryHex;
  ctx.fillRect(14, 198, 100, 10);
  ctx.fillRect(14, 218, 100, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDome(mapId: BattleMapId): THREE.Mesh {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mapId === 'steppe') {
    grad.addColorStop(0.0, '#1c3e6b');
    grad.addColorStop(0.32, '#4a7da8');
    grad.addColorStop(0.58, '#c8b896');
    grad.addColorStop(0.76, '#f0cc8f');
    grad.addColorStop(1.0, '#cca062');
  } else if (mapId === 'siege') {
    grad.addColorStop(0.0, '#162436');
    grad.addColorStop(0.34, '#3e5670');
    grad.addColorStop(0.62, '#9a8474');
    grad.addColorStop(0.78, '#d99e6c');
    grad.addColorStop(1.0, '#786250');
  } else {
    grad.addColorStop(0.0, '#1a3f72');
    grad.addColorStop(0.32, '#4a85b8');
    grad.addColorStop(0.58, '#9fc4da');
    grad.addColorStop(0.75, '#e8d4ae');
    grad.addColorStop(1.0, '#baa47c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sunX = 720;
  const sunY = 278;

  // Soft crepuscular scattering rays radiating behind the horizon sun
  ctx.save();
  ctx.translate(sunX, sunY);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + 0.12;
    ctx.save();
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(0, 0, 260, 0);
    rg.addColorStop(0, 'rgba(255, 240, 198, 0.16)');
    rg.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(260, -24);
    ctx.lineTo(260, 24);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Layered sunlit volumetric cumulus cloud banks with warm silver linings
  const rand = seededRand(mapId === 'steppe' ? 19 : mapId === 'siege' ? 83 : 53);
  for (let i = 0; i < 95; i++) {
    const cx = rand() * w;
    const cy = 65 + rand() * 210;
    const rx = 38 + rand() * 115;
    const ry = 10 + rand() * 28;
    const distSun = Math.abs(cx - sunX) / w;
    const warmth = Math.max(0, 1 - distSun * 2.4);

    // Shadow underside
    const sg = ctx.createRadialGradient(cx, cy + ry * 0.35, 4, cx, cy + ry * 0.35, rx);
    sg.addColorStop(0, mapId === 'siege' ? 'rgba(54, 58, 72, 0.28)' : 'rgba(92, 108, 130, 0.20)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit billow crest
    const cg = ctx.createRadialGradient(cx, cy - ry * 0.18, 2, cx, cy, rx);
    const rCol = Math.round(238 + warmth * 17);
    const gCol = Math.round(232 + warmth * 10);
    const bCol = Math.round(220 - warmth * 42);
    cg.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, ${0.22 + warmth * 0.16})`);
    cg.addColorStop(1, 'rgba(255, 240, 210, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.92, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Intense solar corona + HDR disc
  const sunHalo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 175);
  sunHalo.addColorStop(0.0, 'rgba(255, 252, 232, 1.0)');
  sunHalo.addColorStop(0.08, 'rgba(255, 242, 194, 0.88)');
  sunHalo.addColorStop(0.28, 'rgba(255, 206, 128, 0.42)');
  sunHalo.addColorStop(0.65, 'rgba(255, 180, 96, 0.12)');
  sunHalo.addColorStop(1.0, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sunHalo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 175, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const geo = new THREE.SphereGeometry(270, 36, 24);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  return new THREE.Mesh(geo, mat);
}
