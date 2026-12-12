# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 17 of 20 — Advanced Achievements and Performance Analytics (Completed & Validated)
- **Version**: `0.17.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── analytics/    # Player profile, lifetime stats, bounded 50-run history, personal records, 12-chart aggregator, scientific analytics, deterministic feedback, filter controller & formula-safe CSV export
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct & alpine wind ambience, wind-shield, bellows, gear/maintenance/stress, barometric, hypsometer, Summit Master's Trial, grand game victory, ending scene & achievement SFX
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
├── progression/  # Progression engine: LevelResult, AchievementRegistry (30), AchievementManager, AdvancedAchievementEvaluator, PerformanceTracker, PerformanceScoreCalculator, Level2PerformanceScoreCalculator, StarRatingSystem, MasteryTitleRegistry, LevelCompletionValidator, SummitTrialValidator, Level2CompletionController, GameCompletionValidator, OverallPerformanceAnalyzer, GameCompletionController, FinalScientificReportGenerator, EndingSequenceController, LevelProgressionManager
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, HighRidgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene, ForgePreviewScene, and HighRidgeHearthScene
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, CreditsModal, ForgeOverlay, EnvironmentStatusHUD, MechanicalStatusHUD, FurnaceControlPanel, BellowsControlPanel, WindShieldControlPanel, MountainWeatherPanel, GearControlPanel, AdvancedGearControlPanel, EquipmentMaintenancePanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel, ComparativeScientificPanel, SummitTrialPanel, LevelCompletionScreen, Level2CompletionScreen, GameEndingScreen, FinalGameResultsScreen, FinalScientificReport, OverallMasteryDisplay, PerformanceSummary, StarRatingDisplay, AchievementNotification, analytics/ (AchievementGallery, AchievementCard, PerformanceAnalyticsDashboard, PlayerProfilePanel, ScientificAnalyticsPanel, GameplayHistoryPanel, PersonalRecordsPanel, AnalyticsChart, AnalyticsFilterBar, DataExportPanel)
└── utils/        # Constants, math, color interpolation, and schema v5 multi-level localStorage persistence (`levelStates`, `analyticsState`, `summitTrialState`, `gameCompletionState`, `latestLevel2Result`, `environmentState`, `mechanicalState`, `coldDrift`, `comparisonState`, settings & shared progression)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, alpine environmental simulation, simplified & compound mechanical transmission, mechanical stress/lubrication, Antoine barometric boiling, two-point linear hypsometer calibration, Standard Atmosphere elevation calculation formulas, Level 2 Summit Trial scoring, and game completion rules.

## Phase 16 Controls & Features

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto Charcoal Storage, the central deck / Scientific Workbench, or the Mountain Weather deck)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, opens **Furnace Controls**, **Furnace Wind Shield**, **Bellows & Draft Controls**, **Gear Control Panel** (Level 1) / **Advanced Compound Transmission Panel** (Level 2), **Barometric Tube Controls**, **Hypsometer Controls**, **Scientific Workbench** (including **The Forge Master's Trial** on Level 1 and **The Summit Master's Trial** on Level 2), and **Mountain Weather Station**
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown when not gear-automated)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active ending/results/report/completion screen or station modal first, then pauses simulation and freezes wind/gusts)
- **Toggle Collision Debug Mode**: `F3`

### Phase 17 Highlights — *Advanced Achievements & Performance Analytics*

- **Persistent Player Profile & Authoritative Lifetime Tracking (`src/analytics/`)**: Adds customizable display name (`PlayerProfileManager`), profile creation timestamp, clear separation between **Lifetime Statistics**, **Current Playthrough**, and **Personal Best Records**, idempotent deduplication preventing double-counting on reloads or replays, and explicit confirmation (`ConfirmDialog`) before erasing all player data.
- **30 Achievements, Designed Rarities & Interactive Gallery (`AchievementRegistry.ts`, `AdvancedAchievementEvaluator.ts`, `AchievementGallery.tsx`)**: Preserves all 20 existing achievements and adds 10 new accolades (`charcoal-strategist`, `water-guardian`, `mechanical-perfection`, `thermal-guardian`, `silent-scholar`, `precision-master`, `scientific-veteran`, `forge-veteran`, `double-excellence`, `legendary-artificer`) across 7 categories and 5 designed rarity tiers (`Common` through `Legendary`), ensuring missing `null` historical metrics are never treated as zero failures or zero consumption.
- **8-Section Performance Analytics Dashboard & 12 Zero-Dependency SVG Charts (`PerformanceAnalyticsDashboard.tsx`, `AnalyticsChart.tsx`)**: Features **Player Overview**, **Level Performance**, **Scientific Analytics**, **Resource Management**, **Mechanical Performance**, **Gameplay History** (bounded to 50 most recent runs while keeping lifetime totals intact), **Personal Records** (12 benchmarks compared per level budget), and **Achievement Analytics**, plus 12 responsive accessible SVG charts with tooltips and toggleable data tables, deterministic rule-based feedback (`PerformanceFeedbackEngine`), multi-criteria filtering/sorting (`AnalyticsFilterController`), formula-injection-protected **CSV exports** (`CSVExportService`) + `@media print` summary, and `SAVE_SCHEMA_VERSION = 5` migration from Phases 2–16 saves.

### Phase 16 Highlights — *The Summit Master's Trial* & Complete Campaign

- **5-Stage Final Challenge (`Objectives 51–60`, 110 Objectives Total)**: Completes High Ridge Hearth via **The Summit Master's Trial** at the Scientific Workbench across 5 authoritative verification stages (Mechanical Mastery, Environmental Mastery, Scientific Precision, Mountain Elevation Verification, and Final Scientific Report) backed by 14 underlying record gates—reusing validated scientific and mechanical records without requiring the furnace to stay lit after a valid experiment is submitted.
- **Level 2 100-Point Scoring & Star Titles**: Evaluates Level 2 runs across 6 weighted categories (`40` Scientific Accuracy, `20` Resource Efficiency, `15` Mechanical Management, `10` Environmental Adaptation, `10` Objective Completion, `5` Time Efficiency) awarding `3★ Summit Master` (`90–100`), `2★ Mountain Artificer` (`70–89`), or `1★ Alpine Scientist` (`< 70`), while keeping Level 1 scoring untouched.
- **Complete Campaign Progression, 5 Overall Mastery Titles & 20 Achievements**: Aggregates validated Foothill Forge and High Ridge Hearth best runs into a `/200` combined score, `/6★` rating, `/110` objectives, and 5 Overall Mastery Titles (`Grand Master of Ember`, `Master Hypsometrist`, `Distinguished Artificer`, `Mountain Scholar`, `Forge Explorer`), plus 12 new achievements (20 total, including `grand-master-of-ember` for 6/6 stars).
- **Ceremonial Ending, Final Results, Printable Scientific Report & Independent Replay**: Adds a 5-scene SVG **Ending Sequence** (`GameEndingScreen.tsx` with skip/replay & closing quote), **Level 2 Completion** & **Final Game Results** dashboards (`Level2CompletionScreen.tsx`, `FinalGameResultsScreen.tsx`, `OverallMasteryDisplay.tsx`), a printable **Final Scientific Report** (`FinalScientificReport.tsx` + `@media print`), **CreditsModal**, updated **Main Menu** & **Level Select** badges, independent replay of Level 1 and Level 2 preserving permanent achievements and best scores, and `SAVE_SCHEMA_VERSION = 4` persistence with Phase 15→16 migration and client-side consistency validation.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
