import { FORGE_PALETTE } from './ForgePalette';

export interface ProceduralTextureSet {
  stoneWallCanvas: HTMLCanvasElement;
  timberGrainCanvas: HTMLCanvasElement;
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

  const rowHeight = 48;
  const rows = Math.ceil(height / rowHeight);

  // Deterministic pseudo-random helper so stone masonry remains consistent across runs
  let seed = 4187;
  const nextRand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < rows; row++) {
    const y = row * rowHeight;
    let x = row % 2 === 0 ? 0 : -46;
    while (x < width) {
      const blockW = 84 + Math.floor(nextRand() * 48);
      const tone = nextRand();
      const baseColor =
        tone < 0.35
          ? FORGE_PALETTE.stoneDark
          : tone < 0.78
            ? FORGE_PALETTE.stoneMid
            : '#2C2623';

      const gap = 3;
      const bx = x + gap;
      const by = y + gap;
      const bw = blockW - gap * 2;
      const bh = rowHeight - gap * 2;

      ctx.fillStyle = baseColor;
      ctx.fillRect(bx, by, bw, bh);

      // Subtle beveled top edge and shadowed bottom edge
      ctx.fillStyle = 'rgba(255, 224, 185, 0.04)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(bx, by + bh - 4, bw, 4);

      // Fine mineral pitting
      const specks = 4 + Math.floor(nextRand() * 5);
      for (let s = 0; s < specks; s++) {
        const sx = bx + 6 + nextRand() * Math.max(8, bw - 12);
        const sy = by + 6 + nextRand() * Math.max(8, bh - 12);
        ctx.fillStyle = nextRand() > 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,210,165,0.03)';
        ctx.fillRect(sx, sy, 3, 2);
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

  ctx.fillStyle = FORGE_PALETTE.timberDark;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(95, 62, 39, 0.32)';
  ctx.lineWidth = 1.5;
  for (let y = 6; y < height; y += 7) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= width; x += 32) {
      const wave = Math.sin((x + y * 3) * 0.05) * 1.8;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  return canvas;
}

export function createProceduralTextureSet(width: number, height: number): ProceduralTextureSet {
  return {
    stoneWallCanvas: buildStoneWallTexture(width, height),
    timberGrainCanvas: buildTimberGrainTexture(),
  };
}
