# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal drafts, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 5 of 20 — Collision and Interaction System (Completed & Validated)
- **Version**: `0.5.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth ambience, station SFX, player foley & lock cues
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── input/        # Keyboard (with held-key protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── objects/      # PlayerEntity, PlayerAnimationController, forge equipment entities, and pooled particle systems
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, proximity inspection)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence
```

See `docs/ARCHITECTURE.md` for detailed module responsibilities, collision categories, interaction states, and extension patterns.

## Phase 5 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (climb onto the Charcoal Storage bunker and Blacksmith Workbench to reach elevated gauges and bellows)
- **Inspect Nearby Equipment**: `E` (or click any station / use `Prev` and `Next` HUD buttons for remote inspection)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Test Mechanism**: `Space` (range-gated physical test displaying locked/unavailable status for upcoming puzzle phases)
- **Close Panel / Pause**: `Escape` (closes active equipment inspection panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 5 Features

- **Reusable AABB Collision & Trigger Architecture (`src/physics/`)**: Modular `BoundingBox`, `Collider`, `CollisionResolver`, `CollisionManager`, and `TriggerZone` (`TriggerTracker` enter/stay/exit) supporting 6 collision categories, zero-penetration resolution, elevated one-way platforms, and safe positioning clamping (`ensureSafePosition`).
- **Reusable Interaction System (`src/interaction/`)**: `InteractionManager` covering all 8 forge workstations plus factory registration (`registerFutureMechanismStub`) for future `puzzle_ring`, `control_lever`, `mechanical_valve`, `calibration_node`, and `charcoal_draft` mechanisms.
- **Proximity Priority, Multi-Target Switching & Range Gating**: Evaluates player reach against expanded workstation zones, prioritizes upper-wall instruments when standing on elevated platforms, supports `Q` cycling across overlapping zones, allows remote inspection via mouse/`Prev`/`Next`, and restricts physical `Space` tests to in-range equipment while surfacing `locked` (`Coupled Gear Mechanism`, `Hypsometer Instrument`) vs `unavailable` states.
- **Equipment Information Panel, Audio & Debug Overlay**: Upgraded HUD showing equipment name, purpose, interaction state (`Selected · In Range` / `Remote Inspection` / `Locked`), and availability notes; added procedural selection, lock, panel open, and panel close audio cues; added `F3` wireframe collision debug view.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
