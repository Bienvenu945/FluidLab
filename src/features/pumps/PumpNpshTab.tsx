import { PumpStudyRecord } from '../../core/models';
import { analyzePumpStudy } from '../../physics/calculations/pumps';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { LazyPump3DViewer } from '../../components/scientific/three/LazyThreeViewers';

interface PumpNpshTabProps {
  study: PumpStudyRecord;
  analysis: ReturnType<typeof analyzePumpStudy>;
  settings: FluidLabSettings;
  fmt: (val: number | null, d?: number) => string;
  onSaveStudy: (study: PumpStudyRecord) => void;
}

export function PumpNpshTab({
  study,
  analysis,
  settings,
  fmt,
  onSaveStudy,
}: PumpNpshTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <MathFormula
            latex="\mathrm{NPSH}_a(Q) = \frac{p_{\text{atm}} + p_{\text{rel}} - p_v(T)}{\rho g} + z_{\text{asp}} - h_{f,\text{asp}}(Q)"
            block
            align="left"
            caption="Critère de non-cavitation : NPSHa ≥ NPSHr + 0,5 m"
            copyable
          />
        </div>
        <div className="group-list">
          <div className="group-row">
            <label htmlFor="npsh-ptank" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Pression cuve $p_{\\text{rel}}$ (kPa)"} />
            </label>
            <input
              id="npsh-ptank"
              type="number"
              inputMode="decimal"
              step="1"
              value={study.suction.pTankRelKpa}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  suction: { ...study.suction, pTankRelKpa: Number(e.target.value) || 0 },
                })
              }
              className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="npsh-pv" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Tension vapeur $p_v$ (kPa)"} />
            </label>
            <input
              id="npsh-pv"
              type="number"
              inputMode="decimal"
              step="0.1"
              value={study.suction.vaporPressureKpa}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  suction: {
                    ...study.suction,
                    vaporPressureKpa: Math.max(0, Number(e.target.value) || 0),
                  },
                })
              }
              className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="npsh-z" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Cote aspiration $z_{\\text{asp}}$ (m)"} />
            </label>
            <input
              id="npsh-z"
              type="number"
              inputMode="decimal"
              step="0.25"
              value={study.suction.zSuctionM}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  suction: { ...study.suction, zSuctionM: Number(e.target.value) || 0 },
                })
              }
              className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="npsh-dyn-toggle" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Pertes aspiration dynamiques $J_{\\text{asp}}(Q)$"} />
            </label>
            <input
              id="npsh-dyn-toggle"
              type="checkbox"
              checked={Boolean(study.suction.useDynamicSuctionLoss)}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  suction: {
                    ...study.suction,
                    useDynamicSuctionLoss: e.target.checked,
                    suctionPipeDiameterMm: study.suction.suctionPipeDiameterMm ?? study.network.pipeDiameterMm,
                    suctionPipeLengthM: study.suction.suctionPipeLengthM ?? 10,
                    suctionRoughnessMm: study.suction.suctionRoughnessMm ?? study.network.roughnessMm,
                    suctionKSingular: study.suction.suctionKSingular ?? 1.5,
                  },
                })
              }
              className="w-5 h-5 accent-[var(--tint)] cursor-pointer"
            />
          </div>
          {!study.suction.useDynamicSuctionLoss ? (
            <div className="group-row">
              <label htmlFor="npsh-hf" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Pertes aspiration constantes $h_f$ (m)"} />
              </label>
              <input
                id="npsh-hf"
                type="number"
                inputMode="decimal"
                step="0.1"
                value={study.suction.hfSuctionM}
                onChange={(e) =>
                  onSaveStudy({
                    ...study,
                    suction: {
                      ...study.suction,
                      hfSuctionM: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
          ) : (
            <>
              <div className="group-row">
                <label htmlFor="npsh-sd" className="text-[15px] font-medium text-[var(--label)]">
                  <MathText text={"Diamètre aspiration $D_{\\text{asp}}$ (mm)"} />
                </label>
                <input
                  id="npsh-sd"
                  type="number"
                  inputMode="decimal"
                  value={study.suction.suctionPipeDiameterMm ?? study.network.pipeDiameterMm}
                  onChange={(e) =>
                    onSaveStudy({
                      ...study,
                      suction: {
                        ...study.suction,
                        suctionPipeDiameterMm: Math.max(5, Number(e.target.value) || 50),
                      },
                    })
                  }
                  className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
              <div className="group-row">
                <label htmlFor="npsh-sl" className="text-[15px] font-medium text-[var(--label)]">
                  <MathText text={"Longueur aspiration $L_{\\text{asp}}$ (m)"} />
                </label>
                <input
                  id="npsh-sl"
                  type="number"
                  inputMode="decimal"
                  value={study.suction.suctionPipeLengthM ?? 10}
                  onChange={(e) =>
                    onSaveStudy({
                      ...study,
                      suction: {
                        ...study.suction,
                        suctionPipeLengthM: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
              <div className="group-row">
                <label htmlFor="npsh-seps" className="text-[15px] font-medium text-[var(--label)]">
                  <MathText text={"Rugosité $\\varepsilon_{\\text{asp}}$ (mm)"} />
                </label>
                <input
                  id="npsh-seps"
                  type="number"
                  inputMode="decimal"
                  step="0.005"
                  value={study.suction.suctionRoughnessMm ?? study.network.roughnessMm}
                  onChange={(e) =>
                    onSaveStudy({
                      ...study,
                      suction: {
                        ...study.suction,
                        suctionRoughnessMm: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
              <div className="group-row">
                <label htmlFor="npsh-sk" className="text-[15px] font-medium text-[var(--label)]">
                  <MathText text={"Singularités $\\sum K_{\\text{asp}}$ (-)"} />
                </label>
                <input
                  id="npsh-sk"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={study.suction.suctionKSingular ?? 1.5}
                  onChange={(e) =>
                    onSaveStudy({
                      ...study,
                      suction: {
                        ...study.suction,
                        suctionKSingular: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                />
              </div>
            </>
          )}
        </div>

        <div className="group-list">
          <div className="group-row">
            <span className="text-[15px] text-[var(--label-2)]">
              <MathText text={study.suction.useDynamicSuctionLoss ? '$\\mathrm{NPSH}_a$ statique ($Q = 0$)' : '$\\mathrm{NPSH}_a$ disponible'} />
            </span>
            <span className="text-2xl font-bold font-mono tabular-nums text-[var(--water)]">
              {fmt(analysis.npshaAtZeroFlowM, 2)} m
            </span>
          </div>
          {analysis.operatingPoint.npshrM !== null && (
            <div className="group-row">
              <span className="text-[15px] text-[var(--label-2)]">Marge au pt de fonct.</span>
              <span
                className={`text-[19px] font-bold font-mono tabular-nums ${
                  (analysis.operatingPoint.cavitationMarginM ?? 0) < 0.5
                    ? 'text-[var(--warn)]'
                    : 'text-[var(--water)]'
                }`}
              >
                {fmt(analysis.operatingPoint.cavitationMarginM, 2)} m
              </span>
            </div>
          )}
          <div className="group-row">
            <span className="text-[15px] text-[var(--label-2)]">
              <MathText text={"$Q_{\\max}$ (marge $\\ge 0{,}5\\text{ m}$)"} />
            </span>
            <span className="text-[17px] font-bold font-mono tabular-nums text-[var(--label)]">
              {analysis.qMaxCavitationUser != null
                ? `${fmt(analysis.qMaxCavitationUser, 1)} ${study.qUnit}`
                : 'Non atteint sur la plage'}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[13px] text-[var(--label-2)] leading-relaxed">
          <strong className="text-[var(--label)]">Règle de sécurité (Saker Ouargli, diapo 46) :</strong>{' '}
          <MathText text={"Ne jamais placer de vanne de réglage ou d’isolement à l’aspiration (elle crée des pertes $\\Delta h_{\\text{asp}}$ faisant chuter $\\mathrm{NPSH}_a$). Le réglage du débit par vannage doit toujours s’effectuer au refoulement."} />
        </div>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <LazyPump3DViewer
          mode="cavitation"
          pumpName={study.name}
          ratedRpm={study.ratedSpeedRpm}
          impellerDiameterMm={study.impellerDiameterMm}
          qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
          qUnit={study.qUnit}
          hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
          npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
          npshrM={analysis.operatingPoint.npshrM}
          useFrenchComma={settings.useFrenchComma}
          height={330}
        />

        {!analysis.fitNpshr ? (
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-10 text-center text-[15px] text-[var(--label-2)]">
            Saisissez au moins 3 valeurs de NPSHr constructeur dans le tableau pour tracer la comparaison NPSHr(Q) vs NPSHa(Q).
          </div>
        ) : (
          <ScientificChart
            title="Vérification de non-cavitation : NPSHa(Q) vs NPSHr(Q) + 0,5 mCE"
            subtitle="Zone sûre tant que NPSHa(Q) reste au-dessus de NPSHr(Q) + 0,5 mCE (limite Q_max)."
            xLabel="Débit volumique Q"
            xUnit={study.qUnit}
            yLabel="NPSH"
            yUnit="m"
            series={[
              {
                id: 'npshr_fit',
                name: 'NPSHr(Q) requis constructeur',
                points: analysis.sampledPumpCurve
                  .filter((p) => p.npshr !== null)
                  .map((p) => ({ x: p.q, y: p.npshr! })),
                color: '#dc2626',
                mode: 'line',
              },
              {
                id: 'npshr_margin',
                name: 'Seuil sécurité NPSHr(Q) + 0,5 m',
                points: analysis.sampledPumpCurve
                  .filter((p) => p.npshrWithMargin != null)
                  .map((p) => ({ x: p.q, y: p.npshrWithMargin! })),
                color: '#d97706',
                mode: 'line',
                dashed: true,
              },
              {
                id: 'npshr_pts',
                name: 'Points NPSHr saisis',
                points: analysis.points
                  .filter((p) => p.npshrM !== null)
                  .map((p) => ({ x: p.qUser, y: p.npshrM! })),
                color: '#991b1b',
                mode: 'scatter',
              },
              {
                id: 'npsha_line',
                name: study.suction.useDynamicSuctionLoss
                  ? 'NPSHa(Q) dynamique installation'
                  : 'NPSHa disponible installation',
                points: analysis.sampledPumpCurve.map((p) => ({
                  x: p.q,
                  y: p.npsha ?? analysis.npshaAtZeroFlowM,
                })),
                color: '#059669',
                mode: 'line',
              },
            ]}
            markers={
              analysis.qMaxCavitationUser != null
                ? [
                    {
                      x: analysis.qMaxCavitationUser,
                      y:
                        analysis.sampledPumpCurve.reduce((best, cur) =>
                          Math.abs(cur.q - analysis.qMaxCavitationUser!) <
                          Math.abs(best.q - analysis.qMaxCavitationUser!)
                            ? cur
                            : best
                        ).npsha ?? analysis.npshaAtZeroFlowM,
                      label: `Q_max = ${analysis.qMaxCavitationUser.toFixed(1)} ${study.qUnit}`,
                      color: '#d97706',
                    },
                  ]
                : []
            }
            allowRegression={false}
            useFrenchComma={settings.useFrenchComma}
            exportFilePrefix="pompe_npsh"
          />
        )}
      </div>
    </div>
  );
}
