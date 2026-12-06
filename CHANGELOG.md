# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

## [0.8.0] - Phase 08: Coupled Gear Mechanism

### Added
- **Coupled Mechanical Simulation (`src/mechanics/`)**: Added `MechanicalConfiguration.ts`, `Gear.ts`, `GearInventory.ts`, `GearSlot.ts`, `GearMesh.ts`, `GearTrain.ts`, `MechanicalDrive.ts`, `TransmissionSystem.ts`, `GearPuzzleController.ts`, `BellowsDriveAdapter.ts`, and `MechanicalSimulation.ts`. Implemented conserved gear inventory (`12T Small`, `24T Medium`, `36T Large`, `48T Heavy`, `PITCH_MODULE_PX = 2.5`), simplified gameplay meshing math (`ω_out = -ω_in × Z_in / Z_out`, `ratio = Z_out / Z_in`, `τ_out = τ_in × ratio × 0.90` simulated torque units, `P_out <= P_in`), coaxial intermediate countershaft coupling, and automatic fault classification (`missing_gear`, `disconnected_transmission`, `gear_overlap`, `gear_jam`, `incorrect_direction`, `insufficient_torque`, `excessive_speed`, `mechanical_overload`).
- **Broken Transmission Puzzle & Interactive Gear Control Panel (`GearControlPanel.tsx`)**: Added Foothill Forge Puzzle 1 (`(45, 75, 90) px` shaft spacing triangle bridging `60 RPM CW / 12 torque units` Input Drive to Output Bellows Shaft requiring `15–30 RPM CW`, `≥20` simulated torque units, and `10s` continuous run). Built `GearControlPanel.tsx` with interactive rotating SVG schematic (toothed gears, clearance/overlap indicators, direction badges, hand-crank, bellows linkage), click-to-select & HTML5 drag-and-drop placement across all 4 mounting slots (`Input`, `Mid Front`, `Mid Rear Coaxial`, `Output`), live telemetry, `Start/Stop Drive`, `Engage/Disengage Transmission`, `Test Train`, `Reset Puzzle`, and 4 progressive hints.
- **Gear-Driven Bellows Automation & Objectives 14–21 (`HeatSystem`, `AirflowSystem`, `BellowsController`, `BellowsControlPanel`, `ForgeOverlay`)**: Connected engaged transmission output through `BellowsDriveAdapter` to drive automatic speed-dependent bellows pumping (`0.333 Hz` at `20 RPM` settling around `68–77%` Optimal airflow), disabled manual pumping with clear status banners while automated, extended Foothill Forge tutorial to **21 objectives** (`14–21`), and kept `ForgeOverlay` + `HowToPlayModal` synchronized.
- **Synchronized Canvas, Procedural Audio & Save Persistence**: Updated `GearPlaceholder.ts` (live installed tooth counts/radii/angles, `EMPTY` shaft hub, bellows linkage collar, jam/overload shake), `BellowsRig.ts` (coupling indicator), `AudioManager.ts` (gear place/remove, crank start, engage/disengage, RPM-scaled ticks, jam/overload/success alerts), `PlayerController.ts` (gameplay input lock while gear modal open), `InteractionManager.ts` (`coupled-gear-mechanism` operational), `constants.ts` (`v0.8.0`), and `storage.ts` (`SavedMechanicalState` validation & zero-duplication checks, backwards-compatible with Phases 2–7 saves).

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified conserved 6-gear zero-duplication inventory, exact primary solution (`12T → 24T → 36T` = `+20.0 RPM CW`, `3.00:1`, `81%`, `29.16` torque units, `10s` solve), all failure detections (`gear_overlap`, `gear_jam`, `incorrect_direction`, `mechanical_overload`, `excessive_speed`, `insufficient_torque`, `disconnected_transmission`), coupled `HeatSystem` automatic bellows operation & manual pump locking across full Objectives `1–21` completion (`927.8°C`, `71.7%` airflow), Phase 6/7/8 backwards-compatible & corrupted save handling, pause gating, and `AudioManager` Phase 8 cues via Node + esbuild verification assertions.
- Automated headless browser visual rendering, DOM drag-and-drop dispatch, and Web Audio speaker output tests could not be run in this container because no browser binary is installed.

