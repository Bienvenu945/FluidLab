import React, { useMemo, useState } from 'react';
import { BookmarkPlus, FileSpreadsheet, Info, MessageSquareText, RotateCcw } from 'lucide-react';
import {
  calculateBernoulli,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
  solveFrictionFactor,
} from '../../physics/calculations/engine';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { formatScientific } from '../../physics/units/units';
import { TutorContext } from '../../services/ai/tutorClient';
import {
  createEmptyTpReport,
  FluidLabSettings,
  LabSnapshotRecord,
  TpReportRecord,
} from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula } from '../../components/scientific/MathFormula';

export type LabExperimentId = 'pipe_flow' | 'bernoulli' | 'venturi' | 'hydrostatics';

interface VirtualLabViewProps {
  activeExperiment: LabExperimentId;
  onSelectExperiment: (id: LabExperimentId) => void;
  settings: FluidLabSettings;
  onSaveSnapshot: (snapshot: LabSnapshotRecord) => void;
  onAskTutor: (ctx: TutorContext) => void;
  onExportToTp: (draft: TpReportRecord) => void;
}

const EXPERIMENTS: Array<{ id: LabExperimentId; label: string; equationLatex: string }> = [
  {
    id: 'pipe_flow',
    label: 'Écoulement en conduite',
    equationLatex: '\\Delta H = \\left(f\\,\\frac{L}{D} + \\sum K\\right)\\frac{v^{2}}{2g}',
  },
  {
    id: 'bernoulli',
    label: 'Théorème de Bernoulli',
    equationLatex: '\\frac{p_1}{\\rho g} + \\frac{v_1^{2}}{2g} + z_1 = \\frac{p_2}{\\rho g} + \\frac{v_2^{2}}{2g} + z_2 + \\Delta H',
  },
  {
    id: 'venturi',
    label: 'Venturimètre',
    equationLatex: 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1 - \\beta^{4})}}, \\quad \\beta = \\frac{D_2}{D_1}',
  },
  {
    id: 'hydrostatics',
    label: 'Hydrostatique',
    equationLatex: 'p(h) = p_0 + \\rho\\,g\\,h',
  },
];

