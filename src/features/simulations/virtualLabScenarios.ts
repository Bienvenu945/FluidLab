import { CalculationOutput, EngineResult } from '../../physics/types';
import {
  createEmptyTpReport,
  FluidLabSettings,
  LabSnapshotRecord,
  TpReportRecord,
} from '../../services/storage/localStore';
import { LabExperimentId } from './virtualLabData';

export function getScenarioOptions(
  activeExperiment: LabExperimentId
): Array<{ id: string; label: string }> {
  if (activeExperiment === 'pipe_flow') {
    return [
      { id: 'pipe_laminar', label: 'Laminaire visqueux' },
      { id: 'pipe_transition', label: 'Transition critique' },
      { id: 'pipe_turbulent', label: 'Turbulent rugueux' },
    ];
  }
  if (activeExperiment === 'bernoulli') {
    return [
      { id: 'bern_accel', label: 'Rétrécissement rapide' },
      { id: 'bern_ideal', label: 'Fluide parfait ($\\Delta H = 0$)' },
    ];
  }
  if (activeExperiment === 'venturi') {
    return [
      { id: 'vent_high_beta', label: 'Contraction forte ($\\beta = 0{,}40$)' },
      { id: 'vent_nominal', label: 'Régime nominal ($\\beta = 0{,}60$)' },
    ];
  }
  return [
    { id: 'hydro_shallow', label: 'Bassin faible hauteur' },
    { id: 'hydro_deep', label: 'Colonne haute pression' },
  ];
}

export interface VirtualLabScenarioSetters {
  setFluidMode: (m: 'preset' | 'temp' | 'custom') => void;
  setFluidId: (id: string) => void;
  setPipeD: (v: number) => void;
  setPipeQ: (v: number) => void;
  setPipeL: (v: number) => void;
  setRoughnessId: (id: string) => void;
  setKSing: (v: number) => void;
  setBernD1: (v: number) => void;
  setBernD2: (v: number) => void;
  setBernQ: (v: number) => void;
  setBernP1: (v: number) => void;
  setBernZ2: (v: number) => void;
  setBernLoss: (v: number) => void;
  setVentD1: (v: number) => void;
  setVentD2: (v: number) => void;
  setVentQ: (v: number) => void;
  setVentCd: (v: number) => void;
  setHydroH: (v: number) => void;
  setHydroP0: (v: number) => void;
}

export function applyVirtualLabScenario(
  scenarioId: string,
  setters: VirtualLabScenarioSetters
): void {
  setters.setFluidMode('preset');
  if (scenarioId === 'pipe_laminar') {
    setters.setFluidId('glycerin_20');
    setters.setPipeD(50);
    setters.setPipeQ(2.0);
    setters.setPipeL(25);
    setters.setRoughnessId('pvc_smooth');
    setters.setKSing(0.5);
  } else if (scenarioId === 'pipe_transition') {
    setters.setFluidId('water_20');
    setters.setPipeD(100);
    setters.setPipeQ(0.25);
    setters.setPipeL(30);
    setters.setRoughnessId('pvc_smooth');
    setters.setKSing(0);
  } else if (scenarioId === 'pipe_turbulent') {
    setters.setFluidId('water_20');
    setters.setPipeD(80);
    setters.setPipeQ(22);
    setters.setPipeL(80);
    setters.setRoughnessId('cast_iron');
    setters.setKSing(4.0);
  } else if (scenarioId === 'bern_accel') {
    setters.setFluidId('water_20');
    setters.setBernD1(160);
    setters.setBernD2(55);
    setters.setBernQ(18);
    setters.setBernP1(260);
    setters.setBernZ2(0);
    setters.setBernLoss(0.2);
  } else if (scenarioId === 'bern_ideal') {
    setters.setFluidId('water_20');
    setters.setBernD1(120);
    setters.setBernD2(80);
    setters.setBernQ(12);
    setters.setBernP1(200);
    setters.setBernZ2(2.5);
    setters.setBernLoss(0);
  } else if (scenarioId === 'vent_high_beta') {
    setters.setFluidId('water_20');
    setters.setVentD1(120);
    setters.setVentD2(48);
    setters.setVentQ(14);
    setters.setVentCd(0.985);
  } else if (scenarioId === 'vent_nominal') {
    setters.setFluidId('water_20');
    setters.setVentD1(100);
    setters.setVentD2(60);
    setters.setVentQ(8.0);
    setters.setVentCd(0.98);
  } else if (scenarioId === 'hydro_shallow') {
    setters.setFluidId('water_20');
    setters.setHydroH(3.0);
    setters.setHydroP0(101.3);
  } else if (scenarioId === 'hydro_deep') {
    setters.setFluidId('seawater_20');
    setters.setHydroH(16.0);
    setters.setHydroP0(150);
  }
}

