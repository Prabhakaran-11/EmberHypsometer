# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

## [0.1.0] - Phase 01: Game Foundation and Architecture

### Added
- **Project Architecture**: Organized modular TypeScript directories across `engine`, `scenes`, `objects`, `input`, `rendering`, `physics`, `ui`, `utils`, `assets`, `audio`, and `levels`.
- **Core Game Engine**: Implemented `GameEngine`, `GameLoop` (`requestAnimationFrame` with clamped delta time), `GameStateManager`, `SceneManager`, `InputManager`, and responsive 1280 × 720 `CanvasScaler` with full resize and teardown cleanup.
- **Forge Preview Environment**: Built dark stone masonry and timber forge architecture, glowing `Furnace`, pooled `EmberParticle` thermal simulation, warm orange `LightingRenderer`, `Workbench`, `PipeAssembly`, `BellowsRig`, and `GearPlaceholder` fixtures.
- **Main Menu & Overlays**: Created dark medieval industrial `MainMenu`, `ForgeOverlay` with pause dialog, `HowToPlayModal`, `SettingsModal`, and Web Audio API `AudioManager`.
- **Documentation & Tooling**: Added `docs/ARCHITECTURE.md`, `.gitignore`, and updated `README.md`.

### Validation
- Passed TypeScript type checking (`npm run lint` / `tsc --noEmit`).
- Passed production build (`npm run build` / `vite build`).
- Verified core state machine transitions, 16:9 canvas scaling math, thermal particle step behavior, and HTTP 200 dev server delivery.
