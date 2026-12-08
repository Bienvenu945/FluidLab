import { MachineHotspot } from '../../../../physics/types';

export interface ProjectedHotspot {
  index: number;
  hotspot: MachineHotspot;
  x: number;
  y: number;
  visible: boolean;
}

interface HotspotLayerProps {
  items: ProjectedHotspot[];
  enabled: boolean;
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
}

/**
 * Renders numbered interactive part callout pins projected over the 3D scene as semantic DOM elements.
 * Uses pure CSS transform positioning without backdrop-blur so WebGL compositing stays fast.
 */
export function HotspotLayer({
  items,
  enabled,
  selectedPartId,
  onSelectPart,
}: HotspotLayerProps) {
  if (!enabled || items.length === 0) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-10"
      aria-label="Repères numérotés des pièces"
    >
      {items.map(({ index, hotspot, x, y, visible }) => {
        if (!visible) return null;
        const isSelected = selectedPartId === hotspot.partId;
        return (
          <button
            key={hotspot.partId}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart(hotspot.partId);
            }}
            style={{
              transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -50%)`,
            }}
            aria-label={hotspot.textFr}
            aria-pressed={isSelected}
            title={hotspot.textFr}
            className={`pointer-events-auto absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full border text-[11px] font-semibold transition-colors shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
              isSelected
                ? 'bg-sky-600 text-white border-white px-2.5 py-1 z-20'
                : 'bg-slate-950/90 text-white border-slate-400/70 hover:bg-sky-600 px-2 py-0.5'
            }`}
          >
            <span className="font-mono tabular-nums">{index}</span>
            {isSelected && (
              <span className="hidden sm:inline whitespace-nowrap max-w-[160px] truncate">
                {hotspot.textFr.replace(/^\d+\.\s*/, '')}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
