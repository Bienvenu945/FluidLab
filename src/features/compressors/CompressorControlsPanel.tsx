import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Pause, Play, RotateCcw, Sliders } from 'lucide-react';
import {
  CentrifugalCompressorSpec,
  CompressorType,
  GAS_PRESETS,
  GasPresetId,
  PistonCompressorSpec,
  ScrewCompressorSpec,
} from '../../physics/machines/compressors';
import { MathText } from '../../components/scientific/MathFormula';
import { RangeWithSteppers } from '../../components/ui/RangeWithSteppers';

interface CompressorControlsPanelProps {
  compressorType: CompressorType;
  onSelectType: (t: CompressorType) => void;
  pistonSpec: PistonCompressorSpec;
  screwSpec: ScrewCompressorSpec;
  centrifugalSpec: CentrifugalCompressorSpec;
  onChangePiston: (next: PistonCompressorSpec) => void;
  onChangeScrew: (next: ScrewCompressorSpec) => void;
  onChangeCentrifugal: (next: CentrifugalCompressorSpec) => void;
  cyclePaused: boolean;
  onTogglePause: () => void;
  manualThetaDeg: number;
  onChangeManualThetaDeg: (deg: number) => void;
  onResetDefaults: () => void;
}

const GAS_IDS: GasPresetId[] = ['air', 'n2', 'co2', 'ch4', 'he', 'custom'];

