import { useState } from 'react';
import { Plus, Thermometer, Trash2 } from 'lucide-react';
import {
  PROVENANCE_LABELS,
  PumpCurvePoint,
  PumpStudyRecord,
} from '../../core/models';
import type { PumpAnalysisOutput } from '../../physics/calculations/pumps';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import { coupleViscosityAndDensity } from '../../physics/fluids/customFluid';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

interface PumpSetupPanelProps {
  study: PumpStudyRecord;
  analysis: PumpAnalysisOutput | null;
  onSaveStudy: (study: PumpStudyRecord) => void;
  onUpdatePoint: (ptId: string, field: keyof PumpCurvePoint, raw: string) => void;
  onAddPoint: () => void;
}

export function PumpSetupPanel({
  study,
  analysis,
  onSaveStudy,
  onUpdatePoint,
  onAddPoint,
}: PumpSetupPanelProps) {
  const [showFluidTemp, setShowFluidTemp] = useState(false);
  const [showCustomFluid, setShowCustomFluid] = useState(false);
  const [pumpDensityUnit, setPumpDensityUnit] = useState<'kg/m3' | 'g/cm3'>('kg/m3');
  const [pumpViscUnit, setPumpViscUnit] = useState<'mPa.s' | 'Pa.s'>('mPa.s');
  const [pumpNuUnit, setPumpNuUnit] = useState<'mm2/s' | 'm2/s'>('mm2/s');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Grouped Identification & Test Conditions */}
      <div className="lg:col-span-5 space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-medium text-[var(--label-2)]">
            Identification &amp; conditions d’essai
          </h2>
          <span className="text-[12px] text-[var(--label-2)]">
            {PROVENANCE_LABELS[study.provenance]}
          </span>
        </div>

        <div className="group-list">
          <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
            <label htmlFor="pump-name" className="text-[15px] font-medium text-[var(--label)] shrink-0">
              Nom de l’étude
            </label>
            <input
              id="pump-name"
              type="text"
              value={study.name}
              onChange={(e) => onSaveStudy({ ...study, name: e.target.value })}
              className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
            <label htmlFor="pump-maker" className="text-[15px] font-medium text-[var(--label)] shrink-0">
              Constructeur / Banc
            </label>
            <input
              id="pump-maker"
              type="text"
              value={study.manufacturer}
              onChange={(e) => onSaveStudy({ ...study, manufacturer: e.target.value })}
              placeholder="Ex. KSB / Banc labo"
              className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
            <label htmlFor="pump-ref" className="text-[15px] font-medium text-[var(--label)] shrink-0">
              Référence / Source
            </label>
            <input
              id="pump-ref"
              type="text"
              value={study.modelRef}
              onChange={(e) => onSaveStudy({ ...study, modelRef: e.target.value })}
              placeholder="Ex. Etaline 80-250"
              className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pump-rpm" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Vitesse $N_1$ (tr/min)"} />
            </label>
            <input
              id="pump-rpm"
              type="number"
              inputMode="decimal"
              value={study.ratedSpeedRpm ?? ''}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  ratedSpeedRpm: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pump-diam" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Roue $D_1$ (mm)"} />
            </label>
            <input
              id="pump-diam"
              type="number"
              inputMode="decimal"
              value={study.impellerDiameterMm ?? ''}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  impellerDiameterMm: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pump-qunit" className="text-[15px] font-medium text-[var(--label)]">
              Unité de débit
            </label>
            <select
              id="pump-qunit"
              value={study.qUnit}
              onChange={(e) =>
                onSaveStudy({ ...study, qUnit: e.target.value as PumpStudyRecord['qUnit'] })
              }
              className="min-h-[44px] px-2.5 text-[17px] sm:text-[15px] font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              <option value="m3/h">m³/h</option>
              <option value="L/s">L/s</option>
              <option value="L/min">L/min</option>
              <option value="m3/s">m³/s</option>
            </select>
          </div>
          <div className="group-row">
            <label htmlFor="pump-fluid" className="text-[15px] font-medium text-[var(--label)]">
              Fluide pompé
            </label>
            <select
              id="pump-fluid"
              value={FLUID_PRESETS.find((f) => f.name === study.fluidName)?.id || 'custom'}
              onChange={(e) => {
                if (e.target.value === 'custom') {
                  setShowCustomFluid(true);
                  onSaveStudy({
                    ...study,
                    fluidName:
                      FLUID_PRESETS.some((f) => f.name === study.fluidName)
                        ? 'Fluide personnalisé'
                        : study.fluidName,
                  });
                  return;
                }
                const fl = FLUID_PRESETS.find((f) => f.id === e.target.value);
                if (!fl) return;
                setShowCustomFluid(false);
                onSaveStudy({
                  ...study,
                  fluidName: fl.name,
                  fluidDensityKgM3: fl.density,
                  fluidViscosityPaS: fl.dynamicViscosity,
                  suction: { ...study.suction, vaporPressureKpa: fl.vaporPressurePa / 1000 },
                });
              }}
              className="min-h-[44px] max-w-[210px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              {FLUID_PRESETS.filter((f) => f.category === 'liquide').map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
              <option value="custom">Personnalisé</option>
            </select>
          </div>
          <div className="group-row">
            <label htmlFor="pump-rho" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Masse volumique $\\rho$"} />
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="pump-rho"
                type="number"
                inputMode="decimal"
                step="any"
                value={
                  pumpDensityUnit === 'g/cm3'
                    ? Number((study.fluidDensityKgM3 / 1000).toFixed(4))
                    : Number(study.fluidDensityKgM3.toFixed(2))
                }
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw) || raw <= 0) return;
                  const rhoSi = pumpDensityUnit === 'g/cm3' ? raw * 1000 : raw;
                  onSaveStudy({ ...study, fluidDensityKgM3: rhoSi });
                }}
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
              <select
                aria-label="Unité masse volumique"
                value={pumpDensityUnit}
                onChange={(e) => setPumpDensityUnit(e.target.value as 'kg/m3' | 'g/cm3')}
                className="min-h-[44px] px-2 text-xs font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              >
                <option value="kg/m3">kg/m³</option>
                <option value="g/cm3">g/cm³</option>
              </select>
            </div>
          </div>
          <div className="group-row">
            <label htmlFor="pump-patm" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Pression atm $p_{\\text{atm}}$ (kPa)"} />
            </label>
            <ValidatedNumberInput
              id="pump-patm"
              label="Pression atmosphérique"
              unit="kPa"
              strictlyPositive
              value={study.suction.pAtmKpa}
              onValidChange={(val) =>
                onSaveStudy({
                  ...study,
                  suction: { ...study.suction, pAtmKpa: val },
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pump-eta-motor" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"$\\eta_{\\text{moteur}}$ (%)"} />
            </label>
            <input
              id="pump-eta-motor"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="1"
              max="100"
              placeholder="Optionnel"
              value={study.motorEfficiencyPercent ?? ''}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  motorEfficiencyPercent:
                    e.target.value === '' ? null : Math.min(100, Math.max(1, Number(e.target.value))),
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pump-eta-trans" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"$\\eta_{\\text{transmission}}$ (%)"} />
            </label>
            <input
              id="pump-eta-trans"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="1"
              max="100"
              placeholder="Optionnel"
              value={study.transmissionEfficiencyPercent ?? ''}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  transmissionEfficiencyPercent:
                    e.target.value === '' ? null : Math.min(100, Math.max(1, Number(e.target.value))),
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFluidTemp((v) => !v)}
              className="press inline-flex items-center gap-2 text-[14px] text-[var(--label-2)] cursor-pointer"
            >
              <Thermometer className="w-4 h-4 text-[var(--water)]" />
              <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono tabular-nums">
                <span><MathFormula latex="\mu" /> = {study.fluidViscosityPaS.toExponential(2)} Pa·s</span>
                <span><MathFormula latex="p_v" /> = {study.suction.vaporPressureKpa.toFixed(2)} kPa</span>
              </span>
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setShowCustomFluid((v) => !v)}
                className="text-[13px] font-medium text-[var(--tint)] cursor-pointer"
              >
                {showCustomFluid ? 'Masquer saisie SI' : 'Saisie SI'}
              </button>
              <button
                type="button"
                onClick={() => setShowFluidTemp((v) => !v)}
                className="text-[13px] font-medium text-[var(--tint)] cursor-pointer"
              >
                {showFluidTemp ? 'Masquer f(T)' : <MathFormula latex="f(T)" />}
              </button>
            </div>
          </div>
        </div>

        {(showCustomFluid || !FLUID_PRESETS.some((f) => f.name === study.fluidName)) && (
          <div className="p-3.5 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] space-y-3 text-xs">
            <div className="font-semibold text-[var(--label)]">
              Propriétés SI personnalisées du fluide pompé
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="pump-custom-fluid-name" className="block text-xs text-[var(--label-2)] mb-1">Nom du fluide</label>
                <input
                  id="pump-custom-fluid-name"
                  type="text"
                  value={study.fluidName}
                  onChange={(e) => onSaveStudy({ ...study, fluidName: e.target.value })}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
              <div>
                <label htmlFor="pump-custom-pv" className="block text-xs text-[var(--label-2)] mb-1">
                  <MathText text={"Tension de vapeur $p_v$ (kPa)"} />
                </label>
                <ValidatedNumberInput
                  id="pump-custom-pv"
                  label="Tension de vapeur"
                  unit="kPa"
                  nonNegative
                  value={study.suction.vaporPressureKpa}
                  onValidChange={(val) =>
                    onSaveStudy({
                      ...study,
                      suction: { ...study.suction, vaporPressureKpa: val },
                    })
                  }
                  className="w-full min-h-[38px] px-2.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
              <div>
                <label htmlFor="pump-custom-mu" className="block text-xs text-[var(--label-2)] mb-1">
                  <MathText text={"Viscosité dynamique $\\mu$"} />
                </label>
                <div className="flex gap-1">
                  <input
                    id="pump-custom-mu"
                    type="number"
                    step="any"
                    value={
                      pumpViscUnit === 'mPa.s'
                        ? Number((study.fluidViscosityPaS * 1000).toFixed(4))
                        : Number(study.fluidViscosityPaS.toPrecision(4))
                    }
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw) || raw <= 0) return;
                      const muSi = pumpViscUnit === 'mPa.s' ? raw / 1000 : raw;
                      onSaveStudy({ ...study, fluidViscosityPaS: muSi });
                    }}
                    className="w-full min-h-[38px] px-2 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                  <select
                    aria-label="Unité de viscosité dynamique"
                    value={pumpViscUnit}
                    onChange={(e) => setPumpViscUnit(e.target.value as 'mPa.s' | 'Pa.s')}
                    className="min-h-[38px] px-1.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  >
                    <option value="mPa.s">mPa·s</option>
                    <option value="Pa.s">Pa·s</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="pump-custom-nu" className="block text-xs text-[var(--label-2)] mb-1">
                  <MathText text={"Viscosité cinématique $\\nu$"} />
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="any"
                    value={
                      pumpNuUnit === 'mm2/s'
                        ? Number(((study.fluidViscosityPaS / Math.max(1, study.fluidDensityKgM3)) * 1e6).toFixed(4))
                        : Number((study.fluidViscosityPaS / Math.max(1, study.fluidDensityKgM3)).toPrecision(4))
                    }
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw) || raw <= 0) return;
                      const nuSi = pumpNuUnit === 'mm2/s' ? raw * 1e-6 : raw;
                      const coupled = coupleViscosityAndDensity({
                        driver: 'nu',
                        densityKgM3: study.fluidDensityKgM3,
                        dynamicViscosityPaS: study.fluidViscosityPaS,
                        kinematicViscosityM2S: nuSi,
                      });
                      if (coupled.valid) {
                        onSaveStudy({ ...study, fluidViscosityPaS: coupled.dynamicViscosityPaS });
                      }
                    }}
                    className="w-full min-h-[38px] px-2 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                  <select
                    value={pumpNuUnit}
                    onChange={(e) => setPumpNuUnit(e.target.value as 'mm2/s' | 'm2/s')}
                    className="min-h-[38px] px-1.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  >
                    <option value="mm2/s">mm²/s</option>
                    <option value="m2/s">m²/s</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {showFluidTemp && (
          <FluidTemperaturePicker
            compact
            onApplyFluid={(f) =>
              onSaveStudy({
                ...study,
                fluidName: f.name,
                fluidDensityKgM3: f.densityKgM3,
                fluidViscosityPaS: f.dynamicViscosityPaS,
                suction: { ...study.suction, vaporPressureKpa: f.vaporPressureKpa },
              })
            }
          />
        )}
      </div>

      {/* Pump Characteristic Table */}
      <div className="lg:col-span-7 space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-[13px] font-medium text-[var(--label-2)]">
              Points constructeur / banc d’essai
            </h2>
          </div>
          <button
            type="button"
            onClick={onAddPoint}
            className="press inline-flex items-center gap-1 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--tint)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un point</span>
          </button>
        </div>

        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[14px] text-left">
              <thead className="bg-[var(--surface-2)] border-b border-[var(--separator)] text-[13px] text-[var(--label-2)]">
                <tr>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={`$Q$ (${study.qUnit})`} /></th>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={"$H$ (m)"} /></th>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={`$P_{\\text{abs}}$ (${study.pUnit})`} /></th>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\eta$ (%)"} /></th>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\mathrm{NPSH}_r$ (m)"} /></th>
                  <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\eta$ vérifié"} /></th>
                  <th className="py-2.5 px-1"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)] font-mono tabular-nums">
                {study.points.map((pt) => {
                  const hydrated = analysis?.points.find((hp) => hp.id === pt.id);
                  return (
                    <tr key={pt.id}>
                      {(['q', 'h', 'pAbs', 'etaPercent', 'npshr'] as const).map((field) => (
                        <td key={field} className="p-1.5">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={pt[field] === null ? '' : String(pt[field])}
                            onChange={(e) => onUpdatePoint(pt.id, field, e.target.value)}
                            placeholder="—"
                            className="w-20 min-h-[44px] px-2 text-right text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                          />
                        </td>
                      ))}
                      <td className="py-1.5 px-2.5 text-[13px] font-sans whitespace-nowrap">
                        {hydrated?.etaPercent !== null && hydrated?.etaPercent !== undefined ? (
                          <span className={hydrated.etaSource === 'calculated' ? 'text-[var(--water)] font-medium' : 'text-[var(--label)] font-medium'}>
                            {hydrated.etaPercent.toFixed(1)} % ({hydrated.etaSource === 'calculated' ? 'calculé' : 'saisi'})
                          </span>
                        ) : (
                          <span className="text-[var(--label-2)]">Non fourni</span>
                        )}
                      </td>
                      <td className="p-1 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveStudy({
                              ...study,
                              points: study.points.filter((p) => p.id !== pt.id),
                            })
                          }
                          aria-label="Supprimer ce point"
                          className="press min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--label-2)] hover:text-[var(--warn)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 border-t border-[var(--separator)] bg-[var(--surface-2)] text-[13px] text-[var(--label-2)]">
            <MathText text={"Si $P_{\\text{abs}}$ est fourni sans $\\eta$, $\\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}$ est calculé automatiquement (et réciproquement)."} />
          </div>
        </div>
      </div>
    </div>
  );
}
