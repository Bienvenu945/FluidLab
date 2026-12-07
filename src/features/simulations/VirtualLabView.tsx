import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  FileSpreadsheet,
  HelpCircle,
  Info,
  RotateCcw,
} from 'lucide-react';
import {
  calculateBernoulli,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
} from '../../physics/calculations/engine';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { formatScientific } from '../../physics/units/units';
import {
  createEmptyTpReport,
  FluidLabSettings,
  LabSnapshotRecord,
  TpReportRecord,
} from '../../services/storage/localStore';
import {
  FluidSourceMode,
  CustomFluidSpec,
  DEFAULT_CUSTOM_FLUID,
  coupleViscosityAndDensity,
  validateCustomFluidBounds,
  FlowGeometryType,
  computeHydraulicProfileSeries,
} from '../../physics/fluids/customFluid';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { HydraulicProfileChart } from '../../components/scientific/HydraulicProfileChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import {
  BernoulliSchematic,
  HydrostaticsSchematic,
} from '../../components/scientific/HydraulicSchematics';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { FluidFlow3DViewer } from '../../components/scientific/three/FluidFlow3DViewer';

export type LabExperimentId = 'pipe_flow' | 'bernoulli' | 'venturi' | 'hydrostatics';
type LabThemeFilter = 'all' | 'conduit_energy' | 'measurement_pressure';

interface VirtualLabViewProps {
  activeExperiment: LabExperimentId;
  onSelectExperiment: (id: LabExperimentId) => void;
  settings: FluidLabSettings;
  onSaveSnapshot: (snapshot: LabSnapshotRecord) => void;
  onOpenHelp: () => void;
  onExportToTp: (draft: TpReportRecord) => void;
}

const EXPERIMENTS: Array<{
  id: LabExperimentId;
  label: string;
  theme: Exclude<LabThemeFilter, 'all'>;
  shortNote: string;
  equationLatex: string;
}> = [
  {
    id: 'pipe_flow',
    label: 'Écoulement en conduite',
    theme: 'conduit_energy',
    shortNote: 'Pertes de charge, profils de vitesse et diagramme de Moody.',
    equationLatex: '\\Delta H = \\left(f\\,\\frac{L}{D} + \\sum K\\right)\\frac{v^{2}}{2g}',
  },
  {
    id: 'bernoulli',
    label: 'Théorème de Bernoulli',
    theme: 'conduit_energy',
    shortNote: 'Conversion pression / vitesse / altitude entre deux sections.',
    equationLatex: '\\frac{p_1}{\\rho g} + \\frac{v_1^{2}}{2g} + z_1 = \\frac{p_2}{\\rho g} + \\frac{v_2^{2}}{2g} + z_2 + \\Delta H',
  },
  {
    id: 'venturi',
    label: 'Venturimètre',
    theme: 'measurement_pressure',
    shortNote: 'Mesure de débit par dépression au col convergent (ISO 5167-4).',
    equationLatex: 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1 - \\beta^{4})}}, \\quad \\beta = \\frac{D_2}{D_1}',
  },
  {
    id: 'hydrostatics',
    label: 'Hydrostatique',
    theme: 'measurement_pressure',
    shortNote: 'Distribution linéaire de la pression $p(h)$ en fluide au repos.',
    equationLatex: 'p(h) = p_0 + \\rho\\,g\\,h',
  },
];