## [0.7.0] - Phase 07: Bellows and Airflow Management

### Added
- **Airflow, Pressure, Draft & Combustion Simulation (`src/heat/`)**: Added `AirflowConfiguration.ts`, `AirflowState.ts`, `AirPressureSimulation.ts`, `CombustionModel.ts`, `DraftController.ts`, `BellowsController.ts`, and `AirflowSystem.ts`, and integrated them into `ThermalSimulation.ts`, `FurnaceController.ts`, `ResourceManager.ts`, and `HeatSystem.ts`. Implemented manual pumping (`+12%` airflow, `0.6s` cycle cooldown, `compressing`/`expanding`/`idle` phases), `3%/s` decay toward `40%` passive natural chimney draft, `0–100%` furnace draft vent control (`effectiveAirflowPct = generatedAirflowPct × draftOpeningPct / 100`), normalized workshop air pressure (`0..1`), smooth piecewise combustion/fuel/flue curves across 5 airflow bands (`Insufficient`, `Low`, `Moderate`, `Optimal`, `Excessive`), and a `CoupledGearBellowsAutomationTarget` stub for future gear coupling.
- **Bellows Control Panel & Extended HUD (`src/ui/`)**: Created `BellowsControlPanel.tsx` featuring an animated SVG mechanical bellows & damper schematic, analog SVG airflow gauge (`0–100%`) with `60–80%` Optimal and `>80%` Excessive zones, normalized workshop air pressure bar, combustion efficiency (`×`) & charcoal burn rate (`u/s`) readouts, `0–100%` draft slider with `0%/50%/100%` presets, `Pump Bellows (Space)` with cooldown progress, and `Close (Esc)`. Extended `ForgeOverlay.tsx` with live airflow/efficiency/burn HUD metrics + tooltips, **13-step Foothill Forge tutorial objectives** (`8–13`) with strict consecutive reset hold bars (`10s` Optimal airflow, `15s` `850–950°C` + `60–80%` airflow equilibrium), hysteresis warnings, and updated `HowToPlayModal.tsx`.
- **Dynamic Mechanical Animations & Procedural Audio**: Upgraded `BellowsRig.ts` (handle lever tilt, linkage rod, leather compression/expansion, tuyere duct airflow pulses, vibration, and rotating damper vane), `Furnace.ts` (airflow-reactive flames, firebox glow, and moving side shutter), `ForgePreviewScene.ts` (airflow-scaled ember/spark/smoke emission and bellows nameplate status), and `AudioManager.ts` (`playBellowsCompress`, `playBellowsExpand`, `playDraftVentMove`, `playExcessiveAirflowWarning`, and airflow-scaled ambient duct rush/crackle).
- **Controls, Range Gating & Save Persistence (`GameEngine.ts`, `InteractionManager.ts`, `PlayerController.ts`, `storage.ts`)**: Marked `bellows-assembly` `operational`, added range-gated `pumpBellows` / `setDraftOpening` actions, allowed `Space` pumping even after adjusting slider/buttons, paused airflow decay and fuel burn when paused or tab-hidden, bumped version to `0.7.0`, and extended `SaveData.heatState` with clamped optional `airflowState` while keeping Phase 2–6 saves backwards compatible (including resuming completed Phase 6 Objective 7 saves cleanly into Objective 8).

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified bellows proximity, manual pump impulse & `0.6s` cooldown/repeat gating, airflow decay to `40%`, `0–100%` draft vent modulation, smooth combustion/fuel curves & Optimal vs Excessive charcoal efficiency (`1.087 > 0.848`), zero heat when unlit or out of fuel, full Objectives `1–13` completion (with strict consecutive hold resets and `completedLevelIds` remaining empty), overheating `>1000°C`, level restart reset, Phase 6 backwards-compatible & clamped Phase 7 `SaveData` persistence, Phase 5 collision/remote-gating regressions, and `AudioManager` Phase 7 cues via Node + esbuild verification assertions.
- Automated headless browser visual rendering, live keyboard DOM event dispatch, and Web Audio speaker output tests could not be run in this container because no browser binary is installed.

