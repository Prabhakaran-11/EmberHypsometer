# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 8 of 20 — Coupled Gear Mechanism (Completed & Validated)
- **Version**: `0.8.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows & mechanical gear SFX
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, GearPuzzleController, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, CharcoalStorage & pooled particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire, airflow & gear drive)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel, GearControlPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState, airflowState & mechanicalState)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, and simplified mechanical transmission formulas, gear ratios, shaft geometry, failure states, and extension patterns.

## Phase 8 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench for elevated gauges)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, toggles **Transmission & Bellows Drive (Gear Control Panel)** at **Coupled Gear Mechanism**, or inspects non-operational fixtures
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown) when manual mode is active (blocked with clear notice while gear-driven automation is engaged)
- **Gear Puzzle Interaction**: Click-to-select gears and click slots (or drag-and-drop gears onto mounting shafts) in `GearControlPanel`; run `Start Input Drive`, `Engage Transmission`, `Test Train`, `Reset Puzzle`, and progressive `Hint (1–4)`
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active Furnace/Bellows/Gear/Equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 8 Features

- **Coupled Gear Simulation (`src/mechanics/`)**: Simplified gameplay mechanical transmission featuring conserved interchangeable bronze/iron gears (`12T Small` `r=15px`, `24T Medium` `r=30px`, `36T Large` `r=45px`, `48T Heavy` `r=60px` at `PITCH_MODULE_PX = 2.5`), external meshing (`ω_out = -ω_in × Z_in / Z_out`, `ratio = Z_out / Z_in`, `τ_out = τ_in × ratio × η`, `η = 90%` per mesh), coaxial countershaft rigid coupling, energy conservation enforcement (`P_out <= P_in`), and automatic fault detection (`missing_gear`, `disconnected_transmission`, `gear_overlap`, `gear_jam`, `incorrect_direction`, `insufficient_torque`, `excessive_speed`, `mechanical_overload`).
- **Foothill Forge Puzzle 1 — "The Broken Transmission"**: Built on a `(45, 75, 90) px` shaft spacing triangle bridging a `60 RPM CW` (`12` simulated torque units) hand-crank Input Shaft to the Bellows Output Shaft (`15–30 RPM CW`, `≥20` simulated torque units, `10s` continuous run verification, `4` progressive hints). Primary idler solution (`12T → 24T → 36T`) delivers `+20.0 RPM CW`, `3.00:1` compound ratio, `81%` efficiency, and `29.16` simulated torque units.
- **Gear-Driven Bellows Automation & Objectives 14–21**: Engaging the valid transmission couples the output shaft through `BellowsDriveAdapter` into `AirflowSystem`/`BellowsController`, driving steady cadence-scaled bellows strokes (`0.333 Hz` at `20 RPM`, settling around `68–77%` Optimal airflow with Draft Vent open) and locking manual pumping while engaged. Extends Foothill Forge to **21 objectives** (`14–21`) culminating in automated `60–80%` airflow (`15s`) and `850–950°C` hearth equilibrium (`20s`).
- **Live Canvas & Procedural Audio Synchronization**: `GearPlaceholder` renders installed gears at exact tooth counts, radii, and signed angular velocities, overhead bellows drive linkage reciprocation, red jam/overload shake (`reducedMotion` aware), and `BellowsRig` gear-coupling rings; `AudioManager` synthesizes placement/removal clanks, crank engagement, RPM-scaled gear ticks, and jam/overload alerts; `storage.ts` persists validated `SavedMechanicalState` with full backwards compatibility for Phases 2–7 saves.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
