import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { CameraPreset, EraId } from '../data/eras';
import { ChronosEngine, ProjectedMarker } from '../three/ChronosEngine';

export interface ChronosViewportHandle {
  travelToEra: (eraId: EraId) => void;
  focusArtifact: (artifactId: string | null) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setSpeedMultiplier: (speed: number) => void;
}

interface ChronosViewportProps {
  initialEraId: EraId;
  selectedArtifactId: string | null;
  hoveredArtifactId: string | null;
  hudVisible: boolean;
  dockCollapsed: boolean;
  isWarping: boolean;
  onSelectArtifact: (artifactId: string | null) => void;
  onHoverArtifact: (artifactId: string | null) => void;
  onTransitionPhase: (warping: boolean) => void;
}

export const ChronosViewport = forwardRef<ChronosViewportHandle, ChronosViewportProps>(
  function ChronosViewport(
    {
      initialEraId,
      selectedArtifactId,
      hoveredArtifactId,
      hudVisible,
      dockCollapsed,
      isWarping,
      onSelectArtifact,
      onHoverArtifact,
      onTransitionPhase,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<ChronosEngine | null>(null);
    const [markers, setMarkers] = useState<ProjectedMarker[]>([]);
    const [contextLost, setContextLost] = useState(false);

    const callbacksRef = useRef({
      onSelectArtifact,
      onHoverArtifact,
      onTransitionPhase,
    });
    callbacksRef.current = {
      onSelectArtifact,
      onHoverArtifact,
      onTransitionPhase,
    };

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const engine = new ChronosEngine(container, initialEraId, {
        onSelectArtifact: (id) => callbacksRef.current.onSelectArtifact(id),
        onHoverArtifact: (id) => callbacksRef.current.onHoverArtifact(id),
        onMarkersUpdate: (next) => setMarkers(next),
        onTransitionPhase: (warping) => callbacksRef.current.onTransitionPhase(warping),
        onContextLostChange: (lost) => setContextLost(lost),
      });
      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useImperativeHandle(ref, () => ({
      travelToEra: (eraId) => engineRef.current?.travelToEra(eraId),
      focusArtifact: (artifactId) => engineRef.current?.focusArtifact(artifactId),
      setCameraPreset: (preset) => engineRef.current?.setCameraPreset(preset),
      setSpeedMultiplier: (speed) => engineRef.current?.setSpeedMultiplier(speed),
    }));

    // Filter out markers behind fixed HUD panels and de-overlap sibling labels
    const safeMarkers = useMemo(() => {
      if (!hudVisible || isWarping || contextLost) return [];
      const vw = mountRef.current?.clientWidth || window.innerWidth;
      const vh = mountRef.current?.clientHeight || window.innerHeight;
      const topSafe = 128; // TopBar + marker height
      const bottomSafe = vh - (dockCollapsed ? 54 : 196);
      const leftSafe = selectedArtifactId ? 410 : 95;
      const rightSafe = vw - 95;

      const placed: Array<ProjectedMarker & { adjX: number; adjY: number }> = [];
      for (const m of markers) {
        if (!m.visible) continue;
        // Hide marker for the currently open dossier artifact so the 3D object is unobstructed
        if (selectedArtifactId && selectedArtifactId === m.id) continue;
        if (
          m.x < leftSafe ||
          m.x > rightSafe ||
          m.y < topSafe ||
          m.y > bottomSafe
        ) {
          continue;
        }

        const adjX = m.x;
        let adjY = m.y;

        // De-overlap vertically against previously placed markers
        for (const prev of placed) {
          const dx = Math.abs(adjX - prev.adjX);
          const dy = Math.abs(adjY - prev.adjY);
          if (dx < 180 && dy < 66) {
            adjY = prev.adjY - 68;
          }
        }

        if (adjY >= topSafe) {
          placed.push({ ...m, adjX, adjY });
        }
      }
      return placed;
    }, [markers, hudVisible, isWarping, contextLost, dockCollapsed, selectedArtifactId]);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#0a0b0e]">
        {/* Isolated WebGL Mount Container */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Projected 3D Artifact Markers */}
        {safeMarkers.length > 0 && (
          <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
            {safeMarkers.map((m) => {
              const isHovered = hoveredArtifactId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    engineRef.current?.focusArtifact(m.id);
                    onSelectArtifact(m.id);
                  }}
                  style={{
                    transform: `translate3d(${m.adjX}px, ${m.adjY}px, 0) translate(-50%, -100%)`,
                  }}
                  className="pointer-events-auto absolute top-0 left-0 group flex flex-col items-center focus-visible:outline-none"
                >
                  <span
                    className={`px-2.5 py-1 text-left border transition-colors duration-150 ${
                      isHovered
                        ? 'bg-[#f4f1ea] text-[#0a0b0e] border-[#f4f1ea]'
                        : 'bg-[#0e1015]/90 text-[#f4f1ea] border-white/20 group-hover:border-[#e5b869]'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tracking-wider opacity-75 tabular-nums whitespace-nowrap">
                      {m.subtitle}
                    </span>
                    <span className="block text-xs font-medium whitespace-nowrap">
                      {m.title}
                    </span>
                  </span>
                  <span
                    className={`w-px h-3.5 transition-colors ${
                      isHovered ? 'bg-[#f4f1ea]' : 'bg-white/40 group-hover:bg-[#e5b869]'
                    }`}
                  />
                  <span
                    className={`w-2 h-2 rotate-45 border ${
                      isHovered
                        ? 'bg-[#e5b869] border-[#f4f1ea]'
                        : 'bg-[#0e1015] border-white/60 group-hover:border-[#e5b869]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Warp Transition Scrim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-500 ${
            isWarping ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.04) 20%, rgba(10,11,14,0.58) 100%)',
          }}
        />

        {/* Context Lost Graceful Recovery Notice */}
        {contextLost && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0a0b0e] p-6 text-center">
            <div className="max-w-md border border-white/15 bg-[#12141b] p-6">
              <h2 className="font-serif text-2xl text-[#f4f1ea]">
                Graphics Context Paused
              </h2>
              <p className="mt-2 text-sm text-[#a6a29a]">
                Your browser temporarily reclaimed WebGL resources. Reload or wait a moment for the 3D observatory to resume.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
