import React, { useMemo, useState } from 'react';
import { BookmarkPlus, FileSpreadsheet, Info, MessageSquareText, RotateCcw } from 'lucide-react';
import {
  calculateBernoulli,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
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
import {
  BernoulliSchematic,
  HydrostaticsSchematic,
  PipeFlowSchematic,
  VenturiSchematic,
} from '../../components/scientific/HydraulicSchematics';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';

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

  // Shared Fluid State (presets or temperature-dependent correlation)
  const [fluidMode, setFluidMode] = useState<'preset' | 'temp'>('preset');
  const [fluidId, setFluidId] = useState('water_20');
  const [customTempFluid, setCustomTempFluid] = useState<{
    name: string;
    density: number;
    dynamicViscosity: number;
    category: 'liquide' | 'gaz';
  } | null>(null);
  const presetFluid = FLUID_PRESETS.find((f) => f.id === fluidId) || FLUID_PRESETS[0];
  const fluid =
    fluidMode === 'temp' && customTempFluid
      ? { ...presetFluid, ...customTempFluid }
      : presetFluid;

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
            const vSi = (pipeQ / 1000) / ((Math.PI * Math.pow(pipeD / 1000, 2)) / 4);
            const relRoughness = roughnessObj.roughnessMeters / (pipeD / 1000);

            return (
              <>
                <PipeFlowSchematic
                  diameterMm={pipeD}
                  lengthM={pipeL}
                  velocityMs={vSi}
                  reynolds={re}
                  headLossM={pipeResult.data.primaryResult.value}
                  isGas={fluid.category === 'gaz'}
                  useFrenchComma={settings.useFrenchComma}
                />

                <MoodyDiagram
                  currentReynolds={re}
                  currentFrictionFactor={fVal}
                  relativeRoughness={relRoughness}
                  useFrenchComma={settings.useFrenchComma}
                />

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
                <BernoulliSchematic
                  d1Mm={bernD1}
                  d2Mm={bernD2}
                  z2M={bernZ2}
                  v1Ms={v1}
                  v2Ms={v2}
                  p1Kpa={bernP1}
                  p2Kpa={p2}
                  headLossM={bernLoss}
                  useFrenchComma={settings.useFrenchComma}
                />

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
                <VenturiSchematic
                  d1Mm={ventD1}
                  d2Mm={ventD2}
                  v1Ms={venturiComputed.v1}
                  v2Ms={venturiComputed.v2}
                  dpKpa={venturiComputed.dpKpa}
                  dhWaterM={venturiComputed.dhWater}
                  useFrenchComma={settings.useFrenchComma}
                />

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
          {activeExperiment === 'hydrostatics' && hydroResult.ok && (
            <HydrostaticsSchematic
              depthM={hydroH}
              p0Kpa={hydroP0}
              pBottomKpa={hydroResult.data.primaryResult.value}
              densityKgM3={fluid.density}
              useFrenchComma={settings.useFrenchComma}
            />
          )}
        </div>

        {/* Right Controls & Telemetry Deck */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Banc de commande des paramètres
          </h2>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="lab-fluid" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Fluide d’essai
              </label>
              <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFluidMode('preset')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    fluidMode === 'preset' ? 'bg-white dark:bg-slate-900 font-medium shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Catalogue
                </button>
                <button
                  type="button"
                  onClick={() => setFluidMode('temp')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    fluidMode === 'temp' ? 'bg-white dark:bg-slate-900 font-medium shadow-sm text-sky-700 dark:text-sky-400' : 'text-slate-500'
                  }`}
                >
                  Corrélation f(T)
                </button>
              </div>
            </div>

            {fluidMode === 'preset' ? (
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
            ) : (
              <FluidTemperaturePicker
                compact
                onApplyFluid={(res) =>
                  setCustomTempFluid({
                    name: res.name,
                    density: res.densityKgM3,
                    dynamicViscosity: res.dynamicViscosityPaS,
                    category: res.name.toLowerCase().includes('air') ? 'gaz' : 'liquide',
                  })
                }
              />
            )}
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
