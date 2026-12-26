import * as THREE from 'three';
import type { ThemeId } from '../game/types';

export interface ProceduralTextureSet {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  tableAlbedo: THREE.CanvasTexture;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = 2,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createThemeTextures(
  themeId: ThemeId,
  maxAnisotropy: number,
): ProceduralTextureSet {
  const size = 512;
  const [albedoCanvas, aCtx] = createCanvas(size);
  const [bumpCanvas, bCtx] = createCanvas(size);
  const [tableCanvas, tCtx] = createCanvas(size);
  const rand = seededRand(
    themeId === 'heritage-wood'
      ? 101
      : themeId === 'imperial-jade'
        ? 202
        : themeId === 'terracotta'
          ? 303
          : 404,
  );

  if (themeId === 'heritage-wood') {
    // Rich Vietnamese Rosewood (Gỗ Hương) organic wood grain
    aCtx.fillStyle = '#6c3b21';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.045) * 18 + Math.sin(y * 0.13) * 6;
      const shade = Math.floor(14 * Math.sin((y + wave) * 0.08));
      aCtx.fillStyle = `rgb(${108 + shade}, ${58 + Math.floor(shade * 0.55)}, ${32 + Math.floor(shade * 0.35)})`;
      aCtx.fillRect(0, y, size, 2);

      const bVal = 128 + Math.floor(shade * 1.8);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 2);
    }
    // Fine dark wood pores
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 16 + rand() * 55;
      aCtx.fillStyle = `rgba(38, 17, 8, ${0.12 + rand() * 0.18})`;
      aCtx.fillRect(x, y, w, 1.5);
      bCtx.fillStyle = `rgba(60, 60, 60, 0.25)`;
      bCtx.fillRect(x, y, w, 1.5);
    }

    // Warm dark tea-table woven mat / walnut surface
    tCtx.fillStyle = '#241812';
    tCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 4) {
      tCtx.fillStyle = y % 8 === 0 ? 'rgba(255,215,165,0.03)' : 'rgba(0,0,0,0.08)';
      tCtx.fillRect(0, y, size, 2);
    }
  } else if (themeId === 'imperial-jade') {
    // Pale Carrara Marble with delicate gold-gray mineral veining
    aCtx.fillStyle = '#eeeae0';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    // Soft cloudy patches
    for (let i = 0; i < 40; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 45 + rand() * 95;
      const grad = aCtx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, 'rgba(205, 198, 184, 0.24)');
      grad.addColorStop(1, 'rgba(238, 234, 224, 0)');
      aCtx.fillStyle = grad;
      aCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Marble veins
    for (let v = 0; v < 14; v++) {
      aCtx.beginPath();
      bCtx.beginPath();
      let x = rand() * size;
      let y = 0;
      aCtx.moveTo(x, y);
      bCtx.moveTo(x, y);
      while (y < size) {
        x += (rand() - 0.48) * 28;
        y += 14 + rand() * 14;
        aCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      aCtx.strokeStyle = v % 4 === 0 ? 'rgba(196, 161, 86, 0.28)' : 'rgba(145, 140, 130, 0.22)';
      aCtx.lineWidth = 1 + rand() * 2.2;
      aCtx.stroke();
      bCtx.strokeStyle = 'rgba(100,100,100,0.35)';
      bCtx.lineWidth = 1.5;
      bCtx.stroke();
    }

    // Celadon royal silk table backdrop
    tCtx.fillStyle = '#1c302c';
    tCtx.fillRect(0, 0, size, size);
    tCtx.strokeStyle = 'rgba(201, 161, 69, 0.07)';
    tCtx.lineWidth = 1;
    for (let i = 0; i < size; i += 32) {
      tCtx.beginPath();
      tCtx.moveTo(i, 0);
      tCtx.lineTo(i, size);
      tCtx.moveTo(0, i);
      tCtx.lineTo(size, i);
      tCtx.stroke();
    }
  } else if (themeId === 'terracotta') {
    // Vietnamese Village Courtyard Red Brick (Sân Gạch Bát Tràng)
    aCtx.fillStyle = '#a44b35';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#8e8e8e';
    bCtx.fillRect(0, 0, size, size);

    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        const delta = Math.floor((rand() - 0.5) * 18);
        aCtx.fillStyle = `rgb(${164 + delta}, ${75 + Math.floor(delta * 0.5)}, ${53 + Math.floor(delta * 0.4)})`;
        aCtx.fillRect(gx + 3, gy + 3, tile - 6, tile - 6);

        // Mortar grooves
        aCtx.strokeStyle = 'rgba(72, 34, 24, 0.65)';
        aCtx.lineWidth = 5;
        aCtx.strokeRect(gx + 1.5, gy + 1.5, tile - 3, tile - 3);

        bCtx.strokeStyle = '#383838';
        bCtx.lineWidth = 6;
        bCtx.strokeRect(gx + 1.5, gy + 1.5, tile - 3, tile - 3);
      }
    }
    // Clay speckle grain
    for (let i = 0; i < 1400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 2;
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(255, 224, 195, 0.09)' : 'rgba(55, 20, 12, 0.14)';
      aCtx.fillRect(x, y, r, r);
      const bv = rand() > 0.5 ? 165 : 95;
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      bCtx.fillRect(x, y, r, r);
    }

    tCtx.fillStyle = '#3b241b';
    tCtx.fillRect(0, 0, size, size);
    tCtx.strokeStyle = 'rgba(245, 228, 204, 0.05)';
    tCtx.lineWidth = 3;
    for (let i = 0; i < size; i += 64) {
      tCtx.strokeRect(i, 0, 64, size);
      tCtx.strokeRect(0, i, size, 64);
    }
  } else {
    // Cyberpunk dark carbon-slate board with crisp circuit micro-grid
    aCtx.fillStyle = '#131b2e';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    aCtx.strokeStyle = 'rgba(34, 211, 238, 0.11)';
    aCtx.lineWidth = 1;
    bCtx.strokeStyle = '#5a5a5a';
    bCtx.lineWidth = 1.5;
    for (let i = 0; i < size; i += 32) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i, size);
      aCtx.moveTo(0, i);
      aCtx.lineTo(size, i);
      aCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i, size);
      bCtx.moveTo(0, i);
      bCtx.lineTo(size, i);
      bCtx.stroke();
    }
    // Subtle diagonal carbon weave
    aCtx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    for (let i = -size; i < size * 2; i += 16) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i + size, size);
      aCtx.stroke();
    }

    tCtx.fillStyle = '#0b101d';
    tCtx.fillRect(0, 0, size, size);
    tCtx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
    tCtx.lineWidth = 1;
    for (let i = 0; i < size; i += 48) {
      tCtx.beginPath();
      tCtx.moveTo(i, 0);
      tCtx.lineTo(i, size);
      tCtx.moveTo(0, i);
      tCtx.lineTo(size, i);
      tCtx.stroke();
    }
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy, 1.5),
    bump: finalizeTexture(bumpCanvas, false, maxAnisotropy, 1.5),
    tableAlbedo: finalizeTexture(tableCanvas, true, maxAnisotropy, 6),
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
