import { AlertTriangle, Gauge, PlusCircle, RotateCcw } from 'lucide-react';
import { PumpStudyRecord } from '../../core/models';
import { CentrifugalLiveSimulation } from '../../physics/machines/pumps';
import { MathText } from '../../components/scientific/MathFormula';

interface PumpLiveSimulationCardProps {
  study: PumpStudyRecord;
  simulation: CentrifugalLiveSimulation;
  onSaveStudy: (study: PumpStudyRecord) => void;
  fmt: (val: number | null, d?: number) => string;
}

export function PumpLiveSimulationCard({
  study,
  simulation,
  onSaveStudy,
  fmt,
}: PumpLiveSimulationCardProps) {
  const ratedRpm = study.ratedSpeedRpm && study.ratedSpeedRpm > 0 ? study.ratedSpeedRpm : 1450;
  const ratedDia =
    study.impellerDiameterMm && study.impellerDiameterMm > 0 ? study.impellerDiameterMm : 220;

  const liveSpeed = study.liveSpeedRpm ?? ratedRpm;
  const liveDia = study.liveImpellerDiameterMm ?? ratedDia;
  const wearPct = study.faults?.wearRingWearPercent ?? 0;
  const airPct = study.faults?.airIngressPercent ?? 0;

  const isModified =
    Math.abs(liveSpeed - ratedRpm) > 0.5 ||
    Math.abs(liveDia - ratedDia) > 0.5 ||
    wearPct > 0 ||
    airPct > 0;

  const updateFaults = (patch: { wearRingWearPercent?: number; airIngressPercent?: number }) => {
    onSaveStudy({
      ...study,
      faults: {
        wearRingWearPercent: patch.wearRingWearPercent ?? wearPct,
        airIngressPercent: patch.airIngressPercent ?? airPct,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const resetAllLive = () => {
    onSaveStudy({
      ...study,
      liveSpeedRpm: null,
      liveImpellerDiameterMm: null,
      faults: { wearRingWearPercent: 0, airIngressPercent: 0 },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRecordBenchPoint = () => {
    const op = simulation.effective.operatingPoint;
    if (!op.found || op.qUser === null || op.hM === null) return;
    const pAbsVal =
      op.pAbsKw !== null
        ? study.pUnit === 'W'
          ? Math.round(op.pAbsKw * 1000 * 100) / 100
          : Math.round(op.pAbsKw * 1000) / 1000
        : null;
    const newPt = {
      id: `bench_${Date.now()}`,
      q: Math.round(op.qUser * 1000) / 1000,
      h: Math.round(op.hM * 1000) / 1000,
      pAbs: pAbsVal,
      etaPercent: op.etaPercent !== null ? Math.round(op.etaPercent * 100) / 100 : null,
      npshr: op.npshrM !== null ? Math.round(op.npshrM * 1000) / 1000 : null,
      provenance: 'manual_entry' as const,
      note: `Relevé banc (${Math.round(liveSpeed)} tr/min, K=${study.network.kSingular.toFixed(1)})`,
    };
    onSaveStudy({
      ...study,
      points: [...study.points, newPt],
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] overflow-hidden">
      <div className="p-4 border-b border-[var(--separator)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-[var(--tint)] shrink-0" />
          <h3 className="text-[15px] font-semibold text-[var(--label)]">
            Simulation couplée, défauts & banc d’essai
          </h3>
        </div>
        {isModified && (
          <button
            type="button"
            onClick={resetAllLive}
            className="press inline-flex items-center gap-1 min-h-[34px] px-2.5 text-[12px] font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* Speed N */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[13px]">
            <label htmlFor="sim-rpm" className="font-medium text-[var(--label)]">
              <MathText text={"Vitesse de rotation $N$"} />
            </label>
            <span className="font-mono tabular-nums font-semibold text-[var(--tint)]">
              {Math.round(liveSpeed)} tr/min (×{simulation.nRatio.toFixed(2)})
            </span>
          </div>
          <input
            id="sim-rpm"
            type="range"
            min={Math.round(ratedRpm * 0.5)}
            max={Math.round(ratedRpm * 1.25)}
            step={10}
            value={liveSpeed}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                liveSpeedRpm: Number(e.target.value),
                updatedAt: new Date().toISOString(),
              })
            }
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        {/* Impeller trim D2 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[13px]">
            <label htmlFor="sim-dia" className="font-medium text-[var(--label)]">
              <MathText text={"Rognage de roue $D_2$"} />
            </label>
            <span className="font-mono tabular-nums font-semibold text-[var(--tint)]">
              {Math.round(liveDia)} mm (×{simulation.dRatio.toFixed(2)})
            </span>
          </div>
          <input
            id="sim-dia"
            type="range"
            min={Math.round(ratedDia * 0.78)}
            max={Math.round(ratedDia * 1.05)}
            step={2}
            value={liveDia}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                liveImpellerDiameterMm: Number(e.target.value),
                updatedAt: new Date().toISOString(),
              })
            }
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        {/* Pedagogical Fault 1: Wear ring clearance */}
        <div className="space-y-1 pt-2 border-t border-[var(--separator)]">
          <div className="flex items-center justify-between text-[13px]">
            <label htmlFor="sim-wear" className="font-medium text-[var(--label)]">
              Défaut : Usure bague d’étanchéité
            </label>
            <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
              {wearPct.toFixed(0)} % (jeu {fmt(simulation.faultSummary.wearClearanceMm, 2)} mm)
            </span>
          </div>
          <input
            id="sim-wear"
            type="range"
            min={0}
            max={100}
            step={5}
            value={wearPct}
            onChange={(e) => updateFaults({ wearRingWearPercent: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Pedagogical Fault 2: Priming loss / Air ingress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[13px]">
            <label htmlFor="sim-air" className="font-medium text-[var(--label)]">
              Défaut : Désamorçage / entrée d’air
            </label>
            <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
              {airPct.toFixed(0)} %
            </span>
          </div>
          <input
            id="sim-air"
            type="range"
            min={0}
            max={100}
            step={5}
            value={airPct}
            onChange={(e) => updateFaults({ airIngressPercent: Number(e.target.value) })}
            className="w-full accent-rose-600 cursor-pointer"
          />
        </div>

        {simulation.faultSummary.diagnosticMessages.length > 0 && (
          <div className="space-y-1.5">
            {simulation.faultSummary.diagnosticMessages.map((msg, i) => (
              <div
                key={i}
                className="flex items-start gap-2 p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-[12px] text-[var(--label)]"
              >
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {/* Virtual Test Bench */}
        <div className="pt-3 border-t border-[var(--separator)] space-y-2.5">
          <div className="flex items-center justify-between text-[13px]">
            <label htmlFor="bench-valve" className="font-medium text-[var(--label)]">
              <MathText text={"Vanne de laminage banc $\\sum K$"} />
            </label>
            <span className="font-mono tabular-nums font-semibold text-[var(--label)]">
              K = {study.network.kSingular.toFixed(1)}
            </span>
          </div>
          <input
            id="bench-valve"
            type="range"
            min={0.5}
            max={60}
            step={0.5}
            value={Math.min(60, study.network.kSingular)}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                network: {
                  ...study.network,
                  mode: 'physical_pipe',
                  kSingular: Number(e.target.value),
                },
                updatedAt: new Date().toISOString(),
              })
            }
            className="w-full accent-emerald-600 cursor-pointer"
          />
          <button
            type="button"
            disabled={!simulation.effective.operatingPoint.found}
            onClick={handleRecordBenchPoint}
            className="press w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] text-[13px] font-semibold text-[var(--label)] disabled:opacity-40 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-emerald-600" />
            <span>Relever le point courant dans le tableau</span>
          </button>
        </div>
      </div>
    </div>
  );
}