export function CompressorControlsPanel({
  compressorType,
  onSelectType,
  pistonSpec,
  screwSpec,
  centrifugalSpec,
  onChangePiston,
  onChangeScrew,
  onChangeCentrifugal,
  cyclePaused,
  onTogglePause,
  manualThetaDeg,
  onChangeManualThetaDeg,
  onResetDefaults,
}: CompressorControlsPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeCommon =
    compressorType === 'piston'
      ? pistonSpec
      : compressorType === 'screw'
        ? screwSpec
        : centrifugalSpec;

  const updateCommon = (
    patch: Partial<{
      gasId: GasPresetId;
      customGasLabel: string;
      customMolarMassKgMol: number;
      customGamma: number;
      p1Bar: number;
      p2Bar: number;
      t1Celsius: number;
      polytropicExponentN: number;
      stagesCount: 1 | 2 | 3;
      intercoolerEffectiveness: number;
      mechanicalEfficiencyPercent: number;
    }>
  ) => {
    if (compressorType === 'piston') onChangePiston({ ...pistonSpec, ...patch });
    else if (compressorType === 'screw') onChangeScrew({ ...screwSpec, ...patch });
    else onChangeCentrifugal({ ...centrifugalSpec, ...patch });
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Selector tabs + reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Technologie de compresseur"
          className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-900 p-1 gap-1 border border-[var(--separator)]"
        >
          {(
            [
              ['piston', 'Piston (alternatif)'],
              ['screw', 'Vis hélicoïdale'],
              ['centrifugal', 'Centrifuge (dynamique)'],
            ] as Array<[CompressorType, string]>
          ).map(([id, label]) => {
            const active = compressorType === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectType(id)}
                className={`press min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className="press min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--separator)] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-[var(--tint)] cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--tint)]" />
            <span>Données avancées</span>
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onResetDefaults}
            className="press min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--separator)] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
        </div>
      </div>

      {/* Common gas & thermodynamic stage controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-300">Gaz parfait</span>
          <select
            value={activeCommon.gasId}
            onChange={(e) => {
              const nextId = e.target.value as GasPresetId;
              const preset = GAS_PRESETS[nextId];
              updateCommon({
                gasId: nextId,
                ...(nextId === 'custom'
                  ? {
                      customGasLabel: activeCommon.customGasLabel || 'Gaz personnalisé',
                      customMolarMassKgMol: activeCommon.customMolarMassKgMol ?? preset.molarMassKgMol,
                      customGamma: activeCommon.customGamma ?? preset.gamma,
                    }
                  : {}),
              });
            }}
            className="w-full min-h-[40px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-[var(--separator)] text-xs font-medium text-slate-900 dark:text-white"
          >
            {GAS_IDS.map((gid) => {
              const g = GAS_PRESETS[gid];
              return (
                <option key={gid} value={gid}>
                  {gid === 'custom'
                    ? `${g.labelFr}`
                    : `${g.labelFr} (γ = ${g.gamma.toFixed(3)})`}
                </option>
              );
            })}
          </select>
        </label>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <label htmlFor="comp-p1" className="font-medium text-slate-600 dark:text-slate-300">
              <MathText text="Pression aspiration $p_1$" />
            </label>
            <span className="font-mono tabular-nums font-semibold">
              {activeCommon.p1Bar.toFixed(2)} bar
            </span>
          </div>
          <RangeWithSteppers
            id="comp-p1"
            ariaLabel="Pression aspiration p1"
            min={0.5}
            max={4.0}
            step={0.05}
            value={activeCommon.p1Bar}
            onChange={(nextP1) =>
              updateCommon({
                p1Bar: nextP1,
                p2Bar: Math.max(nextP1 * 1.25, activeCommon.p2Bar),
              })
            }
            accentClassName="accent-sky-600"
          />
        </div>

        {compressorType !== 'centrifugal' ? (
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <label htmlFor="comp-p2" className="font-medium text-slate-600 dark:text-slate-300">
                <MathText text="Pression refoulement $p_2$" />
              </label>
              <span className="font-mono tabular-nums font-semibold">
                {activeCommon.p2Bar.toFixed(2)} bar
              </span>
            </div>
            <RangeWithSteppers
              id="comp-p2"
              ariaLabel="Pression refoulement p2"
              min={Math.max(1.5, Math.ceil(activeCommon.p1Bar * 1.2 * 10) / 10)}
              max={compressorType === 'piston' ? 16 : 12}
              step={0.1}
              value={activeCommon.p2Bar}
              onChange={(val) => updateCommon({ p2Bar: val })}
              accentClassName="accent-sky-600"
            />
          </div>
        ) : (
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <label htmlFor="comp-t1" className="font-medium text-slate-600 dark:text-slate-300">
                <MathText text="Température $T_1$" />
              </label>
              <span className="font-mono tabular-nums font-semibold">
                {activeCommon.t1Celsius.toFixed(0)} °C
              </span>
            </div>
            <RangeWithSteppers
              id="comp-t1"
              ariaLabel="Température T1"
              min={-10}
              max={60}
              step={1}
              value={activeCommon.t1Celsius}
              onChange={(val) => updateCommon({ t1Celsius: val })}
              accentClassName="accent-sky-600"
            />
          </div>
        )}

        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="font-medium text-slate-600 dark:text-slate-300">Étages (inter-refroidis)</span>
            <span className="font-mono tabular-nums font-semibold">
              {activeCommon.stagesCount} {activeCommon.stagesCount > 1 ? 'étages' : 'étage'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {([1, 2, 3] as Array<1 | 2 | 3>).map((nSt) => (
              <button
                key={nSt}
                type="button"
                onClick={() => updateCommon({ stagesCount: nSt })}
                className={`press min-h-[36px] rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                  activeCommon.stagesCount === nSt
                    ? 'bg-[#0066CC] border-[#0066CC] text-white dark:bg-[var(--tint)] dark:text-slate-950'
                    : 'border-[var(--separator)] text-slate-700 dark:text-slate-300'
                }`}
              >
                {nSt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom gas direct entry whenever 'custom' is active */}
      {activeCommon.gasId === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/40 dark:bg-sky-950/20 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Nom du gaz personnalisé</span>
            <input
              type="text"
              value={activeCommon.customGasLabel ?? 'Gaz personnalisé'}
              onChange={(e) => updateCommon({ customGasLabel: e.target.value })}
              className="w-full min-h-[36px] px-2.5 rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-slate-900 dark:text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              <MathText text="Masse molaire $M$ (g/mol)" />
            </span>
            <input
              type="number"
              min={2}
              max={250}
              step={0.1}
              value={Number(((activeCommon.customMolarMassKgMol ?? 0.02897) * 1000).toFixed(2))}
              onChange={(e) =>
                updateCommon({
                  customMolarMassKgMol: Math.max(0.002, (Number(e.target.value) || 28.97) / 1000),
                })
              }
              className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-slate-900 dark:text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              <MathText text={'Rapport adiabatique $\\gamma = c_p/c_v$'} />
            </span>
            <input
              type="number"
              min={1.05}
              max={1.75}
              step={0.005}
              value={activeCommon.customGamma ?? 1.4}
              onChange={(e) =>
                updateCommon({
                  customGamma: Math.max(1.05, Math.min(1.75, Number(e.target.value) || 1.4)),
                })
              }
              className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-slate-900 dark:text-white"
            />
          </label>
        </div>
      )}

      {/* Advanced user parameters (Thermodynamics, Efficiency & Full Geometry) */}
      {showAdvanced && (
        <div className="p-3.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] space-y-3 text-xs">
          <div className="font-semibold text-slate-800 dark:text-slate-200">
            Saisie manuelle avancée (conditions limites, rendements et géométrie)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {compressorType !== 'centrifugal' && (
              <label className="block space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Température aspiration $T_1$ (°C)" />
                </span>
                <input
                  type="number"
                  min={-50}
                  max={120}
                  step={1}
                  value={activeCommon.t1Celsius}
                  onChange={(e) => updateCommon({ t1Celsius: Number(e.target.value) || 0 })}
                  className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">Efficacité inter-refroidisseur (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={2}
                value={Math.round(activeCommon.intercoolerEffectiveness * 100)}
                onChange={(e) =>
                  updateCommon({
                    intercoolerEffectiveness: Math.max(0, Math.min(1, (Number(e.target.value) || 0) / 100)),
                  })
                }
                className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                <MathText text={'Rendement mécanique $\\eta_m$ (%)'} />
              </span>
              <input
                type="number"
                min={50}
                max={99}
                step={0.5}
                value={activeCommon.mechanicalEfficiencyPercent}
                onChange={(e) =>
                  updateCommon({
                    mechanicalEfficiencyPercent: Math.max(50, Math.min(99, Number(e.target.value) || 90)),
                  })
                }
                className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
              />
            </label>

            {compressorType === 'piston' && (
              <>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text="Course piston $L_c$ (mm)" />
                  </span>
                  <input
                    type="number"
                    min={30}
                    max={400}
                    step={5}
                    value={pistonSpec.strokeMm}
                    onChange={(e) =>
                      onChangePiston({ ...pistonSpec, strokeMm: Math.max(20, Number(e.target.value) || 95) })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text="Nombre de cylindres $z$" />
                  </span>  <input
                    type="number"
                    min={1}
                    max={12}
                    step={1}
                    value={pistonSpec.cylindersCount}
                    onChange={(e) =>
                      onChangePiston({
                        ...pistonSpec,
                        cylindersCount: Math.max(1, Math.min(12, Math.round(Number(e.target.value) || 1))),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
              </>
            )}

            {compressorType === 'screw' && (
              <>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Cylindrée rotor (L/tr)</span>
                  <input
                    type="number"
                    min={0.1}
                    max={30}
                    step={0.05}
                    value={screwSpec.displacementLPerRev}
                    onChange={(e) =>
                      onChangeScrew({
                        ...screwSpec,
                        displacementLPerRev: Math.max(0.1, Number(e.target.value) || 1.45),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text="Exposant polytropique $n$" />
                  </span>
                  <input
                    type="number"
                    min={1.02}
                    max={1.75}
                    step={0.01}
                    value={screwSpec.polytropicExponentN}
                    onChange={(e) =>
                      onChangeScrew({
                        ...screwSpec,
                        polytropicExponentN: Math.max(1.02, Math.min(1.75, Number(e.target.value) || 1.25)),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
              </>
            )}

            {compressorType === 'centrifugal' && (
              <>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text="Diamètre roue $D_2$ (mm)" />
                  </span>
                  <input
                    type="number"
                    min={100}
                    max={1500}
                    step={10}
                    value={centrifugalSpec.impellerDiameterMm}
                    onChange={(e) =>
                      onChangeCentrifugal({
                        ...centrifugalSpec,
                        impellerDiameterMm: Math.max(100, Number(e.target.value) || 320),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Débit corrigé nominal (m³/h)</span>
                  <input
                    type="number"
                    min={200}
                    max={100000}
                    step={100}
                    value={centrifugalSpec.nominalCorrectedFlowM3h}
                    onChange={(e) =>
                      onChangeCentrifugal({
                        ...centrifugalSpec,
                        nominalCorrectedFlowM3h: Math.max(200, Number(e.target.value) || 4200),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text={'Vitesse nominale $N_{\\text{nom}}$ (tr/min)'} />
                  </span>
                  <input
                    type="number"
                    min={2000}
                    max={40000}
                    step={250}
                    value={centrifugalSpec.nominalSpeedRpm}
                    onChange={(e) =>
                      onChangeCentrifugal({
                        ...centrifugalSpec,
                        nominalSpeedRpm: Math.max(2000, Number(e.target.value) || 14500),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    <MathText text="Taux nominal par étage $r_0$" />
                  </span>
                  <input
                    type="number"
                    min={1.15}
                    max={5.0}
                    step={0.05}
                    value={centrifugalSpec.nominalStageRatio}
                    onChange={(e) =>
                      onChangeCentrifugal({
                        ...centrifugalSpec,
                        nominalStageRatio: Math.max(1.15, Number(e.target.value) || 2.6),
                      })
                    }
                    className="w-full min-h-[36px] px-2.5 text-right font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface)]"
                  />
                </label>
              </>
            )}
          </div>
        </div>
      )}

      {/* Type-specific controls */}
      {compressorType === 'piston' && (
        <div className="space-y-3 pt-2 border-t border-[var(--separator)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="piston-n" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Exposant polytropique $n$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.polytropicExponentN.toFixed(2)}
                </span>
              </div>
              <RangeWithSteppers
                id="piston-n"
                ariaLabel="Exposant polytropique n"
                min={1.05}
                max={1.55}
                step={0.01}
                value={pistonSpec.polytropicExponentN}
                onChange={(val) => onChangePiston({ ...pistonSpec, polytropicExponentN: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="piston-eps" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text={'Espace mort $\\varepsilon_0$'} />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {(pistonSpec.clearanceRatio * 100).toFixed(1)} %
                </span>
              </div>
              <RangeWithSteppers
                id="piston-eps"
                ariaLabel="Espace mort"
                min={0.02}
                max={0.16}
                step={0.005}
                value={pistonSpec.clearanceRatio}
                onChange={(val) => onChangePiston({ ...pistonSpec, clearanceRatio: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="piston-rpm" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Vitesse vilebrequin $N$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.speedRpm} tr/min
                </span>
              </div>
              <RangeWithSteppers
                id="piston-rpm"
                ariaLabel="Vitesse vilebrequin N"
                min={450}
                max={1800}
                step={50}
                value={pistonSpec.speedRpm}
                onChange={(val) => onChangePiston({ ...pistonSpec, speedRpm: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="piston-bore" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Alésage $D$ / Course $L_c$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.boreMm} / {pistonSpec.strokeMm} mm
                </span>
              </div>
              <RangeWithSteppers
                id="piston-bore"
                ariaLabel="Alésage D"
                min={70}
                max={180}
                step={5}
                value={pistonSpec.boreMm}
                onChange={(val) => onChangePiston({ ...pistonSpec, boreMm: val })}
                accentClassName="accent-sky-600"
              />
            </div>
          </div>

          {/* Crank synchronization & Fault toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--separator)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="press min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[var(--separator)] text-xs font-semibold cursor-pointer bg-slate-50 dark:bg-slate-900"
              >
                {cyclePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{cyclePaused ? 'Reprendre le cycle' : 'Figer vilebrequin (P–V)'}</span>
              </button>
              {cyclePaused && (
                <div className="inline-flex items-center gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    <MathText text={'Angle $\\theta$ :'} />
                  </span>
                  <RangeWithSteppers
                    compact
                    ariaLabel="Angle vilebrequin"
                    min={0}
                    max={359}
                    step={2}
                    value={manualThetaDeg}
                    onChange={onChangeManualThetaDeg}
                    accentClassName="accent-sky-600"
                    className="w-48"
                  />
                  <span className="font-mono tabular-nums font-semibold w-10">
                    {manualThetaDeg}°
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangePiston({ ...pistonSpec, ringLeakFault: !pistonSpec.ringLeakFault })
                }
                className={`press min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  pistonSpec.ringLeakFault
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'border-[var(--separator)] text-slate-700 dark:text-slate-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Défaut : Fuite segments</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangePiston({ ...pistonSpec, valveLeakFault: !pistonSpec.valveLeakFault })
                }
                className={`press min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  pistonSpec.valveLeakFault
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'border-[var(--separator)] text-slate-700 dark:text-slate-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Défaut : Clapet défaillant</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {compressorType === 'screw' && (
        <div className="space-y-3 pt-2 border-t border-[var(--separator)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="screw-vi" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Rapport volumétrique $V_i$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.builtInVolumeRatioVi.toFixed(2)}
                </span>
              </div>
              <RangeWithSteppers
                id="screw-vi"
                ariaLabel="Rapport volumétrique Vi"
                min={1.8}
                max={5.0}
                step={0.05}
                value={screwSpec.builtInVolumeRatioVi}
                onChange={(val) => onChangeScrew({ ...screwSpec, builtInVolumeRatioVi: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="screw-load" className="font-medium text-slate-600 dark:text-slate-300">
                  Tiroir capacité
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.slideValveLoadPercent.toFixed(0)} %
                </span>
              </div>
              <RangeWithSteppers
                id="screw-load"
                ariaLabel="Tiroir capacité"
                min={30}
                max={100}
                step={5}
                value={screwSpec.slideValveLoadPercent}
                onChange={(val) => onChangeScrew({ ...screwSpec, slideValveLoadPercent: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="screw-rpm" className="font-medium text-slate-600 dark:text-slate-300">
                  Vitesse rotor mâle
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.speedRpm} tr/min
                </span>
              </div>
              <RangeWithSteppers
                id="screw-rpm"
                ariaLabel="Vitesse rotor mâle"
                min={1500}
                max={6000}
                step={100}
                value={screwSpec.speedRpm}
                onChange={(val) => onChangeScrew({ ...screwSpec, speedRpm: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() =>
                  onChangeScrew({
                    ...screwSpec,
                    rotorClearanceFault: !screwSpec.rotorClearanceFault,
                  })
                }
                className={`press w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  screwSpec.rotorClearanceFault
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'border-[var(--separator)] text-slate-700 dark:text-slate-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Défaut : Jeu rotors / blowhole</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {compressorType === 'centrifugal' && (
        <div className="space-y-3 pt-2 border-t border-[var(--separator)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="cent-q1" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Débit aspiré $Q_1$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.actualInletFlowM3h.toFixed(0)} m³/h
                </span>
              </div>
              <RangeWithSteppers
                id="cent-q1"
                ariaLabel="Débit aspiré Q1"
                min={Math.round(centrifugalSpec.nominalCorrectedFlowM3h * 0.42)}
                max={Math.round(centrifugalSpec.nominalCorrectedFlowM3h * 1.38)}
                step={25}
                value={centrifugalSpec.actualInletFlowM3h}
                onChange={(val) =>
                  onChangeCentrifugal({
                    ...centrifugalSpec,
                    actualInletFlowM3h: val,
                    surgeDemoForce: false,
                  })
                }
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="cent-rpm" className="font-medium text-slate-600 dark:text-slate-300">
                  <MathText text="Vitesse $N$" />
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.speedRpm} tr/min
                </span>
              </div>
              <RangeWithSteppers
                id="cent-rpm"
                ariaLabel="Vitesse N"
                min={Math.round(centrifugalSpec.nominalSpeedRpm * 0.7)}
                max={Math.round(centrifugalSpec.nominalSpeedRpm * 1.15)}
                step={250}
                value={centrifugalSpec.speedRpm}
                onChange={(val) => onChangeCentrifugal({ ...centrifugalSpec, speedRpm: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <label htmlFor="cent-igv" className="font-medium text-slate-600 dark:text-slate-300">
                  Pré-rotation IGV
                </label>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.igvAngleDeg}°
                </span>
              </div>
              <RangeWithSteppers
                id="cent-igv"
                ariaLabel="Pré-rotation IGV"
                min={-15}
                max={45}
                step={2.5}
                value={centrifugalSpec.igvAngleDeg}
                onChange={(val) => onChangeCentrifugal({ ...centrifugalSpec, igvAngleDeg: val })}
                accentClassName="accent-sky-600"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() =>
                  onChangeCentrifugal({
                    ...centrifugalSpec,
                    surgeDemoForce: !centrifugalSpec.surgeDemoForce,
                  })
                }
                className={`press w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  centrifugalSpec.surgeDemoForce
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'border-[var(--separator)] text-slate-700 dark:text-slate-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Simuler entrée en pompage</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
