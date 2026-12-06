# Ember Hypsometer — Architecture Overview

## 1. Runtime Layers

Ember Hypsometer separates deterministic Canvas simulation from React UI overlays:

1. **Engine & Player Control (`src/engine/`)**:
   - `GameEngine` owns all runtime subsystems, binds window/container resize + `beforeunload` + `visibilitychange` + `fullscreenchange` listeners, manages menu/pause/level-intro/furnace-panel/station/debug state, coordinates save/settings persistence, and exposes imperative navigation methods plus `subscribe()` for React UI synchronization.
   - `PlayerController` runs delta-time horizontal acceleration/deceleration, gravity, jump impulse, and keyboard action polling (`A`/`D` or arrows, `W`/Up, `E`, `Q`, `Space`), delegating spatial resolution to `CollisionManager`, proximity/interaction logic to `InteractionManager`, and pose blending to `PlayerAnimationController`.
   - `GameLoop` runs `requestAnimationFrame` with `performance.now()` delta-time computation clamped to `MAX_DELTA_TIME` (`0.05s`).
   - `GameStateManager` governs `MAIN_MENU`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`, `CONFIRM_NEW_GAME`, `CONFIRM_EXIT`, `EXITED`, `FORGE_PREVIEW`, and `PAUSED`, gating player gameplay controls and thermal simulation strictly to active unpaused `FORGE_PREVIEW`.
   - `SceneManager` handles scene registration and clean `onEnter()` / `onExit()` lifecycle switching between `menu-preview` and `forge-preview`.

2. **Heat & Charcoal Resource Simulation (`src/heat/`)**:
   - `HeatConfiguration.ts`: Centralized balancing constants (`DEFAULT_HEAT_CONFIG`) and `classifyHeatBand()` (`cold`, `low`, `moderate`, `high`, `optimal`, `overheating`).
   - `FurnaceState.ts`: Defines the 7 `FurnaceOperatingState` values, `ReadOnlyThermalTelemetry`, and `BarometricHeatTransferTarget` stub.
   - `CharcoalInventory.ts` & `FuelSystem.ts`: Enforce non-negative, capacity-clamped transfers between storage (`100` max), player inventory (`20` max, `+5` collect batch), and furnace hopper (`40` max, `+10` load batch).
   - `ThermalSimulation.ts`: Computes delta-time heating, cooling, normalized heat ratio, and net `°C/s` rate.
   - `FurnaceController.ts`: Enforces ignition fuel minimum (`2` units), ignition warm-up (`1.4s`), fuel depletion handling, and operating-state resolution.
   - `ResourceManager.ts` & `HeatSystem.ts`: Coordinate resource conservation, 7-step Foothill Forge tutorial objectives, deduplicated warning notifications, `BarometricHeatTransferTarget` telemetry output, and save/reset lifecycle.

3. **Rendering & Assets Layer (`src/rendering/`, `src/assets/`)**:
   - `CanvasScaler` fits a `1280 × 720` logical coordinate space inside any viewport while preserving 16:9 aspect ratio, scaling backing resolution by `devicePixelRatio` (capped at `2`), and translating pointer client coordinates back to logical space.
   - `ProceduralTextures` caches offscreen stone masonry, oak timber grain, and riveted iron plate canvases during initialization via `AssetRegistry`.
   - `ForgeEnvironmentRenderer`, `Furnace`, `CharcoalStorage`, and `LightingRenderer` render the layered workshop, reactive coal piles, temperature-driven chamber fire/bloom, pooled atmospheric particles, contextual nameplates, and optional `CollisionDebugRenderer` wireframe overlay on `F3`.

4. **Collision, Interaction, Input, Audio & Persistence (`src/physics/`, `src/interaction/`, `src/input/`, `src/audio/`, `src/utils/`)**:
   - `CollisionManager` (`CollisionSystem` facade) enforces room boundaries (`x: 68..1210`, `floorY: 595`, `minY: 56`), full solid obstacles, one-way elevated platforms, and `ensureSafePosition()` anti-trapping guarantees.
   - `InteractionManager` (`InteractionSystem` adapter) manages all 8 `FORGE_WORKSTATIONS`, priority + distance proximity detection, `Q` multi-target switching, remote inspection (mouse / `Prev` / `Next`) vs range-gated physical activation (`E` / `Space`).
   - `InputManager` ignores key-hold repeats (`event.repeat`) on single-press actions (`E`, `Q`, `Space`, `Escape`, `F3`), suppresses browser `F3` search popups, and clears held keys on `window.blur`.
   - `AudioManager` synthesizes Web Audio API state-scaled hearth draft ambience, fire crackles, charcoal collect/load thuds, ignition/extinguish bursts, overheat/fuel-depletion alerts, and UI/foley cues.
   - `storage.ts` validates versioned `SaveData` (including clamped optional `heatState` and optional `playerState`) and `GameSettings` in `localStorage`.

---

## 2. Phase 6 Resource Conservation & Balancing Rules (`src/heat/HeatConfiguration.ts`)

| Parameter | Default Value | Rule / Guarantee |
| :--- | :--- | :--- |
| Charcoal Storage Supply | `100` initial / `100` max | Finite reserve; prevents negative values and rejects collection at `0`. |
| Player Carrying Capacity | `0` initial / `20` max | Collected in `+5` unit scoops (`collectBatchSize`); excess rejected cleanly. |
| Furnace Fuel Capacity | `0` initial / `40` max | Loaded from inventory in `+10` unit batches (`loadBatchSize`); excess stays in inventory. |
| Minimum Ignition Fuel | `2` units | `Ignite Furnace` is disabled below `2` units with an explicit reason string. |
| Fuel Burn Rate | `0.38` units/s (`0.6×` during ignition) | Strictly consumed while lit; when hopper reaches `0`, furnace extinguishes into `fuel_depleted`. |
| Conservation Invariant | `storage + carry + hopper + burned == 100` | No transfer path creates or destroys charcoal; restarting the level restores `100 / 0 / 0`. |

---

## 3. Thermal Simulation Formulas (`src/heat/ThermalSimulation.ts`)

Temperatures operate between `ambientTemperatureC = 25°C` and `maxTemperatureC = 1200°C`, with heat bands:
- **Cold**: `≤ 26.5°C`
- **Low Heat**: `26.5–200°C`
- **Moderate Heat**: `200–500°C`
- **High Heat**: `500–800°C`
- **Optimal Forge Heat**: `800–1000°C` (Tutorial target: `850°C` held for `10s`)
- **Overheating**: `> 1000°C` (capped at `1200°C`)

When burning (`isBurning && fuelRatio > 0`):
```text
fuelFactor = 0.84 + 0.28 * clamp(fuelRatio, 0, 1)
heatGain   = (baseHeatGenerationCPerSec * fuelFactor + ignitionBoost) * thermalEfficiency
heatLoss   = max(0, T - ambientTemperatureC) * activeCoolingCoefficient
T_next     = clamp(T + (heatGain - heatLoss) * dt, 25, 1200)
```
Where `baseHeatGenerationCPerSec = 104`, `ignitionBoost = 36` during the `1.4s` ignition phase, `activeCoolingCoefficient = 0.105`, and `thermalEfficiency = 1.0` (adjustable for future bellows/draft phases). A full `20`-unit carry load peaks near `~902°C` (completing the `850°C × 10s` tutorial cleanly without overheating), whereas `35–40` units drives equilibrium above `1000°C` into `overheating`.

When unlit or fuel-depleted:
```text
coolingRate = max(minPassiveDropCPerSec, max(0, T - ambientTemperatureC) * passiveCoolingCoefficient)
T_next      = max(ambientTemperatureC, T - coolingRate * dt)
```
Where `passiveCoolingCoefficient = 0.055` and `minPassiveDropCPerSec = 12`.

`HeatSystem.computeBarometricHeatTransfer(manifoldConduitEfficiency = 0.72)` exposes a read-only `BarometricHeatTransferTarget` estimation without altering barometric water boiling in Phase 6.

---

## 4. Furnace Operating States & Controls

- **Operating States (`FurnaceOperatingState`)**:
  1. `cold` — Unlit and within `1.5°C` of ambient (`25°C`).
  2. `igniting` — Initial `1.4s` combustion ramp immediately after ignition.
  3. `heating` — Active combustion rising below `800°C` (or changing rapidly).
  4. `stable` — Active combustion operating steadily (`800–1000°C` or near thermal equilibrium `500–800°C`).
  5. `overheating` — Active combustion exceeding `1000°C`.
  6. `cooling` — Extinguished while chamber remains above ambient.
  7. `fuel_depleted` — Lit furnace exhausted its fuel hopper (`0` units remaining), transitioning to `cooling`/`cold` after warning cooldown.

- **Range-Gated Controls**:
  - **Charcoal Storage (`charcoal-storage`)**: Press `E` (or `Space`) within proximity to collect `+5` charcoal. Remote clicks or `Prev`/`Next` inspect status only.
  - **Cinder Hearth (`cinder-hearth`)**: Press `E` (or `Space`) within proximity to toggle `FurnaceControlPanel` (`Load Charcoal (+10)`, `Ignite Furnace`, `Extinguish Furnace`, `Close`). Walking out of range automatically closes the panel; disabled actions explain why (e.g., empty inventory, hopper full, insufficient fuel, or out of range).

---

## 5. Collision Categories & Interaction Extension (`src/physics/`, `src/interaction/`)

- **6 Collision Categories (`Collider.ts`)**: `player`, `solid_environment`, `interactive_equipment`, `decorative`, `trigger_zone`, `puzzle_mechanism`.
- **8 Interaction States (`InteractionTypes.ts`)**: `idle`, `nearby`, `selected`, `interacting`, `active`, `locked`, `unavailable`, `completed`.
- **Operational vs Upcoming Stations**: `cinder-hearth` and `charcoal-storage` are `operational` in Phase 6; `bellows-assembly`, `barometric-tubes`, `pressure-gauge`, and `blacksmith-workbench` remain `unavailable`; `hypsometer-instrument` and `coupled-gear-mechanism` remain `locked`. Future phases register live behavior via `registerInteractable()` / `registerFutureMechanismStub()` on `InteractionManager`.
