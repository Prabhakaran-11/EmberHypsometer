# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal drafts, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 4 of 20 — Player Character and Movement (Completed & Validated)
- **Version**: `0.4.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth ambience, station SFX, and player foley
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── input/        # Keyboard and DPR-scaled logical pointer input handling
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem proximity zones
├── objects/      # PlayerEntity, PlayerAnimationController, forge equipment entities, and pooled particle systems
├── physics/      # CollisionSystem (bounds, solids, elevated platforms), PhysicsWorld, and particle physics
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, proximity inspection)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence
```

See `docs/ARCHITECTURE.md` for detailed module responsibilities and lifecycle notes.

## Phase 4 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (climb onto the Charcoal Storage bunker and Blacksmith Workbench to reach elevated gauges and bellows)
- **Inspect Nearby Equipment**: `E` (or click any station / use `Prev` and `Next` HUD buttons)
- **Test Mechanism Activation**: `Space` (triggers interaction feedback and displays availability notice for upcoming puzzle phases)
- **Pause / Resume**: `Escape` (gameplay controls automatically lock while menus, level intro, or pause dialogs are active)

## Phase 4 Features

- **Medieval Blacksmith Apprentice Character**: Articulated 2D side-view apprentice with dark leather blacksmith apron, wool work tunic, rolled sleeves, protective gauntlets, utility belt with brass buckle and tongs loop, brown leather boots, ground contact shadow, and dynamic hearth rim lighting.
- **Responsive Movement & Collision**: Delta-time-based horizontal acceleration/deceleration, gravity, jumping, room wall/floor boundaries, solid furnace pier and gear pedestal colliders, one-way elevated platforms (`charcoal-bunker-top`, `workbench-slab-top`), and safe spawn/restore clamping.
- **Smooth Character Animation States**: Exponentially damped blending across `idle`, `walk`, `jump`, `fall`, `land`, `inspect`, and `interact` states, respecting `reducedMotion`.
- **Proximity & Accessibility Inspection**: Automatic proximity highlighting and `[E] Inspect` / `[Space] Test` prompts across all 8 forge workstations while preserving mouse inspection and `Prev` / `Next` cycling, plus backwards-compatible save persistence (`playerState`).
- **Procedural Player Audio**: Synthesized footsteps synced to walk strides, jump push, landing impact, and mechanism availability feedback synced with volume and mute settings.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
