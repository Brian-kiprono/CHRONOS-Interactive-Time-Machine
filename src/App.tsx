import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ArtifactDossier } from './components/ArtifactDossier';
import {
  ChronosViewport,
  ChronosViewportHandle,
} from './components/ChronosViewport';
import { TimelineDock } from './components/TimelineDock';
import { TopBar } from './components/TopBar';
import {
  CHRONOSPHERE_ARTIFACT,
  CameraPreset,
  ERAS,
  EraId,
  getEraById,
} from './data/eras';

export default function App() {
  const viewportRef = useRef<ChronosViewportHandle | null>(null);

  const [currentEraId, setCurrentEraId] = useState<EraId>('egypt');
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(
    null
  );
  const [hoveredArtifactId, setHoveredArtifactId] = useState<string | null>(
    null
  );
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isWarping, setIsWarping] = useState<boolean>(false);

  const currentEra = useMemo(() => getEraById(currentEraId), [currentEraId]);

  const activeArtifact = useMemo(() => {
    if (!selectedArtifactId) return null;
    if (selectedArtifactId === CHRONOSPHERE_ARTIFACT.id) {
      return CHRONOSPHERE_ARTIFACT;
    }
    return (
      currentEra.artifacts.find((a) => a.id === selectedArtifactId) ?? null
    );
  }, [selectedArtifactId, currentEra]);

  const handleSelectEra = useCallback(
    (eraId: EraId) => {
      if (eraId === currentEraId || isWarping) return;
      const targetEra = getEraById(eraId);
      setCurrentEraId(eraId);
      setSelectedArtifactId(null);
      viewportRef.current?.travelToEra(eraId);
      soundEngine.playWarpTransition(targetEra.atmosphere.ambientToneHz);
    },
    [currentEraId, isWarping]
  );

  const handleStepEra = useCallback(
    (delta: -1 | 1) => {
      const idx = ERAS.findIndex((e) => e.id === currentEraId);
      const nextIdx = (idx + delta + ERAS.length) % ERAS.length;
      handleSelectEra(ERAS[nextIdx].id);
    },
    [currentEraId, handleSelectEra]
  );

  const handleSelectArtifact = useCallback((artifactId: string | null) => {
    setSelectedArtifactId(artifactId);
    if (artifactId) {
      viewportRef.current?.focusArtifact(artifactId);
      soundEngine.playArtifactInspect();
    }
  }, []);

  const handleCloseDossier = useCallback(() => {
    setSelectedArtifactId(null);
    viewportRef.current?.focusArtifact(null);
    soundEngine.playTick();
  }, []);

  const handleStepArtifact = useCallback(
    (delta: -1 | 1) => {
      const inspectList = [CHRONOSPHERE_ARTIFACT, ...currentEra.artifacts];
      const currentIdx = inspectList.findIndex(
        (a) => a.id === selectedArtifactId
      );
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + delta + inspectList.length) % inspectList.length;
      handleSelectArtifact(inspectList[nextIdx].id);
    },
    [currentEra, selectedArtifactId, handleSelectArtifact]
  );

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    viewportRef.current?.setCameraPreset(preset);
    soundEngine.playTick();
  }, []);

  const handleChangeSpeed = useCallback((speed: number) => {
    setSpeedMultiplier(speed);
    viewportRef.current?.setSpeedMultiplier(speed);
    soundEngine.playTick();
  }, []);

  const handleToggleAudio = useCallback(() => {
    const active = soundEngine.toggle();
    setAudioEnabled(active);
    if (active) {
      soundEngine.setEraTone(currentEra.atmosphere.ambientToneHz);
    }
  }, [currentEra]);

  // Keyboard Navigation (Arrows for Eras, H for HUD, Escape for Overview)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setHudVisible((v) => !v);
      } else if (e.key === 'Escape') {
        if (selectedArtifactId) {
          handleCloseDossier();
        }
      } else if (e.key === 'ArrowLeft') {
        handleStepEra(-1);
      } else if (e.key === 'ArrowRight') {
        handleStepEra(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedArtifactId, handleCloseDossier, handleStepEra]);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0a0b0e]">
      <ChronosViewport
        ref={viewportRef}
        initialEraId="egypt"
        selectedArtifactId={selectedArtifactId}
        hoveredArtifactId={hoveredArtifactId}
        hudVisible={hudVisible}
        dockCollapsed={dockCollapsed}
        isWarping={isWarping}
        onSelectArtifact={(id) => {
          setSelectedArtifactId(id);
          if (id) soundEngine.playArtifactInspect();
        }}
        onHoverArtifact={setHoveredArtifactId}
        onTransitionPhase={setIsWarping}
      />

      <TopBar
        era={currentEra}
        audioEnabled={audioEnabled}
        hudVisible={hudVisible}
        isWarping={isWarping}
        onToggleAudio={handleToggleAudio}
        onToggleHud={() => setHudVisible((v) => !v)}
      />

      {hudVisible && (
        <ArtifactDossier
          artifact={activeArtifact}
          era={currentEra}
          dockCollapsed={dockCollapsed}
          onClose={handleCloseDossier}
          onStepArtifact={handleStepArtifact}
        />
      )}

      <TimelineDock
        currentEra={currentEra}
        selectedArtifactId={selectedArtifactId}
        speedMultiplier={speedMultiplier}
        dockCollapsed={dockCollapsed}
        hudVisible={hudVisible}
        isWarping={isWarping}
        onSelectEra={handleSelectEra}
        onStepEra={handleStepEra}
        onSelectArtifact={handleSelectArtifact}
        onCameraPreset={handleCameraPreset}
        onChangeSpeed={handleChangeSpeed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
      />
    </main>
  );
}
