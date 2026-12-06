export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export function createBoundingBoxFromCenterBottom(
  centerX: number,
  bottomY: number,
  width: number,
  height: number,
  out: BoundingBox = { x: 0, y: 0, width: 0, height: 0 },
): BoundingBox {
  out.x = centerX - width * 0.5;
  out.y = bottomY - height;
  out.width = width;
  out.height = height;
  return out;
}

export function aabbIntersects(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function aabbIntersectsInclusive(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
}

export function pointInBoundingBox(px: number, py: number, box: BoundingBox): boolean {
  return px >= box.x && px <= box.x + box.width && py >= box.y && py <= box.y + box.height;
}

export function boundingBoxCenter(box: BoundingBox, out: Point2D = { x: 0, y: 0 }): Point2D {
  out.x = box.x + box.width * 0.5;
  out.y = box.y + box.height * 0.5;
  return out;
}

export function distanceBetweenBoxes(a: BoundingBox, b: BoundingBox): number {
  const dx = Math.max(0, Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width)));
  const dy = Math.max(0, Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height)));
  return Math.hypot(dx, dy);
}

export function distanceFromPointToBox(px: number, py: number, box: BoundingBox): number {
  const dx = Math.max(0, Math.max(box.x - px, px - (box.x + box.width)));
  const dy = Math.max(0, Math.max(box.y - py, py - (box.y + box.height)));
  return Math.hypot(dx, dy);
}
