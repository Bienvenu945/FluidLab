import { AlertTriangle, Pause, Play, RotateCcw } from 'lucide-react';
import {
  CentrifugalCompressorSpec,
  CompressorType,
  GAS_PRESETS,
  GasPresetId,
  PistonCompressorSpec,
  ScrewCompressorSpec,
} from '../../physics/machines/compressors';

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

const GAS_IDS: GasPresetId[] = ['air', 'n2', 'co2', 'ch4', 'he'];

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
  const activeCommon =
    compressorType === 'piston'
      ? pistonSpec
      : compressorType === 'screw'
        ? screwSpec
        : centrifugalSpec;

  const updateCommon = (
    patch: Partial<{
      gasId: GasPresetId;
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

        <button
          type="button"
          onClick={onResetDefaults}
          className="press min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--separator)] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser</span>
        </button>
      </div>

      {/* Common gas & thermodynamic stage controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-300">Gaz parfait</span>
          <select
            value={activeCommon.gasId}
            onChange={(e) => updateCommon({ gasId: e.target.value as GasPresetId })}
            className="w-full min-h-[40px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-[var(--separator)] text-xs font-medium text-slate-900 dark:text-white"
          >
            {GAS_IDS.map((gid) => {
              const g = GAS_PRESETS[gid];
              return (
                <option key={gid} value={gid}>
                  {g.labelFr} (γ = {g.gamma.toFixed(3)})
                </option>
              );
            })}
          </select>
        </label>

        <label className="block space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="font-medium text-slate-600 dark:text-slate-300">Pression aspiration p₁</span>
            <span className="font-mono tabular-nums font-semibold">
              {activeCommon.p1Bar.toFixed(2)} bar
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={4.0}
            step={0.05}
            value={activeCommon.p1Bar}
            onChange={(e) => {
              const nextP1 = Number(e.target.value);
              updateCommon({
                p1Bar: nextP1,
                p2Bar: Math.max(nextP1 * 1.25, activeCommon.p2Bar),
              });
            }}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </label>

        {compressorType !== 'centrifugal' ? (
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-medium text-slate-600 dark:text-slate-300">Pression refoulement p₂</span>
              <span className="font-mono tabular-nums font-semibold">
                {activeCommon.p2Bar.toFixed(2)} bar
              </span>
            </div>
            <input
              type="range"
              min={Math.max(1.5, Math.ceil(activeCommon.p1Bar * 1.2 * 10) / 10)}
              max={compressorType === 'piston' ? 16 : 12}
              step={0.1}
              value={activeCommon.p2Bar}
              onChange={(e) => updateCommon({ p2Bar: Number(e.target.value) })}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </label>
        ) : (
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-medium text-slate-600 dark:text-slate-300">Température T₁</span>
              <span className="font-mono tabular-nums font-semibold">
                {activeCommon.t1Celsius.toFixed(0)} °C
              </span>
            </div>
            <input
              type="range"
              min={-10}
              max={60}
              step={1}
              value={activeCommon.t1Celsius}
              onChange={(e) => updateCommon({ t1Celsius: Number(e.target.value) })}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </label>
        )}

        <label className="block space-y-1 text-xs">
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
        </label>
      </div>

      {/* Type-specific controls */}
      {compressorType === 'piston' && (
        <div className="space-y-3 pt-2 border-t border-[var(--separator)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Exposant polytropique n</span>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.polytropicExponentN.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.05}
                max={1.55}
                step={0.01}
                value={pistonSpec.polytropicExponentN}
                onChange={(e) =>
                  onChangePiston({ ...pistonSpec, polytropicExponentN: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Espace mort ε₀</span>
                <span className="font-mono tabular-nums font-semibold">
                  {(pistonSpec.clearanceRatio * 100).toFixed(1)} %
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.16}
                step={0.005}
                value={pistonSpec.clearanceRatio}
                onChange={(e) =>
                  onChangePiston({ ...pistonSpec, clearanceRatio: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Vitesse vilebrequin N</span>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.speedRpm} tr/min
                </span>
              </div>
              <input
                type="range"
                min={450}
                max={1800}
                step={50}
                value={pistonSpec.speedRpm}
                onChange={(e) =>
                  onChangePiston({ ...pistonSpec, speedRpm: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Alésage D / Course Lc</span>
                <span className="font-mono tabular-nums font-semibold">
                  {pistonSpec.boreMm} / {pistonSpec.strokeMm} mm
                </span>
              </div>
              <input
                type="range"
                min={70}
                max={180}
                step={5}
                value={pistonSpec.boreMm}
                onChange={(e) =>
                  onChangePiston({ ...pistonSpec, boreMm: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>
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
                <label className="inline-flex items-center gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">Angle θ :</span>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    step={2}
                    value={manualThetaDeg}
                    onChange={(e) => onChangeManualThetaDeg(Number(e.target.value))}
                    className="w-36 accent-sky-600 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums font-semibold w-10">
                    {manualThetaDeg}°
                  </span>
                </label>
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
            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Rapport volumétrique Vᵢ</span>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.builtInVolumeRatioVi.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.8}
                max={5.0}
                step={0.05}
                value={screwSpec.builtInVolumeRatioVi}
                onChange={(e) =>
                  onChangeScrew({ ...screwSpec, builtInVolumeRatioVi: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Tiroir capacité</span>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.slideValveLoadPercent.toFixed(0)} %
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={screwSpec.slideValveLoadPercent}
                onChange={(e) =>
                  onChangeScrew({ ...screwSpec, slideValveLoadPercent: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Vitesse rotor mâle</span>
                <span className="font-mono tabular-nums font-semibold">
                  {screwSpec.speedRpm} tr/min
                </span>
              </div>
              <input
                type="range"
                min={1500}
                max={6000}
                step={100}
                value={screwSpec.speedRpm}
                onChange={(e) =>
                  onChangeScrew({ ...screwSpec, speedRpm: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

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
            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Débit aspiré Q₁</span>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.actualInletFlowM3h.toFixed(0)} m³/h
                </span>
              </div>
              <input
                type="range"
                min={Math.round(centrifugalSpec.nominalCorrectedFlowM3h * 0.42)}
                max={Math.round(centrifugalSpec.nominalCorrectedFlowM3h * 1.38)}
                step={25}
                value={centrifugalSpec.actualInletFlowM3h}
                onChange={(e) =>
                  onChangeCentrifugal({
                    ...centrifugalSpec,
                    actualInletFlowM3h: Number(e.target.value),
                    surgeDemoForce: false,
                  })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Vitesse N</span>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.speedRpm} tr/min
                </span>
              </div>
              <input
                type="range"
                min={Math.round(centrifugalSpec.nominalSpeedRpm * 0.7)}
                max={Math.round(centrifugalSpec.nominalSpeedRpm * 1.15)}
                step={250}
                value={centrifugalSpec.speedRpm}
                onChange={(e) =>
                  onChangeCentrifugal({ ...centrifugalSpec, speedRpm: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Pré-rotation IGV</span>
                <span className="font-mono tabular-nums font-semibold">
                  {centrifugalSpec.igvAngleDeg}°
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={45}
                step={2.5}
                value={centrifugalSpec.igvAngleDeg}
                onChange={(e) =>
                  onChangeCentrifugal({ ...centrifugalSpec, igvAngleDeg: Number(e.target.value) })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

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