export function VirtualLabView({
  activeExperiment,
  onSelectExperiment,
  settings,
  onSaveSnapshot,
  onAskTutor,
  onExportToTp,
}: VirtualLabViewProps) {

  // Shared Fluid State
  const [fluidId, setFluidId] = useState('water_20');
  const fluid = FLUID_PRESETS.find((f) => f.id === fluidId) || FLUID_PRESETS[0];

  // Exp 1: Pipe Flow
  const [pipeD, setPipeD] = useState(80);
  const [pipeQ, setPipeQ] = useState(12);
  const [pipeL, setPipeL] = useState(40);
  const [roughnessId, setRoughnessId] = useState('steel_new');
  const [kSing, setKSing] = useState(1.5);

  // Exp 2: Bernoulli
  const [bernD1, setBernD1] = useState(120);
  const [bernD2, setBernD2] = useState(65);
  const [bernQ, setBernQ] = useState(15);
  const [bernP1, setBernP1] = useState(220);
  const [bernZ2, setBernZ2] = useState(2.0);
  const [bernLoss, setBernLoss] = useState(0.3);

  // Exp 3: Venturi
  const [ventD1, setVentD1] = useState(100);
  const [ventD2, setVentD2] = useState(50);
  const [ventQ, setVentQ] = useState(9.5);
  const [ventCd, setVentCd] = useState(0.98);

  // Exp 4: Hydrostatics
  const [hydroH, setHydroH] = useState(6.5);
  const [hydroP0, setHydroP0] = useState(101.3);

  const roughnessObj = ROUGHNESS_PRESETS.find((r) => r.id === roughnessId) || ROUGHNESS_PRESETS[1];

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const pipeResult = useMemo(() => {
    return calculateHeadLoss({
      density: fluid.density,
      densityUnit: 'kg/m3',
      viscosity: fluid.dynamicViscosity,
      viscosityUnit: 'Pa.s',
      diameter: pipeD,
      diameterUnit: 'mm',
      length: pipeL,
      lengthUnit: 'm',
      roughness: roughnessObj.roughnessMeters * 1000,
      roughnessUnit: 'mm_r',
      flowRate: pipeQ,
      flowRateUnit: 'L/s',
      kSingular: kSing,
      gravity: settings.gravity,
    });
  }, [fluid, pipeD, pipeL, roughnessObj, pipeQ, kSing, settings.gravity]);

  const bernResult = useMemo(() => {
    return calculateBernoulli({
      density: fluid.density,
      densityUnit: 'kg/m3',
      flowRate: bernQ,
      flowRateUnit: 'L/s',
      d1: bernD1,
      d1Unit: 'mm',
      z1: 0,
      z1Unit: 'm',
      p1: bernP1,
      p1Unit: 'kPa',
      d2: bernD2,
      d2Unit: 'mm',
      z2: bernZ2,
      z2Unit: 'm',
      headLoss: bernLoss,
      headLossUnit: 'm',
      gravity: settings.gravity,
      outputUnit: 'kPa',
    });
  }, [fluid, bernQ, bernD1, bernP1, bernD2, bernZ2, bernLoss, settings.gravity]);

  const venturiComputed = useMemo(() => {
    const D1 = ventD1 / 1000;
    const D2 = Math.min(ventD2, ventD1 - 5) / 1000;
    const beta = D2 / D1;
    const A1 = (Math.PI * D1 * D1) / 4;
    const A2 = (Math.PI * D2 * D2) / 4;
    const Qsi = ventQ / 1000;
    const v1 = Qsi / A1;
    const v2 = Qsi / A2;
    const dpPa = (fluid.density * (1 - Math.pow(beta, 4)) * Math.pow(Qsi / (ventCd * A2), 2)) / 2;
    const dhWater = dpPa / (fluid.density * settings.gravity);
    const engineCheck = calculateVenturi({
      d1: ventD1,
      d1Unit: 'mm',
      d2: Math.min(ventD2, ventD1 - 5),
      d2Unit: 'mm',
      deltaP: dpPa / 1000,
      deltaPUnit: 'kPa',
      density: fluid.density,
      densityUnit: 'kg/m3',
      cd: ventCd,
      outputUnit: 'L/s',
    });
    return { beta, v1, v2, dpKpa: dpPa / 1000, dhWater, engineCheck };
  }, [fluid, ventD1, ventD2, ventQ, ventCd, settings.gravity]);

  const hydroResult = useMemo(() => {
    return calculateHydrostaticPressure({
      p0: hydroP0,
      p0Unit: 'kPa',
      density: fluid.density,
      densityUnit: 'kg/m3',
      depth: hydroH,
      depthUnit: 'm',
      gravity: settings.gravity,
      outputUnit: 'kPa',
    });
  }, [fluid, hydroH, hydroP0, settings.gravity]);

  const handleResetExp = () => {
    setFluidId('water_20');
    if (activeExperiment === 'pipe_flow') {
      setPipeD(80);
      setPipeQ(12);
      setPipeL(40);
      setRoughnessId('steel_new');
      setKSing(1.5);
    } else if (activeExperiment === 'bernoulli') {
      setBernD1(120);
      setBernD2(65);
      setBernQ(15);
      setBernP1(220);
      setBernZ2(2.0);
      setBernLoss(0.3);
    } else if (activeExperiment === 'venturi') {
      setVentD1(100);
      setVentD2(50);
      setVentQ(9.5);
      setVentCd(0.98);
    } else {
      setHydroH(6.5);
      setHydroP0(101.3);
    }
  };

  const handleSaveCurrentSnapshot = () => {
    const id = `lab_${Date.now()}`;
    const timestamp = new Date().toISOString();
    if (activeExperiment === 'pipe_flow' && pipeResult.ok) {
      const re = pipeResult.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
      onSaveSnapshot({
        id,
        experimentId: 'pipe_flow',
        experimentTitle: 'Écoulement en conduite',
        summary: `${fluid.name} · D=${pipeD} mm · Q=${pipeQ} L/s · Re=${fmt(re, 0)} · ΔH=${fmt(pipeResult.data.primaryResult.value)} m`,
        parameters: { fluid: fluid.name, D_mm: pipeD, Q_Ls: pipeQ, L_m: pipeL, Re: Math.round(re) },
        timestamp,
      });
    } else if (activeExperiment === 'bernoulli' && bernResult.ok) {
      onSaveSnapshot({
        id,
        experimentId: 'bernoulli',
        experimentTitle: 'Théorème de Bernoulli',
        summary: `${fluid.name} · D₁=${bernD1}→D₂=${bernD2} mm · Δz=${bernZ2} m · p₂=${fmt(bernResult.data.primaryResult.value)} kPa`,
        parameters: { fluid: fluid.name, D1_mm: bernD1, D2_mm: bernD2, p1_kPa: bernP1, p2_kPa: Number(bernResult.data.primaryResult.value.toFixed(2)) },
        timestamp,
      });
    } else if (activeExperiment === 'venturi') {
      onSaveSnapshot({
        id,
        experimentId: 'venturi',
        experimentTitle: 'Tube de Venturi',
        summary: `${fluid.name} · D₁=${ventD1} mm · D₂=${ventD2} mm · Q=${ventQ} L/s · Δp=${fmt(venturiComputed.dpKpa)} kPa`,
        parameters: { fluid: fluid.name, D1_mm: ventD1, D2_mm: ventD2, Q_Ls: ventQ, dp_kPa: Number(venturiComputed.dpKpa.toFixed(2)) },
        timestamp,
      });
    } else if (activeExperiment === 'hydrostatics' && hydroResult.ok) {
      onSaveSnapshot({
        id,
        experimentId: 'hydrostatics',
        experimentTitle: 'Hydrostatique',
        summary: `${fluid.name} · h=${hydroH} m · p₀=${hydroP0} kPa · p=${fmt(hydroResult.data.primaryResult.value)} kPa`,
        parameters: { fluid: fluid.name, h_m: hydroH, p0_kPa: hydroP0, p_kPa: Number(hydroResult.data.primaryResult.value.toFixed(2)) },
        timestamp,
      });
    }
  };

  const handleSeedTpReport = () => {
    const base = createEmptyTpReport(settings);
    if (activeExperiment === 'hydrostatics') {
      onExportToTp({
        ...base,
        title: `TP — Hydrostatique (${fluid.name})`,
        experimentType: 'hydrostatics',
        fluidName: fluid.name,
        objective: `Vérifier expérimentalement la loi p(h) = p₀ + ρgh dans ${fluid.name}.`,
        parameterUnit: 'm',
        measuredLabel: 'Pression totale p',
        measuredUnit: 'kPa',
        fixedParams: { ...base.fixedParams, density: fluid.density, p0Kpa: hydroP0 },
      });
    } else if (activeExperiment === 'venturi') {
      onExportToTp({
        ...base,
        title: `TP — Étalonnage du tube de Venturi (${fluid.name})`,
        experimentType: 'venturi',
        fluidName: fluid.name,
        objective: `Relier la dépression Δp au débit volumique Q pour D₁=${ventD1} mm et D₂=${ventD2} mm.`,
        parameterUnit: 'kPa',
        measuredLabel: 'Débit mesuré Q',
        measuredUnit: 'L/s',
        fixedParams: {
          ...base.fixedParams,
          density: fluid.density,
          diameterMm: ventD1,
          d2Mm: ventD2,
          cd: ventCd,
        },
      });
    } else {
      onExportToTp({
        ...base,
        title: `TP — Pertes de charge en conduite (${fluid.name})`,
        experimentType: 'pipe_flow',
        fluidName: fluid.name,
        fixedParams: {
          ...base.fixedParams,
          density: fluid.density,
          viscosity: fluid.dynamicViscosity,
          diameterMm: pipeD,
          lengthM: pipeL,
          roughnessMm: roughnessObj.roughnessMeters * 1000,
        },
      });
    }
  };

  const handleAskAboutExp = () => {
    if (activeExperiment === 'pipe_flow' && pipeResult.ok) {
      onAskTutor({
        source: 'lab',
        toolTitle: 'Laboratoire : Écoulement en conduite',
        formulaLatex: pipeResult.data.model.formulaLatex,
        assumptions: pipeResult.data.model.assumptions,
        inputs: pipeResult.data.inputs,
        result: pipeResult.data.primaryResult,
        warnings: pipeResult.data.warnings,
      });
    } else if (activeExperiment === 'bernoulli' && bernResult.ok) {
      onAskTutor({
        source: 'lab',
        toolTitle: 'Laboratoire : Théorème de Bernoulli',
        formulaLatex: bernResult.data.model.formulaLatex,
        assumptions: bernResult.data.model.assumptions,
        inputs: bernResult.data.inputs,
        result: bernResult.data.primaryResult,
        warnings: bernResult.data.warnings,
      });
    } else if (activeExperiment === 'venturi' && venturiComputed.engineCheck.ok) {
      onAskTutor({
        source: 'lab',
        toolTitle: 'Laboratoire : Tube de Venturi',
        formulaLatex: venturiComputed.engineCheck.data.model.formulaLatex,
        assumptions: venturiComputed.engineCheck.data.model.assumptions,
        inputs: venturiComputed.engineCheck.data.inputs,
        result: venturiComputed.engineCheck.data.primaryResult,
        warnings: venturiComputed.engineCheck.data.warnings,
      });
    } else if (activeExperiment === 'hydrostatics' && hydroResult.ok) {
      onAskTutor({
        source: 'lab',
        toolTitle: 'Laboratoire : Hydrostatique',
        formulaLatex: hydroResult.data.model.formulaLatex,
        assumptions: hydroResult.data.model.assumptions,
        inputs: hydroResult.data.inputs,
        result: hydroResult.data.primaryResult,
        warnings: hydroResult.data.warnings,
      });
    }
  };

  const pipeFlowCurve = useMemo(() => {
    const qVals = Array.from({ length: 20 }, (_, i) => ((i + 1) / 20) * 60);
    return qVals.map((q) => {
      const res = calculateHeadLoss({
        density: fluid.density,
        densityUnit: 'kg/m3',
        viscosity: fluid.dynamicViscosity,
        viscosityUnit: 'Pa.s',
        diameter: pipeD,
        diameterUnit: 'mm',
        length: pipeL,
        lengthUnit: 'm',
        roughness: roughnessObj.roughnessMeters * 1000,
        roughnessUnit: 'mm_r',
        flowRate: q,
        flowRateUnit: 'L/s',
        kSingular: kSing,
        gravity: settings.gravity,
      });
      return {
        x: q,
        y: res.ok ? res.data.primaryResult.value : 0,
      };
    });
  }, [fluid, pipeD, pipeL, roughnessObj, kSing, settings.gravity]);

  const moodyPlotPoints = useMemo(() => {
    const rel = roughnessObj.roughnessMeters / (pipeD / 1000);
    const reValues = [500, 1000, 1500, 2200, 4200, 10000, 25000, 60000, 150000, 400000, 1000000];
    return reValues.map((r) => ({
      x: r,
      y: solveFrictionFactor(r, rel).f,
    }));
  }, [roughnessObj, pipeD]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Banc d’essai paramétrique (Modèles 1D)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Schémas géométriques calibrés et courbes analytiques pilotés en temps réel par le moteur déterministe SI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetExp}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={handleSeedTpReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-600" />
            <span>Ouvrir en TP</span>
          </button>
          <button
            type="button"
            onClick={handleSaveCurrentSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Enregistrer le relevé</span>
          </button>
          <button
            type="button"
            onClick={handleAskAboutExp}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Analyser</span>
          </button>
        </div>
      </div>

      {/* Experiment Switcher */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {EXPERIMENTS.map((exp) => (
          <button
            key={exp.id}
            type="button"
            onClick={() => onSelectExperiment(exp.id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeExperiment === exp.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {exp.label}
          </button>
        ))}
      </div>

      {/* Mandatory Epistemological Model vs Simulation Disclosure + Governing Equation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 flex items-start gap-2.5 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>
              <strong>Nature du calcul :</strong> Modèles analytiques 1D stationnaires (Bernoulli, Darcy-Weisbach) et corrélations empiriques validées (Colebrook-White, Cd).
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              <strong>Non implémenté :</strong> Simulation numérique CFD 2D/3D (Navier-Stokes maillé / turbulence RANS-LES) et écoulements transitoires compressibles supersoniques. Les schémas ci-dessous représentent la géométrie et les profils théoriques exacts (Poiseuille parabolique en laminaire, profil 1/7e en turbulent).
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-center">
          <MathFormula
            latex={EXPERIMENTS.find((e) => e.id === activeExperiment)?.equationLatex || ''}
            block
            caption="Équation analytique active"
            copyable
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* PIPE FLOW EXPERIMENT */}
          {activeExperiment === 'pipe_flow' && pipeResult.ok && (() => {
            const re = pipeResult.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
            const fVal = pipeResult.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
            const hf = pipeResult.data.secondaryResults.find((s) => s.symbol === 'h_f')?.value ?? 0;
            const deltaP = pipeResult.data.secondaryResults.find((s) => s.symbol === '\\Delta p')?.value ?? 0;
            const vSi = (pipeQ / 1000) / ((Math.PI * Math.pow(pipeD / 1000, 2)) / 4);
            const pipeVisualHeight = Math.max(40, Math.min(110, pipeD * 0.55));
            const pipeY = 125 - pipeVisualHeight / 2;
            const isTurb = re >= 4000;
            const isTrans = re >= 2300 && re < 4000;

            const profilePoints = Array.from({ length: 13 }, (_, idx) => {
              const rNorm = -1 + (idx / 12) * 2; // -1 to +1
              const absR = Math.abs(rNorm);
              const uRatio = isTurb
                ? Math.pow(Math.max(0, 1 - absR), 1 / 7) * 1.22
                : (1 - absR * absR) * 2.0;
              const y = 125 + rNorm * (pipeVisualHeight / 2);
              const len = Math.min(85, uRatio * Math.max(12, Math.min(35, vSi * 12)));
              return { y, len };
            });

            return (
              <>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Schéma géométrique et profil de vitesse 1D (L = {pipeL} m, D = {pipeD} mm)
                    </h2>
                    <span className={`text-xs font-medium ${
                      isTurb ? 'text-amber-600 dark:text-amber-400' : isTrans ? 'text-sky-600' : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {isTurb ? '▲ Régime turbulent (profil 1/7)' : isTrans ? '◆ Zone critique (transition)' : '● Régime laminaire (Poiseuille)'}
                    </span>
                  </div>

                  <svg viewBox="0 0 600 220" className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    {/* Hydraulic Grade Line */}
                    <line
                      x1="50"
                      y1="35"
                      x2="550"
                      y2={Math.min(78, 35 + hf * 3.5)}
                      stroke="#0284c7"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                    <text x="54" y="25" fontSize="11" fill="#0284c7" className="font-mono">
                      Ligne piézométrique (ΔH = {fmt(pipeResult.data.primaryResult.value)} m)
                    </text>

                    {/* Pipe wall */}
                    <rect
                      x="50"
                      y={pipeY}
                      width="500"
                      height={pipeVisualHeight}
                      fill={fluid.category === 'gaz' ? 'rgba(56, 189, 248, 0.12)' : 'rgba(14, 165, 233, 0.16)'}
                      stroke="#475569"
                      strokeWidth="2"
                    />
                    {/* Centerline */}
                    <line x1="50" y1="125" x2="550" y2="125" stroke="#94a3b8" strokeWidth="1" strokeDasharray="4 4" />

                    {/* Calibrated Velocity Profile Envelope at x = 220 */}
                    <path
                      d={
                        profilePoints
                          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(220 + pt.len).toFixed(1)} ${pt.y.toFixed(1)}`)
                          .join(' ')
                      }
                      fill="none"
                      stroke="#0369a1"
                      strokeWidth="2"
                    />
                    {profilePoints.filter((_, i) => i % 2 === 0).map((pt, idx) => (
                      <line
                        key={idx}
                        x1="220"
                        y1={pt.y}
                        x2={220 + pt.len}
                        y2={pt.y}
                        stroke="#0284c7"
                        strokeWidth="1.5"
                      />
                    ))}
                    <text x="224" y={pipeY - 6} fontSize="10" fill="#0369a1" className="font-mono">
                      {isTurb ? 'Profil turbulent u(r) ≈ u_max(1-r/R)^(1/7)' : 'Profil analytique parabolique u(r)'}
                    </text>

                    <text x="300" y="206" textAnchor="middle" fontSize="11" fill="#64748b" className="font-mono">
                      v_moy = {fmt(vSi)} m/s · Re = {fmt(re, 0)} · f = {fmt(fVal, 4)} · Δp = {fmt(deltaP)} kPa
                    </text>
                  </svg>
                </div>

                <ScientificChart
                  title={`Courbe caractéristique résistante ΔH(Q) — D = ${pipeD} mm, L = ${pipeL} m`}
                  subtitle="Calcul déterministe Darcy-Weisbach + Colebrook-White sur 20 débits"
                  xLabel="Débit volumique Q (L/s)"
                  yLabel="Perte de charge ΔH (m)"
                  xUnit="L/s"
                  yUnit="m"
                  exportFilePrefix="courbe_pertes_charge_labo"
                  series={[
                    {
                      id: 'dh_pipe',
                      name: 'ΔH(Q) conduite',
                      color: '#0284c7',
                      mode: 'line',
                      points: pipeFlowCurve,
                    },
                    {
                      id: 'op_pipe',
                      name: 'Point courant',
                      color: '#dc2626',
                      mode: 'scatter',
                      points: [{ x: pipeQ, y: pipeResult.data.primaryResult.value }],
                    },
                  ]}
                />

                <ScientificChart
                  title={`Diagramme de Moody local f(Re) pour ε/D = ${fmt(roughnessObj.roughnessMeters / (pipeD / 1000), 4)}`}
                  subtitle="Échelle X logarithmique ; survolez pour lire f et Re"
                  xLabel="Nombre de Reynolds Re"
                  yLabel="Facteur de frottement f"
                  xUnit="-"
                  yUnit="-"
                  initialLogX
                  exportFilePrefix="moody_local"
                  series={[
                    {
                      id: 'moody_curve',
                      name: 'f(Re) Poiseuille / Colebrook',
                      color: '#0284c7',
                      mode: 'line',
                      points: moodyPlotPoints,
                    },
                    {
                      id: 'moody_active',
                      name: 'Point actif',
                      color: '#dc2626',
                      mode: 'scatter',
                      points: [{ x: Math.max(300, re), y: fVal }],
                    },
                  ]}
                />
              </>
            );
          })()}

          {/* BERNOULLI EXPERIMENT */}
          {activeExperiment === 'bernoulli' && bernResult.ok && (() => {
            const v1 = bernResult.data.secondaryResults.find((s) => s.symbol === 'v_1')?.value ?? 0;
            const v2 = bernResult.data.secondaryResults.find((s) => s.symbol === 'v_2')?.value ?? 0;
            const H1 = bernResult.data.secondaryResults.find((s) => s.symbol === 'H_1')?.value ?? 0;
            const H2 = bernResult.data.secondaryResults.find((s) => s.symbol === 'H_2')?.value ?? 0;
            const p2 = bernResult.data.primaryResult.value;

            const g = settings.gravity;
            const hp1 = (bernP1 * 1000) / (fluid.density * g);
            const hv1 = (v1 * v1) / (2 * g);
            const hp2 = (p2 * 1000) / (fluid.density * g);
            const hv2 = (v2 * v2) / (2 * g);
            const maxBar = Math.max(H1, H2, 5);

            return (
              <>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                    Schéma 1D à section et altitude variables (z₁ = 0 m → z₂ = {fmt(bernZ2, 2)} m)
                  </h2>
                  <svg viewBox="0 0 600 220" className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <line x1="30" y1="190" x2="570" y2="190" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1" />
                    <text x="35" y="205" fontSize="10" fill="#64748b" className="font-mono">Plan de référence z = 0 m</text>

                    {(() => {
                      const r1 = Math.max(18, Math.min(40, bernD1 * 0.25));
                      const r2 = Math.max(12, Math.min(36, bernD2 * 0.25));
                      const y1c = 150;
                      const y2c = 150 - bernZ2 * 14;
                      return (
                        <>
                          <path
                            d={`M 60 ${y1c - r1} L 220 ${y1c - r1} L 380 ${y2c - r2} L 540 ${y2c - r2} L 540 ${y2c + r2} L 380 ${y2c + r2} L 220 ${y1c + r1} L 60 ${y1c + r1} Z`}
                            fill="rgba(14, 165, 233, 0.16)"
                            stroke="#475569"
                            strokeWidth="2"
                          />
                          <line x1="60" y1={y1c} x2="220" y2={y1c} stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
                          <line x1="220" y1={y1c} x2="380" y2={y2c} stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
                          <line x1="380" y1={y2c} x2="540" y2={y2c} stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
                          <text x="140" y={y1c - r1 - 10} textAnchor="middle" fontSize="11" fill="#0f172a" className="font-mono">
                            (1) p₁={fmt(bernP1, 2)} kPa · v₁={fmt(v1)} m/s
                          </text>
                          <text x="455" y={y2c - r2 - 10} textAnchor="middle" fontSize="11" fill={p2 < 0 ? '#dc2626' : '#0f172a'} className="font-mono">
                            (2) p₂={fmt(p2, 2)} kPa · v₂={fmt(v2)} m/s
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                    Répartition de la charge hydraulique totale H (en mètres de fluide)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { title: 'Section 1 (Amont)', hp: Math.max(0, hp1), hv: hv1, z: 0, loss: 0, total: H1 },
                      { title: 'Section 2 (Aval)', hp: Math.max(0, hp2), hv: hv2, z: Math.max(0, bernZ2), loss: bernLoss, total: H2 },
                    ].map((bar) => (
                      <div key={bar.title} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{bar.title}</span>
                          <span className="font-mono">H = {fmt(bar.total)} m</span>
                        </div>
                        <div className="h-6 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                          <div style={{ width: `${(bar.hp / maxBar) * 100}%` }} className="bg-sky-600" title="Hauteur de pression" />
                          <div style={{ width: `${(bar.hv / maxBar) * 100}%` }} className="bg-emerald-500" title="Hauteur cinétique" />
                          <div style={{ width: `${(bar.z / maxBar) * 100}%` }} className="bg-amber-500" title="Cote z" />
                          {bar.loss > 0 && (
                            <div style={{ width: `${(bar.loss / maxBar) * 100}%` }} className="bg-rose-400/70" title="Perte de charge ΔH" />
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5">
                          <div>Pression p/(ρg) : {fmt(bar.hp)} m · Cinétique v²/(2g) : {fmt(bar.hv)} m</div>
                          <div>Altitude z : {fmt(bar.z)} m {bar.loss > 0 ? `· Pertes ΔH : ${fmt(bar.loss)} m` : ''}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            );
          })()}

          {/* VENTURI EXPERIMENT */}
          {activeExperiment === 'venturi' && (() => {
            const h1Col = 95;
            const h2Col = Math.max(15, h1Col - Math.min(75, venturiComputed.dhWater * 18));
            const curvePts = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map((qTest) => {
              const D1 = ventD1 / 1000;
              const D2 = Math.min(ventD2, ventD1 - 5) / 1000;
              const beta = D2 / D1;
              const A2 = (Math.PI * D2 * D2) / 4;
              const Qsi = qTest / 1000;
              const dp = (fluid.density * (1 - Math.pow(beta, 4)) * Math.pow(Qsi / (ventCd * A2), 2)) / 2 / 1000;
              return { x: qTest, y: dp };
            });

            return (
              <>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                    Tube de Venturi avec colonnes piézométriques différentielles
                  </h2>
                  <svg viewBox="0 0 600 240" className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <rect x="120" y="25" width="16" height="115" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
                    <rect x="121" y={140 - h1Col} width="14" height={h1Col} fill="rgba(14, 165, 233, 0.55)" />

                    <rect x="292" y="25" width="16" height="135" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
                    <rect x="293" y={160 - h2Col} width="14" height={h2Col} fill="rgba(14, 165, 233, 0.55)" />

                    <path
                      d="M 50 135 L 170 135 L 270 158 L 330 158 L 470 135 L 550 135 L 550 205 L 470 205 L 330 182 L 270 182 L 170 205 L 50 205 Z"
                      fill="rgba(14, 165, 233, 0.16)"
                      stroke="#334155"
                      strokeWidth="2"
                    />
                    <line x1="65" y1="170" x2="535" y2="170" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="5 3" />

                    <text x="155" y="22" fontSize="11" fill="#0f172a" className="font-mono">
                      Δh = {fmt(venturiComputed.dhWater)} m · Δp = {fmt(venturiComputed.dpKpa)} kPa
                    </text>
                  </svg>
                </div>

                <ScientificChart
                  title="Courbe d’étalonnage Δp(Q) du Venturimètre"
                  subtitle={`D₁ = ${ventD1} mm, D₂ = ${ventD2} mm, Cd = ${ventCd}`}
                  xLabel="Débit Q (L/s)"
                  yLabel="Dépression Δp (kPa)"
                  xUnit="L/s"
                  yUnit="kPa"
                  exportFilePrefix="etalonnage_venturi"
                  series={[
                    {
                      id: 'venturi_curve',
                      name: 'Modèle ISO 5167-4 Δp(Q)',
                      color: '#0284c7',
                      mode: 'line',
                      points: curvePts,
                    },
                    {
                      id: 'venturi_active',
                      name: 'Point actif',
                      color: '#dc2626',
                      mode: 'scatter',
                      points: [{ x: ventQ, y: venturiComputed.dpKpa }],
                    },
                  ]}
                />
              </>
            );
          })()}

          {/* HYDROSTATICS EXPERIMENT */}
          {activeExperiment === 'hydrostatics' && hydroResult.ok && (() => {
            const pTotal = hydroResult.data.primaryResult.value;
            const deltaP = hydroResult.data.secondaryResults[0]?.value ?? 0;
            const probeY = 45 + (hydroH / 20) * 155;

            return (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Colonne hydrostatique et sonde de pression (h = {fmt(hydroH, 2)} m)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <svg viewBox="0 0 280 230" className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <rect x="65" y="40" width="130" height="165" fill="rgba(14, 165, 233, 0.25)" stroke="#334155" strokeWidth="2" />
                    <line x1="65" y1="40" x2="195" y2="40" stroke="#0284c7" strokeWidth="2" />
                    <text x="130" y="28" textAnchor="middle" fontSize="10" fill="#475569" className="font-mono">
                      p₀ = {fmt(hydroP0, 2)} kPa
                    </text>
                    <line x1="130" y1="10" x2="130" y2={probeY} stroke="#dc2626" strokeWidth="1.5" strokeDasharray="3 3" />
                    <circle cx="130" cy={probeY} r="6" fill="#dc2626" />
                    <text x="142" y={probeY + 4} fontSize="10" fill="#dc2626" className="font-mono font-semibold">
                      h = {fmt(hydroH, 2)} m
                    </text>
                  </svg>

                  <svg viewBox="0 0 280 230" className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <line x1="45" y1="25" x2="45" y2="195" stroke="#94a3b8" strokeWidth="1" />
                    <line x1="45" y1="195" x2="255" y2="195" stroke="#94a3b8" strokeWidth="1" />
                    {(() => {
                      const maxP = hydroP0 + (fluid.density * settings.gravity * 20) / 1000;
                      const x0 = 45 + (hydroP0 / maxP) * 195;
                      const x20 = 45 + 195;
                      const xCur = 45 + (pTotal / maxP) * 195;
                      const yCur = 35 + (hydroH / 20) * 150;
                      return (
                        <>
                          <line x1={x0} y1="35" x2={x20} y2="185" stroke="#0284c7" strokeWidth="2.2" />
                          <circle cx={xCur} cy={yCur} r="5" fill="#dc2626" />
                          <text x="150" y="215" textAnchor="middle" fontSize="10" fill="#64748b" className="font-mono">
                            p = {fmt(pTotal, 2)} kPa (Δp = {fmt(deltaP, 2)} kPa)
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Right Controls & Telemetry Deck */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Banc de commande des paramètres
          </h2>

          <div>
            <label htmlFor="lab-fluid" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Fluide d’essai
            </label>
            <select
              id="lab-fluid"
              value={fluidId}
              onChange={(e) => setFluidId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {FLUID_PRESETS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} (ρ={f.density} kg/m³)
                </option>
              ))}
            </select>
          </div>

          {activeExperiment === 'pipe_flow' && (
            <div className="space-y-4">
              <SliderControl label="Diamètre intérieur D" value={pipeD} unit="mm" min={15} max={300} step={5} onChange={setPipeD} fmt={fmt} />
              <SliderControl label="Débit volumique Q" value={pipeQ} unit="L/s" min={0.5} max={60} step={0.5} onChange={setPipeQ} fmt={fmt} />
              <SliderControl label="Longueur de conduite L" value={pipeL} unit="m" min={5} max={200} step={5} onChange={setPipeL} fmt={fmt} />
              <SliderControl label="Pertes singulières ΣK" value={kSing} unit="-" min={0} max={15} step={0.5} onChange={setKSing} fmt={fmt} />
              <div>
                <label htmlFor="lab-roughness" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Matériau / Rugosité ε
                </label>
                <select
                  id="lab-roughness"
                  value={roughnessId}
                  onChange={(e) => setRoughnessId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {ROUGHNESS_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.material} ({r.roughnessMeters * 1000} mm)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeExperiment === 'bernoulli' && (
            <div className="space-y-4">
              <SliderControl label="Diamètre amont D₁" value={bernD1} unit="mm" min={40} max={250} step={5} onChange={setBernD1} fmt={fmt} />
              <SliderControl label="Diamètre aval D₂" value={bernD2} unit="mm" min={25} max={250} step={5} onChange={setBernD2} fmt={fmt} />
              <SliderControl label="Débit volumique Q" value={bernQ} unit="L/s" min={1} max={50} step={0.5} onChange={setBernQ} fmt={fmt} />
              <SliderControl label="Pression amont p₁" value={bernP1} unit="kPa" min={50} max={500} step={5} onChange={setBernP1} fmt={fmt} />
              <SliderControl label="Dénivelé z₂ - z₁" value={bernZ2} unit="m" min={-5} max={8} step={0.25} onChange={setBernZ2} fmt={fmt} />
              <SliderControl label="Pertes de charge ΔH" value={bernLoss} unit="m" min={0} max={5} step={0.1} onChange={setBernLoss} fmt={fmt} />
            </div>
          )}

          {activeExperiment === 'venturi' && (
            <div className="space-y-4">
              <SliderControl label="Diamètre amont D₁" value={ventD1} unit="mm" min={50} max={250} step={5} onChange={setVentD1} fmt={fmt} />
              <SliderControl label="Diamètre au col D₂" value={ventD2} unit="mm" min={20} max={Math.max(25, ventD1 - 10)} step={5} onChange={setVentD2} fmt={fmt} />
              <SliderControl label="Débit imposé Q" value={ventQ} unit="L/s" min={2} max={20} step={0.5} onChange={setVentQ} fmt={fmt} />
              <SliderControl label="Coefficient de décharge Cd" value={ventCd} unit="-" min={0.85} max={1.0} step={0.01} onChange={setVentCd} fmt={fmt} />
            </div>
          )}

          {activeExperiment === 'hydrostatics' && (
            <div className="space-y-4">
              <SliderControl label="Profondeur h" value={hydroH} unit="m" min={0} max={20} step={0.2} onChange={setHydroH} fmt={fmt} />
              <SliderControl label="Pression en surface p₀" value={hydroP0} unit="kPa" min={50} max={300} step={1} onChange={setHydroP0} fmt={fmt} />
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Grandeurs calculées en temps réel
            </div>
            {activeExperiment === 'pipe_flow' && pipeResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label="Perte ΔH" value={`${fmt(pipeResult.data.primaryResult.value)} m`} />
                <ReadoutCell label="Chute Δp" value={`${fmt(pipeResult.data.secondaryResults[3]?.value ?? 0)} kPa`} />
                <ReadoutCell label="Reynolds Re" value={fmt(pipeResult.data.secondaryResults[4]?.value ?? 0, 0)} />
                <ReadoutCell label="Facteur f" value={fmt(pipeResult.data.secondaryResults[0]?.value ?? 0, 4)} />
              </div>
            )}
            {activeExperiment === 'bernoulli' && bernResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label="Pression p₂" value={`${fmt(bernResult.data.primaryResult.value)} kPa`} />
                <ReadoutCell label="Vitesse v₁" value={`${fmt(bernResult.data.secondaryResults[0]?.value ?? 0)} m/s`} />
                <ReadoutCell label="Vitesse v₂" value={`${fmt(bernResult.data.secondaryResults[1]?.value ?? 0)} m/s`} />
                <ReadoutCell label="Charge H₂" value={`${fmt(bernResult.data.secondaryResults[3]?.value ?? 0)} m`} />
              </div>
            )}
            {activeExperiment === 'venturi' && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label="Dépression Δp" value={`${fmt(venturiComputed.dpKpa)} kPa`} />
                <ReadoutCell label="Colonne Δh" value={`${fmt(venturiComputed.dhWater)} m`} />
                <ReadoutCell label="Vitesse col v₂" value={`${fmt(venturiComputed.v2)} m/s`} />
                <ReadoutCell label="Rapport β" value={fmt(venturiComputed.beta, 2)} />
              </div>
            )}
            {activeExperiment === 'hydrostatics' && hydroResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label="Pression absolue p" value={`${fmt(hydroResult.data.primaryResult.value)} kPa`} />
                <ReadoutCell label="Pression relative Δp" value={`${fmt(hydroResult.data.secondaryResults[0]?.value ?? 0)} kPa`} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
  fmt,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  fmt: (v: number) => string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-400">
          {fmt(value)} {unit !== '-' ? unit : ''}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-600 cursor-pointer"
      />
    </div>
  );
}

function ReadoutCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
      <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{value}</div>
    </div>
  );
}
