import { FormEvent } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { CalculatorToolId, ValidationIssue } from '../../physics/types';
import { MathFormula } from '../../components/scientific/MathFormula';
import {
  CALCULATOR_TOOLS,
  TOOLS_WITH_ENGINEERING_PRESET,
  TOOLS_WITH_FLUID_PRESET,
} from './calculatorToolsMeta';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';
import { CalculatorFluidSection } from './CalculatorFluidSection';
import { CalculatorPipeFlowForms } from './CalculatorPipeFlowForms';
import { CalculatorInstrumentForms } from './CalculatorInstrumentForms';
import { CalculatorAdvancedForms } from './CalculatorAdvancedForms';

export type { CalculatorFormState, CalculatorFormSetters } from './calculatorFormTypes';

interface CalculatorInputsFormProps {
  activeTool: CalculatorToolId;
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
  showFluidTemp: boolean;
  onToggleFluidTemp: () => void;
  onApplyFluidPreset: (fluidId: string) => void;
  onApplyRoughnessPreset: (roughnessId: string) => void;
  onLoadEngineeringPreset: () => void;
  onResetFeedback: () => void;
  onSubmit: (e: FormEvent) => void;
  errors: ValidationIssue[];
}

export function CalculatorInputsForm({
  activeTool,
  state,
  setters,
  showFluidTemp,
  onToggleFluidTemp,
  onApplyFluidPreset,
  onApplyRoughnessPreset,
  onLoadEngineeringPreset,
  onResetFeedback,
  onSubmit,
  errors,
}: CalculatorInputsFormProps) {
  const hasFluidPreset = TOOLS_WITH_FLUID_PRESET.has(activeTool);
  const hasEngineeringPreset = TOOLS_WITH_ENGINEERING_PRESET.has(activeTool);
  const activeToolMeta = CALCULATOR_TOOLS.find((t) => t.id === activeTool);

  return (
    <form onSubmit={onSubmit} className="lg:col-span-5 space-y-5">
      {/* Section Header + Quick Actions */}
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-[17px] font-semibold text-[var(--label)]">
          Paramètres d’entrée
        </h2>
        <div className="flex items-center gap-1">
          {hasEngineeringPreset && (
            <button
              type="button"
              onClick={onLoadEngineeringPreset}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-[14px] font-medium text-[var(--tint)] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Exemple type</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetFeedback}
            className="press inline-flex items-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-[14px] text-[var(--label-2)] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Effacer</span>
          </button>
        </div>
      </div>

      {activeToolMeta?.formulaLatex && (
        <div className="px-3.5 py-2.5 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)] overflow-x-auto">
          <MathFormula latex={activeToolMeta.formulaLatex} block align="left" />
        </div>
      )}

      {hasFluidPreset && (
        <CalculatorFluidSection
          state={state}
          setters={setters}
          showFluidTemp={showFluidTemp}
          onToggleFluidTemp={onToggleFluidTemp}
          onApplyFluidPreset={onApplyFluidPreset}
        />
      )}

      <CalculatorPipeFlowForms
        activeTool={activeTool}
        state={state}
        setters={setters}
        onApplyRoughnessPreset={onApplyRoughnessPreset}
      />

      <CalculatorInstrumentForms
        activeTool={activeTool}
        state={state}
        setters={setters}
      />

      <CalculatorAdvancedForms
        activeTool={activeTool}
        state={state}
        setters={setters}
      />

      {errors.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)] space-y-1"
        >
          <div className="font-semibold">Erreurs de validation</div>
          <ul className="list-none pl-0 space-y-1">
            {errors.map((err, i) => (
              <li key={`${err.field}-${i}`}>{err.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-1">
        <label
          htmlFor="live-auto-calc"
          className="text-[13px] font-medium text-[var(--label-2)] cursor-pointer select-none"
        >
          Recalcul temps réel (SI, Re, f, ΔH, ΔP)
        </label>
        <input
          id="live-auto-calc"
          type="checkbox"
          checked={state.liveAutoCalc}
          onChange={(e) => setters.setLiveAutoCalc(e.target.checked)}
          className="w-5 h-5 accent-[var(--tint)] cursor-pointer"
        />
      </div>

      <button
        type="submit"
        className="press w-full min-h-[48px] px-4 rounded-[14px] bg-[var(--tint)] text-white dark:text-slate-950 text-[17px] font-semibold cursor-pointer"
      >
        Calculer avec le moteur SI
      </button>
    </form>
  );
}
