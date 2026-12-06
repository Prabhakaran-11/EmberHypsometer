# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine Layer (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems and exposes imperative navigation/settings methods plus a subscription hook (`subscribe`) for React UI synchronization.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`) to protect physics stability across tab switches.
   - `GameStateManager` governs `MAIN_MENU`, `FORGE_PREVIEW`, `HOW_TO_PLAY`, `SETTINGS`, and `PAUSED`, tracking return states when overlays are opened from either the Main Menu or Pause menu.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry and oak grain canvases during initialization so frame rendering avoids redundant noise generation.
   - `ForgeEnvironmentRenderer` and `LightingRenderer` layer stone walls, timber beams, ironwork, hearth radial bloom, and vignette framing.

3. **Simulation & Objects (`src/objects/`, `src/physics/`)**:
   - `GameObject` defines the standard `update(dt, elapsedTime)` / `render(ctx)` contract.
   - `EmberPool` pre-allocates ember particles to prevent per-frame garbage collection churn, updated by `ParticlePhysics` for thermal buoyancy and sinusoidal draft sway.

4. **Input, Audio & Persistence (`src/input/`, `src/audio/`, `src/utils/`)**:
   - `InputManager` tracks keyboard keys (`isKeyDown`, `wasKeyJustPressed`) and logical pointer state with `window.blur` reset and full listener cleanup in `destroy()`.
   - `AudioManager` synthesizes Web Audio API hearth draft ambience and subtle UI/ember audio cues with lazy context unlocking and `localStorage`-persisted volume/mute settings.
   - `storage.ts` manages settings persistence and `hasSaveData()` checks so the **Continue** menu button remains disabled until save data exists.

5. **Level Configuration (`src/levels/`)**:
   - `levelRegistry.ts` defines station bounds for `FORGE_PREVIEW_CONFIG` and metadata stubs for the two planned playable levels (`level-01-foothill-forge`, `level-02-high-ridge-hearth`) ready for Phase 2+ mechanics.
