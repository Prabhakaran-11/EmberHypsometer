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
   - `LevelResourceConfiguration.ts` & `LevelObjectiveRegistry.ts`: Separate Level 1 (`FOOTHILL_FORGE_RESOURCES`, 50 objectives) and Level 2 (`HIGH_RIDGE_HEARTH_RESOURCES`, 11 *The Frozen Hearth* objectives, `80` charcoal storage, `20` carry, `40` hopper, `2400 mL` + `3 × 250 mL` additive `3150 mL` water budget, `1.25` heavy-iron firebox efficiency) cleanly with zero consumable carryover across levels.
   - `HeatConfiguration.ts` & `AirflowConfiguration.ts`: Centralized balancing constants (`DEFAULT_HEAT_CONFIG`, `DEFAULT_AIRFLOW_CONFIG`), `classifyHeatBand()`, `classifyAirflowBand()`, and piecewise curve interpolation (`interpolateAirflowCurve()`).
   - `FurnaceState.ts` & `AirflowState.ts`: Define `FurnaceOperatingState`, `BellowsCyclePhase` (`idle`, `compressing`, `expanding`), `ReadOnlyThermalTelemetry`, `ReadOnlyAirflowTelemetry`, `BarometricHeatTransferTarget`, and `CoupledGearBellowsAutomationTarget` interface.
   - `AirPressureSimulation.ts` & `CombustionModel.ts`: Model normalized workshop air pressure (`0..1`) from pumping impulses + duct backpressure and smooth airflow-dependent `combustionEfficiency`, `fuelConsumptionMultiplier`, `flueCoolingMultiplier`, and `charcoalEfficiencyIndex`.
   - `DraftController.ts` & `BellowsController.ts`: Manage adjustable `0–100%` draft vent opening, manual pumping impulse (`+12%`, `0.6s` cooldown) blocked while gear-coupled (`'gear_automated'`), automated crank-synchronized pulses via `triggerAutomatedPump()`, and leather compression ratio.
   - `CharcoalInventory.ts`, `FuelSystem.ts`, `ThermalSimulation.ts`, `FurnaceController.ts`, `AirflowSystem.ts`, `ResourceManager.ts`, and `HeatSystem.ts`: Step the single shared thermal + airflow + environment + mechanical + barometric + hypsometer + elevation loop, clamp resources strictly within level caps, detect essential charcoal exhaustion (`isEssentialResourcesExhausted()`), track authoritative fuel/water/event telemetry, migrate Phase 6–12 saves cleanly, and distinguish `reset()` (New Game) from `resetForReplay()`.

3. **Coupled Gear & Transmission Simulation (`src/mechanics/`)**:
   - `MechanicalConfiguration.ts`: Defines `PITCH_MODULE_PX = 2.5`, 4 interchangeable gear specs (`small` 12T `r=15px`, `medium` 24T `r=30px`, `large` 36T `r=45px`, `heavy` 48T `r=60px`), drive baseline (`60 RPM CW`, `12` simulated torque units, `90%` mesh efficiency), `(45, 75, 90) px` Broken Transmission geometry, initial conserved 6-gear allocation, and 4 progressive hints.
   - `Gear.ts`, `GearInventory.ts`, `GearSlot.ts`, `GearMesh.ts`: Conserve total gears (`installed + available === 6`) without duplication, model pitch radii `r = teeth × module / 2`, external mesh clearances, and simulated power index `ω × τ`.
   - `GearTrain.ts`, `MechanicalDrive.ts`, `TransmissionSystem.ts`: Solve connected graph topology (including rigid coaxial coupling between `mid-primary` & `mid-compound`), compute signed angular velocities, compound ratios, torque multiplication, and energy bounds, and detect `missing_gear`, `disconnected_transmission`, `gear_overlap`, `gear_jam`, `incorrect_direction`, `insufficient_torque`, `excessive_speed`, and `mechanical_overload`.
   - `GearPuzzleController.ts`, `BellowsDriveAdapter.ts`, `MechanicalSimulation.ts`: Manage `"The Broken Transmission"` `10s` run verification and adapt output shaft speed/torque into `CoupledGearBellowsAutomationTarget` cadence & airflow target.

