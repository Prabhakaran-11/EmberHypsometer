import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../engine/GameEngine';
import { EngineSnapshot } from '../engine/types';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { DEFAULT_SETTINGS, hasSaveData } from '../utils/storage';
import { ForgeOverlay } from './ForgeOverlay';
import { HowToPlayModal } from './HowToPlayModal';
import { MainMenu } from './MainMenu';
import { SettingsModal } from './SettingsModal';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  gameState: 'MAIN_MENU',
  previousState: null,
  activeSceneId: 'menu-preview',
  hasSaveData: false,
  settings: DEFAULT_SETTINGS,
  viewport: {
    displayWidth: LOGICAL_WIDTH,
    displayHeight: LOGICAL_HEIGHT,
    dpr: 1,
    scale: 1,
  },
};

export function GameViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() => ({
    ...INITIAL_SNAPSHOT,
    hasSaveData: hasSaveData(),
  }));

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const engine = new GameEngine(canvas, container);
    engineRef.current = engine;
    const unsubscribe = engine.subscribe((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });

    return () => {
      unsubscribe();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;
  const stageStyle = {
    width: `${snapshot.viewport.displayWidth}px`,
    height: `${snapshot.viewport.displayHeight}px`,
  };

  const showMainMenu =
    snapshot.gameState === 'MAIN_MENU' ||
    ((snapshot.gameState === 'HOW_TO_PLAY' || snapshot.gameState === 'SETTINGS') &&
      snapshot.activeSceneId === 'menu-preview');

  const showForgeHud =
    snapshot.activeSceneId === 'forge-preview' &&
    (snapshot.gameState === 'FORGE_PREVIEW' ||
      snapshot.gameState === 'PAUSED' ||
      snapshot.gameState === 'HOW_TO_PLAY' ||
      snapshot.gameState === 'SETTINGS');

  return (
    <main className="w-screen h-screen bg-[#090807] flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center"
      >
        <div
          style={stageStyle}
          className="relative border border-[#8C6239]/55 bg-[#0D0C0B] shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            aria-label="Ember Hypsometer Forge Canvas"
            className="block w-full h-full"
          />

          {showMainMenu && (
            <MainMenu
              hasSaveData={snapshot.hasSaveData}
              onNewGame={() => engine?.startNewGame()}
              onContinue={() => engine?.continueGame()}
              onHowToPlay={() => engine?.openHowToPlay()}
              onSettings={() => engine?.openSettings()}
            />
          )}

          {showForgeHud && (
            <ForgeOverlay
              gameState={snapshot.gameState}
              muted={snapshot.settings.muted}
              onToggleMute={() => engine?.toggleMute()}
              onPause={() => engine?.pauseGame()}
              onResume={() => engine?.resumeGame()}
              onOpenHowToPlay={() => engine?.openHowToPlay()}
              onOpenSettings={() => engine?.openSettings()}
              onReturnToMenu={() => engine?.returnToMainMenu()}
            />
          )}

          {snapshot.gameState === 'HOW_TO_PLAY' && (
            <HowToPlayModal onClose={() => engine?.closeOverlay()} />
          )}

          {snapshot.gameState === 'SETTINGS' && (
            <SettingsModal
              settings={snapshot.settings}
              onUpdate={(partial) => engine?.updateSettings(partial)}
              onReset={() => engine?.resetSettings()}
              onClose={() => engine?.closeOverlay()}
            />
          )}
        </div>
      </div>
    </main>
  );
}