## [0.6.0] - Phase 06: Cinder Hearth and Heat Management

### Added
- **Heat Simulation & Charcoal Resource Modules (`src/heat/`)**: Added `HeatConfiguration.ts`, `FurnaceState.ts`, `CharcoalInventory.ts`, `FuelSystem.ts`, `ThermalSimulation.ts`, `FurnaceController.ts`, `ResourceManager.ts`, and `HeatSystem.ts` implementing strict charcoal conservation (`100` storage, `20` carry cap, `40` furnace hopper cap, `2` min ignition fuel), 7 operating states (`cold`, `igniting`, `heating`, `stable`, `overheating`, `cooling`, `fuel_depleted`), thermal bands (`25–1200°C`, overheating `>1000°C`), configurable `thermalEfficiency`, read-only telemetry, and a decoupled `BarometricHeatTransferTarget` interface for Phase 7+ barometric coupling.
- **Furnace Control Panel & Resource HUD (`src/ui/`)**: Created `FurnaceControlPanel.tsx` featuring a custom SVG analog temperature dial (`25–1200°C`) with `850°C` target marker and `>1000°C` danger zone, digital temperature/`°C/s` readout, fuel hopper meter, `Load Charcoal`, `Ignite Furnace`, `Extinguish Furnace`, `Close`, and disabled-action explanations. Upgraded `ForgeOverlay.tsx` with a live Resource Management HUD (hearth temperature, heat meter, fuel meter, carry count, storage count, operating status, 7-step tutorial objective tracker with `10s` hold bar at `850°C`, and contextual warnings) and updated `HowToPlayModal.tsx`.
- **Dynamic Fire, Charcoal Pile, Lighting & Procedural Audio**: Connected live furnace temperature, fuel ratio, and operating state to `Furnace.ts` (dark cold coals through intense overheating flames), `CharcoalStorage.ts` (remaining fuel heap scaling), `ForgePreviewScene.ts` (dynamic ember/spark/smoke emission rates and contextual nameplates), `LightingRenderer.ts` (ambient readability when cold + dynamic hearth bloom), and `AudioManager.ts` (charcoal collect/load, ignite, extinguish, fuel depleted, overheat warning, objective complete, and state-scaled fire crackle).
- **Range-Gated Interaction & Save Persistence (`GameEngine.ts`, `InteractionManager.ts`, `storage.ts`)**: Marked `cinder-hearth` and `charcoal-storage` as `operational`, restricted physical transfers and furnace controls to in-range interaction while preserving remote inspection, paused thermal/fuel updates during `PAUSED` and `visibilitychange`, and extended `SaveData` with validated/clamped `heatState` (backwards compatible with Phases 2–5 saves).

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified charcoal capacity/conservation limits, ignition fuel threshold, heating trajectory (`20` charcoal peaking at `902°C` and completing the 7-step `850°C` `10s` hold tutorial without marking Level 1 completed), `40` charcoal overheating (`>1000°C`), cooling back to `25°C` ambient on fuel depletion or extinguish, level reset, `SaveData.heatState` persistence/clamping/legacy compatibility/corruption detection, Phase 5 collision & remote-gating regressions, and `AudioManager` Phase 6 cues via Node + esbuild verification assertions.
- Automated headless browser visual rendering, live keyboard DOM event dispatch, and Web Audio speaker output tests could not be run in this container because no browser binary is installed.

## [0.5.0] - Phase 05: Collision and Interaction System

