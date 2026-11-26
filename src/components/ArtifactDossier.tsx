import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { ArtifactSpec, EraSpec } from '../data/eras';

interface ArtifactDossierProps {
  artifact: ArtifactSpec | null;
  era: EraSpec;
  dockCollapsed: boolean;
  onClose: () => void;
  onStepArtifact: (delta: -1 | 1) => void;
}

export function ArtifactDossier({
  artifact,
  era,
  dockCollapsed,
  onClose,
  onStepArtifact,
}: ArtifactDossierProps) {
  if (!artifact) return null;

  return (
    <aside
      aria-label="Curatorial Artifact Dossier"
      className={`fixed left-5 top-20 z-30 w-[min(360px,calc(100vw-40px))] overflow-y-auto bg-[#0e1015]/95 border border-white/15 p-5 shadow-2xl transition-[max-height] duration-300 ${
        dockCollapsed
          ? 'max-h-[calc(100vh-145px)]'
          : 'max-h-[calc(100vh-275px)]'
      }`}
    >
      {/* Top Metadata & Close */}
      <div className="flex items-start justify-between gap-4">
        <div className="text-xs text-[#a6a29a] font-mono tabular-nums">
          <span className="text-[#e5b869]">{artifact.accessionNumber}</span>
          <span aria-hidden="true" className="mx-2 text-white/30">
            ·
          </span>
          <span>{era.shortTitle}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close curatorial dossier"
          className="p-1.5 -mr-1.5 -mt-1.5 text-[#a6a29a] hover:text-white border border-transparent hover:border-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b869]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Title & Subtitle */}
      <h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-[#f4f1ea] [text-wrap:balance]">
        {artifact.title}
      </h2>
      <p className="mt-1 text-xs tracking-wide text-[#c7c2b8]">
        {artifact.subtitle}
      </p>

      <div className="my-4 h-px w-full bg-white/12" />

      {/* Museum Accession Metadata Grid */}
      <dl className="space-y-2.5 text-xs">
        <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
          <dt className="text-[#8d887f] shrink-0">Date</dt>
          <dd className="text-right text-[#eae5dc] font-mono tabular-nums">
            {artifact.date}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
          <dt className="text-[#8d887f] shrink-0">Material</dt>
          <dd className="text-right text-[#eae5dc]">{artifact.material}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
          <dt className="text-[#8d887f] shrink-0">Dimensions</dt>
          <dd className="text-right text-[#eae5dc] font-mono tabular-nums">
            {artifact.dimensions}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
          <dt className="text-[#8d887f] shrink-0">Provenance</dt>
          <dd className="text-right text-[#eae5dc]">{artifact.provenance}</dd>
        </div>
      </dl>

      {/* Editorial Essay with Drop Cap */}
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#d6d1c7]">
        <p className="first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-4xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#e5b869]">
          {artifact.summary}
        </p>
        <p className="text-xs leading-relaxed text-[#a6a29a]">
          {artifact.historicalImpact}
        </p>
      </div>

      {/* Footer Navigation */}
      <div className="mt-5 pt-4 border-t border-white/12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStepArtifact(-1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#151821] text-[#d6d1c7] hover:text-white border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => onStepArtifact(1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#151821] text-[#d6d1c7] hover:text-white border border-white/12 hover:border-white/30 transition-colors whitespace-nowrap"
          >
            <span>Next</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-xs font-medium bg-[#f4f1ea] text-[#0a0b0e] hover:bg-[#e5b869] transition-colors whitespace-nowrap"
        >
          Overview
        </button>
      </div>
    </aside>
  );
}
