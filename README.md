# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 9 of 20 — Barometric Tube System (Completed & Validated)
- **Version**: `0.9.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows, gear & barometric boiling/steam SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, BarometricSimulation
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, GearPuzzleController, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, PipeAssembly, CharcoalStorage & pooled particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire, airflow, gear drive & boiling columns)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel, GearControlPanel, BarometricTubeControlPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState, airflowState, mechanicalState & barometricState)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, simplified mechanical transmission, and Antoine barometric boiling formulas, water conservation invariants, failure states, and extension patterns.

## Phase 9 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench beside the **Barometric Tubes**)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, toggles **Gear Control Panel** at **Coupled Gear Mechanism**, toggles **Barometric Tube Controls** at **Barometric Tubes**, or inspects non-operational fixtures
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown) when manual mode is active (blocked with clear notice while gear-driven automation is engaged)
- **Gear & Barometric Controls**: Click-to-select/drag gears in `GearControlPanel`; adjust `0–100%` heat valves, refill columns (`+100 mL`), and record boiling temperatures in `BarometricTubeControlPanel`
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active Furnace/Bellows/Gear/Barometric/Equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 9 Features

- **Barometric Tube Boiling Simulation (`src/barometric/`)**: Three independent vertical glass water columns (`Tube A`, `Tube B`, `Tube C`) coupled to Cinder Hearth heat via individual `0–100%` brass heat control valves, delta-time heat transfer (`efficiency = 0.78`), ambient cooling, latent vaporization clamping at pressure-dependent boiling temperature, and 7 operating states (`cold`, `heating`, `near_boiling`, `boiling`, `cooling`, `low_water`, `empty`).
- **Antoine Pressure–Boiling Model**: Vented to Foothill Forge's configurable atmospheric pressure (`93.65 kPa` → `97.8°C` theoretical boiling point; validated across `101.325 kPa → 100.0°C`, `90 kPa → 96.7°C`, `80 kPa → 93.5°C`, `70 kPa → 90.0°C`, `60 kPa → 86.0°C`), completely independent from bellows airflow pressure and with elevation calculation deferred to later phases.
- **Conserved Water Reservoir & Automatic Heat Isolation**: Enforces a strict `3750 mL` water conservation invariant (`3000 mL` reservoir + `3 × 250 mL` initial tubes, `500 mL` max per tube, `+100 mL` refill batches with thermal mixing, `≤ 80 mL` low-water warning, automatic empty-tube heat isolation at `0 mL`, and anti-duplication save checks).
- **Barometric Tube Control Panel & Objectives 22–27**: Forged brass/copper/iron scientific instrument modal featuring 3 animated glass tubes, individual thermometers, atmospheric pressure dial, furnace heat supply telemetry, `15s` consecutive stable-boiling timer, and validated `Record Reading` capture (`±1.0°C` boiling window) exposing read-only calibration data for future Hypsometer phases. Extends Foothill Forge to **27 objectives** (`22–27`, preserving Level 2 locked) with Phase 8→9 save migration.
- **Synchronized Canvas & Procedural Audio**: `PipeAssembly` renders 3 live glass water columns with temperature-graded fluid tint, boiling bubbles, escaping steam plumes (`reducedMotion` aware), low-water bands, and valve gauges; `AudioManager` synthesizes water pours, brass valve clicks, boiling bubble/steam ticks, measurement chimes, and experiment completion fanfare; `storage.ts` validates `SavedBarometricState` backwards-compatibly with Phases 2–8 saves.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
