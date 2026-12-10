# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 14 of 20 — Advanced Mechanical Puzzles and Level 2 Equipment Challenges (Completed & Validated)
- **Version**: `0.14.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct & alpine wind ambience, wind-shield, bellows, gear/maintenance/stress, barometric, hypsometer, victory & achievement SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, BarometricSimulation
├── elevation/    # Elevation Calculation simulation: ElevationConfiguration, ElevationState, AtmosphericPressureCalculator, ElevationCalculator, UncertaintyCalculator, ElevationAccuracyEvaluator, ScientificObservationJournal, ElevationController
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── environment/  # Alpine environment simulation: EnvironmentConfiguration, EnvironmentState, WindSimulation, WindShieldController, EnvironmentController
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── hypsometer/   # Hypsometer Calibration simulation: HypsometerConfiguration, HypsometerState, ReferenceStandard, MeasurementErrorModel, CalibrationModel, CalibrationController, MeasurementValidator, MeasurementAnalyzer, HypsometerInstrument
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, LevelResourceConfiguration, LevelObjectiveRegistry, Foothill & High Ridge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled & Compound Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, CompoundGearTransmission, GearNetworkValidator, MechanicalLoadCalculator, MechanicalStressModel, EquipmentConditionController, MaintenanceController, GearPuzzleController, AdvancedGearPuzzleController, MountainStabilityValidator, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, PipeAssembly, CharcoalStorage, Workbench & pooled snow/wind/ember/smoke particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── progression/  # Progression engine: LevelResult, AchievementRegistry, AchievementManager, PerformanceTracker, PerformanceScoreCalculator, StarRatingSystem, LevelCompletionValidator, LevelProgressionManager
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, HighRidgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene, ForgePreviewScene, and HighRidgeHearthScene
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, EnvironmentStatusHUD, MechanicalStatusHUD, FurnaceControlPanel, BellowsControlPanel, WindShieldControlPanel, MountainWeatherPanel, GearControlPanel, AdvancedGearControlPanel, EquipmentMaintenancePanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel, LevelCompletionScreen, PerformanceSummary, StarRatingDisplay, AchievementNotification
└── utils/        # Constants, math, color interpolation, and schema v2 multi-level localStorage persistence (`levelStates`, `environmentState`, `mechanicalState`, settings & shared progression)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, alpine environmental simulation, simplified & compound mechanical transmission, mechanical stress/lubrication, Antoine barometric boiling, two-point linear hypsometer calibration, Standard Atmosphere elevation calculation formulas, and progression rules.

## Phase 14 Controls & Features

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto Charcoal Storage, the central deck / Scientific Workbench, or the Mountain Weather deck)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, opens **Furnace Controls**, **Furnace Wind Shield**, **Bellows & Draft Controls**, **Gear Control Panel** (Level 1) / **Advanced Compound Transmission Panel** (Level 2), **Barometric Tube Controls**, **Hypsometer Controls**, **Scientific Workbench**, and **Mountain Weather Station**
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown when not gear-automated)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active completion screen or station modal first, then pauses simulation and freezes wind/gusts)
- **Toggle Collision Debug Mode**: `F3`

### High Ridge Hearth (Level 2) Phase 14 Highlights

- **Multi-Stage Compound Gear Transmission (`src/mechanics/`)**: Level 2 expands the conserved gear inventory to 11 gears (`12T`, `18T`, `24T`, `36T`, `48T`, `60T`) across 6 shafts including a rigid coaxial countershaft (`l2-counter-front` + `l2-counter-rear`) and an auxiliary branch (`l2-aux-branch`), enforcing mesh efficiency (`90%` per mesh), `P_out <= P_in`, non-duplicating torque splits across branches, overlap checks, and disconnected-gear validation while leaving Level 1's 4-slot puzzle untouched.
- **Mechanical Stress, Condition & Lubrication**: Deterministic bounded stress driven by overspeed, cold-start drag, wind gusts, branch load, and low lubrication across 5 states (`Normal`, `Under Load`, `High Stress`, `Critical`, `Jammed`), automatic jam shutdown without permanent equipment loss, and discrete `5`-charge **Maintenance & Lubrication** controls (`Inspect Condition`, `Lubricate`, `Clear Jam`).
- **Two New Level 2 Challenges (`Objectives 12–26`)**: *The Frozen Transmission* (`15s` continuous run at `15–25 RPM CW`, `≥ 25` simulated torque units, `≥ 2` meshes, and `≥ 1` compound shaft) couples the transmission into High Ridge's **Automatic Bellows**, followed by *Against the Mountain Wind* (`30s` hold maintaining `850–950°C`, `60–80%` optimal airflow, active auto bellows, and condition below `Critical`).

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
