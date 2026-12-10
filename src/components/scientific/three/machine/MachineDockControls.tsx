import { ReactNode } from 'react';
import { ChevronDown, ChevronUp, Layers, ListTree, MapPin, Scissors, X } from 'lucide-react';
import { RangeWithSteppers } from '../../../ui/RangeWithSteppers';
import type { ExplodeMode } from './ExplodedController';
import type { SectionAxis, SectionPlaneConfig } from './SectionPlane';

interface MachineDockControlsProps {
  title: string;
  hudExpanded: boolean;
  onToggleHud: () => void;
  enableExplode: boolean;
  explodeFactor: number;
  onChangeExplodeFactor: (val: number) => void;
  explodeMode: ExplodeMode;
  onChangeExplodeMode: (mode: ExplodeMode) => void;
  enableSection: boolean;
  sectionConfig: SectionPlaneConfig;
  onChangeSectionConfig: (next: SectionPlaneConfig) => void;
  enablePartsInspector: boolean;
  hotspotsEnabled: boolean;
  onToggleHotspots: () => void;
  partsTreeOpen: boolean;
  onTogglePartsTree: () => void;
  ghostMode: boolean;
  onToggleGhostMode: () => void;
  isolatedPartId: string | null;
  onClearIsolation: () => void;
  telemetryContent?: ReactNode;
  modelSource: 'gltf' | 'procedural';
  triangleCount: number;
}

export function MachineDockControls({
  title,
  hudExpanded,
  onToggleHud,
  enableExplode,
  explodeFactor,
  onChangeExplodeFactor,
  explodeMode,
  onChangeExplodeMode,
  enableSection,
  sectionConfig,
  onChangeSectionConfig,
  enablePartsInspector,
  hotspotsEnabled,
  onToggleHotspots,
  partsTreeOpen,
  onTogglePartsTree,
  ghostMode,
  onToggleGhostMode,
  isolatedPartId,
  onClearIsolation,
  telemetryContent,
  modelSource,
  triangleCount,
}: MachineDockControlsProps) {
  return (
    <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none flex justify-center items-end z-20">
      <div className="pointer-events-auto w-full max-w-[900px] bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-[11px] shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {title}
            </span>
            <span className="hidden sm:inline text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {modelSource === 'gltf' ? 'glTF' : 'Procédural'} / {triangleCount.toLocaleString('fr-FR')} tri.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {enablePartsInspector && (
              <>
                <button
                  type="button"
                  onClick={onToggleHotspots}
                  aria-pressed={hotspotsEnabled}
                  className={`min-h-[32px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                    hotspotsEnabled
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>Repères</span>
                </button>

                <button
                  type="button"
                  onClick={onTogglePartsTree}
                  aria-pressed={partsTreeOpen}
                  className={`min-h-[32px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                    partsTreeOpen
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <ListTree className="w-3 h-3" />
                  <span>Pièces</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleGhostMode}
                  aria-pressed={ghostMode}
                  title="Mode fantôme sur les pièces non sélectionnées"
                  className={`min-h-[32px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                    ghostMode
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span className="hidden sm:inline">Fantôme</span>
                </button>
              </>
            )}

            {isolatedPartId && (
              <button
                type="button"
                onClick={onClearIsolation}
                className="min-h-[32px] px-2 rounded-md border border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Fin isolement</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleHud}
              aria-expanded={hudExpanded}
              className="min-h-[32px] px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              {hudExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              <span>{hudExpanded ? 'Masquer' : 'Contrôles'}</span>
            </button>
          </div>
        </div>

        {hudExpanded && (
          <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            {(enableExplode || enableSection) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-center">
                {enableExplode && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="machine-explode-slider"
                      className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                    >
                      Éclaté ({Math.round(explodeFactor * 100)} %)
                    </label>
                    <RangeWithSteppers
                      id="machine-explode-slider"
                      compact
                      ariaLabel="Facteur d'éclatement"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explodeFactor}
                      onChange={onChangeExplodeFactor}
                      accentClassName="accent-sky-600"
                      className="flex-1 min-w-[130px]"
                    />
                    <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
                      {(['simultaneous', 'sequential'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onChangeExplodeMode(m)}
                          className={`px-2 py-1 text-[10px] font-medium cursor-pointer ${
                            explodeMode === m
                              ? 'bg-sky-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {m === 'simultaneous' ? 'Simultané' : 'Séquentiel'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {enableSection && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSectionConfig({ ...sectionConfig, enabled: !sectionConfig.enabled })
                      }
                      aria-pressed={sectionConfig.enabled}
                      className={`min-h-[30px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        sectionConfig.enabled
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Scissors className="w-3 h-3" />
                      <span>Plan de coupe</span>
                    </button>

                    {sectionConfig.enabled && (
                      <>
                        <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
                          {(['x', 'y', 'z'] as SectionAxis[]).map((ax) => (
                            <button
                              key={ax}
                              type="button"
                              onClick={() => onChangeSectionConfig({ ...sectionConfig, axis: ax })}
                              className={`px-2 py-1 text-[10px] font-mono uppercase cursor-pointer ${
                                sectionConfig.axis === ax
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {ax}
                            </button>
                          ))}
                        </div>
                        <RangeWithSteppers
                          compact
                          ariaLabel="Position du plan de coupe"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={sectionConfig.offset}
                          onChange={(offset) =>
                            onChangeSectionConfig({
                              ...sectionConfig,
                              offset,
                            })
                          }
                          accentClassName="accent-sky-600"
                          className="flex-1 min-w-[120px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeSectionConfig({
                              ...sectionConfig,
                              inverted: !sectionConfig.inverted,
                            })
                          }
                          className="px-2 py-1 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Inv.
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {telemetryContent && (
              <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                {telemetryContent}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
