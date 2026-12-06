import { Interactable } from '../interaction/InteractionTypes';
import { ForgeCollisionSnapshot } from '../physics/CollisionManager';
import { RoomBoundaries } from '../physics/CollisionResolver';
import { Collider } from '../physics/Collider';
import { TriggerZone } from '../physics/TriggerZone';

export interface DebugRenderPayload {
  bounds: RoomBoundaries;
  colliders: readonly Collider[];
  triggerZones: readonly TriggerZone[];
  interactables: readonly Interactable[];
  collisionSnapshot: ForgeCollisionSnapshot;
  playerX: number;
  playerY: number;
  playerVx: number;
  playerVy: number;
  selectedId: string | null;
  nearbyId: string | null;
  nearestDistance: number | null;
  fps: number;
}

export class CollisionDebugRenderer {
  public render(ctx: CanvasRenderingContext2D, payload: DebugRenderPayload): void {
    const {
      bounds,
      colliders,
      triggerZones,
      interactables,
      collisionSnapshot,
      playerX,
      playerY,
      playerVx,
      playerVy,
      selectedId,
      nearbyId,
      nearestDistance,
      fps,
    } = payload;

    ctx.save();

    // 1. Playable room walls / ceiling / floor boundaries
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      bounds.minX,
      bounds.minY,
      bounds.maxX - bounds.minX,
      bounds.floorY - bounds.minY,
    );
    ctx.setLineDash([]);

    // 2. Categorized colliders (solid environment vs one-way platforms)
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled) continue;

      if (col.category === 'solid_environment') {
        if (col.oneWayTop) {
          ctx.setLineDash([5, 3]);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
          ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        }
        ctx.lineWidth = 1.5;
        ctx.fillRect(col.bounds.x, col.bounds.y, col.bounds.width, col.bounds.height);
        ctx.strokeRect(col.bounds.x, col.bounds.y, col.bounds.width, col.bounds.height);
      }
    }
    ctx.setLineDash([]);

    // 3. Trigger zones
    for (let i = 0; i < triggerZones.length; i++) {
      const zone = triggerZones[i];
      const active = collisionSnapshot.activeTriggerIds.includes(zone.id);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = active ? 'rgba(192, 132, 252, 0.95)' : 'rgba(168, 85, 247, 0.52)';
      ctx.fillStyle = active ? 'rgba(168, 85, 247, 0.14)' : 'rgba(168, 85, 247, 0.04)';
      ctx.lineWidth = 1.25;
      ctx.fillRect(zone.bounds.x, zone.bounds.y, zone.bounds.width, zone.bounds.height);
      ctx.strokeRect(zone.bounds.x, zone.bounds.y, zone.bounds.width, zone.bounds.height);
    }
    ctx.setLineDash([]);

    // 4. Equipment interaction zones + anchor vectors
    const reachX = playerX;
    const reachY = playerY - 136 + 136 * 0.42;

    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      const isActive = item.id === nearbyId || item.id === selectedId;
      ctx.strokeStyle = isActive ? 'rgba(245, 158, 11, 0.95)' : 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = isActive ? 1.5 : 1;
      ctx.strokeRect(
        item.zone.bounds.x,
        item.zone.bounds.y,
        item.zone.bounds.width,
        item.zone.bounds.height,
      );

      ctx.fillStyle = isActive ? '#FCD34D' : 'rgba(252, 211, 77, 0.45)';
      ctx.beginPath();
      ctx.arc(item.zone.anchor.x, item.zone.anchor.y, isActive ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (item.id === nearbyId) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.beginPath();
        ctx.moveTo(reachX, reachY);
        ctx.lineTo(item.zone.anchor.x, item.zone.anchor.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 5. Player AABB collision box & feet crosshair
    const pb = collisionSnapshot.playerBounds;
    ctx.strokeStyle = collisionSnapshot.grounded ? '#34D399' : '#38BDF8';
    ctx.fillStyle = collisionSnapshot.grounded
      ? 'rgba(52, 211, 153, 0.12)'
      : 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 2;
    ctx.fillRect(pb.x, pb.y, pb.width, pb.height);
    ctx.strokeRect(pb.x, pb.y, pb.width, pb.height);

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(playerX - 5, playerY - 1, 10, 2);
    ctx.fillRect(playerX - 1, playerY - 5, 2, 10);

    // 6. Compact debug telemetry readout (F3)
    const panelX = 16;
    const panelY = 66;
    const panelW = 336;
    const panelH = 114;

    ctx.fillStyle = 'rgba(9, 8, 7, 0.88)';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const distLabel = nearestDistance !== null ? `${nearestDistance}px` : '--';
    const triggerLabel =
      collisionSnapshot.activeTriggerIds.length > 0
        ? collisionSnapshot.activeTriggerIds.join(', ')
        : 'none';

    const lines = [
      `DEBUG [F3] · FPS: ${Math.round(fps)}`,
      `Pos: (${playerX.toFixed(1)}, ${playerY.toFixed(1)}) · Vel: (${Math.round(playerVx)}, ${Math.round(playerVy)})`,
      `Collision: ${collisionSnapshot.collisionLabel}`,
      `Triggers: ${triggerLabel}`,
      `Selected: ${selectedId ?? 'none'} · Nearby: ${nearbyId ?? 'none'} (${distLabel})`,
    ];

    for (let i = 0; i < lines.length; i++) {
      ctx.fillStyle = i === 0 ? '#FCD34D' : '#E7E5E4';
      ctx.fillText(lines[i], panelX + 10, panelY + 9 + i * 20);
    }

    ctx.restore();
  }
}
