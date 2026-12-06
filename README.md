# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 12 of 20 — Level 1 Completion System (Completed & Validated)
- **Version**: `0.12.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows, gear, barometric, hypsometer, victory & achievement SFX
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
├── progression/  # Phase 12 progression: LevelResult, AchievementRegistry, AchievementManager, PerformanceTracker, PerformanceScoreCalculator, StarRatingSystem, LevelCompletionValidator, LevelProgressionManager
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire, airflow, gear drive, boiling columns, workbench hypsometer & elevation ledger)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel, GearControlPanel, BarometricTubeControlPanel, HypsometerControlPanel, ElevationCalculationPanel, LevelCompletionScreen, PerformanceSummary, StarRatingDisplay, AchievementNotification
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState, airflowState, mechanicalState, barometricState, hypsometerState, elevationState, performanceState, trialState & progressionState)
```

See `docs/ARCHITECTURE.md` for thermal, airflow, simplified mechanical transmission, Antoine barometric boiling, two-point linear hypsometer calibration, Standard Atmosphere elevation calculation formulas, and Phase 12 scoring/progression rules.

## Phase 12 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench beside the **Barometric Tubes**, **Hypsometer Instrument** & **Elevation Calculation Station**)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, toggles **Gear Control Panel** at **Coupled Gear Mechanism**, toggles **Barometric Tube Controls** at **Barometric Tubes**, toggles **Hypsometer Controls** at **Hypsometer Instrument**, toggles the **Elevation Calculation & Trial Station** at **Blacksmith Workbench**, or inspects non-operational fixtures
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` cycle cooldown) when manual mode is active (blocked with clear notice while gear-driven automation is engaged)
- **Gear, Barometric, Hypsometer & Workbench Trial Controls**: Configure gears in `GearControlPanel`; adjust `0–100%` heat valves & refill (`+100 mL`) in `BarometricTubeControlPanel`; calibrate Zero-Point & Scale screws, verify Ref A/B, and record Tubes A–C in `HypsometerControlPanel`; advance **Stages A–F** and complete **The Forge Master's Trial** reviews & submission in `ElevationCalculationPanel`
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active completion screen or equipment modal first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 12 Features

- **The Forge Master's Trial (`Objectives 45–50`) & 8-Gate Completion Validation**: Extends Foothill Forge to **50 objectives**, requiring verified Objectives 1–44, operational coupled gears, two-point hypsometer calibration, 3 analyzed boiling measurements, completed Stages A–F, logged Scientific Observation Journal record within `±300 m` tolerance, and Workbench Trial reviews without forcing the furnace to remain lit post-experiment.
- **Authoritative Performance Tracking, 100-Point Scoring & Star Rating**: Records active gameplay duration (excluding menu, paused, intro, hidden-tab, and post-completion time), charcoal collected/consumed, water consumed, edge-triggered overheat/gear-failure events, invalid measurements, calibration attempts, hints, and elevation accuracy (`40 + 25 + 20 + 10 + 5 = 100 pts`). Migrated pre-`0.12.0` saves mark missing historical counters `Unavailable` (`null`) and normalize across verifiable categories. Awards `3★` (*Master of the Forge*, `90–100`), `2★` (*Skilled Artificer*, `70–89`), or `1★` (*Apprentice Scientist*, `<70`).
- **8 Permanent Achievements & Level 2 Unlocking**: Tracks non-duplicating permanent unlocks (`First Flame`, `Mechanical Mind`, `Steam Scholar`, `Precision Scientist`, `Height Seeker`, `Forge Master`, `Scientific Excellence`, `Master Artificer`) with toast notifications, preserves best Level 1 score/stars/accuracy across replays, unlocks **Level 2: High Ridge Hearth** in `LevelSelectModal.tsx` with a `"Coming in the Next Development Phase"` guard blocking entry until Phase 13+, and validates client-side save consistency.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
