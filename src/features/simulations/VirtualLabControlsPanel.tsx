import type { Dispatch, SetStateAction } from 'react';
import { MathText } from '../../components/scientific/MathFormula';
import {
  CustomFluidSpec,
  FlowGeometryType,
  FluidSourceMode,
  validateCustomFluidBounds,
} from '../../physics/fluids/customFluid';
import { ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { CalculationOutput, EngineResult } from '../../physics/types';
import { LabExperimentId, ReadoutCell, SliderControl } from './virtualLabData';
import { VirtualLabFluidPanel } from './VirtualLabFluidPanel';

interface VirtualLabControlsPanelProps {
  activeExperiment: LabExperimentId;
  scenarioOptions: Array<{ id: string; label: string }>;
  onApplyScenario: (scenarioId: string) => void;
  fmt: (val: number, d?: number) => string;
  // Fluid panel props
  fluidMode: FluidSourceMode;
  onChangeFluidMode: (mode: FluidSourceMode) => void;
  fluidId: string;
  onChangeFluidId: (id: string) => void;
  onApplyTempFluid: (f: {
    name: string;
    density: number;
    dynamicViscosity: number;
    category: 'liquide' | 'gaz';
  }) => void;
  customFluid: CustomFluidSpec;
  onChangeCustomFluid: Dispatch<SetStateAction<CustomFluidSpec>>;
  customDensityUnit: 'kg/m3' | 'g/cm3';
  onChangeCustomDensityUnit: (u: 'kg/m3' | 'g/cm3') => void;
  customViscUnit: 'mPa.s' | 'Pa.s';
  onChangeCustomViscUnit: (u: 'mPa.s' | 'Pa.s') => void;
  customNuUnit: 'mm2/s' | 'm2/s';
  onChangeCustomNuUnit: (u: 'mm2/s' | 'm2/s') => void;
  fluidValidation: ReturnType<typeof validateCustomFluidBounds>;
  // Pipe flow params
  flowGeometry: FlowGeometryType;
  pipeD: number;
  onChangePipeD: (val: number) => void;
  pipeSecondaryD: number;
  onChangePipeSecondaryD: (val: number) => void;
  pipeQ: number;
  onChangePipeQ: (val: number) => void;
  pipeL: number;
  onChangePipeL: (val: number) => void;
  pipePInKpa: number;
  onChangePipePInKpa: (val: number) => void;
  kSing: number;
  onChangeKSing: (val: number) => void;
  roughnessMode: 'preset' | 'custom';
  onChangeRoughnessMode: (m: 'preset' | 'custom') => void;
  roughnessId: string;
  onChangeRoughnessId: (id: string) => void;
  customRoughnessMm: number;
  onChangeCustomRoughnessMm: (val: number) => void;
  pipeResult: EngineResult<CalculationOutput>;
  // Bernoulli params
  bernD1: number;
  onChangeBernD1: (val: number) => void;
  bernD2: number;
  onChangeBernD2: (val: number) => void;
  bernQ: number;
  onChangeBernQ: (val: number) => void;
  bernP1: number;
  onChangeBernP1: (val: number) => void;
  bernZ2: number;
  onChangeBernZ2: (val: number) => void;
  bernLoss: number;
  onChangeBernLoss: (val: number) => void;
  bernResult: EngineResult<CalculationOutput>;
  // Venturi params
  ventD1: number;
  onChangeVentD1: (val: number) => void;
  ventD2: number;
  onChangeVentD2: (val: number) => void;
  ventQ: number;
  onChangeVentQ: (val: number) => void;
  ventCd: number;
  onChangeVentCd: (val: number) => void;
  venturiComputed: {
    beta: number;
    v1: number;
    v2: number;
    dpKpa: number;
    dhWater: number;
  };
  // Hydrostatics params
  hydroH: number;
  onChangeHydroH: (val: number) => void;
  hydroP0: number;
  onChangeHydroP0: (val: number) => void;
  hydroResult: EngineResult<CalculationOutput>;
}

export function VirtualLabControlsPanel({
  activeExperiment,
  scenarioOptions,
  onApplyScenario,
  fmt,
  fluidMode,
  onChangeFluidMode,
  fluidId,
  onChangeFluidId,
  onApplyTempFluid,
  customFluid,
  onChangeCustomFluid,
  customDensityUnit,
  onChangeCustomDensityUnit,
  customViscUnit,
  onChangeCustomViscUnit,
  customNuUnit,
  onChangeCustomNuUnit,
  fluidValidation,
  flowGeometry,
  pipeD,
  onChangePipeD,
  pipeSecondaryD,
  onChangePipeSecondaryD,
  pipeQ,
  onChangePipeQ,
  pipeL,
  onChangePipeL,
  pipePInKpa,
  onChangePipePInKpa,
  kSing,
  onChangeKSing,
  roughnessMode,
  onChangeRoughnessMode,
  roughnessId,
  onChangeRoughnessId,
  customRoughnessMm,
  onChangeCustomRoughnessMm,
  pipeResult,
  bernD1,
  onChangeBernD1,
  bernD2,
  onChangeBernD2,
  bernQ,
  onChangeBernQ,
  bernP1,
  onChangeBernP1,
  bernZ2,
  onChangeBernZ2,
  bernLoss,
  onChangeBernLoss,
  bernResult,
  ventD1,
  onChangeVentD1,
  ventD2,
  onChangeVentD2,
  ventQ,
  onChangeVentQ,
  ventCd,
  onChangeVentCd,
  venturiComputed,
  hydroH,
  onChangeHydroH,
  hydroP0,
  onChangeHydroP0,
  hydroResult,
}: VirtualLabControlsPanelProps) {
  return (
    <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      <div className="space-y-2.5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Banc de commande des paramètres
        </h2>

        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Scénarios d’observation rapide
          </div>
          <div className="flex flex-wrap gap-1.5">
            {scenarioOptions.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onApplyScenario(sc.id)}
                className="press min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#0066CC] text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
              >
                <MathText text={sc.label} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <VirtualLabFluidPanel
        fluidMode={fluidMode}
        onChangeFluidMode={onChangeFluidMode}
        fluidId={fluidId}
        onChangeFluidId={onChangeFluidId}
        onApplyTempFluid={onApplyTempFluid}
        customFluid={customFluid}
        onChangeCustomFluid={onChangeCustomFluid}
        customDensityUnit={customDensityUnit}
        onChangeCustomDensityUnit={onChangeCustomDensityUnit}
        customViscUnit={customViscUnit}
        onChangeCustomViscUnit={onChangeCustomViscUnit}
        customNuUnit={customNuUnit}
        onChangeCustomNuUnit={onChangeCustomNuUnit}
        fluidValidation={fluidValidation}
      />

      {activeExperiment === 'pipe_flow' && (
        <div className="space-y-4">
          <SliderControl label={"Diamètre intérieur $D$"} value={pipeD} unit="mm" min={15} max={300} step={5} onChange={onChangePipeD} fmt={fmt} />
          {(flowGeometry === 'venturi' || flowGeometry === 'sudden_expansion') && (
            <SliderControl
              label={flowGeometry === 'venturi' ? "Diamètre col $D_2$" : "Diamètre élargi $D_2$"}
              value={pipeSecondaryD}
              unit="mm"
              min={flowGeometry === 'venturi' ? 10 : Math.round(pipeD * 1.2)}
              max={flowGeometry === 'venturi' ? Math.max(15, pipeD - 5) : Math.round(pipeD * 2.2)}
              step={5}
              onChange={onChangePipeSecondaryD}
              fmt={fmt}
            />
          )}
          <SliderControl label={"Débit volumique $Q$"} value={pipeQ} unit="L/s" min={0.25} max={60} step={0.25} onChange={onChangePipeQ} fmt={fmt} />
          <SliderControl label={"Longueur de conduite $L$"} value={pipeL} unit="m" min={5} max={200} step={5} onChange={onChangePipeL} fmt={fmt} />
          <SliderControl label={"Pression amont $p_1$"} value={pipePInKpa} unit="kPa" min={50} max={600} step={10} onChange={onChangePipePInKpa} fmt={fmt} />
          <SliderControl label={"Pertes singulières $\\sum K$"} value={kSing} unit="-" min={0} max={15} step={0.5} onChange={onChangeKSing} fmt={fmt} />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="lab-roughness" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                <MathText text={"Matériau / Rugosité $\\varepsilon$"} />
              </label>
              <div className="flex gap-1 p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => onChangeRoughnessMode('preset')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    roughnessMode === 'preset' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Matériau
                </button>
                <button
                  type="button"
                  onClick={() => onChangeRoughnessMode('custom')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    roughnessMode === 'custom' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Personnalisé
                </button>
              </div>
            </div>
            {roughnessMode === 'preset' ? (
              <select
                id="lab-roughness"
                value={roughnessId}
                onChange={(e) => onChangeRoughnessId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {ROUGHNESS_PRESETS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.material} ({r.roughnessMeters * 1000} mm)
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  id="lab-roughness"
                  type="number"
                  min="0"
                  step="0.005"
                  value={customRoughnessMm}
                  onChange={(e) => onChangeCustomRoughnessMm(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">mm</span>
              </div>
            )}
          </div>
        </div>
      )}

      {activeExperiment === 'bernoulli' && (
        <div className="space-y-4">
          <SliderControl label={"Diamètre amont $D_1$"} value={bernD1} unit="mm" min={40} max={250} step={5} onChange={onChangeBernD1} fmt={fmt} />
          <SliderControl label={"Diamètre aval $D_2$"} value={bernD2} unit="mm" min={25} max={250} step={5} onChange={onChangeBernD2} fmt={fmt} />
          <SliderControl label={"Débit volumique $Q$"} value={bernQ} unit="L/s" min={1} max={50} step={0.5} onChange={onChangeBernQ} fmt={fmt} />
          <SliderControl label={"Pression amont $p_1$"} value={bernP1} unit="kPa" min={50} max={500} step={5} onChange={onChangeBernP1} fmt={fmt} />
          <SliderControl label={"Dénivelé $z_2 - z_1$"} value={bernZ2} unit="m" min={-5} max={8} step={0.25} onChange={onChangeBernZ2} fmt={fmt} />
          <SliderControl label={"Pertes de charge $\\Delta H$"} value={bernLoss} unit="m" min={0} max={5} step={0.1} onChange={onChangeBernLoss} fmt={fmt} />
        </div>
      )}

      {activeExperiment === 'venturi' && (
        <div className="space-y-4">
          <SliderControl label={"Diamètre amont $D_1$"} value={ventD1} unit="mm" min={50} max={250} step={5} onChange={onChangeVentD1} fmt={fmt} />
          <SliderControl label={"Diamètre au col $D_2$"} value={ventD2} unit="mm" min={20} max={Math.max(25, ventD1 - 10)} step={5} onChange={onChangeVentD2} fmt={fmt} />
          <SliderControl label={"Débit imposé $Q$"} value={ventQ} unit="L/s" min={2} max={20} step={0.5} onChange={onChangeVentQ} fmt={fmt} />
          <SliderControl label={"Coefficient de décharge $C_d$"} value={ventCd} unit="-" min={0.85} max={1.0} step={0.01} onChange={onChangeVentCd} fmt={fmt} />
        </div>
      )}

      {activeExperiment === 'hydrostatics' && (
        <div className="space-y-4">
          <SliderControl label={"Profondeur $h$"} value={hydroH} unit="m" min={0} max={20} step={0.2} onChange={onChangeHydroH} fmt={fmt} />
          <SliderControl label={"Pression en surface $p_0$"} value={hydroP0} unit="kPa" min={50} max={300} step={1} onChange={onChangeHydroP0} fmt={fmt} />
        </div>
      )}

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Grandeurs calculées en temps réel
        </div>
        {activeExperiment === 'pipe_flow' && pipeResult.ok && (
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <ReadoutCell label={"Perte $\\Delta H$"} value={`${fmt(pipeResult.data.primaryResult.value)} m`} />
            <ReadoutCell label={"Chute $\\Delta p$"} value={`${fmt(pipeResult.data.secondaryResults[3]?.value ?? 0)} kPa`} />
            <ReadoutCell label={"Reynolds $Re$"} value={fmt(pipeResult.data.secondaryResults[4]?.value ?? 0, 0)} />
            <ReadoutCell label={"Facteur $f$"} value={fmt(pipeResult.data.secondaryResults[0]?.value ?? 0, 4)} />
          </div>
        )}
        {activeExperiment === 'bernoulli' && bernResult.ok && (
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <ReadoutCell label={"Pression $p_2$"} value={`${fmt(bernResult.data.primaryResult.value)} kPa`} />
            <ReadoutCell label={"Vitesse $v_1$"} value={`${fmt(bernResult.data.secondaryResults[0]?.value ?? 0)} m/s`} />
            <ReadoutCell label={"Vitesse $v_2$"} value={`${fmt(bernResult.data.secondaryResults[1]?.value ?? 0)} m/s`} />
            <ReadoutCell label={"Charge $H_2$"} value={`${fmt(bernResult.data.secondaryResults[3]?.value ?? 0)} m`} />
          </div>
        )}
        {activeExperiment === 'venturi' && (
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <ReadoutCell label={"Dépression $\\Delta p$"} value={`${fmt(venturiComputed.dpKpa)} kPa`} />
            <ReadoutCell label={"Colonne $\\Delta h$"} value={`${fmt(venturiComputed.dhWater)} m`} />
            <ReadoutCell label={"Vitesse col $v_2$"} value={`${fmt(venturiComputed.v2)} m/s`} />
            <ReadoutCell label={"Rapport $\\beta$"} value={fmt(venturiComputed.beta, 2)} />
          </div>
        )}
        {activeExperiment === 'hydrostatics' && hydroResult.ok && (
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <ReadoutCell label={"Pression absolue $p$"} value={`${fmt(hydroResult.data.primaryResult.value)} kPa`} />
            <ReadoutCell label={"Pression relative $\\Delta p$"} value={`${fmt(hydroResult.data.secondaryResults[0]?.value ?? 0)} kPa`} />
          </div>
        )}
      </div>
    </div>
  );
}
