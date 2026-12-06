# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine Layer (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `fullscreenchange` listeners, handles `localStorage` save/settings synchronization, and exposes imperative navigation methods plus `subscribe()` for React UI synchronization.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`) to protect simulation stability across tab switches.
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, tracking return states when overlays are opened from either the Main Menu or Pause Menu.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry and oak grain canvases during initialization so frame rendering avoids redundant noise generation.
   - `ForgeEnvironmentRenderer` and `LightingRenderer` layer stone walls, timber beams, ironwork, hearth radial bloom, and vignette framing.
   - Generated 16:9 level artwork assets in `src/assets/images/` are imported statically for the Level Selection screen with resilient fallback containers.

3. **Simulation & Objects (`src/objects/`, `src/physics/`)**:
   - `GameObject` defines the standard `update(dt, elapsedTime)` / `render(ctx)` contract.
   - `BackgroundGears` animates background bronze/copper clockwork gears (honoring `reducedMotion`).
   - `EmberPool` and `SmokePool` pre-allocate particle pools to avoid per-frame garbage collection churn and respect `low` / `medium` / `high` particle density settings.

4. **Input, Audio & Persistence (`src/input/`, `src/audio/`, `src/utils/`)**:
   - `InputManager` tracks keyboard keys (`isKeyDown`, `wasKeyJustPressed`) and logical pointer state with `window.blur` reset and full listener cleanup in `destroy()`.
   - `AudioManager` synthesizes Web Audio API hearth draft ambience, ember flare cues, and throttled UI hover/click audio with lazy context unlocking and `localStorage`-persisted volume/mute settings.
   - `storage.ts` validates versioned `SaveData` (`SAVE_SCHEMA_VERSION`) and `GameSettings` (`SETTINGS_SCHEMA_VERSION`), handling corrupted or mismatched JSON gracefully without enabling `Continue`.

5. **Level Configuration (`src/levels/`)**:
   - `levelRegistry.ts` defines station bounds for `FORGE_PREVIEW_CONFIG` and level metadata + preview artwork for `level-01-foothill-forge` and `level-02-high-ridge-hearth`.
