# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, bellows and draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 7 of 20 — Bellows and Airflow Management (Completed & Validated)
- **Version**: `0.7.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, hearth/duct ambience, bellows compress/expand & furnace SFX
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── heat/         # Heat & Airflow simulation: HeatConfiguration, AirflowConfiguration, AirflowState, AirPressureSimulation, CombustionModel, DraftController, BellowsController, AirflowSystem, FurnaceState, CharcoalInventory, FuelSystem, ThermalSimulation, FurnaceController, ResourceManager, HeatSystem
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── objects/      # PlayerEntity, PlayerAnimationController, dynamic Furnace, BellowsRig, CharcoalStorage & pooled particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic fire & airflow effects)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel, BellowsControlPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings, heatState & airflowState)
```

See `docs/ARCHITECTURE.md` for thermal and airflow simulation formulas, combustion curves, charcoal conservation rules, draft vent mechanics, furnace operating states, and extension patterns.

## Phase 7 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (jump onto the Charcoal Storage bunker to reach the overhead **Bellows Assembly** or onto Blacksmith Workbench for elevated gauges)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) at **Charcoal Storage**, toggles **Furnace Controls** at **Cinder Hearth**, toggles **Bellows & Draft Controls** at **Bellows Assembly**, or inspects non-operational fixtures (mouse / `Prev` / `Next` allow remote inspection only without operating mechanisms)
- **Pump Bellows / Activate Mechanism**: `Space` — pumps the **Bellows Assembly** manually (`0.6s` mechanical cycle cooldown; repeat-hold ignored) when in range, or tests/reports locked/unavailable status for upcoming phases
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Close Panel / Pause**: `Escape` (closes active Furnace/Bellows/Equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 7 Features

- **Bellows & Airflow Simulation (`src/heat/`)**: Manual pumping (`+12%` airflow impulse, `0.6s` cooldown, `compressing`/`expanding`/`idle` cycle), continuous airflow decay (`3%/s` toward `40%` passive chimney draft), normalized workshop air pressure (`AirPressureSimulation`), adjustable `0–100%` furnace draft vent (`effectiveAirflowPct = generatedAirflowPct × draftOpeningPct / 100`), smooth piecewise combustion & fuel-burn curves (`CombustionModel`), and a `CoupledGearBellowsAutomationTarget` stub reserved for Phase 8+.
- **Optimal Efficiency vs Excessive Waste**: Peak heat-per-charcoal efficiency occurs in the **Optimal (60–80%)** airflow band (`1.25×` combustion vs `1.15×` fuel burn = `1.087` efficiency index), whereas **Excessive (>80%)** airflow surges fuel burn (`1.65–1.75×`, `0.848` efficiency index) and pushes the hearth above `1000°C` into overheating.
- **Bellows Control Panel & Extended HUD (`BellowsControlPanel.tsx`, `ForgeOverlay.tsx`)**: Animated SVG mechanical bellows & damper schematic, analog SVG airflow gauge (`0–100%`) with Optimal & Excessive arcs, normalized workshop pressure meter, live combustion efficiency (`×`) & charcoal burn rate (`u/s`), `0–100%` draft slider + `0%/50%/100%` presets, `Pump Bellows` button, extended **13-step Foothill Forge tutorial** (including consecutive `10s` Optimal airflow hold and `15s` `850–950°C` + `60–80%` airflow equilibrium hold), and threshold-hysteresis warnings.
- **Dynamic Workshop Visuals, Audio & Persistence**: `BellowsRig` animates handle tilt, connecting rod, pleated leather compression/expansion, tuyere airflow pulses, vibration, and rotating damper plate; `Furnace` & `ForgePreviewScene` scale flame size/color, firebox glow, and ember/spark/smoke emission dynamically by effective airflow; `AudioManager` adds bellows compress/expand, draft vent movement, excessive airflow warnings, and airflow-scaled duct rush; `storage.ts` persists validated/clamped `SavedAirflowState` with full backwards compatibility for Phase 2–6 saves.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