const LAB_FAQ_BY_EXP: Record<LabExperimentId, Array<{ q: string; a: string }>> = {
  pipe_flow: [
    {
      q: 'Pourquoi le profil de vitesse change-t-il entre $Re < 2\\,300$ et $Re > 4\\,000$ ?',
      a: 'En régime laminaire, la viscosité domine et impose un profil parabolique (loi de Poiseuille, $v_{\\max} = 2\\bar{v}$). En régime turbulent, le brassage transversal homogénéise le cœur de l’écoulement selon un profil plus aplati (loi en puissance $1/7$).',
    },
    {
      q: 'Comment interpréter la position du point sur le diagramme de Moody ?',
      a: 'À faible Reynolds, $f = 64/Re$ est indépendant de la rugosité relative $\\varepsilon/D$. À fort Reynolds turbulent, la courbe rejoint le régime pleinement rugueux où $f$ ne dépend plus que de $\\varepsilon/D$ (résolu par Colebrook–White).',
    },
    {
      q: 'Que couvre le banc 1D par rapport à une simulation CFD ?',
      a: 'Ce module évalue les grandeurs moyennes débitantes stationnaires sur conduite circulaire. Les écoulements transitoires (coup de bélier) et les tourbillons 3D locaux nécessitent un solveur Navier–Stokes dédié.',
    },
  ],
  bernoulli: [
    {
      q: 'Pourquoi la pression chute-t-elle lorsque le diamètre diminue ?',
      a: 'Par conservation du débit $Q = A\\cdot v$, un rétrécissement accélère le fluide ($v_2 > v_1$). La hauteur cinétique $v^2/(2g)$ augmente donc aux dépens de la hauteur piézométrique $p/(\\rho g)$.',
    },
    {
      q: 'Quel est l’impact du terme de perte de charge $\\Delta H$ ?',
      a: 'Pour un fluide réel visqueux, la charge totale diminue le long de l’écoulement ($H_2 = H_1 - \\Delta H$). Mettre $\\Delta H = 0\\text{ m}$ permet de retrouver le cas idéal du fluide parfait.',
    },
  ],
  venturi: [
    {
      q: 'Comment choisir le rapport des diamètres $\\beta = D_2/D_1$ ?',
      a: 'En pratique ISO 5167-4, $\\beta$ est compris entre $0{,}3$ et $0{,}75$ : un col trop étroit augmente la dépression mesurable $\\Delta p$ mais accroît aussi le risque de cavitation si la pression locale approche $p_v$.',
    },
    {
      q: 'À quoi sert le coefficient de décharge $C_d$ ?',
      a: '$C_d$ (typiquement $0{,}95$ à $0{,}995$ pour un Venturi usiné) corrige l’équation idéale de Bernoulli pour tenir compte du frottement visqueux dans le convergent.',
    },
  ],
  hydrostatics: [
    {
      q: 'La forme du réservoir modifie-t-elle la pression au fond $p(h)$ ?',
      a: 'Non (paradoxe hydrostatique) : pour un fluide homogène incompressible au repos, la pression ne dépend que de la pression en surface $p_0$, de la masse volumique $\\rho$, de $g$ et de la profondeur verticale $h$.',
    },
    {
      q: 'Quelle est la différence entre pression absolue et pression relative ?',
      a: 'La pression relative $\\Delta p = \\rho g h$ mesure uniquement l’excédent dû à la colonne de fluide, tandis que la pression absolue $p = p_0 + \\rho g h$ inclut la pression exercée en surface libre.',
    },
  ],
};

