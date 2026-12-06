# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal drafts, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 1 of 20 — Game Foundation and Architecture (Completed & Validated)
- **Version**: `0.1.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, procedural masonry/timber textures, asset registry
├── audio/        # Web Audio API synthesizer for UI clicks and hearth ambience
├── engine/       # GameEngine, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── input/        # Keyboard and DPR-scaled logical pointer input handling
├── levels/       # Level configuration types and stubs for Forge Preview + 2 planned levels
├── objects/      # Forge entities (Furnace, EmberPool, Workbench, PipeAssembly, BellowsRig, GearPlaceholder)
├── physics/      # Thermal buoyancy particle physics and 2D math helpers
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene
├── ui/           # GameViewport, MainMenu, ForgeOverlay, HowToPlayModal, SettingsModal
└── utils/        # Constants, math, color interpolation, and localStorage persistence
```

See `docs/ARCHITECTURE.md` for detailed module responsibilities and lifecycle notes.

## Phase 1 Features

- **Core 1280 × 720 Canvas Engine**: Clamped delta-time `requestAnimationFrame` loop, responsive 16:9 viewport scaling with DPR support, resize handling, and full listener/animation cleanup.
- **Blacksmith Forge Preview Environment**: Weathered stone masonry walls, timber beams and iron strapping, glowing cinder-hearth furnace, floating thermal ember particles, warm radial orange lighting, and placeholder workbench, bellows, barometric conduits, and uncoupled bronze gears.
- **Main Menu & Navigation**: Polished `EMBER HYPSOMETER` menu with **New Game**, **Continue** (disabled until save data exists), **How to Play**, **Settings** (persisted audio and particle density controls), **Pause** overlay, and version readout.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
