import { AlertTriangle } from 'lucide-react';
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

interface TurbineControlsPanelProps {
  turbineType: TurbineType;
  peltonSpec: PeltonSpec;
  francisSpec: FrancisSpec;
  kaplanSpec: KaplanSpec;
  activeMetrics: TurbineCommonMetrics;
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
            <input
              id="pelton-h"
              type="number"
              min={20}
              max={1800}
              step={5}
              value={peltonSpec.headNetM}
              onChange={(e) =>
                onChangePelton({
                  ...peltonSpec,
                  headNetM: Math.max(20, Number(e.target.value) || 20),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes conduite $Y/g$ (m)" />
            </label>
            <input
              id="pelton-yg"
              type="number"
              min={0}
              max={300}
              step={1}
              value={peltonSpec.conduitLossM ?? 0}
              onChange={(e) =>
                onChangePelton({
                  ...peltonSpec,
                  conduitLossM: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="pelton-needle">Ouverture aiguille / pointeau (a)</label>
              <span className="font-mono text-[var(--tint)]">{peltonSpec.needleOpeningPercent} %</span>
            </div>
            <input
              id="pelton-needle"
              type="range"
              min={10}
              max={100}
              step={1}
              value={peltonSpec.needleOpeningPercent}
              onChange={(e) =>
                onChangePelton({ ...peltonSpec, needleOpeningPercent: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="pelton-deflector">Déflecteur étrier–écran (d)</label>
              <span className="font-mono text-amber-600 dark:text-amber-400">
                {peltonSpec.deflectorCutPercent} %
              </span>
            </div>
            <input
              id="pelton-deflector"
              type="range"
              min={0}
              max={100}
              step={2}
              value={peltonSpec.deflectorCutPercent}
              onChange={(e) =>
                onChangePelton({ ...peltonSpec, deflectorCutPercent: Number(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-rpm" className="text-[13px] font-medium text-[var(--label)]">
              Vitesse n (tr/min)
            </label>
            <input
              id="pelton-rpm"
              type="number"
              min={100}
              max={1500}
              step={25}
              value={peltonSpec.speedRpm}
              onChange={(e) =>
                onChangePelton({
                  ...peltonSpec,
                  speedRpm: Math.max(100, Number(e.target.value) || 100),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-d" className="text-[13px] font-medium text-[var(--label)]">
              Diamètre roue D (mm)
            </label>
            <input
              id="pelton-d"
              type="number"
              min={400}
              max={4500}
              step={50}
              value={peltonSpec.wheelDiameterMm}
              onChange={(e) =>
                onChangePelton({
                  ...peltonSpec,
                  wheelDiameterMm: Math.max(400, Number(e.target.value) || 400),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="pelton-jets" className="text-[13px] font-medium text-[var(--label)]">
              Nombre de jets (tuyères)
            </label>
            <input
              id="pelton-jets"
              type="number"
              min={1}
              max={6}
              step={1}
              value={peltonSpec.jetCount}
              onChange={(e) =>
                onChangePelton({
                  ...peltonSpec,
                  jetCount: Math.max(1, Math.min(6, Number(e.target.value) || 1)),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          {activeMetrics.peltonDetails && (
            <div className="p-3 text-[11px] font-mono text-[var(--label-2)] bg-[var(--surface-2)] flex flex-wrap justify-between gap-2">
              <span>
                D/d = {fmt(activeMetrics.peltonDetails.wheelToJetNominalRatio, 1)}{' '}
                {activeMetrics.peltonDetails.wheelToJetNominalRatio >= 9 ? '≥ 9 ✓' : '< 9 ⚠'}
              </span>
              <span>
                Auget M={fmt(activeMetrics.peltonDetails.bucketDimsMm.M, 0)} · N=
                {fmt(activeMetrics.peltonDetails.bucketDimsMm.N, 0)} · P=
                {fmt(activeMetrics.peltonDetails.bucketDimsMm.P, 0)} mm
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
            <input
              id="francis-h"
              type="number"
              min={10}
              max={500}
              step={2}
              value={francisSpec.headNetM}
              onChange={(e) =>
                onChangeFrancis({
                  ...francisSpec,
                  headNetM: Math.max(5, Number(e.target.value) || 5),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes conduite $Y/g$ (m)" />
            </label>
            <input
              id="francis-yg"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={francisSpec.conduitLossM ?? 0}
              onChange={(e) =>
                onChangeFrancis({
                  ...francisSpec,
                  conduitLossM: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="francis-gv">Ouverture distributeur (Ds)</label>
              <span className="font-mono text-[var(--tint)]">{francisSpec.guideVaneOpeningPercent} %</span>
            </div>
            <input
              id="francis-gv"
              type="range"
              min={15}
              max={100}
              step={1}
              value={francisSpec.guideVaneOpeningPercent}
              onChange={(e) =>
                onChangeFrancis({ ...francisSpec, guideVaneOpeningPercent: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-rpm" className="text-[13px] font-medium text-[var(--label)]">
              Vitesse n (tr/min)
            </label>
            <input
              id="francis-rpm"
              type="number"
              min={60}
              max={1200}
              step={15}
              value={francisSpec.speedRpm}
              onChange={(e) =>
                onChangeFrancis({
                  ...francisSpec,
                  speedRpm: Math.max(60, Number(e.target.value) || 60),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-d1" className="text-[13px] font-medium text-[var(--label)]">
              Diamètre roue D₁ (mm)
            </label>
            <input
              id="francis-d1"
              type="number"
              min={300}
              max={6000}
              step={50}
              value={francisSpec.runnerInletDiameterMm}
              onChange={(e) =>
                onChangeFrancis({
                  ...francisSpec,
                  runnerInletDiameterMm: Math.max(300, Number(e.target.value) || 300),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="francis-s3s2" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Évasement diffuseur $S_3/S_2$" />
            </label>
            <input
              id="francis-s3s2"
              type="number"
              min={1.0}
              max={3.5}
              step={0.1}
              value={francisSpec.draftTubeAreaRatio ?? 1.5}
              onChange={(e) =>
                onChangeFrancis({
                  ...francisSpec,
                  draftTubeAreaRatio: Math.max(1.0, Number(e.target.value) || 1.5),
                })
              }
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
            <input
              id="francis-hs"
              type="range"
              min={-6}
              max={7}
              step={0.2}
              value={francisSpec.suctionHeightM}
              onChange={(e) =>
                onChangeFrancis({ ...francisSpec, suctionHeightM: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)]"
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
            <input
              id="kaplan-h"
              type="number"
              min={2}
              max={75}
              step={0.5}
              value={kaplanSpec.headNetM}
              onChange={(e) =>
                onChangeKaplan({
                  ...kaplanSpec,
                  headNetM: Math.max(2, Number(e.target.value) || 2),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="kaplan-yg" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Pertes amont $Y/g$ (m)" />
            </label>
            <input
              id="kaplan-yg"
              type="number"
              min={0}
              max={20}
              step={0.2}
              value={kaplanSpec.conduitLossM ?? 0}
              onChange={(e) =>
                onChangeKaplan({
                  ...kaplanSpec,
                  conduitLossM: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="p-3.5 space-y-1.5 border-b border-[var(--separator)]">
            <div className="flex justify-between text-xs font-medium text-[var(--label)]">
              <label htmlFor="kaplan-gv">Ouverture distributeur (Ds)</label>
              <span className="font-mono text-[var(--tint)]">{kaplanSpec.guideVaneOpeningPercent} %</span>
            </div>
            <input
              id="kaplan-gv"
              type="range"
              min={15}
              max={100}
              step={1}
              value={kaplanSpec.guideVaneOpeningPercent}
              onChange={(e) =>
                onChangeKaplan({ ...kaplanSpec, guideVaneOpeningPercent: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)]"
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
                {fmt(activeMetrics.triangle.beta2Deg, 1)}°{kaplanSpec.conjugateCamEnabled ? ' (auto)' : ''}
              </span>
            </div>
            <input
              id="kaplan-pitch"
              type="range"
              min={8}
              max={34}
              step={0.5}
              disabled={kaplanSpec.conjugateCamEnabled}
              value={
                kaplanSpec.conjugateCamEnabled
                  ? activeMetrics.triangle.beta2Deg
                  : kaplanSpec.bladePitchDeg
              }
              onChange={(e) =>
                onChangeKaplan({ ...kaplanSpec, bladePitchDeg: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)] disabled:opacity-50"
            />
          </div>
          <div className="group-row">
            <label htmlFor="kaplan-rpm" className="text-[13px] font-medium text-[var(--label)]">
              Vitesse n (tr/min)
            </label>
            <input
              id="kaplan-rpm"
              type="number"
              min={50}
              max={600}
              step={5}
              value={kaplanSpec.speedRpm}
              onChange={(e) =>
                onChangeKaplan({
                  ...kaplanSpec,
                  speedRpm: Math.max(50, Number(e.target.value) || 50),
                })
              }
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
            <input
              id="kaplan-hs"
              type="range"
              min={-6}
              max={5}
              step={0.2}
              value={kaplanSpec.suctionHeightM}
              onChange={(e) =>
                onChangeKaplan({ ...kaplanSpec, suctionHeightM: Number(e.target.value) })
              }
              className="w-full accent-[var(--tint)]"
            />
          </div>
        </div>
      )}

      {activeMetrics.warnings.length > 0 && (
        <div className="space-y-2">
          {activeMetrics.warnings.map((w, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
