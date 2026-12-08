import { Thermometer } from 'lucide-react';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { MathText } from '../../components/scientific/MathFormula';
import {
  CalculatorNumberRow,
  CalculatorNumberUnitRow,
  CalculatorSelectRow,
} from './CalculatorFieldRow';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';

interface CalculatorFluidSectionProps {
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
  showFluidTemp: boolean;
  onToggleFluidTemp: () => void;
  onApplyFluidPreset: (fluidId: string) => void;
}

export function CalculatorFluidSection({
  state,
  setters,
  showFluidTemp,
  onToggleFluidTemp,
  onApplyFluidPreset,
}: CalculatorFluidSectionProps) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
        {[
          { id: 'preset' as const, label: 'Catalogue' },
          { id: 'temp' as const, label: 'Corrélation f(T)' },
          { id: 'custom' as const, label: 'Personnalisé' },
        ].map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => {
              setters.setFluidSourceMode(mode.id);
              if (mode.id === 'temp' && !showFluidTemp) onToggleFluidTemp();
            }}
            className={`press min-h-[42px] px-2 text-[13px] font-medium rounded-lg transition-colors cursor-pointer ${
              state.fluidSourceMode === mode.id
                ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                : 'text-[var(--label-2)]'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {state.fluidSourceMode === 'preset' && (
        <div className="group-list">
          <CalculatorSelectRow
            id="fluid-preset"
            label="Fluide de référence"
            value=""
            onChange={onApplyFluidPreset}
            placeholder="Choisir un fluide..."
            options={FLUID_PRESETS.map((f) => ({
              value: f.id,
              label: `${f.name} (${f.density} kg/m³)`,
            }))}
          />
          <button
            type="button"
            onClick={() => {
              setters.setFluidSourceMode('temp');
              if (!showFluidTemp) onToggleFluidTemp();
            }}
            className="group-row press w-full text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--label)]">
              <Thermometer className="w-4 h-4 text-[var(--water)]" />
              <span>
                <MathText text={'Ajuster selon $T$ (°C) ou passer en mode Personnalisé'} />
              </span>
            </span>
            <span className="text-[13px] font-medium text-[var(--tint)] shrink-0">
              Régler
            </span>
          </button>
        </div>
      )}

      {state.fluidSourceMode === 'temp' && (
        <FluidTemperaturePicker
          compact
          onApplyFluid={(f) => {
            setters.onChangeDensityWithCoupling(String(f.densityKgM3), 'kg/m3');
            setters.onChangeMuWithCoupling(
              String(Number((f.dynamicViscosityPaS * 1000).toPrecision(4))),
              'mPa.s'
            );
            setters.setFluidTempC(String(f.temperatureC));
            setters.setPVapor(String(f.vaporPressureKpa));
            setters.setPVaporUnit('kPa');
          }}
        />
      )}

      {state.fluidSourceMode === 'custom' && (
        <div className="space-y-2">
          <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            <MathText text={'Fluide personnalisé ($\\mu = \\rho\\,\\nu$ couplés automatiquement)'} />
          </div>
          <div className="group-list">
            <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
              <label
                htmlFor="custom-fluid-name"
                className="text-[14px] font-medium text-[var(--label)] shrink-0"
              >
                Désignation fluide
              </label>
              <input
                id="custom-fluid-name"
                type="text"
                value={state.fluidNameCustom}
                onChange={(e) => setters.setFluidNameCustom(e.target.value)}
                placeholder="Ex. Huile ISO VG 46"
                className="w-full sm:max-w-[210px] sm:ml-auto min-h-[42px] px-2.5 text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <CalculatorNumberUnitRow
              id="custom-rho"
              label={'Masse volumique ($\\rho$)'}
              value={state.density}
              onChangeValue={(v) => setters.onChangeDensityWithCoupling(v, state.densityUnit)}
              unitValue={state.densityUnit}
              onChangeUnit={(u) => setters.onChangeDensityWithCoupling(state.density, u)}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="custom-mu"
              label={'Viscosité dynamique ($\\mu$)'}
              value={state.viscosity}
              onChangeValue={(v) => setters.onChangeMuWithCoupling(v, state.viscosityUnit)}
              unitValue={state.viscosityUnit}
              onChangeUnit={(u) => setters.onChangeMuWithCoupling(state.viscosity, u)}
              quantity="dynamicViscosity"
            />
            <CalculatorNumberUnitRow
              id="custom-nu"
              label={'Viscosité cinématique ($\\nu$)'}
              value={state.kinematicViscosity}
              onChangeValue={(v) => setters.onChangeNuWithCoupling(v, state.kinematicViscosityUnit)}
              unitValue={state.kinematicViscosityUnit}
              onChangeUnit={(u) => setters.onChangeNuWithCoupling(state.kinematicViscosity, u)}
              quantity="kinematicViscosity"
            />
            <CalculatorNumberRow
              id="custom-temp"
              label={'Température ($T$)'}
              unitHint="°C"
              value={state.fluidTempC}
              onChangeValue={setters.setFluidTempC}
            />
            <CalculatorNumberUnitRow
              id="custom-press"
              label={'Pression statique ($P$)'}
              value={state.fluidPressure}
              onChangeValue={setters.setFluidPressure}
              unitValue={state.fluidPressureUnit}
              onChangeUnit={setters.setFluidPressureUnit}
              quantity="pressure"
            />
          </div>
          {state.fluidBoundErrors.length > 0 && (
            <div className="p-3 rounded-xl border border-[var(--warn)]/45 bg-[var(--warn)]/10 text-[13px] text-[var(--warn)] space-y-0.5">
              {state.fluidBoundErrors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}
          {state.fluidBoundWarnings.length > 0 && (
            <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-[13px] text-amber-700 dark:text-amber-300 space-y-0.5">
              {state.fluidBoundWarnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
