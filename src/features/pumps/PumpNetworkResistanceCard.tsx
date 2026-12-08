import { PumpStudyRecord } from '../../core/models';
import { MathText } from '../../components/scientific/MathFormula';

interface PumpNetworkResistanceCardProps {
  study: PumpStudyRecord;
  onSaveStudy: (study: PumpStudyRecord) => void;
}

export function PumpNetworkResistanceCard({
  study,
  onSaveStudy,
}: PumpNetworkResistanceCardProps) {
  return (
    <div className="space-y-1.5">
      <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
        <MathText text={"Courbe résistante du réseau $H_{\\text{res}}(Q)$"} />
      </h3>
      <div className="group-list">
        <div className="group-row flex-col items-stretch gap-2 py-2.5">
          <label htmlFor="net-mode" className="text-[14px] font-medium text-[var(--label)]">
            Modèle réseau
          </label>
          <select
            id="net-mode"
            value={study.network.mode}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                network: {
                  ...study.network,
                  mode: e.target.value as PumpStudyRecord['network']['mode'],
                },
              })
            }
            className="w-full min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
          >
            <option value="physical_pipe">Conduite réelle (Darcy–Weisbach + Colebrook)</option>
            <option value="quadratic_k">Loi quadratique (H_g + k·Q²)</option>
          </select>
        </div>

        <div className="group-row">
          <label htmlFor="net-hg" className="text-[15px] font-medium text-[var(--label)]">
            <MathText text={"Hauteur géométrique $H_g$ (m)"} />
          </label>
          <input
            id="net-hg"
            type="number"
            inputMode="decimal"
            step="0.5"
            value={study.network.staticHeadM}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                network: { ...study.network, staticHeadM: Number(e.target.value) || 0 },
              })
            }
            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
          />
        </div>

        <div className="group-row">
          <label htmlFor="net-dp" className="text-[15px] font-medium text-[var(--label)]">
            <MathText text={"$\\Delta p$ réservoirs $p_2 - p_1$ (kPa)"} />
          </label>
          <input
            id="net-dp"
            type="number"
            inputMode="decimal"
            step="1"
            value={study.network.deltaPressureKpa}
            onChange={(e) =>
              onSaveStudy({
                ...study,
                network: { ...study.network, deltaPressureKpa: Number(e.target.value) || 0 },
              })
            }
            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
          />
        </div>

        {study.network.mode === 'physical_pipe' ? (
          <>
            <div className="group-row">
              <label htmlFor="net-d" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Diamètre conduite $D$ (mm)"} />
              </label>
              <input
                id="net-d"
                type="number"
                inputMode="decimal"
                value={study.network.pipeDiameterMm}
                onChange={(e) =>
                  onSaveStudy({
                    ...study,
                    network: {
                      ...study.network,
                      pipeDiameterMm: Math.max(5, Number(e.target.value) || 50),
                    },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-l" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Longueur $L$ (m)"} />
              </label>
              <input
                id="net-l"
                type="number"
                inputMode="decimal"
                value={study.network.pipeLengthM}
                onChange={(e) =>
                  onSaveStudy({
                    ...study,
                    network: {
                      ...study.network,
                      pipeLengthM: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-eps" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Rugosité $\\varepsilon$ (mm)"} />
              </label>
              <input
                id="net-eps"
                type="number"
                inputMode="decimal"
                step="0.005"
                value={study.network.roughnessMm}
                onChange={(e) =>
                  onSaveStudy({
                    ...study,
                    network: {
                      ...study.network,
                      roughnessMm: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-k" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Singularités $\\sum K$ (-)"} />
              </label>
              <input
                id="net-k"
                type="number"
                inputMode="decimal"
                step="0.5"
                value={study.network.kSingular}
                onChange={(e) =>
                  onSaveStudy({
                    ...study,
                    network: {
                      ...study.network,
                      kSingular: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
          </>
        ) : (
          <div className="group-row">
            <label htmlFor="net-quad" className="text-[15px] font-medium text-[var(--label)]">
              <MathText text={"Coeff. $k$ (m/(m³/h)²)"} />
            </label>
            <input
              id="net-quad"
              type="number"
              inputMode="decimal"
              step="0.0005"
              value={study.network.quadCoeffK}
              onChange={(e) =>
                onSaveStudy({
                  ...study,
                  network: {
                    ...study.network,
                    quadCoeffK: Math.max(0, Number(e.target.value) || 0),
                  },
                })
              }
              className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
