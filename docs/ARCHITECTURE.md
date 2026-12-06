# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine & Player Control (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `beforeunload` + `fullscreenchange` listeners, manages menu/pause/level-intro/station/debug state, coordinates save/settings persistence, and exposes imperative navigation methods plus `subscribe()` for React UI synchronization.
   - `PlayerController` runs delta-time horizontal acceleration/deceleration, gravity, jump impulse, and keyboard action polling (`A`/`D` or arrows, `W`/Up, `E`, `Q`, `Space`), delegating spatial resolution to `CollisionManager`, proximity/interaction logic to `InteractionManager`, and pose blending to `PlayerAnimationController`.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`).
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, gating player gameplay controls strictly to active unpaused `FORGE_PREVIEW`.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer` and `LightingRenderer` composite the forge in depth order (distant backdrop, masonry/beams/gears, 1:1 interactive equipment, `PlayerEntity`, dynamic lighting & particles, foreground framing & vignette, smooth station highlight transitions & contextual nameplates, plus optional `CollisionDebugRenderer` wireframe overlay on `F3`).

3. **Collision & Physics (`src/physics/`, `src/objects/`)**:
   - Separated cleanly from rendering in `BoundingBox`, `Collider`, `TriggerZone` (`TriggerTracker`), `CollisionResolver`, and `CollisionManager` (`CollisionSystem` provides a backwards-compatible forge facade).
   - Enforces room boundaries (`x: 68..1210`, `floorY: 595`, `minY: 56`), full solid obstacles (`furnace-masonry-pier`, `gear-drive-pedestal`), one-way elevated platforms (`charcoal-bunker-top` at `y = 506`, `workbench-slab-top` at `y = 432`), post-step zero-penetration checks, and `ensureSafePosition()` anti-trapping resolution.

4. **Interaction, Input, Audio & Persistence (`src/interaction/`, `src/levels/`, `src/input/`, `src/audio/`, `src/utils/`)**:
   - `InteractionManager` (`InteractionSystem` adapter) manages all 8 `FORGE_WORKSTATIONS`, priority + distance proximity detection, `Q` multi-target switching, remote inspection (mouse / `Prev` / `Next`) vs range-gated physical activation (`Space`), and `F3` debug telemetry.
   - `InputManager` ignores key-hold repeats (`event.repeat`) on single-press actions (`E`, `Q`, `Space`, `Escape`, `F3`), suppresses browser `F3` search popups, and clears state on `window.blur`.
   - `AudioManager` synthesizes Web Audio API hearth draft ambience, periodic mechanical gear ticks, station chimes, player foley, and Phase 5 UI/mechanism cues (`playEquipmentSelect`, `playLockedMechanism`, `playPanelOpen`, `playPanelClose`).
   - `storage.ts` validates versioned `SaveData` (including backwards-compatible optional `playerState`) and `GameSettings` in `localStorage`.

---

## 2. Collision Categories (`src/physics/Collider.ts`)

| Category | Purpose | Physical Blocking |
| :--- | :--- | :--- |
| `player` | Apprentice body AABB (`34 × 136`, centered bottom) | Resolved against `solid_environment` and room bounds |
| `solid_environment` | Masonry walls, piers, pedestals, and one-way elevated platforms | Blocks movement (`solid: true`, optional `oneWayTop`) |
| `interactive_equipment` | Forge workstations registered for proximity and visual inspection | Non-blocking (`solid: false`) unless paired with a solid collider |
| `decorative` | Background casement, wall tool rack, framing props | Non-blocking (`solid: false`) |
| `trigger_zone` | Spatial regions (`hearth-warmth-zone`, `bench-calibration-zone`, `gear-drive-bay`) tracked by `TriggerTracker` | Non-blocking enter/exit zone events |
| `puzzle_mechanism` | Reserved category for solid/interactive puzzle assemblies added in Phases 6–20 | Configurable (`solid: true \| false`) |

---

## 3. Interaction States & Remote vs. Physical Gating (`src/interaction/InteractionTypes.ts`)

`InteractionState` models 8 deterministic states:
- `idle` — Default resting apparatus outside proximity/selection.
- `nearby` — Player is within the station's `InteractionZone` and `maxDistance`.
- `selected` — Actively displayed in the Equipment Information Panel (either via `E` proximity inspection or remote mouse/`Prev`/`Next` selection).
- `interacting` — Brief transient state (`0.45s`) triggered on `E` inspection or physical test attempts.
- `active` — Reserved for actively operating mechanisms in upcoming phases.
- `locked` — Mechanism requires prerequisites (`Coupled Gear Mechanism`, `Hypsometer Instrument`).
- `unavailable` — Mechanism is unimplemented in the current phase.
- `completed` — Reserved for solved/calibrated puzzle nodes in upcoming phases.

**Distance Gating**: Clicking a fixture or pressing `Prev`/`Next` inspects its panel remotely (`Remote Inspection`), whereas pressing `Space` validates `InteractionManager.isStationInRange(targetId)` and blocks physical activation when out of range (`outcome: 'out_of_range'`).

---

## 4. Registering Future Puzzle Mechanisms (Phases 6–20)

Future modules (`puzzle_ring`, `control_lever`, `mechanical_valve`, `calibration_node`, `charcoal_draft`) register with `InteractionManager` without modifying collision or HUD boilerplate:

1. **Via `registerFutureMechanismStub(blueprint: FutureMechanismBlueprint)`** for quick stubbed placement with `archetype`, `bounds`, `locked`, `priority`, and `plannedPhaseNote`.
2. **Via `registerInteractable(item: Interactable)`** when wiring live Phase 6–20 callbacks (`onSelect`, `onInspect`, `onActivate`) and toggling `availability` from `'locked'` / `'unavailable'` to `'operational'`.
3. Optionally register an accompanying `Collider` (`category: 'puzzle_mechanism'`) or `TriggerZone` in `CollisionManager` if the mechanism also occupies physical space or emits spatial triggers.

