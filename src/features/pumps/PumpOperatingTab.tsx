import { MutableRefObject } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PumpStudyRecord } from '../../core/models';
import { CentrifugalLiveSimulation } from '../../physics/machines/pumps';
import { computePumpEfficiencyHillSurface } from '../../physics/fluids/customFluid';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import type { Pump3DMode } from '../../components/scientific/three/Pump3DViewer';
import {
  LazyEfficiencyHill3DChart,
  LazyPump3DViewer,
  MachineViewerHandle,
} from '../../components/scientific/three/LazyThreeViewers';
import { PumpLiveSimulationCard } from './PumpLiveSimulationCard';
import { PumpNetworkResistanceCard } from './PumpNetworkResistanceCard';

interface PumpOperatingTabProps {
  study: PumpStudyRecord;
  simulation: CentrifugalLiveSimulation;
  efficiencyHillGrid: ReturnType<typeof computePumpEfficiencyHillSurface>;
  secondPumpName?: string;
  pump3dMode: Pump3DMode;
  onChangePump3dMode: (mode: Pump3DMode) => void;
  combine3dMode: 'series' | 'parallel';
  onChangeCombine3dMode: (mode: 'series' | 'parallel') => void;
  settings: FluidLabSettings;
  fmt: (val: number | null, d?: number) => string;
  onSaveStudy: (study: PumpStudyRecord) => void;
  pump3dViewerRef?: MutableRefObject<MachineViewerHandle | null>;
}

