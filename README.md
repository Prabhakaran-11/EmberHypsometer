# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 11 of 20 — Elevation Calculation System (Completed & Validated)
- **Version**: `0.11.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows, gear, barometric & hypsometer calibration SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, BarometricSimulation
├── elevation/    # Elevation Calculation simulation: ElevationConfiguration, ElevationState, AtmosphericPressureCalculator, ElevationCalculator, UncertaintyCalculator, ElevationAccuracyEvaluator, ScientificObservationJournal, ElevationController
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
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire, airflow, gear drive, boiling columns, workbench hypsometer & elevation ledger)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel, GearControlPanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState, airflowState, mechanicalState, barometricState, hypsometerState & elevationState)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, simplified mechanical transmission, Antoine barometric boiling, two-point linear hypsometer calibration, and Standard Atmosphere elevation calculation formulas, conservation invariants, failure states, and extension patterns.

## Phase 11 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench beside the **Barometric Tubes**, **Hypsometer Instrument** & **Elevation Calculation Station**)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, toggles **Gear Control Panel** at **Coupled Gear Mechanism**, toggles **Barometric Tube Controls** at **Barometric Tubes**, toggles **Hypsometer Controls** at **Hypsometer Instrument**, toggles the **Elevation Calculation Station** at **Blacksmith Workbench**, or inspects non-operational fixtures
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown) when manual mode is active (blocked with clear notice while gear-driven automation is engaged)
- **Gear, Barometric, Hypsometer & Elevation Controls**: Click-to-select/drag gears in `GearControlPanel`; adjust `0–100%` heat valves & refill (`+100 mL`) in `BarometricTubeControlPanel`; calibrate Zero-Point & Scale screws, verify Ref A/B, and record Tubes A–C in `HypsometerControlPanel`; then advance **Stages A–E** (`Calculate`), inspect uncertainty bounds, and **Submit Results** (Stage F) into the **Scientific Observation Journal** in `ElevationCalculationPanel`
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active Furnace/Bellows/Gear/Barometric/Hypsometer/Elevation/Equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 11 Features

- **Empirical Elevation Calculation Engine (`src/elevation/`)**: Computes atmospheric pressure exclusively from the player's validated Hypsometer boiling-point measurements via the reused Antoine equation (`P_mmHg = 10^(8.07131 − 1730.63 / (233.426 + T))`, `P_kPa = P_mmHg × 0.133322`), then applies the International Standard Atmosphere (ISA) troposphere equation (`h = 44330 × [1 − (P / 101.325)^0.190263]`) with full double precision internally and display-only rounding.
- **Hidden Reference Elevation & Accuracy Scoring**: Derives Foothill Forge's `~659 m` (`~660 m` nominal) reference elevation dynamically from configured `93.65 kPa` atmospheric pressure (`levelRegistry.ts`), keeping it strictly hidden before Stage F submission. Evaluates submissions against configurable accuracy thresholds (`≤ 100 m` Excellent, `≤ 200 m` Good, `≤ 300 m` Acceptable, `> 300 m` Recalibration Required).
- **Uncertainty Propagation & Non-CI Safeguards**: Propagates Hypsometer thermal uncertainty (`T − u` and `T + u`) through Antoine and ISA formulas, explicitly sorting minimum and maximum plausible elevations (`T − u` yields higher altitude) while documenting that bounds illustrate measurement spread rather than guaranteed statistical confidence intervals.
- **Blacksmith Workbench Elevation Panel & Puzzle *"The Height of the Forge"* (`Objectives 37–44`)**: Adds parchment-and-brass `ElevationCalculationPanel` with a medieval mountain/altimeter SVG diagram, strict non-skippable **Stages A–F**, formula toggle, progressive hints, Scientific Observation Journal (capped at 12 entries), upstream calibration-invalidation clearing, Phase 10→11 save migration, and anti-tamper persistence (`SavedElevationState`), leaving Level 1 uncompleted and Level 2 locked for upcoming phases.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
