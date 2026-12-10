import { PumpStudyRecord } from '../../core/models';
import {
  analyzePumpStudy,
  computeAffinityTransform,
  computeNetworkHeadM,
} from '../../physics/calculations/pumps';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

interface PumpAffinityTabProps {
  study: PumpStudyRecord;
  analysis: ReturnType<typeof analyzePumpStudy>;
  affinity: NonNullable<ReturnType<typeof computeAffinityTransform>>;
  targetSpeedRpm: number;
  onChangeTargetSpeedRpm: (val: number) => void;
  targetDiameterMm: number;
  onChangeTargetDiameterMm: (val: number) => void;
  trimModel: 'constant_width_trim' | 'full_geometric_3d';
  onChangeTrimModel: (model: 'constant_width_trim' | 'full_geometric_3d') => void;
  settings: FluidLabSettings;
}

export function PumpAffinityTab({
  study,
  analysis,
  affinity,
  targetSpeedRpm,
  onChangeTargetSpeedRpm,
  targetDiameterMm,
  onChangeTargetDiameterMm,
  trimModel,
  onChangeTrimModel,
  settings,
}: PumpAffinityTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <MathFormula
            latex={
              trimModel === 'constant_width_trim'
                ? '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\frac{D_2}{D_1}, \\; \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\; \\frac{P_2}{P_1} = \\left(\\frac{N_2}{N_1}\\right)^3\\left(\\frac{D_2}{D_1}\\right)^3'
                : '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\left(\\frac{D_2}{D_1}\\right)^3, \\; \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\; \\frac{P_2}{P_1} = \\left(\\frac{N_2}{N_1}\\right)^3\\left(\\frac{D_2}{D_1}\\right)^5'
            }
            block
            align="left"
            caption={
              trimModel === 'constant_width_trim'
                ? 'Rognage roue à largeur constante'
                : 'Similitude géométrique complète 3D'
            }
            copyable
          />
        </div>
        <div className="group-list">
          <div className="group-row">
            <label htmlFor="aff-rpm" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Vitesse $N_2$ (tr/min)"} />
            </label>
            <input
              id="aff-rpm"
              type="number"
              inputMode="decimal"
              step="25"
              value={targetSpeedRpm}
              onChange={(e) => onChangeTargetSpeedRpm(Number(e.target.value) || 0)}
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="aff-diam" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Roue $D_2$ (mm)"} />
            </label>
            <input
              id="aff-diam"
              type="number"
              inputMode="decimal"
              step="5"
              value={targetDiameterMm}
              onChange={(e) => onChangeTargetDiameterMm(Number(e.target.value) || 0)}
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row flex-col items-stretch gap-2 py-2.5">
            <label htmlFor="aff-model" className="text-[14px] font-medium text-[var(--label)]">
              Modèle de similitude diamètre
            </label>
            <select
              id="aff-model"
              value={trimModel}
              onChange={(e) =>
                onChangeTrimModel(e.target.value as 'constant_width_trim' | 'full_geometric_3d')
              }
              className="w-full min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              <option value="constant_width_trim">Rognage à largeur constante (Q∝D, H∝D², P∝D³)</option>
              <option value="full_geometric_3d">Similitude géométrique 3D (Q∝D³, H∝D², P∝D⁵)</option>
            </select>
          </div>
        </div>

        {affinity.assumptions.length > 0 && (
          <ul className="list-none pl-0 space-y-1 text-[14px] text-[var(--label-2)]">
            {affinity.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        )}
        {affinity.warnings.map((w, i) => (
          <div
            key={i}
            className="p-3.5 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)]"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="lg:col-span-8">
        <ScientificChart
          title="Transposition par lois d’affinité : H(Q) nominale vs H(Q) transposée"
          xLabel="Débit volumique Q"
          xUnit={study.qUnit}
          yLabel="Hauteur manométrique H"
          yUnit="m"
          series={[
            {
              id: 'base',
              name: `Nominale (${study.ratedSpeedRpm || '?'} tr/min, ${study.impellerDiameterMm || '?'} mm)`,
              points: analysis.points.map((p) => ({ x: p.qUser, y: p.hM })),
              color: '#0284c7',
              mode: 'line+markers',
            },
            {
              id: 'aff',
              name: `Transposée (${targetSpeedRpm} tr/min, ${targetDiameterMm} mm)`,
              points: affinity.transformedPoints.map((p) => ({ x: p.q, y: p.h })),
              color: '#7c3aed',
              mode: 'line+markers',
            },
            {
              id: 'net',
              name: 'Réseau H_res(Q)',
              points: (affinity.transformedPoints.length > 0
                ? affinity.transformedPoints
                : analysis.points.map((p) => ({ q: p.qUser }))
              )
                .map((p) => ({
                  x: p.q,
                  y: computeNetworkHeadM(
                    p.q,
                    study.qUnit,
                    study.network,
                    study.fluidDensityKgM3,
                    study.fluidViscosityPaS,
                    settings.gravity
                  ),
                }))
                .filter((p): p is { x: number; y: number } => p.y !== null),
              color: '#dc2626',
              mode: 'line',
              dashed: true,
            },
          ]}
          allowRegression={false}
          useFrenchComma={settings.useFrenchComma}
          exportFilePrefix="pompe_affinite"
        />
      </div>
    </div>
  );
}
