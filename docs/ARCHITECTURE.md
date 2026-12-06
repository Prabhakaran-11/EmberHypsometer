# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine Layer (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `fullscreenchange` listeners, handles `localStorage` save/settings synchronization, manages station hover/selection state, and exposes imperative navigation methods plus `subscribe()` for React UI synchronization.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`) to protect simulation stability across tab switches.
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, tracking return states when overlays are opened from either the Main Menu or Pause Menu.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer` and `LightingRenderer` composite the forge in depth order:
     1. Distant twilight sky & mountain ridge (`0.4x` damped parallax, frozen under `reducedMotion`)
     2. Stone masonry walls, timber beams, iron catwalk, wall tools, hanging chains & `BackgroundGears` (`0.65x` damped parallax)
     3. Interactive equipment layer rendered at exact `1:1` logical `(0, 0)` coordinates so pointer hitboxes remain pixel-accurate across all viewport sizes
     4. Hearth radial bloom, localized apparatus glow pools, volumetric light shaft, and 5-type particle systems
     5. Foreground dark-iron corner framing (`-0.35x` reverse parallax) and corner vignette
     6. Station corner-bracket highlights and floating copper nameplates

3. **Simulation & Objects (`src/objects/`, `src/physics/`)**:
   - `GameObject` defines the standard `update(dt, elapsedTime, reducedMotion?)` / `render(ctx)` contract.
   - Environmental equipment (`Furnace`, `BellowsRig`, `CharcoalStorage`, `PipeAssembly`, `Workbench`, `GearPlaceholder`, `BackgroundGears`) runs decorative mechanical and fire animations that respect `reducedMotion`.
   - `EmberPool`, `SmokePool`, and `EnvironmentalParticlePool` (`spark`, `dust`, `ash`) pre-allocate fixed-capacity particle arrays updated by `ParticlePhysics` and `PhysicsWorld`, scaling emission rates and rendering stride by `low` / `medium` / `high` particle density settings.

4. **Input, Audio & Persistence (`src/input/`, `src/audio/`, `src/utils/`)**:
   - `InputManager` tracks keyboard keys (`isKeyDown`, `wasKeyJustPressed`) and logical pointer state with `window.blur` reset and full listener cleanup in `destroy()`.
   - `AudioManager` synthesizes Web Audio API hearth draft ambience, periodic mechanical gear ticks while unpaused in the forge, throttled UI hover/click SFX, and station-specific inspection cues (`playStationInteract`).
   - `storage.ts` validates versioned `SaveData` (`SAVE_SCHEMA_VERSION`) and `GameSettings` (`SETTINGS_SCHEMA_VERSION`), handling corrupted or mismatched JSON gracefully without enabling `Continue`.

5. **Level & Workstation Configuration (`src/levels/`)**:
   - `levelRegistry.ts` defines the 8 priority-resolved inspectable workstations (`FORGE_WORKSTATIONS`), `findStationAtPoint(x, y)` for overlapping apparatus (`hypsometer-instrument` > `blacksmith-workbench`, `pressure-gauge` > `barometric-tubes`), and metadata + artwork for `level-01-foothill-forge` and `level-02-high-ridge-hearth`.
