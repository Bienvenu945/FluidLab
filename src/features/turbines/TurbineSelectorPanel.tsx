import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Compass } from 'lucide-react';
import {
  GREVESSE_NS_CLASSIFICATION_TABLE,
  recommendTurbineType,
  TurbineType,
} from '../../physics/machines/turbines';
import { FluidLabSettings } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

interface TurbineSelectorPanelProps {
  settings: FluidLabSettings;
  onApplySelection: (type: TurbineType, headNetM: number, targetFlowM3s: number, speedRpm: number) => void;
}

const TURBINE_LABELS: Record<TurbineType, string> = {
  pelton: 'Turbine Pelton (action)',
  francis: 'Turbine Francis (réaction mixte)',
  kaplan: 'Turbine Kaplan (axiale double réglage)',
};

const GREVESSE_WORKED_PRESETS = [
  { id: 'ex1', label: 'Ex. 1 p. 183 (Pelton 1r1j)', headNetM: 1100, flowRateM3s: 1.0, speedRpm: 500 },
  { id: 'ex2', label: 'Ex. 2 p. 183 (Francis 1r)', headNetM: 165, flowRateM3s: 2.5, speedRpm: 750 },
  { id: 'ex3', label: 'Ex. 3 p. 183 (Kaplan)', headNetM: 24, flowRateM3s: 15.0, speedRpm: 1000 },
  { id: 'q43', label: 'QCM Q43 p. 277 (Pelton)', headNetM: 400, flowRateM3s: 4.0, speedRpm: 600 },
];

