# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine & Player Control (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `beforeunload` + `visibilitychange` + `fullscreenchange` listeners, manages menu/pause/level-intro/completion-screen/station/debug state, coordinates per-level `levelStates` save/resume & settings persistence, guards locked Level 2 entry in `selectLevel()` until Level 1 completes, exposes `returnToLevelSelect()` and imperative navigation methods, and notifies React UI via `subscribe()`.
   - `PlayerController` runs delta-time horizontal acceleration/deceleration, gravity, jump impulse, and keyboard action polling (`A`/`D` or arrows, `W`/Up, `E`, `Q`, `Space`), suppressing gameplay controls when modal panels (`GearControlPanel`, `BarometricTubeControlPanel`, `HypsometerControlPanel`, `ElevationCalculationPanel`, `WindShieldControlPanel`, `MountainWeatherPanel`, `LevelCompletionScreen`) are open, and delegating spatial resolution to `CollisionManager`, proximity/interaction logic to `InteractionManager`, and pose blending to `PlayerAnimationController`.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`).
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, gating player gameplay controls, active duration tracking, alpine wind/gust simulation, airflow decay, thermal simulation, mechanical crank progression, and barometric boiling physics strictly to active unpaused `FORGE_PREVIEW` (excluding `showLevelIntro`, `completionScreenOpen`, and hidden tabs).
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview`, `forge-preview` (Level 1), and `high-ridge-hearth` (Level 2).

2. **Heat, Charcoal, Airflow & Alpine Environment Simulation (`src/heat/`, `src/environment/`, `src/levels/`)**:
   - `EnvironmentConfiguration.ts`, `EnvironmentState.ts`, `WindSimulation.ts`, `WindShieldController.ts`, `EnvironmentController.ts`: Provide reusable seeded alpine weather profiles (`FOOTHILL_ENVIRONMENT_PROFILE` at `25°C` / `1.0×` vs `HIGH_RIDGE_ENVIRONMENT_PROFILE` at `-10°C` / `70.1 kPa` / `1.25×–1.40×` heat loss), deterministic gusts & wind directions (`N|NE|W|NW`), snowfall intensity, `nominal`/`advisory`/`warning` diagnostics, and a `0–100%` **Furnace Wind Shield** shutter preserving a `15%` minimum ventilation exposure floor.
   - `LevelResourceConfiguration.ts` & `LevelObjectiveRegistry.ts`: Separate Level 1 (`FOOTHILL_FORGE_RESOURCES`, 50 objectives) and Level 2 (`HIGH_RIDGE_HEARTH_RESOURCES`, 60 objectives across Phases 13–16 for 110 objectives total, `80` charcoal storage, `20` carry, `40` hopper, `2400 mL` + `3 × 250 mL` additive `3150 mL` water budget, `1.25` heavy-iron firebox efficiency, `0.24 u/s` insulated alpine stove burn rate) cleanly with zero consumable carryover across levels.
   - `HeatConfiguration.ts` & `AirflowConfiguration.ts`: Centralized balancing constants (`DEFAULT_HEAT_CONFIG`, `DEFAULT_AIRFLOW_CONFIG`), `classifyHeatBand()`, `classifyAirflowBand()`, and piecewise curve interpolation (`interpolateAirflowCurve()`).
   - `FurnaceState.ts` & `AirflowState.ts`: Define `FurnaceOperatingState`, `BellowsCyclePhase` (`idle`, `compressing`, `expanding`), `ReadOnlyThermalTelemetry`, `ReadOnlyAirflowTelemetry`, `BarometricHeatTransferTarget`, and `CoupledGearBellowsAutomationTarget` interface.
   - `AirPressureSimulation.ts` & `CombustionModel.ts`: Model normalized workshop air pressure (`0..1`) from pumping impulses + duct backpressure and smooth airflow-dependent `combustionEfficiency`, `fuelConsumptionMultiplier`, `flueCoolingMultiplier`, and `charcoalEfficiencyIndex`.
   - `DraftController.ts` & `BellowsController.ts`: Manage adjustable `0–100%` draft vent opening, manual pumping impulse (`+12%`, `0.6s` cooldown) blocked while gear-coupled (`'gear_automated'`), automated crank-synchronized pulses via `triggerAutomatedPump()`, and leather compression ratio.
   - `CharcoalInventory.ts`, `FuelSystem.ts`, `ThermalSimulation.ts`, `FurnaceController.ts`, `AirflowSystem.ts`, `ResourceManager.ts`, and `HeatSystem.ts`: Step the single shared thermal + airflow + environment + mechanical + barometric + hypsometer + elevation loop, clamp resources strictly within level caps, detect essential charcoal exhaustion (`isEssentialResourcesExhausted()`), track authoritative fuel/water/event telemetry, migrate Phase 6–12 saves cleanly, and distinguish `reset()` (New Game) from `resetForReplay()`.