export function buildVirtualLabSnapshot(params: {
  activeExperiment: LabExperimentId;
  fluidName: string;
  fmt: (v: number, d?: number) => string;
  pipeD: number;
  pipeQ: number;
  pipeL: number;
  pipeResult: EngineResult<CalculationOutput>;
  bernD1: number;
  bernD2: number;
  bernP1: number;
  bernZ2: number;
  bernResult: EngineResult<CalculationOutput>;
  ventD1: number;
  ventD2: number;
  ventQ: number;
  ventDpKpa: number;
  hydroH: number;
  hydroP0: number;
  hydroResult: EngineResult<CalculationOutput>;
}): LabSnapshotRecord | null {
  const id = `lab_${Date.now()}`;
  const timestamp = new Date().toISOString();
  const { activeExperiment, fluidName, fmt } = params;

  if (activeExperiment === 'pipe_flow' && params.pipeResult.ok) {
    const re =
      params.pipeResult.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
    return {
      id,
      experimentId: 'pipe_flow',
      experimentTitle: 'Écoulement en conduite',
      summary: `${fluidName} | D=${params.pipeD} mm | Q=${params.pipeQ} L/s | Re=${fmt(re, 0)} | ΔH=${fmt(params.pipeResult.data.primaryResult.value)} m`,
      parameters: {
        fluid: fluidName,
        D_mm: params.pipeD,
        Q_Ls: params.pipeQ,
        L_m: params.pipeL,
        Re: Math.round(re),
      },
      timestamp,
    };
  }

  if (activeExperiment === 'bernoulli' && params.bernResult.ok) {
    return {
      id,
      experimentId: 'bernoulli',
      experimentTitle: 'Théorème de Bernoulli',
      summary: `${fluidName} | D₁=${params.bernD1}→D₂=${params.bernD2} mm | Δz=${params.bernZ2} m | p₂=${fmt(params.bernResult.data.primaryResult.value)} kPa`,
      parameters: {
        fluid: fluidName,
        D1_mm: params.bernD1,
        D2_mm: params.bernD2,
        p1_kPa: params.bernP1,
        p2_kPa: Number(params.bernResult.data.primaryResult.value.toFixed(2)),
      },
      timestamp,
    };
  }

  if (activeExperiment === 'venturi') {
    return {
      id,
      experimentId: 'venturi',
      experimentTitle: 'Tube de Venturi',
      summary: `${fluidName} | D₁=${params.ventD1} mm | D₂=${params.ventD2} mm | Q=${params.ventQ} L/s | Δp=${fmt(params.ventDpKpa)} kPa`,
      parameters: {
        fluid: fluidName,
        D1_mm: params.ventD1,
        D2_mm: params.ventD2,
        Q_Ls: params.ventQ,
        dp_kPa: Number(params.ventDpKpa.toFixed(2)),
      },
      timestamp,
    };
  }

  if (activeExperiment === 'hydrostatics' && params.hydroResult.ok) {
    return {
      id,
      experimentId: 'hydrostatics',
      experimentTitle: 'Hydrostatique',
      summary: `${fluidName} | h=${params.hydroH} m | p₀=${params.hydroP0} kPa | p=${fmt(params.hydroResult.data.primaryResult.value)} kPa`,
      parameters: {
        fluid: fluidName,
        h_m: params.hydroH,
        p0_kPa: params.hydroP0,
        p_kPa: Number(params.hydroResult.data.primaryResult.value.toFixed(2)),
      },
      timestamp,
    };
  }

  return null;
}

export function buildVirtualLabTpReport(params: {
  activeExperiment: LabExperimentId;
  settings: FluidLabSettings;
  fluidName: string;
  fluidDensity: number;
  fluidDynamicViscosity: number;
  hydroP0: number;
  ventD1: number;
  ventD2: number;
  ventCd: number;
  pipeD: number;
  pipeL: number;
  activeRoughnessMm: number;
}): TpReportRecord {
  const base = createEmptyTpReport(params.settings);
  if (params.activeExperiment === 'hydrostatics') {
    return {
      ...base,
      title: `TP — Hydrostatique (${params.fluidName})`,
      experimentType: 'hydrostatics',
      fluidName: params.fluidName,
      objective: `Vérifier expérimentalement la loi p(h) = p₀ + ρgh dans ${params.fluidName}.`,
      parameterUnit: 'm',
      measuredLabel: 'Pression totale p',
      measuredUnit: 'kPa',
      fixedParams: {
        ...base.fixedParams,
        density: params.fluidDensity,
        p0Kpa: params.hydroP0,
      },
    };
  }
  if (params.activeExperiment === 'venturi') {
    return {
      ...base,
      title: `TP — Étalonnage du tube de Venturi (${params.fluidName})`,
      experimentType: 'venturi',
      fluidName: params.fluidName,
      objective: `Relier la dépression Δp au débit volumique Q pour D₁=${params.ventD1} mm et D₂=${params.ventD2} mm.`,
      parameterUnit: 'kPa',
      measuredLabel: 'Débit mesuré Q',
      measuredUnit: 'L/s',
      fixedParams: {
        ...base.fixedParams,
        density: params.fluidDensity,
        diameterMm: params.ventD1,
        d2Mm: params.ventD2,
        cd: params.ventCd,
      },
    };
  }
  return {
    ...base,
    title: `TP — Pertes de charge en conduite (${params.fluidName})`,
    experimentType: 'pipe_flow',
    fluidName: params.fluidName,
    fixedParams: {
      ...base.fixedParams,
      density: params.fluidDensity,
      viscosity: params.fluidDynamicViscosity,
      diameterMm: params.pipeD,
      lengthM: params.pipeL,
      roughnessMm: params.activeRoughnessMm,
    },
  };
}
