# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal fuel supplies, draft airflow, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 6 of 20 — Cinder Hearth and Heat Management (Completed & Validated)
- **Version**: `0.6.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber/iron textures
├── audio/        # Web Audio API synthesizer for UI cues, state-scaled hearth ambience, fire crackles & furnace SFX
├── engine/       # GameEngine, PlayerController, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── heat/         # HeatConfiguration, FurnaceState, CharcoalInventory, FuelSystem, ThermalSimulation, FurnaceController, ResourceManager, HeatSystem
├── input/        # Keyboard (with held-key repeat protection) and DPR-scaled logical pointer input handling
├── interaction/  # Reusable InteractionTypes, InteractionManager (proximity, cycling, range gating, future stubs)
├── levels/       # Level configuration types, 8 forge workstation bounds, InteractionSystem adapter
├── objects/      # PlayerEntity, PlayerAnimationController, dynamic Furnace & CharcoalStorage entities, pooled particles
├── physics/      # BoundingBox, Collider, CollisionResolver, CollisionManager, TriggerZone, CollisionSystem, PhysicsWorld
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer, CollisionDebugRenderer
├── scenes/       # MenuPreviewScene and ForgePreviewScene (layered workshop, player character, dynamic thermal effects)
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay, FurnaceControlPanel
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence (settings & heatState)
```

See `docs/ARCHITECTURE.md` for thermal simulation formulas, charcoal conservation rules, furnace operating states, collision categories, and extension patterns.

## Phase 6 Controls

- **Move Left / Right**: `A` / `D` or `Left Arrow` / `Right Arrow`
- **Jump**: `W` or `Up Arrow` (climb onto the Charcoal Storage bunker and Blacksmith Workbench to reach elevated gauges and bellows)
- **Operate / Inspect Equipment**: `E` — collects charcoal (`+5`) when beside **Charcoal Storage**, opens **Furnace Controls** when beside **Cinder Hearth**, or inspects non-operational fixtures (mouse / `Prev` / `Next` allow remote inspection only without operating mechanisms)
- **Switch Nearby Equipment**: `Q` (or click `Switch (Q)` in the HUD when multiple equipment zones overlap)
- **Activate Mechanism**: `Space` (triggers operational mechanisms when in range, or shows locked/unavailable status for upcoming puzzle phases)
- **Close Panel / Pause**: `Escape` (closes Furnace Controls or active equipment panel first, then pauses simulation)
- **Toggle Collision Debug Mode**: `F3` (displays player AABB, solid/platform hitboxes, trigger zones, interaction zones, distance, and FPS)

## Phase 6 Features

- **Cinder Hearth & Thermal Simulation (`src/heat/`)**: Full furnace lifecycle (`cold`, `igniting`, `heating`, `stable`, `overheating`, `cooling`, `fuel_depleted`) ranging from ambient `25°C` to `1200°C`, with optimal heat (`800–1000°C`), overheating detection (`>1000°C`), configurable `thermalEfficiency`, and a decoupled `computeBarometricHeatTransfer()` stub for future water-boiling mechanics.
- **Charcoal Conservation & Resource Management**: Strict supply limits (**100** charcoal storage reserve, **20** player carrying capacity collected in `+5` scoops, **40** furnace hopper capacity loaded in `+10` charges, minimum **2** units to ignite) with level restart resetting defaults cleanly.
- **Furnace Control Panel & Resource Management HUD (`FurnaceControlPanel.tsx`, `ForgeOverlay.tsx`)**: Analog SVG temperature dial (`25–1200°C`) with `850°C` target tick and overheat arc, digital `°C` + net `°C/s` readout, hopper/inventory/storage meters, `Load Charcoal`, `Ignite Furnace`, `Extinguish Furnace`, disabled-action explanations, and a **7-step Foothill Forge tutorial** culminating in holding `850°C` for `10s`.
- **Dynamic Fire Visuals, Lighting, Audio & Persistence**: Furnace chamber coals, flame height/color, overheating glow, heat shimmer, storage coal heap level, ember/spark/smoke particle spawn rates, state-scaled Web Audio crackle/ignition/extinguish/warning cues, and backwards-compatible `SaveData.heatState` persistence (pausing burn/thermal steps when paused or tab-hidden).

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