3. **Coupled & Compound Gear Simulation (`src/mechanics/`)**:
   - `MechanicalConfiguration.ts`: Defines `PITCH_MODULE_PX = 2.5`, 6 gear tooth counts (`12T` `r=15px`, `18T` `r=22.5px`, `24T` `r=30px`, `36T` `r=45px`, `48T` `r=60px`, `60T` `r=75px`), drive baseline (`60 RPM CW`, `12` simulated torque units, `90%` mesh efficiency), Level 1 `(45, 75, 90) px` 4-slot puzzle (6 conserved gears), and Level 2 6-slot compound puzzle (11 conserved gears across `l2-input`, `l2-counter-front`/`l2-counter-rear` coaxial pair, `l2-intermediate`, `l2-output`, `l2-aux-branch`).
   - `Gear.ts`, `GearInventory.ts`, `GearSlot.ts`, `GearMesh.ts`: Conserve total gears (`installed + available === poolSize`) without duplication, model pitch radii `r = teeth × module / 2`, external mesh clearances, and simulated power `ω × τ`.
   - `GearTrain.ts`, `MechanicalDrive.ts`, `TransmissionSystem.ts`: Solve connected graph topology (including rigid coaxial coupling), compute signed angular velocities and compound ratios, and enforce `P_out <= P_in`.
   - `CompoundGearTransmission.ts`, `GearNetworkValidator.ts`, `MechanicalLoadCalculator.ts`: Split available shaft power proportionally across multi-branch outputs without duplicating torque across branches, validate overlaps, mesh clearances, disconnected installed gears, and topological mesh/compound requirements.
   - `MechanicalStressModel.ts`, `EquipmentConditionController.ts`, `MaintenanceController.ts`: Step bounded deterministic mechanical stress (overspeed, excessive load, cold-start drag at `-10°C`, wind/gust load, low lubrication, unseated faults), drive 5 condition states (`Normal`, `Under Load`, `High Stress`, `Critical`, `Jammed`) with safe auto-halt on jam, and manage discrete `5`-charge lubrication, inspection, and stopped-drive jam clearing.
   - `GearPuzzleController.ts`, `AdvancedGearPuzzleController.ts`, `MountainStabilityValidator.ts`, `BellowsDriveAdapter.ts`, `MechanicalSimulation.ts`: Verify Level 1 *The Broken Transmission* (`10s`) and Level 2 *The Frozen Transmission* (`15s`) + *Against the Mountain Wind* (`30s`), and couple active output speed/torque into `CoupledGearBellowsAutomationTarget` while safely disengaging if output drops or jams.

4. **Barometric Tube & Boiling Simulation (`src/barometric/`)**:
   - `BarometricConfiguration.ts`, `AtmosphericPressureModel.ts`, `BoilingPointModel.ts`: Configure vented atmospheric pressure (`93.65 kPa` Level 1, `70.1 kPa` Level 2, within `50–110 kPa`, independent from bellows airflow and wind) and compute pressure-dependent water boiling points via the Antoine equation (`~97.81°C` Level 1, `~90.03°C` Level 2).
   - `WaterInventory.ts`: Enforces level water conservation (`3750 mL` Level 1, `3150 mL` Level 2 additive budget, `500 mL` max per tube, `+100 mL` refills, evaporation tracking, zero negatives/duplication).
   - `HeatTransferSystem.ts`, `SteamSystem.ts`, `BarometricTube.ts`: Step each tube independently via delta-time hearth heat transfer (`0.78` efficiency × valve %), ambient cooling scaled by alpine environmental heat-loss multiplier on Level 2, `initialValvePct: 0` on Level 2 to protect water prior to Phase 15, latent vaporization energy clamping at `T_boil`, cold-refill thermal mixing, automatic heat isolation when empty (`0 mL`), and 7 operating states (`cold`, `heating`, `near_boiling`, `boiling`, `cooling`, `low_water`, `empty`).
   - `MeasurementRecorder.ts`, `TubeController.ts`, `MountainExperimentValidator.ts`, `BarometricSimulation.ts`: Track `15s` (Level 1) or `20s` (Level 2, coupled with furnace, airflow, compound transmission, and `≥ 75%` wind-shield preconditions) consecutive stable boiling across all 3 tubes, validate boiling readings (`±1.0°C`), and expose `ReadOnlyHypsometerCalibrationData`.

