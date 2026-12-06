# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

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
