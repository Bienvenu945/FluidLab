import { useMemo, useState } from 'react';
import { Thermometer } from 'lucide-react';
import {
  computeFluidPropertiesAtTemperature,
  FLUID_FAMILY_META,
  FluidFamilyId,
} from '../../physics/fluids/fluidCorrelations';
import { MathFormula } from './MathFormula';
import { RangeWithSteppers } from '../ui/RangeWithSteppers';
import { ValidatedNumberInput } from '../ui/ValidatedNumberInput';

interface FluidTemperaturePickerProps {
  onApplyFluid: (props: {
    name: string;
    densityKgM3: number;
    dynamicViscosityPaS: number;
    vaporPressureKpa: number;
    temperatureC: number;
  }) => void;
  compact?: boolean;
}

export function FluidTemperaturePicker({ onApplyFluid, compact = false }: FluidTemperaturePickerProps) {
  const [family, setFamily] = useState<FluidFamilyId>('water');
  const [temperatureC, setTemperatureC] = useState(20);
  const [pressureKpa, setPressureKpa] = useState(101.325);
  const [glycolPercent, setGlycolPercent] = useState(30);

  const meta = FLUID_FAMILY_META.find((m) => m.id === family) || FLUID_FAMILY_META[0];

  const computed = useMemo(
    () =>
      computeFluidPropertiesAtTemperature({
        family,
        temperatureC,
        pressureKpa,
        glycolMassPercent: glycolPercent,
      }),
    [family, temperatureC, pressureKpa, glycolPercent]
  );

  const emitChange = (nextFam: FluidFamilyId, nextT: number, nextP: number, nextGly: number) => {
    const res = computeFluidPropertiesAtTemperature({
      family: nextFam,
      temperatureC: nextT,
      pressureKpa: nextP,
      glycolMassPercent: nextGly,
    });
    onApplyFluid({
      name: res.label,
      densityKgM3: Number(res.densityKgM3.toFixed(2)),
      dynamicViscosityPaS: Number(res.dynamicViscosityPaS.toPrecision(4)),
      vaporPressureKpa: Number(res.vaporPressureKpa.toFixed(3)),
      temperatureC: res.temperatureC,
    });
  };

  return (
    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
          <Thermometer className="w-3.5 h-3.5 text-sky-600" />
          <span>Corrélation thermophysique f(T)</span>
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{computed.validityLabel}</span>
      </div>

      <div className={`grid gap-2.5 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Famille de fluide</label>
          <select
            value={family}
            onChange={(e) => {
              const nextF = e.target.value as FluidFamilyId;
              const m = FLUID_FAMILY_META.find((x) => x.id === nextF) || FLUID_FAMILY_META[0];
              const clamped = Math.max(m.minT, Math.min(m.maxT, temperatureC));
              setFamily(nextF);
              setTemperatureC(clamped);
              emitChange(nextF, clamped, pressureKpa, glycolPercent);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {FLUID_FAMILY_META.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Température T</span>
            <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-400">
              {temperatureC.toFixed(1)} °C
            </span>
          </div>
          <RangeWithSteppers
            compact
            ariaLabel="Température T"
            min={meta.minT}
            max={meta.maxT}
            step={0.5}
            value={temperatureC}
            onChange={(t) => {
              setTemperatureC(t);
              emitChange(family, t, pressureKpa, glycolPercent);
            }}
            accentClassName="accent-sky-600"
          />
        </div>

        {family === 'air' && (
          <div>
            <label htmlFor="fluid-temp-pressure" className="block text-xs text-slate-500 mb-1">Pression absolue (kPa)</label>
            <ValidatedNumberInput
              id="fluid-temp-pressure"
              label="Pression absolue"
              unit="kPa"
              min={10}
              max={1000}
              value={pressureKpa}
              onValidChange={(p) => {
                setPressureKpa(p);
                emitChange(family, temperatureC, p, glycolPercent);
              }}
              className="w-full px-2.5 py-1.5 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        )}

        {family === 'glycol_water' && (
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Fraction MEG</span>
              <span className="font-mono tabular-nums font-semibold">{glycolPercent} %</span>
            </div>
            <RangeWithSteppers
              compact
              ariaLabel="Fraction MEG"
              min={10}
              max={60}
              step={5}
              value={glycolPercent}
              onChange={(g) => {
                setGlycolPercent(g);
                emitChange(family, temperatureC, pressureKpa, g);
              }}
              accentClassName="accent-sky-600"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums text-xs pt-1">
        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="font-sans text-xs text-slate-500">
            Masse vol. <MathFormula latex="\rho" />
          </div>
          <div className="font-semibold text-slate-900 dark:text-white">
            {computed.densityKgM3.toFixed(1)} kg/m³
          </div>
        </div>
        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="font-sans text-xs text-slate-500">
            Viscosité dyn. <MathFormula latex="\mu" />
          </div>
          <div className="font-semibold text-slate-900 dark:text-white">
            {(computed.dynamicViscosityPaS * 1000).toFixed(3)} mPa·s
          </div>
        </div>
        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="font-sans text-xs text-slate-500">
            Viscosité cin. <MathFormula latex="\nu" />
          </div>
          <div className="font-semibold text-slate-900 dark:text-white">
            {computed.kinematicViscosityM2S.toExponential(2)} m²/s
          </div>
        </div>
        <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="font-sans text-xs text-slate-500">
            P. vapeur <MathFormula latex="p_v" />
          </div>
          <div className="font-semibold text-slate-900 dark:text-white">
            {computed.vaporPressureKpa.toFixed(2)} kPa
          </div>
        </div>
      </div>

      {computed.warnings.length > 0 && (
        <div className="text-xs text-amber-700 dark:text-amber-300">
          ▲ {computed.warnings[0]}
        </div>
      )}
    </div>
  );
}