5. **Hypsometer Calibration, Elevation Calculation & Comparative Analysis (`src/hypsometer/`, `src/elevation/`)**:
   - `LevelScientificConfiguration.ts`, `ColdSensorDriftModel.ts`, `HypsometerConfiguration.ts`, `HypsometerState.ts`, `ReferenceStandard.ts`, `MeasurementErrorModel.ts`, `CalibrationModel.ts`, `CalibrationController.ts`, `MeasurementValidator.ts`, `AdvancedMeasurementValidator.ts`, `MeasurementAnalyzer.ts`, `HypsometerInstrument.ts`: Model two-point calibration (`Ref A = 0.0°C`, `Ref B = 100.0°C`, `±0.30°C` tolerance) with level-scoped parameters (`+2.5°C` / `1.015` / `±0.15°C` / `3.0s` lag / `5.0s` hold on Level 1; `-4.2°C` cold-start drift with `6.0s` warmup + `+3.5°C` / `1.025` / `±0.20°C` / `4.0s` lag / `7.0s` hold on Level 2), duplicate-tube rejection, calibration invalidation propagation, and statistical analysis outputting `ReadOnlyElevationInputData` plus uncertainty-vs-confidence educational notes.
   - `ElevationConfiguration.ts`, `ElevationState.ts`, `AtmosphericPressureCalculator.ts`, `ElevationCalculator.ts`, `UncertaintyCalculator.ts`, `ElevationAccuracyEvaluator.ts`, `ScientificObservationJournal.ts`, `ComparativeExperimentAnalyzer.ts`, `ScientificComparisonController.ts`, `HighAltitudeExperimentController.ts`, `ElevationController.ts`: Convert validated mean boiling temperature to atmospheric pressure (Antoine) and elevation (ISA standard atmosphere), propagate and sort `T ± u` bounds, hide reference elevation until Stage F submission, evaluate level-scoped accuracy tiers (`100 / 200 / 300 m` Level 1; `75 / 150 / 250 m` Level 2), reject invalid Level 2 submissions from the permanent 12-entry journal, compare actual Foothill Forge vs High Ridge Hearth records without fabricating missing data, and clear dependent results if upstream calibration drifts.

6. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`, `src/objects/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer`, `HighRidgeEnvironmentRenderer`, `BellowsRig`, `GearPlaceholder`, `PipeAssembly`, `Workbench`, `Furnace`, `CharcoalStorage`, and `LightingRenderer` render both the sheltered Foothill workshop and the exposed alpine High Ridge Hearth (including multi-shaft copper/brass Level 2 compound gear assembly, condition status badge, stress vibration, alpine frost rims & dense cold-air steam wisps on barometric columns, cyan cold-drift sensor stud on the workbench hypsometer, snow peaks, frozen casement, Wind Shield shutter, Weather Station anemometer), pooled particles (`EmberPool`, `EnvironmentalParticlePool` with snow & wind streaks, `SmokePool`), contextual nameplates, and optional `CollisionDebugRenderer` wireframe overlay on `F3`.

7. **Collision, Interaction, Input, Audio & Persistence (`src/physics/`, `src/interaction/`, `src/input/`, `src/audio/`, `src/utils/`)**:
   - `CollisionManager` (`CollisionSystem` facade) switches between `FORGE_*` and `HIGH_RIDGE_*` room colliders, one-way elevated platforms, and trigger zones while enforcing `ensureSafePosition()` anti-trapping guarantees.
   - `InteractionManager` (`InteractionSystem` adapter) manages level-specific `FORGE_WORKSTATIONS` (8 stations) or `HIGH_RIDGE_WORKSTATIONS` (10 stations, adding `wind-shield-control` and `mountain-weather-station`), priority + distance + availability proximity scoring, `Q` overlapping-target switching, remote inspection vs range-gated physical activation (`E` / `Space`).
   - `InputManager` ignores key-hold repeats (`event.repeat`) on single-press actions (`E`, `Q`, `Space`, `Escape`, `F3`), suppresses browser `F3` search popups, and clears held keys on `window.blur`.
   - `AudioManager` synthesizes Web Audio API airflow-scaled hearth/duct & alpine wind ambience, wind-shield adjustments, gust & cold-exposure warnings, gear/lubrication/jam-clear/stress-warning cues, fire crackles, bellows rushes, barometric/hypsometer/elevation cues, Summit Master's Trial stage & grand campaign victory suites, ending scene transitions, and UI/foley cues.
   - `storage.ts` validates schema `v4` multi-level `SaveData` (`levelStates` per level, `environmentState`, `frozenHearthHoldSeconds`, `mountainWindHoldSeconds`, clamped `heatState`, `airflowState`, Level 1/2 `mechanicalState` including condition/stress/lubricant/warmup, `barometricState`, `hypsometerState` with `coldDrift`, `elevationState`, `comparisonState`, `performanceState`, `trialState`, `summitTrialState`, `progressionState` including `latestLevel2Result` and `gameCompletionState`) while migrating `schemaVersion === 1..3` (Phases 2–15) saves cleanly (resuming completed Phase 15 Level 2 saves at Objective 51), stripping inconsistent/fabricated Level 2 or `gameCompleted` flags lacking verified Level 1 + Level 2 records, plus `GameSettings` in `localStorage`.

---

## 2. Phase 7–9 Charcoal, Airflow & Draft Balancing Rules

| Parameter | Default Value | Rule / Guarantee |
| :--- | :--- | :--- |
| Charcoal Storage Supply | `100` initial / `100` max | Finite reserve; prevents negative values and rejects collection at `0`. |
| Player Carrying Capacity | `0` initial / `20` max | Collected in `+5` unit scoops (`collectBatchSize`); excess rejected cleanly. |
| Furnace Fuel Capacity | `0` initial / `40` max | Loaded from inventory in `+10` unit batches (`loadBatchSize`); excess stays in inventory. |
| Minimum Ignition Fuel | `2` units | `Ignite Furnace` is disabled below `2` units with an explicit reason string. |
| Base Fuel Burn Rate | `0.38` units/s (`0.6×` during ignition) | Multiplied by `fuelConsumptionMultiplier` (`0.60×`–`1.85×` by airflow); zero burn when paused/unlit. |
| Passive Chimney Draft | `40%` (`Moderate` baseline) | Unpumped airflow decays smoothly at `3.0%/s` toward `40%`. |
| Manual Bellows Pump | `+12%` airflow, `0.6s` cooldown | `0.18s` compression + `0.42s` expansion cycle; repeat-held keys ignored; locked while gear-coupled. |
| Draft Vent Opening | `0–100%` (default `100%`) | `effectiveAirflowPct = generatedAirflowPct × (draftOpeningPct / 100)`. |
| Conservation Invariant | `storage + carry + hopper + burned == 100` | No transfer path creates or destroys charcoal; restart resets all defaults cleanly. |

---

## 3. Airflow Combustion Curves & Thermal Simulation (`src/heat/`)

Temperatures operate between `ambientTemperatureC = 25°C` (`-10°C` in Level 2) and `maxTemperatureC = 1200°C` (overheating `> 1000°C`), coupled with 5 airflow bands:

| Effective Airflow | Band | Combustion Efficiency | Fuel Burn Multiplier | Heat/Charcoal Index | Characteristic |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `0%` | Insufficient | `0.40×` | `0.60×` | `0.67` | Oxygen starved; heavy smoke, weak fire (`~450°C`). |
| `20%` | Low | `0.70×` | `0.80×` | `0.88` | Sub-optimal weak combustion (`~700°C`). |
| `40%` | Moderate | `1.00×` | `1.00×` | `1.00` | Natural chimney draft (`~904°C` peak on 20 units). |
| `70%` | **Optimal (`60–80%`)** | **`1.25×`** | **`1.15×`** | **`1.087`** | **Peak efficiency; steady `850–950°C` equilibrium.** |
| `90–100%` | Excessive (`>80%`) | `1.50–1.56×` | `1.72–1.85×` | `0.84–0.87` | Severe charcoal waste & `>1000°C` overheating risk. |

When burning (`isBurning && fuelRatio > 0`):
```text
effectiveAirflowPct = generatedAirflowPct * (draftOpeningPct / 100)
fuelFactor          = 0.84 + 0.28 * clamp(fuelRatio, 0, 1)
heatGain            = (baseHeatGenerationCPerSec * fuelFactor * combustionEfficiency + ignitionBoost) * thermalEfficiency
heatLoss            = max(0, T - ambientTemperatureC) * activeCoolingCoefficient * flueCoolingMultiplier * environmentalHeatLossMultiplier
T_next              = clamp(T + (heatGain - heatLoss) * dt, ambientTemperatureC, 1200)
```
When unlit (`!isBurning`) or out of fuel (`fuelRatio <= 0`), `heatGain` is strictly `0` regardless of airflow; only passive cooling back toward `ambientTemperatureC` applies (`coolingRate = max(12, excess * 0.055)`).

---

## 4. Phase 8 & Phase 14 Mechanical Transmission, Compound Shafts & Stress (`src/mechanics/`)

All gear mechanics use a simplified gameplay simulation (`PITCH_MODULE_PX = 2.5`, simulated torque units, and strict energy conservation `P_out <= P_in`):

```text
pitchRadiusPx          = (teeth * PITCH_MODULE_PX) / 2
outputRpm              = -inputRpm * (driverTeeth / drivenTeeth)
stageRatio             = drivenTeeth / driverTeeth
compoundRatio          = product(stageRatio_i)
totalEfficiency        = pow(0.90, meshCount)
outputTorqueUnits      = inputTorqueUnits * compoundRatio * totalEfficiency * branchPowerShare
bellowsCadenceHz       = (outputRpmMagnitude * strokesPerOutputRevolution) / 60
automatedAirflowCeiling = clamp(64 + outputRpmMagnitude * 0.65, 40, 100)
```

- **Level 1 Puzzle Geometry (`(45, 75, 90) px` triangle)**:
  - `input-shaft` (`12T`, `r=15px`) → `mid-primary`/`mid-compound` (`24T`, `r=30px`) → `output-shaft` (`36T`, `r=45px`) yields `+20.0 RPM CW`, `3.00:1`, `81%`, `29.16` simulated torque units, `0.333 Hz` cadence (`10s` solve).
- **Level 2 Compound Puzzle (`The Frozen Transmission`, `15s` hold)**:
  - Input `60 RPM CW / 12 torque units` across `l2-input`, coaxial countershaft (`l2-counter-front` + `l2-counter-rear`), `l2-intermediate`, `l2-output`, and `l2-aux-branch`, requiring `15–25 RPM CW`, `≥ 25` simulated torque units, `≥ 2` meshes, and `≥ 1` coaxial compound shaft:
    - Example Solution A (`24T → 36T` front | `24T → 60T` rear): `16.0 RPM CW`, `36.45` torque units, `81.0%` eff (`P_out = 61.1 <= P_in = 75.4`).
    - Example Solution B (`12T → 48T` front | `48T → 36T` rear): `20.0 RPM CW`, `29.16` torque units, `81.0%` eff.
    - Coupling `l2-aux-branch` splits shaft power proportionally (`36.45 u → 29.16 u` main + `20%` aux) with `P_total <= P_in` and zero torque duplication.
- **Mechanical Stress & Discrete Maintenance**: Stress responds deterministically to overspeed, branch/thermal load, cold-start drag (`-10°C`), low lubrication, and invalid configurations (`Normal`, `Under Load`, `High Stress`, `Critical`, `Jammed`). Jams auto-halt the drive safely without permanent damage and clear once stopped; players start with `5` discrete lubricant charges and remain able to solve Level 2 even at `0` charges.

---

## 5. Phase 9 Barometric Tube & Boiling Physics (`src/barometric/`)

All three glass columns (`tube-left` "A", `tube-center` "B", `tube-right` "C") are vented to atmospheric pressure (`93.65 kPa` Level 1 / `70.1 kPa` Level 2, independent from bellows airflow pressure):

```text
P_mmHg             = P_kPa * 7.500616827
T_boil_C           = 1730.63 / (8.07131 - log10(P_mmHg)) - 233.426
incomingHeatRate   = max(0, furnaceTempC - tubeTempC) * furnaceGainPerDegreeC * heatTransferEfficiency * thermalEfficiency * (isLit ? 1.0 : 0.3) * (valvePct / 100)
ambientLossRate    = max(0, tubeTempC - ambientWaterTempC) * ambientLossPerDegreeC
netTempRate        = (incomingHeatRate - ambientLossRate) * heatCapacityFactor(waterMl)
```

- **Latent Boiling Clamp & Evaporation**: When `T_next >= T_boil_C` and `netHeat > 0`, water temperature clamps to `T_boil_C` (`97.8°C` at `93.65 kPa`, `90.0°C` at `70.1 kPa`) while excess thermal power converts liquid water into bubbles/steam (`evaporationRateMlPerSec` proportional to excess boil power).
- **Water Conservation Invariant**: `reservoirMl + tubeA + tubeB + tubeC + totalEvaporatedMl === levelBudgetMl` (`3750 mL` Level 1, `3150 mL` Level 2). Refills transfer `+100 mL` from reservoir (`500 mL` tube cap) using mass-weighted thermal mixing (`25°C` reservoir supply).
- **Automatic Empty Heat Isolation & 7 States**: Draining to `0 mL` immediately isolates the empty column from furnace heat (`isHeatIsolated = true`), zeroes steam/bubbles, and triggers warnings; tubes transition cleanly across `cold`, `heating`, `near_boiling`, `boiling`, `cooling`, `low_water` (`≤ 80 mL`), and `empty`.

---

## 6. Phase 10 Hypsometer Two-Point Calibration & Error Model (`src/hypsometer/`)

```text
rawReadingC       = quantize01(sensorTrueC * 1.015 + 2.5 + deterministicNoiseC)
correctedReadingC = quantize01((rawReadingC - estimatedOffsetC) / max(0.5, estimatedScaleFactor))
calibrationError  = correctedReadingC - certifiedReferenceTempC
```

- **Certified Reference Standards**: `Ref A = 0.0°C` (Triple-Point Ice Bath) and `Ref B = 100.0°C` (Hermetic Sea-Level Reference Bath), strictly decoupled from atmospheric boiling points. Both must verify within `±0.3°C` after the `3.0s` thermal response lag settles before `confirmCalibration()` succeeds.
- **Invalidation & Non-Destructive Measurement**: Moving Zero-Point Offset (`-10..+10°C`) or Scale Factor (`0.900..1.100`) automatically invalidates any verified reference shifted outside `±0.3°C` and rewinds affected calibration objectives without mutating barometric water temperatures or pressure.
- **Tube Stability & Statistics**: Measuring boiling `Tube A`, `Tube B`, and `Tube C` requires `calibrationConfirmed`, `≥ 50 mL` water, active stable boiling, settled `3.0s` lag, and `5.0s` consecutive stability hold. `MeasurementAnalyzer` outputs `Mean`, `Min`, `Max`, `Range`, `StdDev`, and `Uncertainty` via `ReadOnlyElevationInputData`.

---

## 7. Phase 11 Elevation Calculation & Standard Atmosphere Model (`src/elevation/`)

```text
P_mmHg = 10^(8.07131 - 1730.63 / (233.426 + T_mean))
P_kPa  = P_mmHg * 0.133322
h      = 44330 * [1 - (P_kPa / 101.325)^0.190263]
```

- **Strict Source Provenance**: `ElevationController` consumes only `ReadOnlyElevationInputData` (`meanBoilingTempC` / 3 tube readings and `uncertaintyC` / `stdDevC`) and never uses `atmosphericPressureKpa` to compute the player's pressure or elevation estimate.
- **Uncertainty Sorting & Accuracy**: Evaluates `h(T - u)` and `h(T + u)` and sorts `minElevationM <= maxElevationM` (lower boiling temperature implies higher altitude). Reference elevation (`~659.4 m` at `93.65 kPa`, `~3000.9 m` at `70.1 kPa`) stays concealed until Stage F submission, where submissions are scored (`≤100 m` Excellent, `≤200 m` Good, `≤300 m` Acceptable, `>300 m` Recalibration Required).

---

## 8. Range-Gated Equipment, Level Progression & Campaign Completion (`src/interaction/`, `src/progression/`)

- **Operational in Phase 16 (`110` Total Objectives)**:
  - **Level 1 (`level-01-foothill-forge`, 50 Objectives)**: All 7 operational stations (`charcoal-storage`, `cinder-hearth`, `bellows-assembly`, `coupled-gear-mechanism`, `barometric-tubes`, `hypsometer-instrument`, `blacksmith-workbench`) conclude with **The Forge Master's Trial** (`40/25/20/10/5` 100-point rubric; `Master of the Forge` / `Skilled Artificer` / `Apprentice Scientist`), unlocking Level 2.
  - **Level 2 (`level-02-high-ridge-hearth`, 60 Objectives)**: *The Frozen Hearth* (`1–11`), *The Frozen Transmission* (`12–21`), *Against the Mountain Wind* (`22–26`), *The Mountain Boiling Experiment* (`27–33`), *Precision in the Cold* (`34–43`), *The Height of the Mountain* (`44–50`), and **The Summit Master's Trial** (`51–60`, 5 stages / 14 authoritative validation gates evaluated by `SummitTrialValidator` without requiring the furnace to remain lit after a valid scientific submission).
  - **Level 2 Scoring & Campaign Mastery**: `Level2PerformanceScoreCalculator` weights Scientific Accuracy (`40`), Resource Efficiency (`20`), Mechanical Management (`15`), Environmental Adaptation (`10`), Objective Completion (`10`), and Time Efficiency (`5`) for `3★ Summit Master` (`90–100`), `2★ Mountain Artificer` (`70–89`), and `1★ Alpine Scientist` (`<70`). `GameCompletionController` and `OverallPerformanceAnalyzer` combine validated Level 1 and Level 2 best scores (`/200`, `/6★`, `/110` objectives) into 5 Overall Mastery Titles (`Grand Master of Ember`, `Master Hypsometrist`, `Distinguished Artificer`, `Mountain Scholar`, `Forge Explorer`), 20 permanent achievements, a 5-scene SVG Ending Sequence (`EndingSequenceController`), and a printable **Final Scientific Report** (`FinalScientificReportGenerator` + `@media print`) without fabricating missing survey stations.
  - **Independent Replay & Persistence**: Both levels support independent replay while preserving permanent completions, best scores, stars, achievements, player profile, lifetime statistics, bounded 50-run history, and personal records (`SAVE_SCHEMA_VERSION = 5` with Phase 2–16 migration); client-side save validation provides consistency protection rather than cryptographic security.
- **Phase 17 Analytics & Charting Architecture (`src/analytics/`, `src/ui/analytics/`)**:
  - `PlayerAnalyticsCoordinator` coordinates `PlayerProfileManager`, `LifetimeStatisticsTracker` (idempotent run/experiment/campaign keys), `GameplayHistoryManager` (50-run cap), `PersonalRecordManager`, `ScientificAnalyticsService`, `PerformanceFeedbackEngine` (deterministic rule-based diagnostics), `AnalyticsFilterController`, `AnalyticsDataAggregator`, and `CSVExportService` (formula-injection-protected downloads).
  - `AnalyticsChart.tsx` uses lightweight zero-dependency custom SVG charts rather than an external charting package to avoid React 19 peer issues and extra bundle weight while providing tooltips, responsive layouts, and toggleable accessible HTML data tables across all 12 visualizations.
- **Upcoming Phases (18–20)**:
  - `pressure-gauge` remains inspectable (`unavailable`), and future polish, background music, accessibility, balance, and release hardening continue in Phases 18–20.
