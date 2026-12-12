# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 15 of 20 — Advanced Scientific Experiments and High-Altitude Measurements (Completed & Validated)
- **Version**: `0.15.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct & alpine wind ambience, wind-shield, bellows, gear/maintenance/stress, barometric, hypsometer, victory & achievement SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, MountainExperimentValidator, BarometricSimulation
├── elevation/    # Elevation Calculation & Comparative Analysis: LevelScientificConfiguration, ElevationConfiguration, ElevationState, AtmosphericPressureCalculator, ElevationCalculator, UncertaintyCalculator, ElevationAccuracyEvaluator, ScientificObservationJournal, ComparativeExperimentAnalyzer, ScientificComparisonController, HighAltitudeExperimentController, ElevationController
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── environment/  # Alpine environment simulation: EnvironmentConfiguration, EnvironmentState, WindSimulation, WindShieldController, EnvironmentController
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── hypsometer/   # Hypsometer Calibration simulation: HypsometerConfiguration, HypsometerState, ColdSensorDriftModel, ReferenceStandard, MeasurementErrorModel, CalibrationModel, CalibrationController, MeasurementValidator, AdvancedMeasurementValidator, MeasurementAnalyzer, HypsometerInstrument
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, LevelResourceConfiguration, LevelObjectiveRegistry, Foothill & High Ridge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled & Compound Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, CompoundGearTransmission, GearNetworkValidator, MechanicalLoadCalculator, MechanicalStressModel, EquipmentConditionController, MaintenanceController, GearPuzzleController, AdvancedGearPuzzleController, MountainStabilityValidator, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, PipeAssembly, CharcoalStorage, Workbench & pooled snow/wind/ember/smoke particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── progression/  # Progression engine: LevelResult, AchievementRegistry, AchievementManager, PerformanceTracker, PerformanceScoreCalculator, StarRatingSystem, LevelCompletionValidator, LevelProgressionManager
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, HighRidgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene, ForgePreviewScene, and HighRidgeHearthScene
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, EnvironmentStatusHUD, MechanicalStatusHUD, FurnaceControlPanel, BellowsControlPanel, WindShieldControlPanel, MountainWeatherPanel, GearControlPanel, AdvancedGearControlPanel, EquipmentMaintenancePanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel, ComparativeScientificPanel, LevelCompletionScreen, PerformanceSummary, StarRatingDisplay, AchievementNotification
└── utils/        # Constants, math, color interpolation, and schema v3 multi-level localStorage persistence (`levelStates`, `environmentState`, `mechanicalState`, `coldDrift`, `comparisonState`, settings & shared progression)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, alpine environmental simulation, simplified & compound mechanical transmission, mechanical stress/lubrication, Antoine barometric boiling, two-point linear hypsometer calibration, Standard Atmosphere elevation calculation formulas, and progression rules.

## Phase 15 Controls & Features

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto Charcoal Storage, the central deck / Scientific Workbench, or the Mountain Weather deck)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, opens **Furnace Controls**, **Furnace Wind Shield**, **Bellows & Draft Controls**, **Gear Control Panel** (Level 1) / **Advanced Compound Transmission Panel** (Level 2), **Barometric Tube Controls**, **Hypsometer Controls**, **Scientific Workbench**, and **Mountain Weather Station**
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown when not gear-automated)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active completion screen or station modal first, then pauses simulation and freezes wind/gusts)
- **Toggle Collision Debug Mode**: `F3`

### High Ridge Hearth (Level 2) Phase 15 Highlights

- **High-Altitude Boiling & *The Mountain Boiling Experiment* (`Objectives 27–33`)**: Extends the single shared thermal/barometric engine to High Ridge Hearth (`70.1 kPa`, `-10°C` alpine ambient, `~90.0°C` local boiling equilibrium, `1.25×–1.40×` alpine heat loss, `0%` initial tube valves to protect water during Phases 13–14, and balanced `0.24 u/s` insulated alpine stove burn rate). Requires `20s` consecutive stable boiling across all three columns while maintaining furnace stability, optimal airflow, compound transmission operation, and wind-shield protection (`≥ 75%`), plus 3 valid observations.
- **Cold-Start Hypsometry & *Precision in the Cold* (`Objectives 34–43`)**: Introduces deterministic cold-start sensor drift (`-4.2°C` cleared via `6.0s` spirit-lamp stabilization), `+3.5°C` zero offset, `1.025` scale error, `±0.20°C` deterministic noise, `4.0s` response lag, `±0.30°C` calibration tolerance across certified `0°C` and `100°C` standards, `7.0s` consecutive tube stability holds, duplicate-tube prevention, and automatic invalidation when calibration drifts.
- **High-Altitude Elevation & *The Height of the Mountain* (`Objectives 44–50`)**: Reuses exact double-precision Antoine vapor-pressure and ISA standard-atmosphere equations with stricter Level 2 accuracy tiers (`≤ 75 m` Excellent, `≤ 150 m` Good, `≤ 250 m` Acceptable, `> 250 m` Recalibration Required), strict secrecy of hidden `70.1 kPa` / `~3000.9 m` reference values before valid submission, level-scoped journal persistence, and a **Comparative Scientific Analysis** dashboard (`ComparativeScientificPanel.tsx`) comparing actual Foothill Forge and High Ridge Hearth survey records without fabricating missing data (keeping Level 2 completion reserved for Phase 16+).

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
