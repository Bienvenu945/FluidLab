import { CalculationOutput, CalculatorToolId } from '../../physics/types';
import { FluidLabSettings } from '../../services/storage/localStore';
import { MathFormula } from '../../components/scientific/MathFormula';
import { CALCULATOR_TOOLS } from './calculatorToolsMeta';
import { CalculatorInputsForm } from './CalculatorInputsForm';
import { CalculatorResultPanel } from './CalculatorResultPanel';
import { useCalculatorState } from './useCalculatorState';

interface CalculatorViewProps {
  activeTool: CalculatorToolId;
  onSelectTool: (tool: CalculatorToolId) => void;
  reloadedCalculation: CalculationOutput | null;
  onClearReloaded: () => void;
  settings: FluidLabSettings;
  onSaveCalculation: (calc: CalculationOutput) => void;
  onOpenHelp: () => void;
}

export function CalculatorView({
  activeTool,
  onSelectTool,
  reloadedCalculation,
  onClearReloaded,
  settings,
  onSaveCalculation,
  onOpenHelp,
}: CalculatorViewProps) {
  const {
    result,
    errors,
    copied,
    showFluidTemp,
    setShowFluidTemp,
    formState,
    formSetters,
    pInletKpa,
    applyFluidPreset,
    applyRoughnessPreset,
    loadEngineeringPreset,
    handleCompute,
    handleCopySummary,
    fmt,
    clearResultFeedback,
  } = useCalculatorState({
    activeTool,
    reloadedCalculation,
    onClearReloaded,
    settings,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            Calculateur scientifique
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1">
            Calculs déterministes normalisés en unités SI, avec étapes intermédiaires et hypothèses vérifiables.
          </p>
        </div>
        <div className="text-[14px] font-mono tabular-nums text-[var(--label-2)] shrink-0">
          <MathFormula latex="g" /> = {fmt(settings.gravity)} m/s²
        </div>
      </div>

      {/* Tool Selector Strip */}
      <nav
        aria-label="Modules de calcul"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        {CALCULATOR_TOOLS.map((t) => {
          const isActive = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onSelectTool(t.id);
                clearResultFeedback();
              }}
              className={`press min-h-[44px] px-3.5 rounded-xl border text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
              }`}
            >
              <span className="text-[13px] opacity-85 whitespace-nowrap">
                <MathFormula latex={t.symbol} />
              </span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <CalculatorInputsForm
          activeTool={activeTool}
          state={formState}
          setters={formSetters}
          showFluidTemp={showFluidTemp}
          onToggleFluidTemp={() => setShowFluidTemp((v) => !v)}
          onApplyFluidPreset={applyFluidPreset}
          onApplyRoughnessPreset={applyRoughnessPreset}
          onLoadEngineeringPreset={loadEngineeringPreset}
          onResetFeedback={clearResultFeedback}
          onSubmit={handleCompute}
          errors={errors}
        />

        <CalculatorResultPanel
          result={result}
          settings={settings}
          copied={copied}
          pInletKpa={pInletKpa}
          onCopySummary={() => void handleCopySummary()}
          onSaveCalculation={onSaveCalculation}
          onOpenHelp={onOpenHelp}
        />
      </div>
    </div>
  );
}
