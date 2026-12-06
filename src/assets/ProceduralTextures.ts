import { FORGE_PALETTE } from './ForgePalette';

export interface ProceduralTextureSet {
  stoneWallCanvas: HTMLCanvasElement;
  timberGrainCanvas: HTMLCanvasElement;
  ironPlateCanvas: HTMLCanvasElement;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function buildStoneWallTexture(width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = FORGE_PALETTE.mortarDark;
  ctx.fillRect(0, 0, width, height);

  const rowHeight = 46;
  const rows = Math.ceil(height / rowHeight);

  let seed = 4187;
  const nextRand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < rows; row++) {
    const y = row * rowHeight;
    let x = row % 2 === 0 ? 0 : -44;
    while (x < width) {
      const blockW = 78 + Math.floor(nextRand() * 54);
      const tone = nextRand();
      const baseColor =
        tone < 0.3
          ? FORGE_PALETTE.stoneDark
          : tone < 0.68
            ? FORGE_PALETTE.stoneMid
            : tone < 0.88
              ? '#2E2A27'
              : FORGE_PALETTE.ashGreyStone;

      const gap = 3;
      const bx = x + gap;
      const by = y + gap;
      const bw = blockW - gap * 2;
      const bh = rowHeight - gap * 2;

      ctx.fillStyle = baseColor;
      ctx.fillRect(bx, by, bw, bh);

      // Chiseled ashlar highlight and deep mortar shadow
      ctx.fillStyle = 'rgba(255, 224, 185, 0.05)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fillRect(bx, by + bh - 4, bw, 4);
      ctx.fillRect(bx + bw - 3, by, 3, bh);

      // Mineral grain & soot pitting
      const specks = 6 + Math.floor(nextRand() * 6);
      for (let s = 0; s < specks; s++) {
        const sx = bx + 5 + nextRand() * Math.max(8, bw - 10);
        const sy = by + 5 + nextRand() * Math.max(8, bh - 10);
        ctx.fillStyle = nextRand() > 0.45 ? 'rgba(0,0,0,0.25)' : 'rgba(215, 200, 185, 0.04)';
        ctx.fillRect(sx, sy, 3 + Math.floor(nextRand() * 3), 2);
      }

      x += blockW;
    }
  }

  return canvas;
}

export function buildTimberGrainTexture(width = 256, height = 64): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = FORGE_PALETTE.darkTimber;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(95, 62, 39, 0.36)';
  ctx.lineWidth = 1.5;
  for (let y = 5; y < height; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= width; x += 28) {
      const wave = Math.sin((x + y * 3) * 0.055) * 1.9;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  return canvas;
}

export function buildIronPlateTexture(width = 128, height = 128): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = FORGE_PALETTE.weatheredIron;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < height; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 0, width, 4);
  ctx.fillRect(0, height - 4, width, 4);

  return canvas;
}

export function createProceduralTextureSet(width: number, height: number): ProceduralTextureSet {
  return {
    stoneWallCanvas: buildStoneWallTexture(width, height),
    timberGrainCanvas: buildTimberGrainTexture(),
    ironPlateCanvas: buildIronPlateTexture(),
  };
}
