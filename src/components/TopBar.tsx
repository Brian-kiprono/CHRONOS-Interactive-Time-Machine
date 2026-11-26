import { Eye, EyeOff, Volume2, VolumeX } from 'lucide-react';
import { EraSpec } from '../data/eras';

interface TopBarProps {
  era: EraSpec;
  audioEnabled: boolean;
  hudVisible: boolean;
  isWarping: boolean;
  onToggleAudio: () => void;
  onToggleHud: () => void;
}

export function TopBar({
  era,
  audioEnabled,
  hudVisible,
  isWarping,
  onToggleAudio,
  onToggleHud,
}: TopBarProps) {
  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 px-6 py-4 flex items-center justify-between gap-8">
      {/* Zone 1: Single-element Brand Wordmark */}
      <div className="pointer-events-auto flex items-center shrink-0">
        <span className="font-serif text-2xl font-semibold tracking-tight text-[#f4f1ea] whitespace-nowrap shrink-0">
          Chronos
        </span>
      </div>

      {/* Zone 2: Unboxed Active Era & Chronological Coordinates */}
      {hudVisible && (
        <div className="pointer-events-auto hidden md:flex items-center gap-3 min-w-0 max-w-[52vw] overflow-hidden text-xs text-[#d6d1c7] bg-[#0e1015]/88 border border-white/12 px-4 py-2">
          <span className="font-mono tabular-nums text-[#e5b869] whitespace-nowrap shrink-0">
            {era.index}
          </span>
          <span aria-hidden="true" className="text-white/30 shrink-0">
            /
          </span>
          <span className="font-medium text-[#f4f1ea] whitespace-nowrap truncate">
            {isWarping ? 'Calibrating Temporal Field...' : era.title}
          </span>
          <span aria-hidden="true" className="text-white/30 shrink-0">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#a6a29a] whitespace-nowrap shrink-0">
            {era.dateLabel}
          </span>
          <span aria-hidden="true" className="text-white/30 hidden xl:inline shrink-0">
            ·
          </span>
          <span className="text-[#a6a29a] whitespace-nowrap truncate max-w-[200px] hidden xl:inline">
            {era.location}
          </span>
        </div>
      )}

      {/* Zone 3: Primary Functional Actions */}
      <div className="pointer-events-auto flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleAudio}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#0e1015]/88 text-[#f4f1ea] border border-white/15 hover:border-[#e5b869] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
          aria-pressed={audioEnabled}
          title={audioEnabled ? 'Mute soundscape' : 'Enable procedural soundscape'}
        >
          {audioEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#e5b869]" /> : <VolumeX className="w-3.5 h-3.5 text-[#a6a29a]" />}
          <span className="hidden sm:inline">{audioEnabled ? 'Audio On' : 'Audio Off'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleHud}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#0e1015]/88 text-[#f4f1ea] border border-white/15 hover:border-[#e5b869] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
          title="Toggle HUD visibility (H)"
        >
          {hudVisible ? <EyeOff className="w-3.5 h-3.5 text-[#a6a29a]" /> : <Eye className="w-3.5 h-3.5 text-[#e5b869]" />}
          <span>{hudVisible ? 'Hide Controls' : 'Show Controls'}</span>
        </button>
      </div>
    </header>
  );
}