### Added
- **Reusable AABB Collision & Trigger Modules (`src/physics/`)**: Added `BoundingBox.ts`, `Collider.ts`, `TriggerZone.ts` (`TriggerTracker`), `CollisionResolver.ts`, and `CollisionManager.ts` supporting 6 collision categories (`player`, `solid_environment`, `interactive_equipment`, `decorative`, `trigger_zone`, `puzzle_mechanism`), zero-penetration resolution, elevated one-way platform support, and `ensureSafePosition()` anti-trapping guarantees while keeping `CollisionSystem.ts` as a backwards-compatible facade.
- **Reusable Interaction System (`src/interaction/`)**: Added `InteractionTypes.ts` and `InteractionManager.ts` (with `InteractionSystem.ts` preserved as a thin adapter) managing all 8 forge workstations across 8 interaction states (`idle`, `nearby`, `selected`, `interacting`, `active`, `locked`, `unavailable`, `completed`), priority + nearest-distance proximity detection, `Q` overlapping-target switching, distance-gated `Space` activation (`out_of_range` / `locked` / `unavailable`), remote inspection via mouse/`Prev`/`Next`, and `registerFutureMechanismStub()` factories for `puzzle_ring`, `control_lever`, `mechanical_valve`, `calibration_node`, and `charcoal_draft`.
- **Interaction Visuals, Audio & F3 Debug Overlay**: Added damped copper/amber highlight transitions, floating diamond prompts, `[E] Inspect` / `[Q] Switch` / `[Space] Test` / `[Space] Locked` / `Remote Inspection` nameplates in `ForgePreviewScene.ts`; added `playEquipmentSelect`, `playLockedMechanism`, `playPanelOpen`, and `playPanelClose` in `AudioManager.ts`; added `CollisionDebugRenderer.ts` toggled via `F3`; added held-key repeat suppression (`event.repeat`) and `F3` default-action prevention in `InputManager.ts`.
- **Equipment Information Panel & Controls (`GameEngine`, `ForgeOverlay`, `HowToPlayModal`)**: Upgraded `ForgeOverlay` with equipment name, interaction status, purpose, availability/lock notice, `Switch (Q)` button for overlapping zones, and `Close` button (`Esc` closes active panel before pausing); updated `HowToPlayModal` for Phase 5 controls.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified AABB math, `TriggerTracker` enter/stay/exit events without duplicates, `CollisionManager`/`CollisionResolver` wall/solid/platform collision and anti-trapping resolution, `InteractionManager` proximity/cycling/range-gating/locked-vs-unavailable outcomes/state transitions/future stubs, `InputManager` repeat filtering & `F3` handling, `AudioManager` Phase 5 cue methods, and backwards-compatible save loading via Node + esbuild verification assertions.
- Automated headless browser visual rendering, live keyboard DOM event dispatch, and Web Audio speaker output tests could not be run in this container because no browser binary is installed.

## [0.4.0] - Phase 04: Player Character and Movement