export function TurbineSelectorPanel({ settings, onApplySelection }: TurbineSelectorPanelProps) {
  const [headNetM, setHeadNetM] = useState<number>(165);
  const [flowRateM3s, setFlowRateM3s] = useState<number>(2.5);
  const [speedMode, setSpeedMode] = useState<'auto' | 'manual'>('manual');
  const [manualSpeedRpm, setManualSpeedRpm] = useState<number>(750);

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const rec = useMemo(
    () =>
      recommendTurbineType({
        headNetM,
        flowRateM3s,
        speedRpm: speedMode === 'manual' ? manualSpeedRpm : undefined,
        gravity: settings.gravity,
      }),
    [headNetM, flowRateM3s, speedMode, manualSpeedRpm, settings.gravity]
  );

  return (
    <section
      aria-labelledby="turbine-selector-title"
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="turbine-selector-title"
            className="text-base font-semibold text-[var(--label)] flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-[var(--tint)] shrink-0" />
            <span>
              <MathText text="Assistant de choix par vitesse spécifique $n_s$ (Grévesse, p. 182)" />
            </span>
          </h3>
          <p className="text-xs text-[var(--label-2)] mt-0.5">{rec.sourceCitation}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onApplySelection(
              rec.recommendedType,
              headNetM,
              flowRateM3s,
              Math.round(rec.nominalSpeedUsedRpm)
            )
          }
          className="press min-h-[40px] px-3.5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <ChevronRight className="w-4 h-4 shrink-0" />
          <span>Charger en 3D ({TURBINE_LABELS[rec.recommendedType].split(' ')[1]})</span>
        </button>
      </div>

      {/* Worked presets from Grévesse */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[var(--label-2)] inline-flex items-center gap-1">
          <BookOpen className="w-3.5 h-3.5 text-[var(--tint)]" />
          <span>Cas d’application Grévesse :</span>
        </span>
        {GREVESSE_WORKED_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setHeadNetM(p.headNetM);
              setFlowRateM3s(p.flowRateM3s);
              setSpeedMode('manual');
              setManualSpeedRpm(p.speedRpm);
            }}
            className="press px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] text-xs font-medium text-[var(--label)] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 group-list">
          <div className="group-row">
            <label htmlFor="sel-head" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Chute nette $H_n$ (m)" />
            </label>
            <ValidatedNumberInput
              id="sel-head"
              label="Chute nette"
              unit="m"
              min={1}
              max={1800}
              step={1}
              value={headNetM}
              onValidChange={setHeadNetM}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="sel-flow" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Débit turbiné $Q_v$ (m³/s)" />
            </label>
            <ValidatedNumberInput
              id="sel-flow"
              label="Débit"
              unit="m³/s"
              min={0.01}
              max={1000}
              step={0.1}
              value={flowRateM3s}
              onValidChange={setFlowRateM3s}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="sel-speed-mode" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Vitesse $n$ (tr/min)" />
            </label>
            <div className="flex items-center gap-2">
              <select
                id="sel-speed-mode"
                value={speedMode}
                onChange={(e) => setSpeedMode(e.target.value as 'auto' | 'manual')}
                className="min-h-[38px] px-2 text-xs rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              >
                <option value="auto">Auto ({Math.round(rec.nominalSpeedUsedRpm)} tr/min)</option>
                <option value="manual">Manuel</option>
              </select>
              {speedMode === 'manual' && (
                <ValidatedNumberInput
                  min={50}
                  max={3000}
                  step={10}
                  value={manualSpeedRpm}
                  onValidChange={setManualSpeedRpm}
                  ariaLabel="Vitesse manuelle en tours par minute"
                  unit="tr/min"
                  className="w-20 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              )}
            </div>
          </div>
          <div className="p-3 text-xs text-[var(--label-2)] bg-[var(--surface-2)]">
            <MathText text={rec.headDomainFr} />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">Configuration</div>
              <div className="text-xs font-bold text-[var(--tint)] mt-0.5 leading-snug">
                {rec.subConfigFr}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text="$P_u$ estimée ($\eta = 0{,}85$)" />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--label)] mt-0.5">
                {rec.estimatedShaftPowerKw >= 1000
                  ? `${fmt(rec.estimatedShaftPowerKw / 1000, 2)} MW`
                  : `${fmt(rec.estimatedShaftPowerKw, 1)} kW`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text="$n_q$" />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--label)] mt-0.5">
                {fmt(rec.nqMetric, 1)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text="$n_s$ (kW)" />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--label)] mt-0.5">
                {fmt(rec.nsKwMetric, 1)}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] space-y-2 text-xs text-[var(--label)]">
            <MathText text={rec.rationaleFr} />
            {rec.microHydroNoteFr && (
              <p className="text-[var(--tint)] font-medium">
                <MathText text={rec.microHydroNoteFr} />
              </p>
            )}
            <MathFormula
              latex="n_s = \frac{n}{H_n}\sqrt{\frac{P_{\text{kW}}}{\sqrt{H_n}}}, \qquad n_q = \frac{n\sqrt{Q_v}}{H_n^{3/4}}"
              block={false}
              align="left"
            />
          </div>
        </div>
      </div>

      {/* Exact Grévesse p. 182 classification table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--separator)]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--surface-2)] text-[var(--label-2)] border-b border-[var(--separator)]">
              <th className="py-2 px-3 font-semibold">Turbine (Grévesse p. 182)</th>
              <th className="py-2 px-3 font-semibold">Roues / Jets</th>
              <th className="py-2 px-3 font-semibold font-mono">
                <MathText text="Plage $n_s$" />
              </th>
              <th className="py-2 px-3 font-semibold">Domaine indicatif</th>
            </tr>
          </thead>
          <tbody>
            {GREVESSE_NS_CLASSIFICATION_TABLE.map((row) => {
              const isMatch = rec.matchingRowIds.includes(row.id);
              return (
                <tr
                  key={row.id}
                  className={`border-b last:border-b-0 border-[var(--separator)] ${
                    isMatch ? 'bg-sky-500/12 text-[var(--label)] font-semibold' : 'text-[var(--label-2)]'
                  }`}
                >
                  <td className="py-1.5 px-3">{row.labelFr}</td>
                  <td className="py-1.5 px-3">{row.configurationFr}</td>
                  <td className="py-1.5 px-3 font-mono">
                    {row.nsMax === null ? `${row.nsMin} à 1000+` : `${row.nsMin} à ${row.nsMax}`}
                  </td>
                  <td className="py-1.5 px-3">{row.headGuideFr}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
