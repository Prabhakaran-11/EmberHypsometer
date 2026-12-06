# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal drafts, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 3 of 20 — Game Environment and Background (Completed & Validated)
- **Version**: `0.3.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth ambience, and station interaction SFX
├── engine/       # GameEngine, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── input/        # Keyboard and DPR-scaled logical pointer input handling
├── levels/       # Level configuration types, 8 inspectable forge workstation bounds, and level metadata
├── objects/      # Forge entities (Furnace, BellowsRig, CharcoalStorage, PipeAssembly, Workbench, GearPlaceholder, EnvironmentalParticles, EmberPool, SmokePool, BackgroundGears)
├── physics/      # Thermal buoyancy & atmospheric particle physics and 2D math helpers
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer
├── scenes/       # MenuPreviewScene (parallax + gears + smoke) and ForgePreviewScene (layered workshop + inspection)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence
```

See `docs/ARCHITECTURE.md` for detailed module responsibilities and lifecycle notes.

## Phase 3 Features

- **Detailed Layered Blacksmith Bellows Room**: Side-view workshop featuring distant twilight mountain vista, ancient stone masonry walls, heavy oak beams, riveted iron catwalk mezzanine, hanging chains, wall-mounted smithing tools, glowing cinder hearth, leather bellows with iron tuyere duct, charcoal storage bunker, copper steam manifold, barometric tubes, brass pressure gauge, blacksmith workbench with hypsometer rig, and meshing bronze/copper/iron gear train with reciprocating drive shaft.
- **Depth Parallax & Reduced Motion**: Damped pointer parallax on distant sky/mountain, structural wall, and foreground framing layers (while keeping interactive equipment at 1:1 logical coordinates for exact pointer hit-testing), honoring the `reducedMotion` setting.
- **Dynamic Fire, Lighting & 5-Type Pooled Particles**: Multi-tongue animated flames, glowing coals, rising heat shimmer, volumetric light shaft, radial furnace bloom, localized workbench/gauge/gear pools, and object-pooled embers, smoke, sparks, airborne dust, and ash particles scaled by `particleDensity`.
- **8 Inspectable Forge Workstations & Minimal Inspection HUD**: Hover and click-to-inspect feedback (plus accessible `Prev` / `Next` / `Clear` floor panel controls and `Esc` clear/pause) for **Cinder Hearth**, **Bellows Assembly**, **Charcoal Storage**, **Barometric Tubes**, **Pressure Gauge**, **Hypsometer Instrument**, **Blacksmith Workbench**, and **Coupled Gear Mechanism**, clearly distinguishing mechanics reserved for later phases.
- **Procedural Environmental Audio**: Synthesized furnace hearth crackle, periodic subtle mechanical gear ticks, bellows puff, charcoal thud, ember stir, and metallic apparatus inspection chimes synchronized with volume, mute, and pause state.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
