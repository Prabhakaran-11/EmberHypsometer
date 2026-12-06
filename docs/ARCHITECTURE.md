# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine & Player Control (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `beforeunload` + `fullscreenchange` listeners, manages menu/pause/level-intro/station state, coordinates save/settings persistence, and exposes imperative navigation methods plus `subscribe()` for React UI synchronization.
   - `PlayerController` runs delta-time horizontal acceleration/deceleration, gravity, jump impulse, and keyboard action polling (`A`/`D` or arrows, `W`/Up, `E`, `Space`), delegating spatial resolution to `CollisionSystem`, proximity checks to `InteractionSystem`, and pose blending to `PlayerAnimationController`.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`).
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, gating player gameplay controls strictly to active unpaused `FORGE_PREVIEW`.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer` and `LightingRenderer` composite the forge in depth order:
     1. Distant twilight sky & mountain ridge (`0.4x` damped parallax, frozen under `reducedMotion`)
     2. Stone masonry walls, timber beams, iron catwalk, wall tools, hanging chains & `BackgroundGears` (`0.65x` damped parallax)
     3. Interactive equipment layer (`1:1` logical coordinates for pixel-accurate hitboxes & collisions)
     4. Playable `PlayerEntity` character with surface-aware ground contact shadow and real-time hearth rim lighting
     5. Hearth radial bloom, localized apparatus glow pools, volumetric light shaft, and 5-type particle systems
     6. Foreground dark-iron corner framing (`-0.35x` reverse parallax) and corner vignette
     7. Station corner-bracket highlights and floating copper nameplates (`[E] Inspect` / `[Space] Test`)

3. **Simulation, Character & Physics (`src/objects/`, `src/physics/`)**:
   - `PlayerEntity` renders the articulated side-view blacksmith apprentice (`leather apron`, `tunic`, `rolled sleeves`, `gauntlets`, `utility belt`, `boots`) using the pose computed by `PlayerAnimationController` (`idle`, `walk`, `jump`, `fall`, `land`, `inspect`, `interact`).
   - `CollisionSystem` enforces room boundaries (`x: 68..1210`, `floorY: 595`, `minY: 56`), full solid obstacles (`furnace-masonry-pier`, `gear-drive-pedestal`), one-way elevated platforms (`charcoal-bunker-top` at `y = 506`, `workbench-slab-top` at `y = 432`), and `ensureSafePosition()` spawn/restore clamping.
   - `EmberPool`, `SmokePool`, and `EnvironmentalParticlePool` (`spark`, `dust`, `ash`) pre-allocate fixed-capacity particle arrays updated by `ParticlePhysics` and `PhysicsWorld`.

4. **Interaction, Input, Audio & Persistence (`src/levels/`, `src/input/`, `src/audio/`, `src/utils/`)**:
   - `InteractionSystem` evaluates player torso reach against expanded zones for all 8 `FORGE_WORKSTATIONS`, prioritizing upper-wall apparatus when the apprentice stands on the charcoal bunker or workbench.
   - `InputManager` tracks keyboard keys and logical pointer state with `window.blur` reset and full listener cleanup in `destroy()`.
   - `AudioManager` synthesizes Web Audio API hearth draft ambience, periodic mechanical gear ticks, station chimes, throttled UI cues, and player foley (`playFootstep`, `playJump`, `playLand`, `playMechanismBlocked`).
   - `storage.ts` validates versioned `SaveData` (including backwards-compatible optional `playerState`) and `GameSettings` in `localStorage`.
