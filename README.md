# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 13 of 20 — High Ridge Hearth Environment and Gameplay (Completed & Validated)
- **Version**: `0.13.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct & alpine wind ambience, wind-shield, bellows, gear, barometric, hypsometer, victory & achievement SFX
├── barometric/   # Barometric Tube simulation: BarometricConfiguration, AtmosphericPressureModel, BoilingPointModel, WaterInventory, HeatTransferSystem, SteamSystem, BarometricTube, MeasurementRecorder, TubeController, BarometricSimulation
├── elevation/    # Elevation Calculation simulation: ElevationConfiguration, ElevationState, AtmosphericPressureCalculator, ElevationCalculator, UncertaintyCalculator, ElevationAccuracyEvaluator, ScientificObservationJournal, ElevationController
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── environment/  # Phase 13 alpine environment simulation: EnvironmentConfiguration, EnvironmentState, WindSimulation, WindShieldController, EnvironmentController
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, CombustionModel, AirflowSystem, ThermalSimulation, ResourceManager, HeatSystem
├── hypsometer/   # Hypsometer Calibration simulation: HypsometerConfiguration, HypsometerState, ReferenceStandard, MeasurementErrorModel, CalibrationModel, CalibrationController, MeasurementValidator, MeasurementAnalyzer, HypsometerInstrument
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, LevelResourceConfiguration, LevelObjectiveRegistry, Foothill & High Ridge workstation bounds, InteractionSystem adapter
├── mechanics/    # Coupled Gear simulation: MechanicalConfiguration, Gear, GearInventory, GearSlot, GearMesh, GearTrain, MechanicalDrive, TransmissionSystem, GearPuzzleController, BellowsDriveAdapter, MechanicalSimulation
├── objects/      # PlayerEntity, PlayerAnimationController, Furnace, BellowsRig, GearPlaceholder, PipeAssembly, CharcoalStorage, Workbench & pooled snow/wind/ember/smoke particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── progression/  # Phase 12+ progression: LevelResult, AchievementRegistry, AchievementManager, PerformanceTracker, PerformanceScoreCalculator, StarRatingSystem, LevelCompletionValidator, LevelProgressionManager
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, HighRidgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene, ForgePreviewScene, and HighRidgeHearthScene
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, EnvironmentStatusHUD, FurnaceControlPanel, BellowsControlPanel, WindShieldControlPanel, MountainWeatherPanel, GearControlPanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel, LevelCompletionScreen, PerformanceSummary, StarRatingDisplay, AchievementNotification
└── utils/        # Constants, math, color interpolation, and versioned multi-level localStorage persistence (`levelStates`, `environmentState`, settings & shared progression)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, alpine environmental simulation, simplified mechanical transmission, Antoine barometric boiling, two-point linear hypsometer calibration, Standard Atmosphere elevation calculation formulas, and progression rules.

## Phase 13 Controls & Features

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto Charcoal Storage, the central deck / Scientific Workbench, or the Mountain Weather deck)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, opens **Furnace Controls** at **Cinder Hearth**, **Furnace Wind Shield** (`0–100%` storm shutter with `15%` minimum ventilation floor), **Bellows & Draft Controls**, **Gear Control Panel**, **Barometric Tube Controls**, **Hypsometer Controls**, **Scientific Workbench**, and **Mountain Weather Station**
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active completion screen or station modal first, then pauses simulation and freezes wind/gusts)
- **Toggle Collision Debug Mode**: `F3`

### High Ridge Hearth (Level 2) Highlights

- **Level 2 Activation & Shared Progression**: Unlocks `level-02-high-ridge-hearth` strictly upon completing Level 1 (*Foothill Forge*), preserving Level 1 replay, permanent achievements, and independent per-level `levelStates` save/resume with zero consumable carryover between levels.
- **Alpine Ridge Environment & Lighting**: Procedural `HighRidgeEnvironmentRenderer` + `HighRidgeHearthScene` blending cold blue alpine moonlight/snow peaks, frozen casement, snow-laden eaves, frozen water casks, and warm orange heavy-iron hearth glow, plus pooled snowfall, wind streaks, and alpine wind audio.
- **Environmental & Cold Thermal Simulation (`src/environment/`, `src/heat/`)**: Deterministic seeded `WindSimulation` (gusts, wind speed/direction, snowfall, `nominal`/`advisory`/`warning` states, pause-frozen stepping) coupled into the single authoritative `ThermalSimulation` engine (`−10°C` ambient, `1.25×–1.40×` wind-chill heat-loss multiplier, `1.25` insulated heavy-iron firebox efficiency, and `WindShieldController` mitigation).
- **Independent Level 2 Resources & *The Frozen Hearth* (`Objectives 1–11`)**: Rationed charcoal (`80` storage, `20` carry, `40` hopper) and additive water budget (`2400 mL` reservoir + `3 × 250 mL` initial tubes = `3150 mL`), pre-submission atmospheric/elevation secrecy (`70.1 kPa` hidden until scientific submission), essential-resource-exhaustion restart notice, and an 11-step stability trial (*The Frozen Hearth*).

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
