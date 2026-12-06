# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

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
