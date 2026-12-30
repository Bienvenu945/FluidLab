import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Sliders } from 'lucide-react';
import {
  FrancisSpec,
  KaplanSpec,
  PeltonSpec,
  TurbineCommonMetrics,
  TurbineType,
} from '../../physics/machines/turbines';
import { FluidLabSettings } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathText } from '../../components/scientific/MathFormula';
import { RangeWithSteppers } from '../../components/ui/RangeWithSteppers';
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

interface TurbineControlsPanelProps {
  turbineType: TurbineType;
  peltonSpec: PeltonSpec;
  francisSpec: FrancisSpec;
  kaplanSpec: KaplanSpec;
  activeMetrics: TurbineCommonMetrics | null;
  settings: FluidLabSettings;
  onChangePelton: (next: PeltonSpec) => void;
  onChangeFrancis: (next: FrancisSpec) => void;
  onChangeKaplan: (next: KaplanSpec) => void;
}

export function TurbineControlsPanel({
  turbineType,
  peltonSpec,
  francisSpec,
  kaplanSpec,
  activeMetrics,
  settings,
  onChangePelton,
  onChangeFrancis,
  onChangeKaplan,
}: TurbineControlsPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  return (
    <div className="space-y-4">
      {turbineType === 'pelton' && (
        <div className="group-list">
          <div className="group-row">
            <label htmlFor="pelton-h" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Chute nette $H_n$ (m)" />
            </label>
            <ValidatedNumberInput
              id="pelton-h"
              label="Chute nette"
              unit="m"
              min={20}
              max={1800}
              step={5}
              value={peltonSpec.headNetM}
              onValidChange={(val) => onChangePelton({ ...peltonSpec, headNetM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes conduite $Y/g$ (m)" />
            </label>
            <ValidatedNumberInput
              id="pelton-yg"
              label="Pertes conduite"
              unit="m"
              min={0}
              max={300}
              step={1}
              value={peltonSpec.conduitLossM ?? 0}
              onValidChange={(val) => onChangePelton({ ...peltonSpec, conduitLossM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="pelton-needle">
                <MathText text="Ouverture aiguille / pointeau ($a$)" />
              </label>
              <span className="font-mono text-[var(--tint)]">{peltonSpec.needleOpeningPercent} %</span>
            </div>
            <RangeWithSteppers
              id="pelton-needle"
              ariaLabel="Ouverture aiguille"
              min={10}
              max={100}
              step={1}
              value={peltonSpec.needleOpeningPercent}
              onChange={(val) => onChangePelton({ ...peltonSpec, needleOpeningPercent: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="pelton-deflector">
                <MathText text="Déflecteur étrier–écran ($d$)" />
              </label>
              <span className="font-mono text-amber-600 dark:text-amber-400">
                {peltonSpec.deflectorCutPercent} %
              </span>
            </div>
            <RangeWithSteppers
              id="pelton-deflector"
              ariaLabel="Déflecteur étrier-écran"
              min={0}
              max={100}
              step={2}
              value={peltonSpec.deflectorCutPercent}
              onChange={(val) => onChangePelton({ ...peltonSpec, deflectorCutPercent: val })}
              accentClassName="accent-amber-500"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-rpm" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Vitesse $n$ (tr/min)" />
            </label>
            <ValidatedNumberInput
              id="pelton-rpm"
              label="Vitesse"
              unit="tr/min"
              min={100}
              max={1500}
              step={25}
              value={peltonSpec.speedRpm}
              onValidChange={(val) => onChangePelton({ ...peltonSpec, speedRpm: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-d" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Diamètre roue $D$ (mm)" />
            </label>
            <ValidatedNumberInput
              id="pelton-d"
              label="Diamètre roue"
              unit="mm"
              min={400}
              max={4500}
              step={50}
              value={peltonSpec.wheelDiameterMm}
              onValidChange={(val) => onChangePelton({ ...peltonSpec, wheelDiameterMm: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-jets" className="text-[13px] font-medium text-[var(--label)]">
              Nombre de jets (tuyères)
            </label>
            <ValidatedNumberInput
              id="pelton-jets"
              label="Nombre de jets"
              min={1}
              max={6}
              step={1}
              value={peltonSpec.jetCount}
              onValidChange={(val) => onChangePelton({ ...peltonSpec, jetCount: Math.round(val) })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          {activeMetrics?.peltonDetails && (
            <div className="p-3 text-xs font-mono text-[var(--label-2)] bg-[var(--surface-2)] flex flex-wrap justify-between gap-2">
              <span className="inline-flex items-center gap-1">
                <MathText text={`$D/d = ${fmt(activeMetrics.peltonDetails.wheelToJetNominalRatio, 1)}$`} />{' '}
                {activeMetrics.peltonDetails.wheelToJetNominalRatio >= 9 ? (
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                    <MathText text="$\ge 9$" /> <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                    <MathText text="$< 9$" /> <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span>
                <MathText
                  text={`Auget $M=${fmt(activeMetrics.peltonDetails.bucketDimsMm.M, 0)}$ / $N=${fmt(activeMetrics.peltonDetails.bucketDimsMm.N, 0)}$ / $P=${fmt(activeMetrics.peltonDetails.bucketDimsMm.P, 0)}$ mm`}
                />
              </span>
            </div>
          )}
        </div>
      )}

      {turbineType === 'francis' && (
        <div className="group-list">
          <div className="group-row">
            <label htmlFor="francis-h" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Chute nette $H_n$ (m)" />
            </label>
            <ValidatedNumberInput
              id="francis-h"
              label="Chute nette"
              unit="m"
              min={5}
              max={500}
              step={2}
              value={francisSpec.headNetM}
              onValidChange={(val) => onChangeFrancis({ ...francisSpec, headNetM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes conduite $Y/g$ (m)" />
            </label>
            <ValidatedNumberInput
              id="francis-yg"
              label="Pertes conduite"
              unit="m"
              min={0}
              max={100}
              step={0.5}
              value={francisSpec.conduitLossM ?? 0}
              onValidChange={(val) => onChangeFrancis({ ...francisSpec, conduitLossM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="francis-gv">
                <MathText text="Ouverture distributeur ($D_s$)" />
              </label>
              <span className="font-mono text-[var(--tint)]">{francisSpec.guideVaneOpeningPercent} %</span>
            </div>
            <RangeWithSteppers
              id="francis-gv"
              ariaLabel="Ouverture distributeur Francis"
              min={15}
              max={100}
              step={1}
              value={francisSpec.guideVaneOpeningPercent}
              onChange={(val) => onChangeFrancis({ ...francisSpec, guideVaneOpeningPercent: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-rpm" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Vitesse $n$ (tr/min)" />
            </label>
            <ValidatedNumberInput
              id="francis-rpm"
              label="Vitesse"
              unit="tr/min"
              min={60}
              max={1200}
              step={15}
              value={francisSpec.speedRpm}
              onValidChange={(val) => onChangeFrancis({ ...francisSpec, speedRpm: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-d1" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Diamètre roue $D_1$ (mm)" />
            </label>
            <ValidatedNumberInput
              id="francis-d1"
              label="Diamètre roue"
              unit="mm"
              min={300}
              max={6000}
              step={50}
              value={francisSpec.runnerInletDiameterMm}
              onValidChange={(val) => onChangeFrancis({ ...francisSpec, runnerInletDiameterMm: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-s3s2" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Évasement diffuseur $S_3/S_2$" />
            </label>
            <ValidatedNumberInput
              id="francis-s3s2"
              label="Évasement diffuseur"
              min={1.0}
              max={3.5}
              step={0.1}
              value={francisSpec.draftTubeAreaRatio ?? 1.5}
              onValidChange={(val) => onChangeFrancis({ ...francisSpec, draftTubeAreaRatio: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="francis-hs">
                <MathText text="Hauteur aval $H_{\text{AV}}$ / $H_s$ (m)" />
              </label>
              <span className="font-mono text-[var(--label)]">{fmt(francisSpec.suctionHeightM, 1)} m</span>
            </div>
            <RangeWithSteppers
              id="francis-hs"
              ariaLabel="Hauteur aval Francis"
              min={-6}
              max={7}
              step={0.2}
              value={francisSpec.suctionHeightM}
              onChange={(val) => onChangeFrancis({ ...francisSpec, suctionHeightM: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
        </div>
      )}

      {turbineType === 'kaplan' && (
        <div className="group-list">
          <div className="group-row">
            <label htmlFor="kaplan-h" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Chute nette $H_n$ (m)" />
            </label>
            <ValidatedNumberInput
              id="kaplan-h"
              label="Chute nette"
              unit="m"
              min={2}
              max={75}
              step={0.5}
              value={kaplanSpec.headNetM}
              onValidChange={(val) => onChangeKaplan({ ...kaplanSpec, headNetM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="kaplan-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes amont $Y/g$ (m)" />
            </label>
            <ValidatedNumberInput
              id="kaplan-yg"
              label="Pertes amont"
              unit="m"
              min={0}
              max={20}
              step={0.2}
              value={kaplanSpec.conduitLossM ?? 0}
              onValidChange={(val) => onChangeKaplan({ ...kaplanSpec, conduitLossM: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="kaplan-gv">
                <MathText text="Ouverture distributeur ($D_s$)" />
              </label>
              <span className="font-mono text-[var(--tint)]">{kaplanSpec.guideVaneOpeningPercent} %</span>
            </div>
            <RangeWithSteppers
              id="kaplan-gv"
              ariaLabel="Ouverture distributeur Kaplan"
              min={15}
              max={100}
              step={1}
              value={kaplanSpec.guideVaneOpeningPercent}
              onChange={(val) => onChangeKaplan({ ...kaplanSpec, guideVaneOpeningPercent: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="kaplan-cam" className="text-[13px] font-medium text-[var(--label)]">
              Double réglage conjugué (Grévesse p. 178)
            </label>
            <input
              id="kaplan-cam"
              type="checkbox"
              checked={kaplanSpec.conjugateCamEnabled}
              onChange={(e) =>
                onChangeKaplan({ ...kaplanSpec, conjugateCamEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--tint)] cursor-pointer"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="kaplan-pitch">
                <MathText text="Calage pales $\beta_p$" />
              </label>
              <span className="font-mono text-[var(--label)]">
                {fmt(activeMetrics ? activeMetrics.triangle.beta2Deg : kaplanSpec.bladePitchDeg, 1)}°
                {kaplanSpec.conjugateCamEnabled ? ' (auto)' : ''}
              </span>
            </div>
            <RangeWithSteppers
              id="kaplan-pitch"
              ariaLabel="Calage pales Kaplan"
              min={8}
              max={34}
              step={0.5}
              disabled={kaplanSpec.conjugateCamEnabled}
              value={
                kaplanSpec.conjugateCamEnabled
                  ? (activeMetrics ? activeMetrics.triangle.beta2Deg : kaplanSpec.bladePitchDeg)
                  : kaplanSpec.bladePitchDeg
              }
              onChange={(val) => onChangeKaplan({ ...kaplanSpec, bladePitchDeg: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="kaplan-rpm" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Vitesse $n$ (tr/min)" />
            </label>
            <ValidatedNumberInput
              id="kaplan-rpm"
              label="Vitesse"
              unit="tr/min"
              min={50}
              max={600}
              step={5}
              value={kaplanSpec.speedRpm}
              onValidChange={(val) => onChangeKaplan({ ...kaplanSpec, speedRpm: val })}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="kaplan-hs">
                <MathText text="Hauteur aval $H_{\text{AV}}$ / $H_s$ (m)" />
              </label>
              <span className="font-mono text-[var(--label)]">{fmt(kaplanSpec.suctionHeightM, 1)} m</span>
            </div>
            <RangeWithSteppers
              id="kaplan-hs"
              ariaLabel="Hauteur aval Kaplan"
              min={-6}
              max={5}
              step={0.2}
              value={kaplanSpec.suctionHeightM}
              onChange={(val) => onChangeKaplan({ ...kaplanSpec, suctionHeightM: val })}
              accentClassName="accent-[var(--tint)]"
            />
          </div>
        </div>
      )}

      {/* Advanced fluid & geometry manual parameters */}
      <div className="rounded-xl border border-[var(--separator)] bg-[var(--surface)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="press w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[var(--label)] hover:bg-[var(--surface-2)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[var(--tint)]" />
            <span>Données fluide &amp; géométrie avancées</span>
          </span>
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvanced && (
          <div className="border-t border-[var(--separator)]">
            {turbineType === 'pelton' && (
              <div className="group-list border-0 rounded-none">
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Masse volumique $\\rho$ (kg/m³)'} />
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={2000}
                    step={0.5}
                    value={peltonSpec.fluidDensityKgM3}
                    onChange={(e) =>
                      onChangePelton({
                        ...peltonSpec,
                        fluidDensityKgM3: Math.max(500, Number(e.target.value) || 998.2),
                      })
                    }
                    className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text="Diamètre max injecteur $d$ (mm)" />
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    step={5}
                    value={peltonSpec.nozzleMaxDiameterMm}
                    onChange={(e) =>
                      onChangePelton({
                        ...peltonSpec,
                        nozzleMaxDiameterMm: Math.max(10, Number(e.target.value) || 120),
                      })
                    }
                    className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text="Coefficient vitesse tuyère $C_v$" />
                  </label>
                  <input
                    type="number"
                    min={0.85}
                    max={1.0}
                    step={0.005}
                    value={peltonSpec.nozzleVelocityCoeffCv}
                    onChange={(e) =>
                      onChangePelton({
                        ...peltonSpec,
                        nozzleVelocityCoeffCv: Math.max(0.85, Math.min(1.0, Number(e.target.value) || 0.985)),
                      })
                    }
                    className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Angle sortie auget $\\beta_2$ (°)'} />
                  </label>
                  <input
                    type="number"
                    min={140}
                    max={176}
                    step={1}
                    value={peltonSpec.bucketExitAngleDeg}
                    onChange={(e) =>
                      onChangePelton({
                        ...peltonSpec,
                        bucketExitAngleDeg: Math.max(140, Math.min(176, Number(e.target.value) || 173)),
                      })
                    }
                    className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Frottement auget $\\psi$ / $\\eta_m$ (%)'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Frottement auget"
                      type="number"
                      min={0.75}
                      max={1.0}
                      step={0.01}
                      value={peltonSpec.bucketFrictionCoeff}
                      onChange={(e) =>
                        onChangePelton({
                          ...peltonSpec,
                          bucketFrictionCoeff: Math.max(0.75, Math.min(1.0, Number(e.target.value) || 0.92)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Rendement mécanique %"
                      type="number"
                      min={75}
                      max={99.5}
                      step={0.5}
                      value={peltonSpec.mechanicalEfficiencyPercent}
                      onChange={(e) =>
                        onChangePelton({
                          ...peltonSpec,
                          mechanicalEfficiencyPercent: Math.max(75, Math.min(99.5, Number(e.target.value) || 98)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {turbineType === 'francis' && (
              <div className="group-list border-0 rounded-none">
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Masse vol. $\\rho$ (kg/m³) / $\\eta_m$ (%)'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Masse volumique"
                      type="number"
                      min={500}
                      max={2000}
                      step={0.5}
                      value={francisSpec.fluidDensityKgM3}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          fluidDensityKgM3: Math.max(500, Number(e.target.value) || 998.2),
                        })
                      }
                      className="w-20 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Rendement mécanique %"
                      type="number"
                      min={75}
                      max={99.5}
                      step={0.5}
                      value={francisSpec.mechanicalEfficiencyPercent}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          mechanicalEfficiencyPercent: Math.max(75, Math.min(99.5, Number(e.target.value) || 98)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text="Rapports $D_2/D_1$ et $b_0/D_1$" />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Rapport D2/D1"
                      type="number"
                      min={0.55}
                      max={1.0}
                      step={0.02}
                      value={francisSpec.runnerOutletRatio}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          runnerOutletRatio: Math.max(0.55, Math.min(1.0, Number(e.target.value) || 0.78)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Rapport b0/D1"
                      type="number"
                      min={0.1}
                      max={0.45}
                      step={0.02}
                      value={francisSpec.distributorHeightRatio}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          distributorHeightRatio: Math.max(0.1, Math.min(0.45, Number(e.target.value) || 0.24)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'$p_{\\text{atm}}$ / $p_v$ (kPa)'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Pression atmosphérique kPa"
                      type="number"
                      min={50}
                      max={120}
                      step={0.5}
                      value={francisSpec.pAtmKpa}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          pAtmKpa: Math.max(50, Number(e.target.value) || 101.325),
                        })
                      }
                      className="w-20 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Tension de vapeur kPa"
                      type="number"
                      min={0.5}
                      max={50}
                      step={0.2}
                      value={francisSpec.vaporPressureKpa}
                      onChange={(e) =>
                        onChangeFrancis({
                          ...francisSpec,
                          vaporPressureKpa: Math.max(0.5, Number(e.target.value) || 2.34),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {turbineType === 'kaplan' && (
              <div className="group-list border-0 rounded-none">
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Diamètre $D_{\\text{ext}}$ (mm) / moyeu $\\nu$'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Diamètre extérieur mm"
                      type="number"
                      min={300}
                      max={8000}
                      step={100}
                      value={kaplanSpec.runnerDiameterMm}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          runnerDiameterMm: Math.max(300, Number(e.target.value) || 2400),
                        })
                      }
                      className="w-20 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Rapport moyeu"
                      type="number"
                      min={0.3}
                      max={0.6}
                      step={0.02}
                      value={kaplanSpec.hubRatio}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          hubRatio: Math.max(0.3, Math.min(0.6, Number(e.target.value) || 0.42)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'Masse vol. $\\rho$ (kg/m³) / $\\eta_m$ (%)'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Masse volumique"
                      type="number"
                      min={500}
                      max={2000}
                      step={0.5}
                      value={kaplanSpec.fluidDensityKgM3}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          fluidDensityKgM3: Math.max(500, Number(e.target.value) || 998.2),
                        })
                      }
                      className="w-20 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Rendement mécanique %"
                      type="number"
                      min={75}
                      max={99.5}
                      step={0.5}
                      value={kaplanSpec.mechanicalEfficiencyPercent}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          mechanicalEfficiencyPercent: Math.max(75, Math.min(99.5, Number(e.target.value) || 98)),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label className="text-[12px] text-[var(--label)]">
                    <MathText text={'$p_{\\text{atm}}$ / $p_v$ (kPa)'} />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      aria-label="Pression atmosphérique kPa"
                      type="number"
                      min={50}
                      max={120}
                      step={0.5}
                      value={kaplanSpec.pAtmKpa}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          pAtmKpa: Math.max(50, Number(e.target.value) || 101.325),
                        })
                      }
                      className="w-20 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Tension de vapeur kPa"
                      type="number"
                      min={0.5}
                      max={50}
                      step={0.2}
                      value={kaplanSpec.vaporPressureKpa}
                      onChange={(e) =>
                        onChangeKaplan({
                          ...kaplanSpec,
                          vaporPressureKpa: Math.max(0.5, Number(e.target.value) || 2.34),
                        })
                      }
                      className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {activeMetrics && activeMetrics.warnings.length > 0 && (
        <div className="space-y-2">
          {activeMetrics.warnings.map((w, idx) => (
            <div
              key={idx}
              className="flex min-w-0 items-start gap-2.5 rounded-xl border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-100"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <MathText text={w} />
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