4. **Barometric Tube & Boiling Simulation (`src/barometric/`)**:
   - `BarometricConfiguration.ts`, `AtmosphericPressureModel.ts`, `BoilingPointModel.ts`: Configure Foothill Forge's vented atmospheric pressure (`93.65 kPa` within `50–110 kPa`, independent from bellows airflow) and compute pressure-dependent water boiling points via the Antoine equation.
   - `WaterInventory.ts`: Enforces `3750 mL` total system water conservation (`3000 mL` reservoir + `3 × 250 mL` initial tubes, `500 mL` max per tube, `+100 mL` refills, evaporation tracking, zero negatives/duplication).
   - `HeatTransferSystem.ts`, `SteamSystem.ts`, `BarometricTube.ts`: Step each tube independently via delta-time hearth heat transfer (`0.78` efficiency × valve %), ambient cooling, latent vaporization energy clamping at `T_bp`, cold-refill thermal mixing, automatic heat isolation when empty (`0 mL`), and 7 operating states (`cold`, `heating`, `near_boiling`, `boiling`, `cooling`, `low_water`, `empty`).
   - `MeasurementRecorder.ts`, `TubeController.ts`, `BarometricSimulation.ts`: Track `15s` consecutive stable boiling across all 3 tubes, validate boiling readings (`±1.0°C`), and expose `ReadOnlyHypsometerCalibrationData` for Phase 10+.

5. **Hypsometer Calibration & Elevation Calculation (`src/hypsometer/`, `src/elevation/`)**:
   - `HypsometerConfiguration.ts`, `HypsometerState.ts`, `ReferenceStandard.ts`, `MeasurementErrorModel.ts`, `CalibrationModel.ts`, `CalibrationController.ts`, `MeasurementValidator.ts`, `MeasurementAnalyzer.ts`, `HypsometerInstrument.ts`: Model two-point calibration (`Ref A = 0.0°C`, `Ref B = 100.0°C`, `±0.3°C` tolerance, `3.0s` thermal lag), `5.0s` tube boiling stability holds, and statistical analysis outputting `ReadOnlyElevationInputData`.
   - `ElevationConfiguration.ts`, `ElevationState.ts`, `AtmosphericPressureCalculator.ts`, `ElevationCalculator.ts`, `UncertaintyCalculator.ts`, `ElevationAccuracyEvaluator.ts`, `ScientificObservationJournal.ts`, `ElevationController.ts`: Convert validated mean boiling temperature to atmospheric pressure (Antoine) and elevation (ISA standard atmosphere), propagate and sort `T ± u` bounds, hide reference elevation until Stage F submission, evaluate configurable accuracy tiers (`100 / 200 / 300 m`), maintain a 12-entry observation journal, and clear dependent results if upstream calibration drifts.

6. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`, `src/objects/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer`, `HighRidgeEnvironmentRenderer`, `BellowsRig`, `GearPlaceholder`, `PipeAssembly`, `Workbench`, `Furnace`, `CharcoalStorage`, and `LightingRenderer` render both the sheltered Foothill workshop and the exposed alpine High Ridge Hearth (snow peaks, valleys, frost casement, frozen casks, hanging lanterns, Wind Shield shutter, Weather Station anemometer), pooled particles (`EmberPool`, `EnvironmentalParticlePool` with snow & wind streaks, `SmokePool`), contextual nameplates, and optional `CollisionDebugRenderer` wireframe overlay on `F3`.

7. **Collision, Interaction, Input, Audio & Persistence (`src/physics/`, `src/interaction/`, `src/input/`, `src/audio/`, `src/utils/`)**:
   - `CollisionManager` (`CollisionSystem` facade) switches between `FORGE_*` and `HIGH_RIDGE_*` room colliders, one-way elevated platforms, and trigger zones while enforcing `ensureSafePosition()` anti-trapping guarantees.
   - `InteractionManager` (`InteractionSystem` adapter) manages level-specific `FORGE_WORKSTATIONS` (8 stations) or `HIGH_RIDGE_WORKSTATIONS` (10 stations, adding `wind-shield-control` and `mountain-weather-station`), priority + distance + availability proximity scoring, `Q` overlapping-target switching, remote inspection vs range-gated physical activation (`E` / `Space`).
   - `InputManager` ignores key-hold repeats (`event.repeat`) on single-press actions (`E`, `Q`, `Space`, `Escape`, `F3`), suppresses browser `F3` search popups, and clears held keys on `window.blur`.
   - `AudioManager` synthesizes Web Audio API airflow-scaled hearth/duct & alpine wind ambience, wind-shield adjustments, gust & cold-exposure warnings, fire crackles, bellows rushes, gear/barometric/hypsometer/elevation cues, victory/achievement fanfares, and UI/foley cues.
   - `storage.ts` validates versioned multi-level `SaveData` (`levelStates` per level, `environmentState`, `frozenHearthHoldSeconds`, clamped `heatState`, `airflowState`, `mechanicalState`, `barometricState`, `hypsometerState`, `elevationState`, `performanceState`, `trialState`, `progressionState`) compatible with Phases 2–12 saves, plus `GameSettings` in `localStorage`.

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

Temperatures operate between `ambientTemperatureC = 25°C` and `maxTemperatureC = 1200°C` (overheating `> 1000°C`), coupled with 5 airflow bands:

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
heatLoss            = max(0, T - ambientTemperatureC) * activeCoolingCoefficient * flueCoolingMultiplier
T_next              = clamp(T + (heatGain - heatLoss) * dt, 25, 1200)
```
When unlit (`!isBurning`) or out of fuel (`fuelRatio <= 0`), `heatGain` is strictly `0` regardless of airflow; only passive cooling back toward `25°C` applies (`coolingRate = max(12, excess * 0.055)`).