export function PumpOperatingTab({
  study,
  simulation,
  efficiencyHillGrid,
  secondPumpName,
  pump3dMode,
  onChangePump3dMode,
  combine3dMode,
  onChangeCombine3dMode,
  settings,
  fmt,
  onSaveStudy,
  pump3dViewerRef,
}: PumpOperatingTabProps) {
  const analysis = simulation.effective;
  const baseline = simulation.baseline;
  const hasSimDelta = analysis !== baseline;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-5">
        {/* Operating Point Hero & Telemetry */}
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] overflow-hidden">
          <div className="p-5 border-b border-[var(--separator)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-semibold text-[var(--label)]">
                Point de fonctionnement
              </h3>
              {analysis.operatingPoint.found && (
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--water)]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Convergé</span>
                </span>
              )}
            </div>

            {!analysis.operatingPoint.found ? (
              <p className="text-[14px] text-[var(--label-2)]">
                {analysis.operatingPoint.diagnostic}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="text-[12px] text-[var(--label-2)]">
                    <MathText text={"Débit $Q_{\\text{op}}$"} />
                  </div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[var(--water)]">
                    {fmt(analysis.operatingPoint.qUser, 2)}
                  </div>
                  <div className="text-[13px] font-mono text-[var(--label-2)]">
                    {study.qUnit}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[var(--label-2)]">
                    <MathText text={"Hauteur $H_{\\text{op}}$"} />
                  </div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[var(--water)]">
                    {fmt(analysis.operatingPoint.hM, 2)}
                  </div>
                  <div className="text-[13px] font-mono text-[var(--label-2)]">m</div>
                </div>
              </div>
            )}
          </div>

          {analysis.operatingPoint.found && (
            <div className="divide-y divide-[var(--separator)]">
              <div className="group-row">
                <span className="text-[14px] text-[var(--label-2)]">
                  <MathText text={"Puissance hydraulique $P_{\\text{hyd}}$"} />
                </span>
                <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                  {fmt(analysis.operatingPoint.pHydKw, 2)} kW
                </span>
              </div>
              <div className="group-row">
                <span className="text-[14px] text-[var(--label-2)]">
                  <MathText text={"Puissance absorbée $P_{\\text{abs}}$"} />
                </span>
                <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                  {analysis.operatingPoint.pAbsKw !== null
                    ? `${fmt(analysis.operatingPoint.pAbsKw, 2)} kW`
                    : 'Non fournie'}
                </span>
              </div>
              <div className="group-row">
                <span className="text-[14px] text-[var(--label-2)]">
                  <MathText text={"Rendement $\\eta_{\\text{op}}$"} />
                </span>
                <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                  {analysis.operatingPoint.etaPercent !== null
                    ? `${fmt(analysis.operatingPoint.etaPercent, 1)} %`
                    : 'Non fourni'}
                </span>
              </div>
              {analysis.operatingPoint.globalEfficiencyPercent != null && (
                <div className="group-row">
                  <span className="text-[14px] text-[var(--label-2)]">
                    <MathText text={"$\\eta_{\\text{global}}$ ($m\\cdot p\\cdot t$)"} />
                  </span>
                  <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--water)]">
                    {fmt(analysis.operatingPoint.globalEfficiencyPercent, 1)} %
                  </span>
                </div>
              )}
              {analysis.operatingPoint.electricalPowerKw != null && (
                <div className="group-row">
                  <span className="text-[14px] text-[var(--label-2)]">
                    <MathText text={"Puissance électrique $P_{\\text{élec}}$"} />
                  </span>
                  <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                    {fmt(analysis.operatingPoint.electricalPowerKw, 2)} kW
                  </span>
                </div>
              )}
              {analysis.operatingPoint.bepQUser !== null && (
                <div className="group-row">
                  <span className="text-[14px] text-[var(--label-2)]">
                    <MathText text={"BEP ($Q / \\eta_{\\max}$)"} />
                  </span>
                  <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                    {fmt(analysis.operatingPoint.bepQUser, 1)} {study.qUnit} ({fmt(analysis.operatingPoint.bepEtaPercent, 1)} %)
                  </span>
                </div>
              )}
              <div className="group-row">
                <span className="text-[14px] text-[var(--label-2)]">
                  <MathText text={"$\\mathrm{NPSH}_a / \\mathrm{NPSH}_r$"} />
                </span>
                <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                  {fmt(analysis.operatingPoint.npshaM, 2)} m /{' '}
                  {analysis.operatingPoint.npshrM !== null
                    ? `${fmt(analysis.operatingPoint.npshrM, 2)} m`
                    : 'Non fourni'}
                </span>
              </div>
            </div>
          )}

          {analysis.fitH && (
            <div className="p-4 border-t border-[var(--separator)] bg-[var(--surface-2)] space-y-2">
              <div className="flex items-center justify-between text-[13px] text-[var(--label-2)]">
                <span>Régression polynomiale</span>
                <span className="font-mono font-semibold text-[var(--label)]">
                  <MathFormula latex={`R^2 = ${analysis.fitH.r2.toFixed(4)}`} />
                </span>
              </div>
              <div className="overflow-x-auto text-[13px]">
                <MathFormula latex={analysis.fitH.equationLatex.replace(/^y\(Q\)/, 'H(Q)')} />
              </div>
            </div>
          )}
        </div>

        <PumpLiveSimulationCard
          study={study}
          simulation={simulation}
          onSaveStudy={onSaveStudy}
          fmt={fmt}
        />

        <PumpNetworkResistanceCard study={study} onSaveStudy={onSaveStudy} />
      </div>

      {/* Charts & 3D Synoptic Column */}
      <div className="lg:col-span-8 space-y-6">
        <LazyPump3DViewer
          mode={pump3dMode}
          onChangeMode={onChangePump3dMode}
          pumpName={study.name}
          ratedRpm={simulation.effectiveSpeedRpm}
          impellerDiameterMm={simulation.effectiveDiameterMm}
          diameterRatio={simulation.dRatio}
          wearRingWearPercent={simulation.faultSummary.wearRingWearPercent}
          airIngressPercent={simulation.faultSummary.airIngressPercent}
          qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
          qUnit={study.qUnit}
          hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
          npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
          npshrM={analysis.operatingPoint.npshrM}
          combineMode={combine3dMode}
          onChangeCombineMode={onChangeCombine3dMode}
          secondPumpName={secondPumpName}
          useFrenchComma={settings.useFrenchComma}
          viewerActionsRef={pump3dViewerRef}
        />

        {analysis.canAnalyze && (
          <>
            <ScientificChart
              title="Courbe caractéristique H(Q) et courbe résistante du réseau"
              subtitle={
                hasSimDelta
                  ? 'Comparaison courbe nominale vs état simulé (vitesse, rognage D₂ ou défauts pédagogiques).'
                  : 'Points constructeur/mesures (cercles), ajustement polynomial H(Q), réseau H_res(Q) et intersection.'
              }
              xLabel="Débit volumique Q"
              xUnit={study.qUnit}
              yLabel="Hauteur manométrique H"
              yUnit="m"
              series={[
                ...(hasSimDelta && baseline.canAnalyze
                  ? [
                      {
                        id: 'h_base',
                        name: 'Nominale H₀(Q)',
                        points: baseline.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                        color: '#94a3b8',
                        mode: 'line' as const,
                        dashed: true,
                        strokeWidth: 1.8,
                      },
                    ]
                  : []),
                {
                  id: 'h_fit',
                  name: hasSimDelta ? 'Pompe simulée H(Q)' : 'Pompe H(Q) ajustée',
                  points: analysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                  color: simulation.faultSummary.hasActiveFault ? '#d97706' : '#0284c7',
                  mode: 'line',
                  strokeWidth: 2.4,
                },
                {
                  id: 'h_raw',
                  name: 'Points saisis / relevés',
                  points: analysis.points.map((p) => ({ x: p.qUser, y: p.hM })),
                  color: '#0369a1',
                  mode: 'scatter',
                },
                {
                  id: 'h_net',
                  name: 'Réseau H_res(Q)',
                  points: (hasSimDelta ? baseline.sampledPumpCurve : analysis.sampledPumpCurve)
                    .filter((p) => p.hNet !== null)
                    .map((p) => ({ x: p.q, y: p.hNet! })),
                  color: '#dc2626',
                  mode: 'line',
                  dashed: true,
                  strokeWidth: 2,
                },
              ]}
              markers={
                analysis.operatingPoint.found &&
                analysis.operatingPoint.qUser !== null &&
                analysis.operatingPoint.hM !== null
                  ? [
                      {
                        x: analysis.operatingPoint.qUser,
                        y: analysis.operatingPoint.hM,
                        label: `Pt fonct. (${analysis.operatingPoint.qUser.toFixed(1)} ; ${analysis.operatingPoint.hM.toFixed(1)} m)`,
                        color: '#059669',
                      },
                    ]
                  : []
              }
              allowRegression={false}
              useFrenchComma={settings.useFrenchComma}
              exportFilePrefix="pompe_H_Q"
            />

            {(analysis.fitP || analysis.fitEta) && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {analysis.fitEta && (
                  <ScientificChart
                    title="Courbe de rendement η(Q)"
                    xLabel="Débit Q"
                    xUnit={study.qUnit}
                    yLabel="Rendement η"
                    yUnit="%"
                    height={250}
                    series={[
                      {
                        id: 'eta_fit',
                        name: 'η(Q) ajusté',
                        points: analysis.sampledPumpCurve
                          .filter((p) => p.eta !== null)
                          .map((p) => ({ x: p.q, y: p.eta! })),
                        color: '#059669',
                        mode: 'line',
                      },
                      {
                        id: 'eta_pts',
                        name: 'Valeurs η',
                        points: analysis.points
                          .filter((p) => p.etaPercent !== null)
                          .map((p) => ({ x: p.qUser, y: p.etaPercent! })),
                        color: '#047857',
                        mode: 'scatter',
                      },
                    ]}
                    allowRegression={false}
                    useFrenchComma={settings.useFrenchComma}
                    exportFilePrefix="pompe_eta_Q"
                  />
                )}

                {analysis.fitP && (
                  <ScientificChart
                    title="Courbe de puissance absorbée P_abs(Q)"
                    xLabel="Débit Q"
                    xUnit={study.qUnit}
                    yLabel="Puissance P_abs"
                    yUnit="kW"
                    height={250}
                    series={[
                      {
                        id: 'p_fit',
                        name: 'P_abs(Q) ajustée',
                        points: analysis.sampledPumpCurve
                          .filter((p) => p.pAbs !== null)
                          .map((p) => ({ x: p.q, y: p.pAbs! })),
                        color: '#d97706',
                        mode: 'line',
                      },
                      {
                        id: 'p_pts',
                        name: 'Valeurs P_abs',
                        points: analysis.points
                          .filter((p) => p.pAbsKw !== null)
                          .map((p) => ({ x: p.qUser, y: p.pAbsKw! })),
                        color: '#b45309',
                        mode: 'scatter',
                      },
                    ]}
                    allowRegression={false}
                    useFrenchComma={settings.useFrenchComma}
                    exportFilePrefix="pompe_P_Q"
                  />
                )}
              </div>
            )}

            {analysis.fitNpshr && (
              <ScientificChart
                title="Courbe de NPSH requis NPSHr(Q) et seuil NPSHa(Q)"
                xLabel="Débit Q"
                xUnit={study.qUnit}
                yLabel="NPSH"
                yUnit="m"
                height={250}
                series={[
                  {
                    id: 'op_npshr',
                    name: 'NPSHr(Q) requis',
                    points: analysis.sampledPumpCurve
                      .filter((p) => p.npshr !== null)
                      .map((p) => ({ x: p.q, y: p.npshr! })),
                    color: '#dc2626',
                    mode: 'line',
                  },
                  {
                    id: 'op_npsha',
                    name: 'NPSHa(Q) installation',
                    points: analysis.sampledPumpCurve.map((p) => ({
                      x: p.q,
                      y: p.npsha ?? analysis.npshaAtZeroFlowM,
                    })),
                    color: '#059669',
                    mode: 'line',
                  },
                ]}
                allowRegression={false}
                useFrenchComma={settings.useFrenchComma}
                exportFilePrefix="pompe_npshr_Q"
              />
            )}

            {efficiencyHillGrid && (
              <LazyEfficiencyHill3DChart
                grid={efficiencyHillGrid}
                qUnit={study.qUnit}
                operatingPoint={{
                  q: analysis.operatingPoint.qUser,
                  speedRpm: simulation.effectiveSpeedRpm,
                  etaPercent: analysis.operatingPoint.etaPercent,
                }}
                useFrenchComma={settings.useFrenchComma}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
