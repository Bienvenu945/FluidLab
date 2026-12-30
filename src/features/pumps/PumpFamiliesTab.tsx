import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Sliders } from 'lucide-react';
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
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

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
  const [showAdvanced, setShowAdvanced] = useState(false);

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
      ? (gearEval?.warnings ?? [])
      : family === 'piston'
        ? (pistonEval?.warnings ?? [])
        : (axialEval?.warnings ?? []);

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
                  <ValidatedNumberInput
                    id="gear-cyl"
                    label="Cylindrée"
                    unit="cm³/tr"
                    min={1}
                    max={500}
                    step={1}
                    value={gearSpec.displacementCm3PerRev}
                    onValidChange={(val) => setGearSpec({ ...gearSpec, displacementCm3PerRev: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text="Vitesse $N$ (tr/min)" />
                  </label>
                  <ValidatedNumberInput
                    id="gear-rpm"
                    label="Vitesse"
                    unit="tr/min"
                    min={100}
                    max={3600}
                    step={50}
                    value={gearSpec.speedRpm}
                    onValidChange={(val) => setGearSpec({ ...gearSpec, speedRpm: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-dp" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Pression $\\Delta P$ (bar)"} />
                  </label>
                  <ValidatedNumberInput
                    id="gear-dp"
                    label="Pression"
                    unit="bar"
                    min={1}
                    max={300}
                    step={5}
                    value={gearSpec.deltaPressureBar}
                    onValidChange={(val) => setGearSpec({ ...gearSpec, deltaPressureBar: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="gear-mu" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Viscosité $\\mu$ (mPa·s)"} />
                  </label>
                  <ValidatedNumberInput
                    id="gear-mu"
                    label="Viscosité"
                    unit="mPa·s"
                    min={0.5}
                    max={2000}
                    step={1}
                    value={Math.round(gearSpec.fluidViscosityPaS * 1000 * 10) / 10}
                    onValidChange={(val) => setGearSpec({ ...gearSpec, fluidViscosityPaS: val / 1000 })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text="Débit net $Q$" />
                  </span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {gearEval
                      ? `${fmt(gearEval.qNetLMin, 2)} L/min (${fmt(gearEval.qNetM3h, 2)} m³/h)`
                      : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text={"Rendements $\\eta_v$ / $\\eta_{\\text{glob}}$"} />
                  </span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {gearEval
                      ? `${fmt(gearEval.volumetricEfficiencyPercent, 1)} % / ${fmt(gearEval.globalEfficiencyPercent, 1)} %`
                      : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Puissance arbre &amp; Couple</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {gearEval
                      ? `${fmt(gearEval.shaftPowerKw, 2)} kW / ${fmt(gearEval.torqueNm, 1)} N·m`
                      : '—'}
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
                    <MathText text="Cylindres $z$ / effet" />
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
                    <MathText text="Alésage $d$ (mm) / Course $L_c$ (mm)" />
                  </label>
                  <div className="flex gap-1.5">
                    <ValidatedNumberInput
                      id="pis-d"
                      ariaLabel="Alésage mm"
                      unit="mm"
                      min={10}
                      max={300}
                      value={pistonSpec.pistonDiameterMm}
                      onValidChange={(val) => setPistonSpec({ ...pistonSpec, pistonDiameterMm: val })}
                      className="w-16 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <ValidatedNumberInput
                      ariaLabel="Course mm"
                      unit="mm"
                      min={10}
                      max={400}
                      value={pistonSpec.strokeMm}
                      onValidChange={(val) => setPistonSpec({ ...pistonSpec, strokeMm: val })}
                      className="w-16 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                </div>
                <div className="group-row">
                  <label htmlFor="pis-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text="Vitesse $N$ (tr/min)" />
                  </label>
                  <ValidatedNumberInput
                    id="pis-rpm"
                    label="Vitesse"
                    unit="tr/min"
                    min={20}
                    max={900}
                    step={10}
                    value={pistonSpec.speedRpm}
                    onValidChange={(val) => setPistonSpec({ ...pistonSpec, speedRpm: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pis-h" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text="Hauteur refoulement $H$ (m)" />
                  </label>
                  <ValidatedNumberInput
                    id="pis-h"
                    label="Hauteur"
                    unit="m"
                    min={1}
                    max={1000}
                    step={5}
                    value={pistonSpec.dischargeHeadM}
                    onValidChange={(val) => setPistonSpec({ ...pistonSpec, dischargeHeadM: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text="Débit moyen $Q$" />
                  </span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {pistonEval
                      ? `${fmt(pistonEval.qMeanLMin, 2)} L/min (${fmt(pistonEval.qMeanM3h, 2)} m³/h)`
                      : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Taux d’irrégularité</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {pistonEval ? `${fmt(pistonEval.pulsationIndexPercent, 1)} %` : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">Puissance arbre / Couple</span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {pistonEval
                      ? `${fmt(pistonEval.shaftPowerKw, 2)} kW / ${fmt(pistonEval.torqueNm, 1)} N·m`
                      : '—'}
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
                    <MathText text="Diamètre hélice $D$ (mm)" />
                  </label>
                  <ValidatedNumberInput
                    id="ax-d"
                    label="Diamètre hélice"
                    unit="mm"
                    min={100}
                    max={2500}
                    step={20}
                    value={axialSpec.tipDiameterMm}
                    onValidChange={(val) => setAxialSpec({ ...axialSpec, tipDiameterMm: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-beta" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Calage pales $\\beta_2$ (°)"} />
                  </label>
                  <ValidatedNumberInput
                    id="ax-beta"
                    label="Calage pales"
                    unit="°"
                    min={12}
                    max={36}
                    step={1}
                    value={axialSpec.bladePitchDeg}
                    onValidChange={(val) => setAxialSpec({ ...axialSpec, bladePitchDeg: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-rpm" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text="Vitesse $N$ (tr/min)" />
                  </label>
                  <ValidatedNumberInput
                    id="ax-rpm"
                    label="Vitesse"
                    unit="tr/min"
                    min={200}
                    max={2000}
                    step={20}
                    value={axialSpec.speedRpm}
                    onValidChange={(val) => setAxialSpec({ ...axialSpec, speedRpm: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="ax-hg" className="text-[14px] font-medium text-[var(--label)]">
                    <MathText text={"Réseau $H_g$ (m)"} />
                  </label>
                  <ValidatedNumberInput
                    id="ax-hg"
                    label="Hauteur statique"
                    unit="m"
                    min={0}
                    max={20}
                    step={0.2}
                    value={axialSpec.networkStaticHeadM}
                    onValidChange={(val) => setAxialSpec({ ...axialSpec, networkStaticHeadM: val })}
                    className="w-24 min-h-[40px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="group-list">
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text="Point de fonct. $Q$ / $H$" />
                  </span>
                  <span className="font-mono font-bold text-[var(--water)]">
                    {axialEval
                      ? `${fmt(axialEval.operatingPoint.qM3h, 0)} m³/h / ${fmt(axialEval.operatingPoint.headM, 2)} m`
                      : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text={'Rendement $\\eta$ / $P_{\\text{arbre}}$'} />
                  </span>
                  <span className="font-mono font-semibold text-[var(--label)]">
                    {axialEval
                      ? `${fmt(axialEval.operatingPoint.etaPercent, 1)} % / ${fmt(axialEval.operatingPoint.shaftPowerKw, 2)} kW`
                      : '—'}
                  </span>
                </div>
                <div className="group-row">
                  <span className="text-[13px] text-[var(--label-2)]">
                    <MathText text={'$P_{\\text{arbre}}$ à débit nul ($Q = 0$)'} />
                  </span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {axialEval
                      ? `${fmt(axialEval.shutoffPowerKw, 2)} kW (${fmt((axialEval.shutoffPowerKw / Math.max(0.01, axialEval.bepShaftPowerKw)) * 100, 0)} % du BEP)`
                      : '—'}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Collapsible manual fluid, efficiency & geometry controls */}
          <div className="rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="press w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[var(--label)] hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[var(--tint)]" />
                <span>Paramètres fluide &amp; géométrie avancés</span>
              </span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="border-t border-[var(--separator)] group-list border-x-0 border-b-0 rounded-none">
                {family === 'gear' && (
                  <>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Masse vol. fluide $\\rho$ (kg/m³)'} />
                      </label>
                      <input
                        type="number"
                        min={500}
                        max={2000}
                        step={5}
                        value={gearSpec.fluidDensityKgM3}
                        onChange={(e) =>
                          setGearSpec({ ...gearSpec, fluidDensityKgM3: Math.max(500, Number(e.target.value) || 870) })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Facteur jeu $k_{\\text{jeu}}$ ($\\times 10^{-13}$)'} />
                      </label>
                      <input
                        type="number"
                        min={0.1}
                        max={20}
                        step={0.1}
                        value={gearSpec.leakageGeomFactorE13}
                        onChange={(e) =>
                          setGearSpec({ ...gearSpec, leakageGeomFactorE13: Math.max(0.1, Number(e.target.value) || 2.0) })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Rendement mécanique $\\eta_m$ (%)'} />
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={99}
                        step={1}
                        value={gearSpec.mechanicalEfficiencyPercent}
                        onChange={(e) =>
                          setGearSpec({
                            ...gearSpec,
                            mechanicalEfficiencyPercent: Math.max(50, Math.min(99, Number(e.target.value) || 90)),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                  </>
                )}

                {family === 'piston' && (
                  <>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Masse vol. fluide $\\rho$ (kg/m³)'} />
                      </label>
                      <input
                        type="number"
                        min={500}
                        max={2000}
                        step={5}
                        value={pistonSpec.fluidDensityKgM3}
                        onChange={(e) =>
                          setPistonSpec({
                            ...pistonSpec,
                            fluidDensityKgM3: Math.max(500, Number(e.target.value) || 998.2),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Rendement volumétrique $\\eta_v$ (%)'} />
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={99}
                        step={1}
                        value={pistonSpec.volumetricEfficiencyPercent}
                        onChange={(e) =>
                          setPistonSpec({
                            ...pistonSpec,
                            volumetricEfficiencyPercent: Math.max(50, Math.min(99, Number(e.target.value) || 95)),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Rendement mécanique $\\eta_m$ (%)'} />
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={99}
                        step={1}
                        value={pistonSpec.mechanicalEfficiencyPercent}
                        onChange={(e) =>
                          setPistonSpec({
                            ...pistonSpec,
                            mechanicalEfficiencyPercent: Math.max(50, Math.min(99, Number(e.target.value) || 88)),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                  </>
                )}

                {family === 'axial' && (
                  <>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Masse vol. fluide $\\rho$ (kg/m³)'} />
                      </label>
                      <input
                        type="number"
                        min={500}
                        max={2000}
                        step={5}
                        value={axialSpec.fluidDensityKgM3}
                        onChange={(e) =>
                          setAxialSpec({
                            ...axialSpec,
                            fluidDensityKgM3: Math.max(500, Number(e.target.value) || 998.2),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Rapport moyeu $d/D$ / $\\eta_{\\max}$ (%)'} />
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          aria-label="Rapport moyeu"
                          type="number"
                          min={0.25}
                          max={0.65}
                          step={0.02}
                          value={axialSpec.hubRatio}
                          onChange={(e) =>
                            setAxialSpec({
                              ...axialSpec,
                              hubRatio: Math.max(0.25, Math.min(0.65, Number(e.target.value) || 0.42)),
                            })
                          }
                          className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                        />
                        <input
                          aria-label="Rendement max %"
                          type="number"
                          min={60}
                          max={94}
                          step={1}
                          value={axialSpec.maxEfficiencyPercent}
                          onChange={(e) =>
                            setAxialSpec({
                              ...axialSpec,
                              maxEfficiencyPercent: Math.max(60, Math.min(94, Number(e.target.value) || 84)),
                            })
                          }
                          className="w-16 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                        />
                      </div>
                    </div>
                    <div className="group-row">
                      <label className="text-[13px] text-[var(--label)]">
                        <MathText text={'Perte réseau $k$ ($\\times 10^{-5}\\text{ m/(m}^3\\text{/h)}^2$)'} />
                      </label>
                      <input
                        type="number"
                        min={0.05}
                        max={20}
                        step={0.1}
                        value={Number((axialSpec.networkQuadCoeffMPerM3h2 * 1e5).toFixed(2))}
                        onChange={(e) =>
                          setAxialSpec({
                            ...axialSpec,
                            networkQuadCoeffMPerM3h2: Math.max(1e-7, (Number(e.target.value) || 1.2) * 1e-5),
                          })
                        }
                        className="w-24 min-h-[36px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)]"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {activeWarnings.map((w, i) => (
            <div
              key={i}
              className="flex items-start gap-2 p-3 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[13px] text-[var(--warn)]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <MathText text={w} />
              </span>
            </div>
          ))}
        </div>

        {/* 3D + Analytical Characteristic Charts */}
        <div className="lg:col-span-8 space-y-5">
          <LazyPumpFamily3DViewer
            family={family}
            gearParams={{
              speedRpm: gearSpec.speedRpm,
              etaVolPct: gearEval?.volumetricEfficiencyPercent ?? 90,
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
              qM3h: axialEval ? axialEval.operatingPoint.qM3h || axialEval.bepQM3h : 0,
              bepQM3h: axialEval?.bepQM3h ?? 1000,
            }}
            telemetrySummary={
              family === 'gear'
                ? `Cyl=${gearSpec.displacementCm3PerRev} cm³/tr · N=${gearSpec.speedRpm} tr/min · Q=${gearEval ? fmt(gearEval.qNetLMin, 1) : '—'} L/min · ηv=${gearEval ? fmt(gearEval.volumetricEfficiencyPercent, 1) : '—'} %`
                : family === 'piston'
                  ? `${pistonSpec.cylinderCount} cyl (${pistonSpec.actingMode === 'double' ? 'double' : 'simple'}) · N=${pistonSpec.speedRpm} tr/min · Qmoy=${pistonEval ? fmt(pistonEval.qMeanLMin, 1) : '—'} L/min`
                  : `D=${axialSpec.tipDiameterMm} mm · β₂=${axialSpec.bladePitchDeg}° · N=${axialSpec.speedRpm} tr/min · Q=${axialEval ? fmt(axialEval.operatingPoint.qM3h, 0) : '—'} m³/h`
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