---

## 4. Phase 8 Simplified Mechanical Transmission & Bellows Automation (`src/mechanics/`)

All gear mechanics use a simplified gameplay simulation (`PITCH_MODULE_PX = 2.5`, simulated torque units rather than engineering N·m, and strict energy conservation `P_out <= P_in`):

```text
pitchRadiusPx          = (teeth * PITCH_MODULE_PX) / 2
outputRpm              = -inputRpm * (driverTeeth / drivenTeeth)
stageRatio             = drivenTeeth / driverTeeth
compoundRatio          = product(stageRatio_i)
totalEfficiency        = pow(0.90, meshCount)
outputTorqueUnits      = inputTorqueUnits * compoundRatio * totalEfficiency
bellowsCadenceHz       = (outputRpmMagnitude * strokesPerOutputRevolution) / 60
automatedAirflowCeiling = clamp(64 + outputRpmMagnitude * 0.65, 40, 100)
```

- **Puzzle 1 Geometry (`(45, 75, 90) px` triangle)**:
  - `input-shaft`: `(90, 155)` (`12T Small`, `r=15px`)
  - `mid-primary` & `mid-compound` (`shaft-intermediate` coaxial pair): `(115, 117.583)` (`45 px` from Input, `75 px` from Output)
  - `output-shaft`: `(180, 155)` (`36T Large`, `r=45px`, `90 px` from Input)
- **Primary Solution**: Mounting `Medium Gear (24T, r=30px)` on `mid-primary` produces two external meshes (`12T → 24T → 36T`), yielding `+20.0 RPM CW` (inside `15–30 RPM`), `3.00:1` compound ratio, `81%` efficiency, `29.16` simulated torque units (`≥20`), `0.333 Hz` bellows cadence, and `~68–77%` Optimal automated airflow.

---

## 5. Phase 9 Barometric Tube & Boiling Physics (`src/barometric/`)

All three glass columns (`tube-left` "A", `tube-center` "B", `tube-right` "C") are vented to Foothill Forge's atmospheric pressure (`93.65 kPa` default, independent from bellows airflow pressure), and elevation calculation remains deferred to Phase 10+:

```text
P_mmHg             = P_kPa * 7.500616827
T_boil_C           = 1730.63 / (8.07131 - log10(P_mmHg)) - 233.426
incomingHeatRate   = max(0, furnaceTempC - tubeTempC) * furnaceGainPerDegreeC * heatTransferEfficiency * thermalEfficiency * (isLit ? 1.0 : 0.3) * (valvePct / 100)
ambientLossRate    = max(0, tubeTempC - ambientWaterTempC) * ambientLossPerDegreeC
netTempRate        = (incomingHeatRate - ambientLossRate) * heatCapacityFactor(waterMl)
```

