# Changelog

All notable changes to **Ember Hypsometer** are documented in this file.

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
