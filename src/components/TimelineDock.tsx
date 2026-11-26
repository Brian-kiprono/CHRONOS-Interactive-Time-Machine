import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Compass, Pause, Play, RotateCcw } from 'lucide-react';
import { CameraPreset, ERAS, EraId, EraSpec } from '../data/eras';

interface TimelineDockProps {
  currentEra: EraSpec;
  selectedArtifactId: string | null;
  speedMultiplier: number;
  dockCollapsed: boolean;
  hudVisible: boolean;
  isWarping: boolean;
  onSelectEra: (eraId: EraId) => void;
  onStepEra: (delta: -1 | 1) => void;
  onSelectArtifact: (artifactId: string) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onChangeSpeed: (speed: number) => void;
  onToggleCollapse: () => void;
}

export function TimelineDock({
  currentEra,
  selectedArtifactId,
  speedMultiplier,
  dockCollapsed,
  hudVisible,
  isWarping,
  onSelectEra,
  onStepEra,
  onSelectArtifact,
  onCameraPreset,
  onChangeSpeed,
  onToggleCollapse,
}: TimelineDockProps) {
  if (!hudVisible) return null;

  return (
    <div
      className="fixed bottom-3 inset-x-0 mx-auto z-30 w-[min(960px,calc(100vw-24px))] flex flex-col items-center transition-transform duration-300 ease-out"
      style={{
        transform: dockCollapsed ? 'translateY(calc(100% - 32px))' : 'translateY(0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-medium bg-[#0e1015]/95 text-[#c7c2b8] hover:text-[#f4f1ea] border border-b-0 border-white/15 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-[#e5b869]" />
            <span>Open Timeline Dock</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-[#a6a29a]" />
            <span>Minimize Dock</span>
          </>
        )}
      </button>

      {/* Main Dock Container */}
      <div className="w-full bg-[#0e1015]/95 border border-white/15 p-3 shadow-2xl">
        {/* Top Row: Era Timeline Rail */}
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() => onStepEra(-1)}
            disabled={isWarping}
            aria-label="Previous historical era"
            title="Previous era (Left Arrow)"
            className="min-w-[44px] px-2.5 flex items-center justify-center bg-[#1c202c] text-[#f4f1ea] border border-[#e5b869]/60 hover:bg-[#e5b869] hover:text-[#0a0b0e] hover:border-[#e5b869] disabled:opacity-40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>

          <div
            role="tablist"
            aria-label="Historical eras timeline"
            className="flex-1 flex md:grid md:grid-cols-6 gap-1.5 overflow-x-auto no-scrollbar"
          >
            {ERAS.map((era) => {
              const active = era.id === currentEra.id;
              return (
                <button
                  key={era.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  disabled={isWarping}
                  onClick={() => onSelectEra(era.id)}
                  className={`min-w-[112px] md:min-w-0 px-2.5 py-2 text-left border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869] ${
                    active
                      ? 'bg-[#f4f1ea] text-[#0a0b0e] border-[#f4f1ea]'
                      : 'bg-[#151821] text-[#d6d1c7] border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#5e471a]' : 'text-[#e5b869]'
                      }`}
                    >
                      {era.index}
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums truncate ${
                        active ? 'text-[#3e3b35]' : 'text-[#969188]'
                      }`}
                    >
                      {era.shortYear}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-medium truncate">
                    {era.shortTitle}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onStepEra(1)}
            disabled={isWarping}
            aria-label="Next historical era"
            title="Next era (Right Arrow)"
            className="min-w-[44px] px-2.5 flex items-center justify-center bg-[#1c202c] text-[#f4f1ea] border border-[#e5b869]/60 hover:bg-[#e5b869] hover:text-[#0a0b0e] hover:border-[#e5b869] disabled:opacity-40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
          >
            <ChevronRight className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Hairline Divider */}
        <div className="my-2.5 h-px w-full bg-white/10" />

        {/* Bottom Row: Camera Presets, Era Artifacts, & Time Flow */}
        <div className="flex items-center justify-between gap-2">
          {/* Camera Views */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onCameraPreset('overview')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#d6d1c7] hover:text-white bg-[#151821] border border-white/10 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#e5b869]" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => onCameraPreset('chronosphere')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                selectedArtifactId === 'chronosphere-core'
                  ? 'bg-[#e5b869] text-[#0a0b0e] border-[#e5b869]'
                  : 'bg-[#151821] text-[#d6d1c7] border-white/10 hover:border-white/30 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Chronosphere</span>
            </button>
          </div>

          {/* Active Era Artifact Quick Pickers */}
          <div className="hidden lg:flex items-center gap-1.5 min-w-0 overflow-hidden">
            <span className="text-[11px] text-[#8d887f] mr-0.5 whitespace-nowrap shrink-0">
              Artifacts
            </span>
            {currentEra.artifacts.map((art, idx) => {
              const isSelected = selectedArtifactId === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onSelectArtifact(art.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 max-w-[148px] truncate ${
                    isSelected
                      ? 'bg-[#e5b869] text-[#0a0b0e] border-[#e5b869]'
                      : 'bg-[#151821] text-[#d6d1c7] border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {idx + 1}. {art.title}
                </button>
              );
            })}
          </div>

          {/* Time Flow Multiplier */}
          <div className="flex items-center gap-1 bg-[#151821] border border-white/10 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeSpeed(0)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                speedMultiplier === 0
                  ? 'bg-[#f4f1ea] text-[#0a0b0e]'
                  : 'text-[#a6a29a] hover:text-white'
              }`}
              title="Pause time flow"
            >
              <Pause className="w-3 h-3" />
              <span>0×</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeed(1)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                speedMultiplier === 1
                  ? 'bg-[#f4f1ea] text-[#0a0b0e]'
                  : 'text-[#a6a29a] hover:text-white'
              }`}
              title="Normal time flow"
            >
              <Play className="w-3 h-3" />
              <span>1×</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeed(3)}
              className={`px-2 py-1 text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                speedMultiplier === 3
                  ? 'bg-[#f4f1ea] text-[#0a0b0e]'
                  : 'text-[#a6a29a] hover:text-white'
              }`}
              title="Accelerated time flow"
            >
              3×
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