- **Latent Boiling Clamp & Evaporation**: When `T_next >= T_boil_C` and `netHeat > 0`, water temperature clamps to `T_boil_C` (`97.8°C` at `93.65 kPa`) while excess thermal power converts liquid water into bubbles/steam (`evaporationRateMlPerSec` proportional to excess boil power).
- **Water Conservation Invariant**: `reservoirMl + tubeA + tubeB + tubeC + totalEvaporatedMl === 3750 mL`. Refills transfer `+100 mL` from reservoir (`3000 mL` start, `500 mL` tube cap) using mass-weighted thermal mixing (`25°C` reservoir supply).
- **Automatic Empty Heat Isolation & 7 States**: Draining to `0 mL` immediately isolates the empty column from furnace heat (`isHeatIsolated = true`), zeroes steam/bubbles, and triggers warnings; tubes transition cleanly across `cold`, `heating`, `near_boiling`, `boiling`, `cooling`, `low_water` (`≤ 80 mL`), and `empty`.

---

## 6. Phase 10 Hypsometer Two-Point Calibration & Error Model (`src/hypsometer/`)

```text
rawReadingC       = quantize01(sensorTrueC * 1.015 + 2.5 + deterministicNoiseC)
correctedReadingC = quantize01((rawReadingC - estimatedOffsetC) / max(0.5, estimatedScaleFactor))
calibrationError  = correctedReadingC - certifiedReferenceTempC
```

- **Certified Reference Standards**: `Ref A = 0.0°C` (Triple-Point Ice Bath) and `Ref B = 100.0°C` (Hermetic Sea-Level Reference Bath), strictly decoupled from Foothill Forge's `93.65 kPa` atmospheric boiling point (`97.8°C`). Both must verify within `±0.3°C` after the `3.0s` thermal response lag settles before `confirmCalibration()` succeeds.
- **Invalidation & Non-Destructive Measurement**: Moving Zero-Point Offset (`-10..+10°C`) or Scale Factor (`0.900..1.100`) automatically invalidates any verified reference shifted outside `±0.3°C` and rewinds affected calibration objectives without mutating barometric water temperatures or pressure.
- **Tube Stability & Statistics**: Measuring boiling `Tube A`, `Tube B`, and `Tube C` requires `calibrationConfirmed`, `≥ 50 mL` water, active stable boiling, settled `3.0s` lag, and `5.0s` consecutive stability hold. `MeasurementAnalyzer` outputs `Mean`, `Min`, `Max`, `Range`, `StdDev`, and `Uncertainty` via `ReadOnlyElevationInputData` for Phase 11+.

---

## 7. Phase 11 Elevation Calculation & Standard Atmosphere Model (`src/elevation/`)

```text
P_mmHg = 10^(8.07131 - 1730.63 / (233.426 + T_mean))
P_kPa  = P_mmHg * 0.133322
h      = 44330 * [1 - (P_kPa / 101.325)^0.190263]
```

- **Strict Source Provenance**: `ElevationController` consumes only `ReadOnlyElevationInputData` (`meanBoilingTempC` / 3 tube readings and `uncertaintyC` / `stdDevC`) and never uses `atmosphericPressureKpa` to compute the player's pressure or elevation estimate.
- **Uncertainty Sorting & Accuracy**: Evaluates `h(T - u)` and `h(T + u)` and sorts `minElevationM <= maxElevationM` (lower boiling temperature implies higher altitude). Reference elevation (`~659.4 m` at `93.65 kPa`) stays concealed until Stage F submission, where submissions are scored (`≤100 m` Excellent, `≤200 m` Good, `≤300 m` Acceptable, `>300 m` Recalibration Required).

---

## 8. Range-Gated Equipment, Level 1 Completion & Upcoming Extensions (`src/interaction/`, `src/progression/`)

- **Operational in Phase 13**:
  - Level 1 stations (`charcoal-storage`, `cinder-hearth`, `bellows-assembly`, `coupled-gear-mechanism`, `barometric-tubes`, `hypsometer-instrument`, `blacksmith-workbench`) remain fully operational with Level 1 thermal & progression behavior unchanged.
  - Level 2 (`level-02-high-ridge-hearth`) is unlocked and playable post-Level 1, adding `wind-shield-control` (`FurnaceWindShield`) and `mountain-weather-station` (`MountainWeatherStation`) alongside the 11-step *The Frozen Hearth* trial.
- **Upcoming Phases (14–20)**:
  - `pressure-gauge` remains inspectable (`unavailable`), and High Ridge Hearth full barometric/hypsometer/elevation completion & Level 2 completion scoring proceed in subsequent phases (`completedLevelIds` does not yet mark Level 2 completed).
