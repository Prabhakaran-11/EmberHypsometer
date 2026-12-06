# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 10 of 20 — Hypsometer Calibration System (Completed & Validated)
- **Version**: `0.10.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows, gear, barometric & hypsometer calibration SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, BarometricSimulation
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── hypsometer/   # Hypsometer Calibration simulation: HypsometerConfiguration, HypsometerState, ReferenceStandard, MeasurementErrorModel, CalibrationModel, CalibrationController, MeasurementValidator, MeasurementAnalyzer, HypsometerInstrument
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, GearPuzzleController, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, PipeAssembly, CharcoalStorage, Workbench & pooled particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire, airflow, gear drive, boiling columns & workbench hypsometer)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel, GearControlPanel, BarometricTubeControlPanel, HypsometerControlPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState, airflowState, mechanicalState, barometricState & hypsometerState)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, simplified mechanical transmission, Antoine barometric boiling, and two-point linear hypsometer calibration formulas, conservation invariants, failure states, and extension patterns.

## Phase 10 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench beside the **Barometric Tubes** & **Hypsometer Instrument**)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, toggles **Gear Control Panel** at **Coupled Gear Mechanism**, toggles **Barometric Tube Controls** at **Barometric Tubes**, toggles **Hypsometer Controls** at **Hypsometer Instrument**, or inspects non-operational fixtures
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown) when manual mode is active (blocked with clear notice while gear-driven automation is engaged)
- **Gear, Barometric & Hypsometer Controls**: Click-to-select/drag gears in `GearControlPanel`; adjust `0–100%` heat valves & refill (`+100 mL`) in `BarometricTubeControlPanel`; tune **Zero-Point Offset** (`-10..+10°C`) & **Scale Factor** (`0.900..1.100`) screws, verify Ref A (`0.0°C`) & Ref B (`100.0°C`), confirm calibration, hold `5.0s` boiling stability on Tubes A–C, and finalize scientific analysis in `HypsometerControlPanel`
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active Furnace/Bellows/Gear/Barometric/Hypsometer/Equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 10 Features

- **Two-Point Hypsometer Calibration Simulation (`src/hypsometer/`)**: Models systematic factory instrument error (`+2.5°C` offset, `1.015` slope scale), seeded deterministic noise (`±0.15°C`), `0.1°C` readout resolution, and a `3.0s` exponential thermal response lag on every probe switch (`Raw = True × 1.015 + 2.5 + noise`, `Corrected = (Raw − Offset) / Scale`). Adjusting calibration screws never mutates true barometric water temperatures or atmospheric pressure.
- **Certified Reference Standards & Invalidation Safety**: Requires independent verification of both **Reference A (`0.0°C`)** and **Reference B (`100.0°C`)** within `±0.3°C` before confirming two-point calibration (blocking single-point shortcuts). Moving either calibration screw automatically invalidates any out-of-tolerance reference verification and rewinds affected calibration objectives.
- **Live Barometric Tube Coupling & Statistical Analysis**: Connects the calibrated probe sequentially to **Tube A**, **Tube B**, and **Tube C** (`93.65 kPa` / `~97.8°C`), enforcing active boiling, `≥ 50 mL` water, settled thermal lag, `±0.3°C` accuracy, `5.0s` consecutive stability per column, duplicate-record blocking, and statistical verification (`Mean`, `Min`, `Max`, `Range`, `StdDev`, `Uncertainty`) outputting read-only `ReadOnlyElevationInputData` for Phase 11+ (with elevation calculation still deferred).
- **Hypsometer Control Panel & Objectives 28–36**: Adds forged-brass `HypsometerControlPanel` featuring an animated SVG hypsometer, dual-needle analog calibration gauge, digital raw/corrected readouts, `3.0s` lag & `5.0s` stability bars, rotary Zero-Point & Scale screw controls, 4 progressive hints, 3-tube record cards, and statistical summary strip. Extends Foothill Forge to **36 objectives** (`28–36`, preserving Level 2 locked) with Phase 9→10 save migration.
- **Synchronized Canvas, Audio & Persistence**: `Workbench` renders live mercury height/color and calibration status stud (`reducedMotion` aware); `InteractionManager` activates `hypsometer-instrument` cleanly from both floor and workbench; `AudioManager` synthesizes brass screw clicks, reference verification chimes, calibration confirmation, invalidation warnings, and completion fanfare; `storage.ts` validates `SavedHypsometerState` backwards-compatibly with Phases 2–9 saves.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
