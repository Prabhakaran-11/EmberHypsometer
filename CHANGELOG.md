# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

## [0.3.0] - Phase 03: Game Environment and Background

### Added
- **Layered Blacksmith Bellows Room**: Transformed `ForgePreviewScene` and `ForgeEnvironmentRenderer` into a multi-layered side-view forge featuring a distant twilight casement vista, stone masonry walls, oak support beams, riveted iron catwalk (`buildIronPlateTexture`), wall tool rack, swaying hanging chains, and foreground iron framing.
- **Detailed Equipment & Mechanical Animations**: Added `CharcoalStorage` and upgraded `Furnace` (multi-tongue animated flames, coal mounds, cast shadows, heat shimmer), `BellowsRig` (idle bellows breathing + air-blast tuyere + pull chain), `PipeAssembly` (vibrating copper steam manifold, bubbling `Barometric Tubes`, oscillating `Pressure Gauge`), `Workbench` (anvil, tools, and `Hypsometer Instrument`), and `GearPlaceholder` (3-gear meshing train + vertical reciprocating shaft).
- **5-Type Object-Pooled Particles & Dynamic Lighting**: Added `EnvironmentalParticlePool` (`spark`, `dust`, `ash`) alongside `EmberPool` and `SmokePool`, stepped via `ParticlePhysics.updateAtmospheric()`, plus volumetric light shafts, localized warm equipment lighting, and corner vignette in `LightingRenderer`.
- **8 Inspectable Workstations & Minimal HUD**: Registered all 8 priority-resolved workstations in `FORGE_WORKSTATIONS` (`Cinder Hearth`, `Bellows Assembly`, `Charcoal Storage`, `Barometric Tubes`, `Pressure Gauge`, `Hypsometer Instrument`, `Blacksmith Workbench`, `Coupled Gear Mechanism`), canvas corner-bracket hover/selection highlights, and `ForgeOverlay` inspection bar with accessible `Prev` / `Next` / `Clear` cycling and explicit future-phase mechanic notes.
- **Environmental Audio Cues**: Extended `AudioManager` with simulation/pause gating, periodic mechanical gear ticks, bellows puff, charcoal shift, and metallic station interaction chimes.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified all 8 workstation hitboxes and overlap priorities, 16:9 `CanvasScaler` responsive pointer mapping into station bounds, 5-type particle pool stepping/clearing, idle equipment updates, `GameStateManager`/`SceneManager` transitions, and `AudioManager` lifecycle in Node + esbuild verification scripts.
- Automated headless browser rendering/Web Audio playback tests could not be run in this container because no browser binary is installed.

## [0.2.0] - Phase 02: Main Menu and Game Navigation

### Added
- **Cinematic Main Menu**: Upgraded `MainMenu` and `MenuPreviewScene` with large `EMBER HYPSOMETER` display header, copper/brass corner framing, `BackgroundGears` animation, rising `SmokePool` chimney wisps, subtle damped parallax depth, and compositor-only entrance transitions.
- **Full Menu Navigation**: Implemented **New Game** (with overwrite confirmation dialog and cinematic level introduction), **Continue** (versioned save detection and corrupted-save handling), **Level Selection** (2 level cards with custom generated artwork, difficulty/elevation readouts, and Level 2 lock state), **How to Play** (covering all 8 planned mechanics vs current preview controls), **Settings** (Master/Music/SFX volume, Mute, Low/Medium/High particle density, Reduced Motion, Fullscreen toggle, Reset), **Pause Menu** (Resume, Restart Level, Settings, Return to Main Menu), and **Exit** confirmation + session-ended screen.
- **Audio & Accessibility**: Added throttled button hover SFX (`AudioManager.playUiHover`), arrow-key menu navigation, and `prefers-reduced-motion` / `reducedMotion` support.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified state transitions, versioned save inspection and corruption fallback, settings migration, background gear & smoke simulation, and 16:9 `CanvasScaler` math.

## [0.1.0] - Phase 01: Game Foundation and Architecture

### Added
- Initialized modular TypeScript architecture, 1280 × 720 HTML5 Canvas engine loop, initial blacksmith forge preview environment, basic main menu, and project documentation.
