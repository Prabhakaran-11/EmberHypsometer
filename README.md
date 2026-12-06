# Ember Hypsometer

**Ember Hypsometer** is a 2D resource-management puzzle game set in a dark medieval industrial blacksmith forge. Players manage a cinder-hearth furnace, charcoal drafts, boiling barometric tubes, elevation measurements, and coupled bronze gears across two planned playable levels.

## Development Status

- **Current Milestone**: Phase 2 of 20 — Main Menu and Game Navigation (Completed & Validated)
- **Version**: `0.2.0`

## Core Architecture

Ember Hypsometer runs on React, TypeScript, and Vite for UI overlays while driving gameplay rendering through a dedicated 1280 × 720 HTML5 Canvas engine (`src/engine/GameEngine.ts`).

### Directory Structure

```text
src/
├── assets/       # Color palette tokens, generated level artwork, procedural masonry/timber textures
├── audio/        # Web Audio API synthesizer for UI hover/click SFX and hearth ambience
├── engine/       # GameEngine, requestAnimationFrame GameLoop, GameStateManager, SceneManager
├── input/        # Keyboard and DPR-scaled logical pointer input handling
├── levels/       # Level configuration types and Level 1 / Level 2 metadata + preview assets
├── objects/      # Forge entities (Furnace, BackgroundGears, EmberPool, SmokePool, Workbench, etc.)
├── physics/      # Thermal buoyancy particle physics and 2D math helpers
├── rendering/    # Responsive 16:9 CanvasScaler, Renderer, ForgeEnvironmentRenderer, LightingRenderer
├── scenes/       # MenuPreviewScene (parallax + animated gears + smoke) and ForgePreviewScene
├── ui/           # GameViewport, MainMenu, LevelSelectModal, HowToPlayModal, SettingsModal, ConfirmDialog, ExitScreen, ForgeOverlay
└── utils/        # Constants, math, color interpolation, and versioned localStorage persistence
```

See `docs/ARCHITECTURE.md` for detailed module responsibilities and lifecycle notes.

## Phase 2 Features

- **Cinematic Main Menu**: Medieval industrial interface with `EMBER HYPSOMETER` display title, copper/brass corner framing, animated background gears, chimney smoke wisps, floating embers, warm dynamic hearth lighting, and subtle pointer parallax depth.
- **Complete Navigation Flow**: Functional **New Game** (with overwrite confirmation when save data exists + cinematic Level 1 intro), **Continue** (versioned save validation + corruption handling), **Level Selection** (2 cards: Level 1 available, Level 2 locked until Level 1 completion), **How to Play** (8 planned gameplay systems clearly separated from Phase 2 preview controls), **Settings** (master/music/SFX volume, mute, 3-tier particle density, reduced motion, fullscreen toggle, reset), **Pause Menu** (`Esc` with Resume, Restart Level, Settings, Return to Main Menu), and **Exit** confirmation + session-ended screen.

## Development & Verification

```bash
npm install
npm run dev      # Starts Vite dev server on http://0.0.0.0:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces optimized production bundle in dist/
```
