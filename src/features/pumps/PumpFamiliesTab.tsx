import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AxialPumpSpec,
  evaluateAxialPump,
  evaluateGearPump,
  evaluatePistonPump,
  GearPumpSpec,
  PistonPumpSpec,
} from '../../physics/machines/pumps';
import { FluidLabSettings } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import {
  LazyPumpFamily3DViewer,
  PumpFamilyType,
} from '../../components/scientific/three/LazyThreeViewers';
import { PumpFamiliesCharts } from './PumpFamiliesCharts';

interface PumpFamiliesTabProps {
  settings: FluidLabSettings;
  requestedFamily?: PumpFamilyType | null;
  onClearRequestedFamily?: () => void;
}

export function PumpFamiliesTab({
  settings,
  requestedFamily,
  onClearRequestedFamily,
}: PumpFamiliesTabProps) {
  const [family, setFamily] = useState<PumpFamilyType>(requestedFamily ?? 'gear');

  useEffect(() => {
    if (requestedFamily) {
      setFamily(requestedFamily);
      onClearRequestedFamily?.();
    }
  }, [requestedFamily, onClearRequestedFamily]);

  const [gearSpec, setGearSpec] = useState<GearPumpSpec>({
    displacementCm3PerRev: 25,
    speedRpm: 1450,
    deltaPressureBar: 80,
    fluidDensityKgM3: 870,
    fluidViscosityPaS: 0.045,
    leakageGeomFactorE13: 2.0,
    mechanicalEfficiencyPercent: 90,
  });

  const [pistonSpec, setPistonSpec] = useState<PistonPumpSpec>({
    pistonDiameterMm: 50,
    strokeMm: 70,
    cylinderCount: 3,
    actingMode: 'single',
    speedRpm: 320,
    volumetricEfficiencyPercent: 95,
    mechanicalEfficiencyPercent: 88,
    dischargeHeadM: 65,
    fluidDensityKgM3: 998.2,
  });

  const [axialSpec, setAxialSpec] = useState<AxialPumpSpec>({
    tipDiameterMm: 360,
    hubRatio: 0.42,
    speedRpm: 980,
    bladePitchDeg: 22,
    maxEfficiencyPercent: 84,
    fluidDensityKgM3: 998.2,
    networkStaticHeadM: 3.2,
    networkQuadCoeffMPerM3h2: 0.000012,
  });

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const gearEval = useMemo(
    () => evaluateGearPump(gearSpec, settings.gravity),
    [gearSpec, settings.gravity]
  );
  const pistonEval = useMemo(
    () => evaluatePistonPump(pistonSpec, settings.gravity),
    [pistonSpec, settings.gravity]
  );
  const axialEval = useMemo(
    () => evaluateAxialPump(axialSpec, settings.gravity),
    [axialSpec, settings.gravity]
  );

  const activeWarnings =
    family === 'gear'
      ? gearEval.warnings
      : family === 'piston'
        ? pistonEval.warnings
        : axialEval.warnings;

  return (
    <div className="space-y-5">
      {/* Family selector strip */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'gear' as const, label: 'Volumétrique à engrenages' },
          { id: 'piston' as const, label: 'Volumétrique à piston' },
          { id: 'axial' as const, label: 'Centrifugation axiale (hélice)' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFamily(item.id)}
            className={`press min-h-[42px] px-4 rounded-xl border text-[14px] font-medium cursor-pointer ${
              family === item.id
                ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls & Telemetry */}
        <div className="lg:col-span-4 space-y-4">
          {family === 'gear' && (
            <>
              <div className="p-3.5 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                <MathFormula
                  latex="Q = \mathrm{Cyl}\cdot\frac{N}{60}\cdot\eta_v, \quad Q_{\text{fuite}} = k_{\text{jeu}}\frac{\Delta P}{\mu}"
                  block
                  align="left"
                  caption="Débit théorique et glissement visqueux"
                />
              </div>
              <div className="group-list">
                <div className="group-row">
                  <label htmlFor="gear-cyl" className="text-[14px] font-medium text-[var(--label)]">
                    Cylindrée (cm³/tr)
                  </label>
                  <input
                    id="gear-cyl"
                    type="number"
                    min={1}
                    max={500}
                    step={1}
                    value={gearSpec.displacementCm3PerRev}
                    onChange={(e) =>
                      setGearSpec({ ...gearSpec, displacementCm3PerRev: Number(e.target.value) || 1 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    Vitesse N (tr/min)
                  </label>
                  <input
                    id="gear-rpm"
                    type="number"
                    min={100}
                    max={3600}
                    step={50}
                    value={gearSpec.speedRpm}
                    onChange={(e) =>
                      setGearSpec({ ...gearSpec, speedRpm: Number(e.target.value) || 100 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-dp" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Pression $\\Delta P$ (bar)"} />
                  </label>
                  <input
                    id="gear-dp"
                    type="number"
                    min={1}
                    max={300}
                    step={5}
                    value={gearSpec.deltaPressureBar}
                    onChange={(e) =>
                      setGearSpec({ ...gearSpec, deltaPressureBar: Number(e.target.value) || 0 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-mu" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Viscosité $\\mu$ (mPa·s)"} />
                  </label>
                  <input
                    id="gear-mu"
                    type="number"
                    min={0.5}
                    max={2000}
                    step={1}
                    value={Math.round(gearSpec.fluidViscosityPaS * 1000 * 10) / 10}
                    onChange={(e) =>
                      setGearSpec({
                        ...gearSpec,
                        fluidViscosityPaS: Math.max(0.0005, (Number(e.target.value) || 1) / 1000),
                      })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Débit net Q</span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {fmt(gearEval.qNetLMin, 2)} L/min ({fmt(gearEval.qNetM3h, 2)} m³/h)
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text={"Rendements $\\eta_v$ / $\\eta_{\\text{glob}}$"} />
                  </span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {fmt(gearEval.volumetricEfficiencyPercent, 1)} % / {fmt(gearEval.globalEfficiencyPercent, 1)} %
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Puissance arbre & Couple</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {fmt(gearEval.shaftPowerKw, 2)} kW · {fmt(gearEval.torqueNm, 1)} N·m
                  </span>
                </div>
              </div>
            </>
          )}

          {family === 'piston' && (
            <>
              <div className="p-3.5 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                <MathFormula
                  latex="Q_{\text{moy}} = k_{\text{effet}}\, z \cdot \frac{\pi d^2}{4} L_c \frac{N}{60} \eta_v"
                  block
                  align="left"
                  caption="Cinématique bielle-manivelle"
                />
              </div>
              <div className="group-list">
                <div className="group-row">
                  <label htmlFor="pis-z" className="text-[14px] font-medium text-[var(--label)]">
                    Cylindres z / effet
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      id="pis-z"
                      value={pistonSpec.cylinderCount}
                      onChange={(e) =>
                        setPistonSpec({
                          ...pistonSpec,
                          cylinderCount: Number(e.target.value) as 1 | 2 | 3,
                        })
                      }
                      className="min-h-[40px] px-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    >
                      <option value={1}>1 (Simplex)</option>
                      <option value={2}>2 (Duplex)</option>
                      <option value={3}>3 (Triplex)</option>
                    </select>
                    <select
                      aria-label="Simple ou double effet"
                      value={pistonSpec.actingMode}
                      onChange={(e) =>
                        setPistonSpec({
                          ...pistonSpec,
                          actingMode: e.target.value as 'single' | 'double',
                        })
                      }
                      className="min-h-[40px] px-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    >
                      <option value="single">Simple</option>
                      <option value="double">Double</option>
                    </select>
                  </div>
                </div>
                <div className="group-row">
                  <label htmlFor="pis-d" className="text-[14px] font-medium text-[var(--label)]">
                    Alésage d (mm) / Course L (mm)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="pis-d"
                      type="number"
                      min={10}
                      max={300}
                      value={pistonSpec.pistonDiameterMm}
                      onChange={(e) =>
                        setPistonSpec({ ...pistonSpec, pistonDiameterMm: Number(e.target.value) || 20 })
                      }
                      className="w-16 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <input
                      aria-label="Course mm"
                      type="number"
                      min={10}
                      max={400}
                      value={pistonSpec.strokeMm}
                      onChange={(e) =>
                        setPistonSpec({ ...pistonSpec, strokeMm: Number(e.target.value) || 20 })
                      }
                      className="w-16 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label htmlFor="pis-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    Vitesse N (tr/min)
                  </label>
                  <input
                    id="pis-rpm"
                    type="number"
                    min={20}
                    max={900}
                    step={10}
                    value={pistonSpec.speedRpm}
                    onChange={(e) =>
                      setPistonSpec({ ...pistonSpec, speedRpm: Number(e.target.value) || 60 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pis-h" className="text-[14px] font-medium text-[var(--label)]">
                    Hauteur refoulement H (m)
                  </label>
                  <input
                    id="pis-h"
                    type="number"
                    min={1}
                    max={1000}
                    step={5}
                    value={pistonSpec.dischargeHeadM}
                    onChange={(e) =>
                      setPistonSpec({ ...pistonSpec, dischargeHeadM: Number(e.target.value) || 1 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Débit moyen Q</span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {fmt(pistonEval.qMeanLMin, 2)} L/min ({fmt(pistonEval.qMeanM3h, 2)} m³/h)
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Taux d’irrégularité</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {fmt(pistonEval.pulsationIndexPercent, 1)} %
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Puissance arbre / Couple</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {fmt(pistonEval.shaftPowerKw, 2)} kW · {fmt(pistonEval.torqueNm, 1)} N·m
                  </span>
                </div>
              </div>
            </>
          )}

          {family === 'axial' && (
            <>
              <div className="p-3.5 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                <MathFormula
                  latex="Q_{\text{BEP}} = u_m A_{\text{ann}} \tan\beta_2 \cdot k_\phi, \quad H_{\text{BEP}} = \psi \frac{u_m^2}{g}"
                  block
                  align="left"
                  caption="Pompe hélice à pales orientables"
                />
              </div>
              <div className="group-list">
                <div className="group-row">
                  <label htmlFor="ax-d" className="text-[14px] font-medium text-[var(--label)]">
                    Diamètre hélice D (mm)
                  </label>
                  <input
                    id="ax-d"
                    type="number"
                    min={100}
                    max={2500}
                    step={20}
                    value={axialSpec.tipDiameterMm}
                    onChange={(e) =>
                      setAxialSpec({ ...axialSpec, tipDiameterMm: Number(e.target.value) || 200 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-beta" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Calage pales $\\beta_2$ (°)"} />
                  </label>
                  <input
                    id="ax-beta"
                    type="number"
                    min={12}
                    max={36}
                    step={1}
                    value={axialSpec.bladePitchDeg}
                    onChange={(e) =>
                      setAxialSpec({ ...axialSpec, bladePitchDeg: Number(e.target.value) || 22 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    Vitesse N (tr/min)
                  </label>
                  <input
                    id="ax-rpm"
                    type="number"
                    min={200}
                    max={2000}
                    step={20}
                    value={axialSpec.speedRpm}
                    onChange={(e) =>
                      setAxialSpec({ ...axialSpec, speedRpm: Number(e.target.value) || 980 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-hg" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Réseau $H_g$ (m)"} />
                  </label>
                  <input
                    id="ax-hg"
                    type="number"
                    min={0}
                    max={20}
                    step={0.2}
                    value={axialSpec.networkStaticHeadM}
                    onChange={(e) =>
                      setAxialSpec({ ...axialSpec, networkStaticHeadM: Number(e.target.value) || 0 })
                    }
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Point de fonct. Q / H</span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {fmt(axialEval.operatingPoint.qM3h, 0)} m³/h · {fmt(axialEval.operatingPoint.headM, 2)} m
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Rendement η / P_arbre</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {fmt(axialEval.operatingPoint.etaPercent, 1)} % · {fmt(axialEval.operatingPoint.shaftPowerKw, 2)} kW
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">P_arbre à débit nul (Q=0)</span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {fmt(axialEval.shutoffPowerKw, 2)} kW ({fmt((axialEval.shutoffPowerKw / Math.max(0.01, axialEval.bepShaftPowerKw)) * 100, 0)} % du BEP)
                  </span>
                </div>
              </div>
            </>
          )}

          {activeWarnings.map((w, i) => (
            <div
              key={i}
              className="flex items-start gap-2 p-3 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[13px] text-[var(--warn)]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>

        {/* 3D + Analytical Characteristic Charts */}
        <div className="lg:col-span-8 space-y-5">
          <LazyPumpFamily3DViewer
            family={family}
            gearParams={{
              speedRpm: gearSpec.speedRpm,
              etaVolPct: gearEval.volumetricEfficiencyPercent,
              deltaPBar: gearSpec.deltaPressureBar,
            }}
            pistonParams={{
              speedRpm: pistonSpec.speedRpm,
              strokeMm: pistonSpec.strokeMm,
              actingMode: pistonSpec.actingMode,
              headM: pistonSpec.dischargeHeadM,
            }}
            axialParams={{
              speedRpm: axialSpec.speedRpm,
              bladePitchDeg: axialSpec.bladePitchDeg,
              qM3h: axialEval.operatingPoint.qM3h || axialEval.bepQM3h,
              bepQM3h: axialEval.bepQM3h,
            }}
            telemetrySummary={
              family === 'gear'
                ? `Cyl=${gearSpec.displacementCm3PerRev} cm³/tr · N=${gearSpec.speedRpm} tr/min · Q=${fmt(gearEval.qNetLMin, 1)} L/min · ηv=${fmt(gearEval.volumetricEfficiencyPercent, 1)} %`
                : family === 'piston'
                  ? `${pistonSpec.cylinderCount} cyl (${pistonSpec.actingMode === 'double' ? 'double' : 'simple'}) · N=${pistonSpec.speedRpm} tr/min · Qmoy=${fmt(pistonEval.qMeanLMin, 1)} L/min`
                  : `D=${axialSpec.tipDiameterMm} mm · β₂=${axialSpec.bladePitchDeg}° · N=${axialSpec.speedRpm} tr/min · Q=${fmt(axialEval.operatingPoint.qM3h, 0)} m³/h`
            }
          />

          <PumpFamiliesCharts
            family={family}
            gearSpec={gearSpec}
            gearEval={gearEval}
            pistonSpec={pistonSpec}
            pistonEval={pistonEval}
            axialEval={axialEval}
            useFrenchComma={settings.useFrenchComma}
            fmt={fmt}
          />
        </div>
      </div>
    </div>
  );
}
