import { PumpStudyRecord } from '../../core/models';
import {
  analyzePumpStudy,
  combinePumpsParallel,
  combinePumpsSeries,
  computeNetworkHeadM,
} from '../../physics/calculations/pumps';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula } from '../../components/scientific/MathFormula';
import { LazyPump3DViewer } from '../../components/scientific/three/LazyThreeViewers';

interface PumpCombineTabProps {
  studies: PumpStudyRecord[];
  study: PumpStudyRecord;
  analysis: ReturnType<typeof analyzePumpStudy>;
  secondStudy: PumpStudyRecord | null;
  secondAnalysis: ReturnType<typeof analyzePumpStudy> | null;
  combinedResults: {
    series: ReturnType<typeof combinePumpsSeries>;
    parallel: ReturnType<typeof combinePumpsParallel>;
  };
  onChangeSecondPumpId: (id: string) => void;
  combine3dMode: 'series' | 'parallel';
  onChangeCombine3dMode: (mode: 'series' | 'parallel') => void;
  settings: FluidLabSettings;
}

export function PumpCombineTab({
  studies,
  study,
  analysis,
  secondStudy,
  secondAnalysis,
  combinedResults,
  onChangeSecondPumpId,
  combine3dMode,
  onChangeCombine3dMode,
  settings,
}: PumpCombineTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <MathFormula
            latex="Q_{\text{série}} = Q_A = Q_B, \quad H_{\text{série}}(Q) = H_A(Q) + H_B(Q)"
            block
            align="left"
            caption="Couplage en série (gain de HMT)"
            copyable
          />
        </div>
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <MathFormula
            latex="H_{\text{parallèle}} = H_A = H_B, \quad Q_{\text{parallèle}}(H) = Q_A(H) + Q_B(H)"
            block
            align="left"
            caption="Couplage en parallèle (gain de débit)"
            copyable
          />
        </div>
      </div>

      <div className="group-list">
        <div className="group-row flex-wrap">
          <span className="text-[15px] text-[var(--label-2)]">Pompe A</span>
          <span className="text-[15px] font-semibold text-[var(--label)]">{study.name}</span>
        </div>
        <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
          <label htmlFor="pump-b-select" className="text-[15px] font-medium text-[var(--label)] shrink-0">
            Pompe B à associer
          </label>
          <select
            id="pump-b-select"
            value={secondStudy?.id || ''}
            onChange={(e) => onChangeSecondPumpId(e.target.value)}
            className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
          >
            {studies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {[...combinedResults.series.warnings, ...combinedResults.parallel.warnings].map((w, i) => (
        <div
          key={i}
          className="px-4 py-3 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[14px] text-[var(--label-2)]"
        >
          {w}
        </div>
      ))}

      <LazyPump3DViewer
        mode="series_parallel"
        combineMode={combine3dMode}
        onChangeCombineMode={onChangeCombine3dMode}
        pumpName={study.name}
        secondPumpName={secondStudy?.name}
        ratedRpm={study.ratedSpeedRpm}
        impellerDiameterMm={study.impellerDiameterMm}
        qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
        qUnit={study.qUnit}
        hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
        npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
        npshrM={analysis.operatingPoint.npshrM}
        useFrenchComma={settings.useFrenchComma}
        height={340}
      />

      <ScientificChart
        title="Comparaison et associations en série / parallèle"
        subtitle="Série (débit identique, hauteurs additionnées) · Parallèle (hauteur identique, débits additionnés avec clapet anti-retour)."
        xLabel="Débit volumique Q"
        xUnit={study.qUnit}
        yLabel="Hauteur manométrique H"
        yUnit="m"
        series={[
          {
            id: 'pump_a',
            name: `Pompe A (${study.name})`,
            points: analysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
            color: '#0284c7',
            mode: 'line',
          },
          ...(secondStudy && secondStudy.id !== study.id && secondAnalysis?.canAnalyze
            ? [
                {
                  id: 'pump_b',
                  name: `Pompe B (${secondStudy.name})`,
                  points: secondAnalysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                  color: '#0ea5e9',
                  mode: 'line' as const,
                  dashed: true,
                },
              ]
            : []),
          {
            id: 'series',
            name: 'Association en SÉRIE (A + B en H)',
            points: combinedResults.series.points.map((p) => ({ x: p.q, y: p.h })),
            color: '#7c3aed',
            mode: 'line',
          },
          {
            id: 'parallel',
            name: 'Association en PARALLÈLE (A + B en Q)',
            points: combinedResults.parallel.points.map((p) => ({ x: p.q, y: p.h })),
            color: '#059669',
            mode: 'line',
          },
          {
            id: 'net_comb',
            name: 'Courbe résistante réseau H_res(Q)',
            points: (combinedResults.parallel.points.length > 0
              ? combinedResults.parallel.points
              : analysis.sampledPumpCurve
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
        exportFilePrefix="pompe_serie_parallele"
      />
    </div>
  );
}