export function VirtualLabView({
  activeExperiment,
  onSelectExperiment,
  settings,
  onSaveSnapshot,
  onOpenHelp,
  onExportToTp,
}: VirtualLabViewProps) {
  const [themeFilter, setThemeFilter] = useState<LabThemeFilter>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Shared Fluid State (presets, temperature correlation, or custom SI)
  const [fluidMode, setFluidMode] = useState<FluidSourceMode>('preset');
  const [fluidId, setFluidId] = useState('water_20');
  const [customTempFluid, setCustomTempFluid] = useState<{
    name: string;
    density: number;
    dynamicViscosity: number;
    category: 'liquide' | 'gaz';
  } | null>(null);
  const [customFluid, setCustomFluid] = useState<CustomFluidSpec>(DEFAULT_CUSTOM_FLUID);
  const [customDensityUnit, setCustomDensityUnit] = useState<'kg/m3' | 'g/cm3'>('kg/m3');
  const [customViscUnit, setCustomViscUnit] = useState<'mPa.s' | 'Pa.s'>('mPa.s');
  const [customNuUnit, setCustomNuUnit] = useState<'mm2/s' | 'm2/s'>('mm2/s');

  const presetFluid = FLUID_PRESETS.find((f) => f.id === fluidId) || FLUID_PRESETS[0];
  const fluidValidation = useMemo(() => validateCustomFluidBounds(customFluid), [customFluid]);

  const fluid = useMemo(() => {
    if (fluidMode === 'custom') {
      return {
        ...presetFluid,
        name: customFluid.name.trim() || 'Fluide personnalisé',
        category: customFluid.category,
        density: Math.max(1e-4, customFluid.densityKgM3),
        dynamicViscosity: Math.max(1e-8, customFluid.dynamicViscosityPaS),
        colorHex: customFluid.colorHex,
        opacity: customFluid.opacity,
      };
    }
    if (fluidMode === 'temp' && customTempFluid) {
      return {
        ...presetFluid,
        ...customTempFluid,
        colorHex: customTempFluid.category === 'gaz' ? '#38bdf8' : '#0ea5e9',
        opacity: customTempFluid.category === 'gaz' ? 0.55 : 0.78,
      };
    }
    return {
      ...presetFluid,
      colorHex:
        presetFluid.id.includes('glycerin')
          ? '#f59e0b'
          : presetFluid.id.includes('oil')
            ? '#d97706'
            : presetFluid.category === 'gaz'
              ? '#7dd3fc'
              : '#0ea5e9',
      opacity: presetFluid.category === 'gaz' ? 0.55 : 0.78,
    };
  }, [fluidMode, presetFluid, customTempFluid, customFluid]);

  // Exp 1: Pipe Flow & 3D Geometry
  const [pipeD, setPipeD] = useState(80);
  const [pipeSecondaryD, setPipeSecondaryD] = useState(45);
  const [pipeQ, setPipeQ] = useState(12);
  const [pipeL, setPipeL] = useState(40);
  const [pipePInKpa, setPipePInKpa] = useState(250);
  const [flowGeometry, setFlowGeometry] = useState<FlowGeometryType>('straight');
  const [roughnessMode, setRoughnessMode] = useState<'preset' | 'custom'>('preset');
  const [roughnessId, setRoughnessId] = useState('steel_new');
  const [customRoughnessMm, setCustomRoughnessMm] = useState(0.045);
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
  const activeRoughnessMm =
    roughnessMode === 'custom'
      ? Math.max(0, customRoughnessMm)
      : roughnessObj.roughnessMeters * 1000;

  const visibleExperiments = useMemo(
    () =>
      themeFilter === 'all'
        ? EXPERIMENTS
        : EXPERIMENTS.filter((exp) => exp.theme === themeFilter),
    [themeFilter]
  );

  const handleSelectThemeFilter = (nextTheme: LabThemeFilter) => {
    setThemeFilter(nextTheme);
    if (nextTheme !== 'all') {
      const currentMeta = EXPERIMENTS.find((e) => e.id === activeExperiment);
      if (currentMeta && currentMeta.theme !== nextTheme) {
        const firstMatch = EXPERIMENTS.find((e) => e.theme === nextTheme);
        if (firstMatch) onSelectExperiment(firstMatch.id);
      }
    }
  };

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
      roughness: activeRoughnessMm,
      roughnessUnit: 'mm_r',
      flowRate: pipeQ,
      flowRateUnit: 'L/s',
      kSingular: kSing,
      gravity: settings.gravity,
    });
  }, [fluid, pipeD, pipeL, activeRoughnessMm, pipeQ, kSing, settings.gravity]);

  const pipeProfileSummary = useMemo(() => {
    const secDiamM =
      flowGeometry === 'sudden_expansion'
        ? Math.max(pipeD * 1.25, pipeSecondaryD) / 1000
        : Math.min(pipeD * 0.9, pipeSecondaryD) / 1000;
    return computeHydraulicProfileSeries({
      geometry: flowGeometry,
      densityKgM3: fluid.density,
      viscosityPaS: fluid.dynamicViscosity,
      diameterM: pipeD / 1000,
      secondaryDiameterM: secDiamM,
      lengthM: pipeL,
      roughnessM: activeRoughnessMm / 1000,
      flowRateM3S: pipeQ / 1000,
      pInletKpa: fluidMode === 'custom' ? customFluid.pressureKpa : pipePInKpa,
      kSingular: kSing,
      gravity: settings.gravity,
    });
  }, [
    flowGeometry,
    fluid,
    fluidMode,
    customFluid.pressureKpa,
    pipeD,
    pipeSecondaryD,
    pipeL,
    activeRoughnessMm,
    pipeQ,
    pipePInKpa,
    kSing,
    settings.gravity,
  ]);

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
    setFluidMode('preset');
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

  const applyScenario = (scenarioId: string) => {
    setFluidMode('preset');
    if (scenarioId === 'pipe_laminar') {
      setFluidId('glycerin_20');
      setPipeD(50);
      setPipeQ(2.0);
      setPipeL(25);
      setRoughnessId('pvc_smooth');
      setKSing(0.5);
    } else if (scenarioId === 'pipe_transition') {
      setFluidId('water_20');
      setPipeD(100);
      setPipeQ(0.25);
      setPipeL(30);
      setRoughnessId('pvc_smooth');
      setKSing(0);
    } else if (scenarioId === 'pipe_turbulent') {
      setFluidId('water_20');
      setPipeD(80);
      setPipeQ(22);
      setPipeL(80);
      setRoughnessId('cast_iron');
      setKSing(4.0);
    } else if (scenarioId === 'bern_accel') {
      setFluidId('water_20');
      setBernD1(160);
      setBernD2(55);
      setBernQ(18);
      setBernP1(260);
      setBernZ2(0);
      setBernLoss(0.2);
    } else if (scenarioId === 'bern_ideal') {
      setFluidId('water_20');
      setBernD1(120);
      setBernD2(80);
      setBernQ(12);
      setBernP1(200);
      setBernZ2(2.5);
      setBernLoss(0);
    } else if (scenarioId === 'vent_high_beta') {
      setFluidId('water_20');
      setVentD1(120);
      setVentD2(48);
      setVentQ(14);
      setVentCd(0.985);
    } else if (scenarioId === 'vent_nominal') {
      setFluidId('water_20');
      setVentD1(100);
      setVentD2(60);
      setVentQ(8.0);
      setVentCd(0.98);
    } else if (scenarioId === 'hydro_shallow') {
      setFluidId('water_20');
      setHydroH(3.0);
      setHydroP0(101.3);
    } else if (scenarioId === 'hydro_deep') {
      setFluidId('seawater_20');
      setHydroH(16.0);
      setHydroP0(150);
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
          roughnessMm: activeRoughnessMm,
        },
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
        roughness: activeRoughnessMm,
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
  }, [fluid, pipeD, pipeL, activeRoughnessMm, kSing, settings.gravity]);

  const activeMeta = EXPERIMENTS.find((e) => e.id === activeExperiment) || EXPERIMENTS[0];
  const faqList = LAB_FAQ_BY_EXP[activeExperiment] || [];

  const scenarioOptions =
    activeExperiment === 'pipe_flow'
      ? [
          { id: 'pipe_laminar', label: 'Laminaire visqueux' },
          { id: 'pipe_transition', label: 'Transition critique' },
          { id: 'pipe_turbulent', label: 'Turbulent rugueux' },
        ]
      : activeExperiment === 'bernoulli'
        ? [
            { id: 'bern_accel', label: 'Rétrécissement rapide' },
            { id: 'bern_ideal', label: 'Fluide parfait ($\\Delta H = 0$)' },
          ]
        : activeExperiment === 'venturi'
          ? [
              { id: 'vent_high_beta', label: 'Contraction forte ($\\beta = 0{,}40$)' },
              { id: 'vent_nominal', label: 'Régime nominal ($\\beta = 0{,}60$)' },
            ]
          : [
              { id: 'hydro_shallow', label: 'Bassin faible hauteur' },
              { id: 'hydro_deep', label: 'Colonne haute pression' },
            ];

  return (
    <div className="space-y-8">
      {/* Header & Progressive Discovery Steps */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Banc d’essai paramétrique (Modèles 1D)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Explorez visuellement les phénomènes d’écoulement, ajustez les grandeurs physiques et observez en direct la réponse du moteur déterministe SI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetExp}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
            <button
              type="button"
              onClick={handleSeedTpReport}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
              <span>Ouvrir en TP</span>
            </button>
            <button
              type="button"
              onClick={handleSaveCurrentSnapshot}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Enregistrer le relevé</span>
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
              <span>Tutoriel banc 1D</span>
            </button>
          </div>
        </div>

        {/* Clean Editorial Discovery Path */}
        <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs border-y border-slate-200 dark:border-slate-800 py-3.5">
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">01. Montage</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Choisir un dispositif</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">02. Paramètres</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Fluide, géométrie, débit</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">03. Observation</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Lignes, profils et courbes</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">04. Synthèse</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Relevé, TP et FAQ</span>
          </li>
        </ol>
      </div>

      {/* Theme Filter + Structured Experiment Cards */}
      <section aria-label="Sélection du montage expérimental" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Filtrer par domaine physique
          </div>
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'all', label: 'Tous les montages' },
                { id: 'conduit_energy', label: 'Écoulements & Pertes' },
                { id: 'measurement_pressure', label: 'Mesure & Pression' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectThemeFilter(f.id)}
                aria-pressed={themeFilter === f.id}
                className={`press min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  themeFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 ${visibleExperiments.length >= 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-2'} gap-4`}>
          {visibleExperiments.map((exp) => {
            const isSelected = activeExperiment === exp.id;
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => {
                  onSelectExperiment(exp.id);
                  setOpenFaqIdx(0);
                }}
                aria-current={isSelected ? 'true' : undefined}
                className={`press text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-[#0066CC] dark:border-sky-400 shadow-xs'
                    : 'bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {exp.label}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <MathText text={exp.shortNote} />
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Theoretical Note + Active Governing Equation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex items-start gap-3 px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-[#0066CC] dark:text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div>
              <strong>Nature du modèle :</strong> Modèles analytiques 1D stationnaires (Bernoulli, Darcy–Weisbach) et corrélations empiriques validées (Colebrook–White, ISO 5167).
            </div>
            <div className="text-slate-600 dark:text-slate-400">
              <strong>Périmètre :</strong> Les schémas visualisent la géométrie et les profils théoriques exacts (parabolique de Poiseuille en laminaire, profil 1/7 en turbulent), sans solveur CFD maillé 2D/3D ni onde transitoire supersonique.
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-center">
          <MathFormula
            latex={activeMeta.equationLatex}
            block
            caption="Équation analytique active"
            copyable
          />
        </div>
      </div>

      {/* Main Two-Zone Experimental Stage & Parameter Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* PIPE FLOW EXPERIMENT */}
          {activeExperiment === 'pipe_flow' && pipeResult.ok && (() => {
            const re = pipeResult.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
            const fVal = pipeResult.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
            const vSi = (pipeQ / 1000) / ((Math.PI * Math.pow(pipeD / 1000, 2)) / 4);
            const relRoughness = (activeRoughnessMm / 1000) / (pipeD / 1000);
            const secDiamMm =
              flowGeometry === 'sudden_expansion'
                ? Math.max(pipeD * 1.25, pipeSecondaryD)
                : Math.min(pipeD * 0.9, pipeSecondaryD);

            return (
              <>
                <FluidFlow3DViewer
                  geometry={flowGeometry}
                  onChangeGeometry={(g) => {
                    setFlowGeometry(g);
                    if (g === 'venturi') setPipeSecondaryD(Math.round(pipeD * 0.55));
                    else if (g === 'sudden_expansion') setPipeSecondaryD(Math.round(pipeD * 1.6));
                  }}
                  diameterMm={pipeD}
                  secondaryDiameterMm={secDiamMm}
                  lengthM={pipeL}
                  velocityMs={vSi}
                  reynolds={re}
                  headLossM={pipeProfileSummary.totalHeadLossM}
                  deltaPressureKpa={pipeProfileSummary.deltaPressureKpa}
                  piezometerHeadsM={pipeProfileSummary.piezometerHeadsM}
                  piezometerLabels={pipeProfileSummary.piezometerLabels}
                  fluidColorHex={fluid.colorHex}
                  fluidOpacity={fluid.opacity}
                  isGas={fluid.category === 'gaz'}
                  useFrenchComma={settings.useFrenchComma}
                />

                <HydraulicProfileChart
                  points={pipeProfileSummary.points}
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
                  subtitle="Calcul déterministe Darcy–Weisbach + Colebrook–White sur 20 débits"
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
                    <MathText text={"Répartition de la charge hydraulique totale $H$ (en mètres de fluide)"} />
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { title: 'Section 1 (Amont)', hp: Math.max(0, hp1), hv: hv1, z: 0, loss: 0, total: H1 },
                      { title: 'Section 2 (Aval)', hp: Math.max(0, hp2), hv: hv2, z: Math.max(0, bernZ2), loss: bernLoss, total: H2 },
                    ].map((bar) => (
                      <div key={bar.title} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{bar.title}</span>
                          <span className="font-mono tabular-nums"><MathFormula latex="H" /> = {fmt(bar.total)} m</span>
                        </div>
                        <div className="h-6 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                          <div style={{ width: `${(bar.hp / maxBar) * 100}%` }} className="bg-[#0066CC]" title="Hauteur de pression" />
                          <div style={{ width: `${(bar.hv / maxBar) * 100}%` }} className="bg-emerald-600" title="Hauteur cinétique" />
                          <div style={{ width: `${(bar.z / maxBar) * 100}%` }} className="bg-amber-500" title="Cote z" />
                          {bar.loss > 0 && (
                            <div style={{ width: `${(bar.loss / maxBar) * 100}%` }} className="bg-rose-500/80" title="Perte de charge ΔH" />
                          )}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 space-y-0.5">
                          <div>
                            <MathText text={`Pression $p/(\\rho g)$ : ${fmt(bar.hp)} m · Cinétique $v^2/(2g)$ : ${fmt(bar.hv)} m`} />
                          </div>
                          <div>
                            <MathText text={`Altitude $z$ : ${fmt(bar.z)} m${bar.loss > 0 ? ` · Pertes $\\Delta H$ : ${fmt(bar.loss)} m` : ''}`} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <HydraulicProfileChart
                  title="Profil axial Bernoulli — Ligne piézométrique (LP) & Ligne de charge totale (LCT)"
                  points={
                    computeHydraulicProfileSeries({
                      geometry: bernD2 < bernD1 ? 'venturi' : bernD2 > bernD1 ? 'sudden_expansion' : 'straight',
                      densityKgM3: fluid.density,
                      viscosityPaS: fluid.dynamicViscosity,
                      diameterM: bernD1 / 1000,
                      secondaryDiameterM: bernD2 / 1000,
                      lengthM: 12,
                      roughnessM: 0.000045,
                      flowRateM3S: bernQ / 1000,
                      pInletKpa: bernP1,
                      zInletM: 0,
                      zOutletM: bernZ2,
                      kSingular: 0,
                      gravity: settings.gravity,
                    }).points
                  }
                  useFrenchComma={settings.useFrenchComma}
                />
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

            const ventProfile = computeHydraulicProfileSeries({
              geometry: 'venturi',
              densityKgM3: fluid.density,
              viscosityPaS: fluid.dynamicViscosity,
              diameterM: ventD1 / 1000,
              secondaryDiameterM: Math.min(ventD2, ventD1 - 5) / 1000,
              lengthM: 2.5,
              roughnessM: 0.000045,
              flowRateM3S: ventQ / 1000,
              pInletKpa: 200,
              gravity: settings.gravity,
            });

            return (
              <>
                <FluidFlow3DViewer
                  geometry="venturi"
                  diameterMm={ventD1}
                  secondaryDiameterMm={Math.min(ventD2, ventD1 - 5)}
                  lengthM={2.5}
                  velocityMs={venturiComputed.v1}
                  reynolds={ventProfile.reynolds}
                  headLossM={venturiComputed.dhWater}
                  deltaPressureKpa={venturiComputed.dpKpa}
                  piezometerHeadsM={ventProfile.piezometerHeadsM}
                  piezometerLabels={ventProfile.piezometerLabels}
                  fluidColorHex={fluid.colorHex}
                  fluidOpacity={fluid.opacity}
                  isGas={fluid.category === 'gaz'}
                  useFrenchComma={settings.useFrenchComma}
                />

                <HydraulicProfileChart
                  title="Profil de dépression axiale — Tube de Venturi (LP & LCT)"
                  points={ventProfile.points}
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
          <div className="space-y-2.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Banc de commande des paramètres
            </h2>

            {/* Targeted Observation Scenarios */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Scénarios d’observation rapide
              </div>
              <div className="flex flex-wrap gap-1.5">
                {scenarioOptions.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => applyScenario(sc.id)}
                    className="press min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#0066CC] text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    <MathText text={sc.label} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="lab-fluid" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Fluide d’essai
              </label>
              <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFluidMode('preset')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    fluidMode === 'preset' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Catalogue
                </button>
                <button
                  type="button"
                  onClick={() => setFluidMode('temp')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    fluidMode === 'temp' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <MathText text={"$f(T)$"} />
                </button>
                <button
                  type="button"
                  onClick={() => setFluidMode('custom')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    fluidMode === 'custom' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Personnalisé
                </button>
              </div>
            </div>

            {fluidMode === 'preset' && (
              <select
                id="lab-fluid"
                value={fluidId}
                onChange={(e) => setFluidId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {FLUID_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (ρ={f.density} kg/m³)
                  </option>
                ))}
              </select>
            )}

            {fluidMode === 'temp' && (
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

            {fluidMode === 'custom' && (
              <div className="p-3 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20 space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      Nom / État fluide
                    </label>
                    <input
                      type="text"
                      value={customFluid.name}
                      onChange={(e) => setCustomFluid((c) => ({ ...c, name: e.target.value }))}
                      className="w-full min-h-[36px] px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      Phase &amp; Teinte 3D
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={customFluid.category}
                        onChange={(e) =>
                          setCustomFluid((c) => ({
                            ...c,
                            category: e.target.value as 'liquide' | 'gaz',
                            opacity: e.target.value === 'gaz' ? 0.52 : 0.78,
                          }))
                        }
                        className="flex-1 min-h-[36px] px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="liquide">Liquide</option>
                        <option value="gaz">Gaz</option>
                      </select>
                      <input
                        type="color"
                        aria-label="Couleur du fluide 3D"
                        value={customFluid.colorHex}
                        onChange={(e) => setCustomFluid((c) => ({ ...c, colorHex: e.target.value }))}
                        className="w-9 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      <MathText text={"Masse volumique $\\rho$"} />
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="any"
                        value={
                          customDensityUnit === 'g/cm3'
                            ? Number((customFluid.densityKgM3 / 1000).toFixed(4))
                            : Number(customFluid.densityKgM3.toFixed(2))
                        }
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          const rhoSi = customDensityUnit === 'g/cm3' ? raw * 1000 : raw;
                          const coupled = coupleViscosityAndDensity({
                            driver: 'mu',
                            densityKgM3: rhoSi,
                            dynamicViscosityPaS: customFluid.dynamicViscosityPaS,
                            kinematicViscosityM2S: customFluid.kinematicViscosityM2S,
                          });
                          setCustomFluid((c) => ({
                            ...c,
                            densityKgM3: rhoSi,
                            kinematicViscosityM2S: coupled.valid ? coupled.kinematicViscosityM2S : c.kinematicViscosityM2S,
                          }));
                        }}
                        className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <select
                        value={customDensityUnit}
                        onChange={(e) => setCustomDensityUnit(e.target.value as 'kg/m3' | 'g/cm3')}
                        className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      >
                        <option value="kg/m3">kg/m³</option>
                        <option value="g/cm3">g/cm³</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      <MathText text={"Température $T$ / Pression $P$"} />
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="1"
                        title="Température (°C)"
                        value={customFluid.temperatureC}
                        onChange={(e) =>
                          setCustomFluid((c) => ({ ...c, temperatureC: Number(e.target.value) || 0 }))
                        }
                        className="w-1/2 min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="number"
                        step="1"
                        title="Pression d'entrée P (kPa)"
                        value={customFluid.pressureKpa}
                        onChange={(e) =>
                          setCustomFluid((c) => ({ ...c, pressureKpa: Math.max(1, Number(e.target.value) || 101.3) }))
                        }
                        className="w-1/2 min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      <MathText text={"Viscosité dynamique $\\mu$"} />
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="any"
                        value={
                          customViscUnit === 'mPa.s'
                            ? Number((customFluid.dynamicViscosityPaS * 1000).toFixed(4))
                            : Number(customFluid.dynamicViscosityPaS.toPrecision(4))
                        }
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          const muSi = customViscUnit === 'mPa.s' ? raw / 1000 : raw;
                          const coupled = coupleViscosityAndDensity({
                            driver: 'mu',
                            densityKgM3: customFluid.densityKgM3,
                            dynamicViscosityPaS: muSi,
                            kinematicViscosityM2S: customFluid.kinematicViscosityM2S,
                          });
                          setCustomFluid((c) => ({
                            ...c,
                            dynamicViscosityPaS: muSi,
                            kinematicViscosityM2S: coupled.valid ? coupled.kinematicViscosityM2S : c.kinematicViscosityM2S,
                          }));
                        }}
                        className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <select
                        value={customViscUnit}
                        onChange={(e) => setCustomViscUnit(e.target.value as 'mPa.s' | 'Pa.s')}
                        className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      >
                        <option value="mPa.s">mPa·s</option>
                        <option value="Pa.s">Pa·s</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                      <MathText text={"Viscosité cinématique $\\nu$"} />
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="any"
                        value={
                          customNuUnit === 'mm2/s'
                            ? Number((customFluid.kinematicViscosityM2S * 1e6).toFixed(4))
                            : Number(customFluid.kinematicViscosityM2S.toPrecision(4))
                        }
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          const nuSi = customNuUnit === 'mm2/s' ? raw * 1e-6 : raw;
                          const coupled = coupleViscosityAndDensity({
                            driver: 'nu',
                            densityKgM3: customFluid.densityKgM3,
                            dynamicViscosityPaS: customFluid.dynamicViscosityPaS,
                            kinematicViscosityM2S: nuSi,
                          });
                          setCustomFluid((c) => ({
                            ...c,
                            kinematicViscosityM2S: nuSi,
                            dynamicViscosityPaS: coupled.valid ? coupled.dynamicViscosityPaS : c.dynamicViscosityPaS,
                          }));
                        }}
                        className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <select
                        value={customNuUnit}
                        onChange={(e) => setCustomNuUnit(e.target.value as 'mm2/s' | 'm2/s')}
                        className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      >
                        <option value="mm2/s">mm²/s</option>
                        <option value="m2/s">m²/s</option>
                      </select>
                    </div>
                  </div>
                </div>

                {(fluidValidation.errors.length > 0 || fluidValidation.warnings.length > 0) && (
                  <div className="space-y-1 text-[11px]">
                    {fluidValidation.errors.map((err) => (
                      <div key={err} className="text-rose-600 dark:text-rose-400 font-medium">{err}</div>
                    ))}
                    {fluidValidation.warnings.map((w) => (
                      <div key={w} className="text-amber-600 dark:text-amber-400">{w}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {activeExperiment === 'pipe_flow' && (
            <div className="space-y-4">
              <SliderControl label={"Diamètre intérieur $D$"} value={pipeD} unit="mm" min={15} max={300} step={5} onChange={setPipeD} fmt={fmt} />
              {(flowGeometry === 'venturi' || flowGeometry === 'sudden_expansion') && (
                <SliderControl
                  label={flowGeometry === 'venturi' ? "Diamètre col $D_2$" : "Diamètre élargi $D_2$"}
                  value={pipeSecondaryD}
                  unit="mm"
                  min={flowGeometry === 'venturi' ? 10 : Math.round(pipeD * 1.2)}
                  max={flowGeometry === 'venturi' ? Math.max(15, pipeD - 5) : Math.round(pipeD * 2.2)}
                  step={5}
                  onChange={setPipeSecondaryD}
                  fmt={fmt}
                />
              )}
              <SliderControl label={"Débit volumique $Q$"} value={pipeQ} unit="L/s" min={0.25} max={60} step={0.25} onChange={setPipeQ} fmt={fmt} />
              <SliderControl label={"Longueur de conduite $L$"} value={pipeL} unit="m" min={5} max={200} step={5} onChange={setPipeL} fmt={fmt} />
              <SliderControl label={"Pression amont $p_1$"} value={pipePInKpa} unit="kPa" min={50} max={600} step={10} onChange={setPipePInKpa} fmt={fmt} />
              <SliderControl label={"Pertes singulières $\\sum K$"} value={kSing} unit="-" min={0} max={15} step={0.5} onChange={setKSing} fmt={fmt} />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="lab-roughness" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    <MathText text={"Matériau / Rugosité $\\varepsilon$"} />
                  </label>
                  <div className="flex gap-1 p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setRoughnessMode('preset')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        roughnessMode === 'preset' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Matériau
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoughnessMode('custom')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        roughnessMode === 'custom' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Personnalisé
                    </button>
                  </div>
                </div>
                {roughnessMode === 'preset' ? (
                  <select
                    id="lab-roughness"
                    value={roughnessId}
                    onChange={(e) => setRoughnessId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {ROUGHNESS_PRESETS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.material} ({r.roughnessMeters * 1000} mm)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      id="lab-roughness"
                      type="number"
                      min="0"
                      step="0.005"
                      value={customRoughnessMm}
                      onChange={(e) => setCustomRoughnessMm(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">mm</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeExperiment === 'bernoulli' && (
            <div className="space-y-4">
              <SliderControl label={"Diamètre amont $D_1$"} value={bernD1} unit="mm" min={40} max={250} step={5} onChange={setBernD1} fmt={fmt} />
              <SliderControl label={"Diamètre aval $D_2$"} value={bernD2} unit="mm" min={25} max={250} step={5} onChange={setBernD2} fmt={fmt} />
              <SliderControl label={"Débit volumique $Q$"} value={bernQ} unit="L/s" min={1} max={50} step={0.5} onChange={setBernQ} fmt={fmt} />
              <SliderControl label={"Pression amont $p_1$"} value={bernP1} unit="kPa" min={50} max={500} step={5} onChange={setBernP1} fmt={fmt} />
              <SliderControl label={"Dénivelé $z_2 - z_1$"} value={bernZ2} unit="m" min={-5} max={8} step={0.25} onChange={setBernZ2} fmt={fmt} />
              <SliderControl label={"Pertes de charge $\\Delta H$"} value={bernLoss} unit="m" min={0} max={5} step={0.1} onChange={setBernLoss} fmt={fmt} />
            </div>
          )}

          {activeExperiment === 'venturi' && (
            <div className="space-y-4">
              <SliderControl label={"Diamètre amont $D_1$"} value={ventD1} unit="mm" min={50} max={250} step={5} onChange={setVentD1} fmt={fmt} />
              <SliderControl label={"Diamètre au col $D_2$"} value={ventD2} unit="mm" min={20} max={Math.max(25, ventD1 - 10)} step={5} onChange={setVentD2} fmt={fmt} />
              <SliderControl label={"Débit imposé $Q$"} value={ventQ} unit="L/s" min={2} max={20} step={0.5} onChange={setVentQ} fmt={fmt} />
              <SliderControl label={"Coefficient de décharge $C_d$"} value={ventCd} unit="-" min={0.85} max={1.0} step={0.01} onChange={setVentCd} fmt={fmt} />
            </div>
          )}

          {activeExperiment === 'hydrostatics' && (
            <div className="space-y-4">
              <SliderControl label={"Profondeur $h$"} value={hydroH} unit="m" min={0} max={20} step={0.2} onChange={setHydroH} fmt={fmt} />
              <SliderControl label={"Pression en surface $p_0$"} value={hydroP0} unit="kPa" min={50} max={300} step={1} onChange={setHydroP0} fmt={fmt} />
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Grandeurs calculées en temps réel
            </div>
            {activeExperiment === 'pipe_flow' && pipeResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label={"Perte $\\Delta H$"} value={`${fmt(pipeResult.data.primaryResult.value)} m`} />
                <ReadoutCell label={"Chute $\\Delta p$"} value={`${fmt(pipeResult.data.secondaryResults[3]?.value ?? 0)} kPa`} />
                <ReadoutCell label={"Reynolds $Re$"} value={fmt(pipeResult.data.secondaryResults[4]?.value ?? 0, 0)} />
                <ReadoutCell label={"Facteur $f$"} value={fmt(pipeResult.data.secondaryResults[0]?.value ?? 0, 4)} />
              </div>
            )}
            {activeExperiment === 'bernoulli' && bernResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label={"Pression $p_2$"} value={`${fmt(bernResult.data.primaryResult.value)} kPa`} />
                <ReadoutCell label={"Vitesse $v_1$"} value={`${fmt(bernResult.data.secondaryResults[0]?.value ?? 0)} m/s`} />
                <ReadoutCell label={"Vitesse $v_2$"} value={`${fmt(bernResult.data.secondaryResults[1]?.value ?? 0)} m/s`} />
                <ReadoutCell label={"Charge $H_2$"} value={`${fmt(bernResult.data.secondaryResults[3]?.value ?? 0)} m`} />
              </div>
            )}
            {activeExperiment === 'venturi' && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label={"Dépression $\\Delta p$"} value={`${fmt(venturiComputed.dpKpa)} kPa`} />
                <ReadoutCell label={"Colonne $\\Delta h$"} value={`${fmt(venturiComputed.dhWater)} m`} />
                <ReadoutCell label={"Vitesse col $v_2$"} value={`${fmt(venturiComputed.v2)} m/s`} />
                <ReadoutCell label={"Rapport $\\beta$"} value={fmt(venturiComputed.beta, 2)} />
              </div>
            )}
            {activeExperiment === 'hydrostatics' && hydroResult.ok && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <ReadoutCell label={"Pression absolue $p$"} value={`${fmt(hydroResult.data.primaryResult.value)} kPa`} />
                <ReadoutCell label={"Pression relative $\\Delta p$"} value={`${fmt(hydroResult.data.secondaryResults[0]?.value ?? 0)} kPa`} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Structured Experimental Help & FAQ Block */}
      <section aria-label="Aide expérimentale et questions fréquentes" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Aide expérimentale & Questions fréquentes — {activeMeta.label}
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          {faqList.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="py-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left text-sm font-medium text-slate-900 dark:text-white hover:text-[#0066CC] dark:hover:text-sky-400 py-1 cursor-pointer"
                >
                  <span><MathText text={item.q} /></span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pr-6">
                    <MathText text={item.a} />
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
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
        <span className="font-medium text-slate-700 dark:text-slate-300">
          <MathText text={label} />
        </span>
        <span className="font-mono tabular-nums font-semibold text-[#0066CC] dark:text-sky-400">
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
        className="w-full accent-[#0066CC] cursor-pointer"
      />
    </div>
  );
}

function ReadoutCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
      <div className="text-[11px] font-sans text-slate-600 dark:text-slate-300">
        <MathText text={label} />
      </div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{value}</div>
    </div>
  );
}