### Added
- **Playable Medieval Blacksmith Apprentice (`PlayerEntity`)**: Articulated side-view character wearing a leather blacksmith apron, medieval tunic with rolled-up sleeves, protective gauntlets, utility belt with brass buckle and tools, and brown leather boots, complete with a dynamic surface-aware ground shadow and hearth rim lighting.
- **Smooth Character Animation (`PlayerAnimationController`)**: Damped state-machine supporting `idle` (breathing & subtle arm sway), `walk` (stride-synchronized limbs & footstep callbacks), `jump`, `fall`, `land`, `inspect`, and `interact` transitions, honoring `reducedMotion`.
- **Movement, Collision & Physics (`PlayerController`, `CollisionSystem`)**: Delta-time acceleration/deceleration, gravity, jump impulse, floor and room boundary clamping, solid furnace pier and gear drive pedestal collision, one-way elevated platforms (charcoal bunker rim and workbench slab), and safe spawn/restart/restore position resolution.
- **Proximity Workstation Interaction (`InteractionSystem`)**: Context-sensitive proximity detection across all 8 workstations (`Cinder Hearth`, `Charcoal Storage`, `Bellows Assembly`, `Coupled Gear Mechanism`, `Barometric Tubes`, `Hypsometer Instrument`, `Pressure Gauge`, `Blacksmith Workbench`) with `E` inspection, `Space` mechanism availability notice, preserved mouse inspection, and `Prev` / `Next` HUD buttons.
- **Player Audio & HUD (`AudioManager`, `ForgeOverlay`, `HowToPlayModal`)**: Added procedural footsteps, jump, land, and mechanism-unavailable cues; updated `ForgeOverlay` with nearby equipment prompts, mechanism status notices, and a compact keyboard control guide; updated `HowToPlayModal` for Phase 4 controls.
- **Backwards-Compatible Save Persistence (`storage.ts`)**: Extended `SaveData` with optional validated `playerState` (`x`, `y`, `facing`) so continuing restores safe apprentice position while preserving compatibility with existing Phase 2/3 saves.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified horizontal movement, facing orientation, gravity, jumping, `jump`/`fall`/`land`/`inspect`/`interact` state transitions, wall/solid/platform collision, safe spawn clamping, all 8 workstation proximity zones, backwards-compatible save validation/corruption handling, and player audio methods via Node + esbuild verification scripts.
- Automated headless browser visual rendering, live keyboard DOM event dispatch, and Web Audio speaker output tests could not be run in this container because no browser binary is installed.

## [0.3.0] - Phase 03: Game Environment and Background

### Added
- **Layered Blacksmith Bellows Room**: Transformed `ForgePreviewScene` and `ForgeEnvironmentRenderer` into a multi-layered side-view forge featuring a distant twilight casement vista, stone masonry walls, oak support beams, riveted iron catwalk (`buildIronPlateTexture`), wall tool rack, swaying hanging chains, and foreground iron framing.
- **Detailed Equipment & Mechanical Animations**: Added `CharcoalStorage` and upgraded `Furnace` (multi-tongue animated flames, coal mounds, cast shadows, heat shimmer), `BellowsRig` (idle bellows breathing + air-blast tuyere + pull chain), `PipeAssembly` (vibrating copper steam manifold, bubbling `Barometric Tubes`, oscillating `Pressure Gauge`), `Workbench` (anvil, tools, and `Hypsometer Instrument`), and `GearPlaceholder` (3-gear meshing train + vertical reciprocating shaft).
- **5-Type Object-Pooled Particles & Dynamic Lighting**: Added `EnvironmentalParticlePool` (`spark`, `dust`, `ash`) alongside `EmberPool` and `SmokePool`, stepped via `ParticlePhysics.updateAtmospheric()`, plus volumetric light shafts, localized warm equipment lighting, and corner vignette in `LightingRenderer`.
- **8 Inspectable Workstations & Minimal HUD**: Registered all 8 priority-resolved workstations in `FORGE_WORKSTATIONS`, canvas corner-bracket hover/selection highlights, and `ForgeOverlay` inspection bar with accessible `Prev` / `Next` / `Clear` cycling.
- **Environmental Audio Cues**: Extended `AudioManager` with simulation/pause gating, periodic mechanical gear ticks, bellows puff, charcoal shift, and metallic station interaction chimes.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`), production build (`npm run build`), and Node + esbuild verification scripts.

## [0.2.0] - Phase 02: Main Menu and Game Navigation

### Added
- **Cinematic Main Menu**, full menu navigation (**New Game**, **Continue**, **Level Selection**, **How to Play**, **Settings**, **Pause Menu**, **Exit**), versioned `localStorage` save/settings validation, and throttled UI audio cues.

## [0.1.0] - Phase 01: Game Foundation and Architecture

### Added
- Initialized modular TypeScript architecture, 1280 × 720 HTML5 Canvas engine loop, initial blacksmith forge preview environment, basic main menu, and project documentation.
