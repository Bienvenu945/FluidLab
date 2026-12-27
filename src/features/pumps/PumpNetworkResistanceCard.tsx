import { PumpStudyRecord } from '../../core/models';
import { MathText } from '../../components/scientific/MathFormula';
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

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
          <ValidatedNumberInput
            id="net-hg"
            label="Hauteur géométrique"
            unit="m"
            value={study.network.staticHeadM}
            onValidChange={(val) =>
              onSaveStudy({
                ...study,
                network: { ...study.network, staticHeadM: val },
              })
            }
            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
          />
        </div>

        <div className="group-row">
          <label htmlFor="net-dp" className="text-[15px] font-medium text-[var(--label)]">
            <MathText text={"$\\Delta p$ réservoirs $p_2 - p_1$ (kPa)"} />
          </label>
          <ValidatedNumberInput
            id="net-dp"
            label="Δp réservoirs"
            unit="kPa"
            value={study.network.deltaPressureKpa}
            onValidChange={(val) =>
              onSaveStudy({
                ...study,
                network: { ...study.network, deltaPressureKpa: val },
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
              <ValidatedNumberInput
                id="net-d"
                label="Diamètre"
                unit="mm"
                min={5}
                value={study.network.pipeDiameterMm}
                onValidChange={(val) =>
                  onSaveStudy({
                    ...study,
                    network: { ...study.network, pipeDiameterMm: val },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-l" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Longueur $L$ (m)"} />
              </label>
              <ValidatedNumberInput
                id="net-l"
                label="Longueur"
                unit="m"
                nonNegative
                value={study.network.pipeLengthM}
                onValidChange={(val) =>
                  onSaveStudy({
                    ...study,
                    network: { ...study.network, pipeLengthM: val },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-eps" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Rugosité $\\varepsilon$ (mm)"} />
              </label>
              <ValidatedNumberInput
                id="net-eps"
                label="Rugosité"
                unit="mm"
                nonNegative
                value={study.network.roughnessMm}
                onValidChange={(val) =>
                  onSaveStudy({
                    ...study,
                    network: { ...study.network, roughnessMm: val },
                  })
                }
                className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              />
            </div>
            <div className="group-row">
              <label htmlFor="net-k" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Singularités $\\sum K$ (-)"} />
              </label>
              <ValidatedNumberInput
                id="net-k"
                label="Singularités"
                nonNegative
                value={study.network.kSingular}
                onValidChange={(val) =>
                  onSaveStudy({
                    ...study,
                    network: { ...study.network, kSingular: val },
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
            <ValidatedNumberInput
              id="net-quad"
              label="Coefficient k"
              nonNegative
              value={study.network.quadCoeffK}
              onValidChange={(val) =>
                onSaveStudy({
                  ...study,
                  network: { ...study.network, quadCoeffK: val },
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
