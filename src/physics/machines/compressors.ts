export type CompressorType = 'piston' | 'screw' | 'centrifugal';

export type GasPresetId = 'air' | 'n2' | 'co2' | 'ch4' | 'he' | 'custom';

export interface GasSpec {
  id: GasPresetId;
  labelFr: string;
  formula: string;
  molarMassKgMol: number; // kg/mol
  gamma: number; // cp / cv
}

export const UNIVERSAL_GAS_CONSTANT_J_MOL_K = 8.314462618;

export const GAS_PRESETS: Record<GasPresetId, GasSpec> = {
  air: {
    id: 'air',
    labelFr: 'Air sec standard',
    formula: 'Air',
    molarMassKgMol: 0.02897,
    gamma: 1.4,
  },
  n2: {
    id: 'n2',
    labelFr: 'Azote industriel (N₂)',
    formula: 'N₂',
    molarMassKgMol: 0.0280134,
    gamma: 1.4,
  },
  co2: {
    id: 'co2',
    labelFr: 'Dioxyde de carbone (CO₂)',
    formula: 'CO₂',
    molarMassKgMol: 0.04401,
    gamma: 1.289,
  },
  ch4: {
    id: 'ch4',
    labelFr: 'Méthane / Gaz naturel (CH₄)',
    formula: 'CH₄',
    molarMassKgMol: 0.016043,
    gamma: 1.304,
  },
  he: {
    id: 'he',
    labelFr: 'Hélium (He)',
    formula: 'He',
    molarMassKgMol: 0.0040026,
    gamma: 1.667,
  },
  custom: {
    id: 'custom',
    labelFr: 'Gaz personnalisé (saisie libre)',
    formula: 'Gaz',
    molarMassKgMol: 0.02897,
    gamma: 1.4,
  },
};

export interface GasThermoConstants {
  gas: GasSpec;
  rSpecificJKgK: number;
  cpJKgK: number;
  cvJKgK: number;
  gamma: number;
  rho1KgM3: number;
}

export interface CommonCompressorInputs {
  gasId: GasPresetId;
  customGasLabel?: string;
  customMolarMassKgMol?: number; // kg/mol
  customGamma?: number; // cp / cv
  p1Bar: number; // absolute suction pressure (bar)
  p2Bar: number; // absolute discharge pressure (bar)
  t1Celsius: number; // suction temperature (°C)
  polytropicExponentN: number; // n >= 1.0
  stagesCount: 1 | 2 | 3; // N_stages with intercooling back to T1
  intercoolerEffectiveness: number; // 0..1 (1 = perfect cooling back to T1)
  mechanicalEfficiencyPercent: number; // eta_m (%)
}

export interface PistonCompressorSpec extends CommonCompressorInputs {
  boreMm: number; // cylinder bore D
  strokeMm: number; // stroke L_c
  cylindersCount: number; // z
  clearanceRatio: number; // epsilon_0 = V0 / V_cyl (e.g. 0.05)
  speedRpm: number; // N (tr/min)
  ringLeakFault: boolean; // fuite des segments
  valveLeakFault: boolean; // clapet défaillant
}

export interface ScrewCompressorSpec extends CommonCompressorInputs {
  displacementLPerRev: number; // geometric swept volume per male rotor rev (L/tr)
  speedRpm: number; // male rotor speed N (tr/min)
  builtInVolumeRatioVi: number; // geometric Vi (1.8 .. 5.0)
  slideValveLoadPercent: number; // 30 .. 100 %
  rotorClearanceFault: boolean; // jeu rotors / fuite interne accrue
}

export interface CentrifugalCompressorSpec extends CommonCompressorInputs {
  impellerDiameterMm: number; // D2 (mm)
  nominalSpeedRpm: number; // N_nom
  speedRpm: number; // active N
  nominalCorrectedFlowM3h: number; // Q_corr_nom
  actualInletFlowM3h: number; // operating Q1
  igvAngleDeg: number; // inlet guide vanes angle (-15 .. +50 deg)
  nominalStageRatio: number; // single-stage pressure ratio at BEP & N_nom
  surgeDemoForce: boolean; // force entrée en pompage pédagogique
}

export type PistonCyclePhaseId = 'expansion' | 'suction' | 'compression' | 'discharge';

export interface PistonCyclePoint {
  thetaRad: number;
  thetaDeg: number;
  volumeM3: number;
  volumeNorm: number; // V / V_max in [eps/(1+eps), 1]
  pressureBar: number;
  tempK: number;
  tempCelsius: number;
  entropyJkgK: number; // s - s1 relative to inlet (p1, T1)
  phaseId: PistonCyclePhaseId;
  phaseLabelFr: string;
  suctionValveOpen: number; // 0..1
  dischargeValveOpen: number; // 0..1
}

export interface ThermodynamicDiagramState {
  pvCurve: Array<{
    vNorm: number;
    vCm3: number;
    pBar: number;
    thetaDeg: number;
    phaseLabelFr: string;
  }>;
  pvIsentropicRef: Array<{
    vNorm: number;
    vCm3: number;
    pBar: number;
  }>;
  tsIsentropic: Array<{ sJkgK: number; tempK: number; label: string }>;
  tsReal: Array<{ sJkgK: number; tempK: number; label: string }>;
}

export interface CentrifugalMapPoint {
  flowM3h: number;
  ratio: number;
  efficiencyPct: number;
}

export interface CentrifugalMapData {
  activeCurve: CentrifugalMapPoint[];
  nominalCurve: CentrifugalMapPoint[];
  surgeLine: Array<{ flowM3h: number; ratio: number }>;
  chokeLine: Array<{ flowM3h: number; ratio: number }>;
  surgeFlowM3h: number;
  chokeFlowM3h: number;
  operatingFlowM3h: number;
  operatingRatio: number;
  regimeStatus: 'normal' | 'surge' | 'choke';
}

export interface CompressorEnergyBalance {
  isentropicPowerKw: number; // ideal reversible multi-stage isentropic power
  singleStageIsentropicPowerKw: number; // 1-stage baseline to show intercooling gain
  gasIndicatedPowerKw: number; // actual thermodynamic power delivered to gas
  enthalpyRiseKw: number; // mdot * cp * (T_out_final - T1)
  heatRejectedKw: number; // cylinder wall heat + intercooler rejection
  mechanicalLossesKw: number; // bearing / seal / friction losses
  shaftPowerKw: number; // total shaft power = enthalpyRise + heatRejected + mechLosses
  energyBalanceResidualKw: number; // |shaft - (enthalpyRise + heatRejected + mechLosses)|
}

export interface CompressorMetrics {
  type: CompressorType;
  labelFr: string;
  gas: GasThermoConstants;
  pressureRatioTotal: number;
  pressureRatioPerStage: number;
  p1Bar: number;
  p2Bar: number;
  t1K: number;
  t2IsentropicStageK: number;
  t2ActualStageK: number;
  t2SingleStageIsentropicK: number;
  specificWorkIsentropicJKg: number; // sum across stages
  specificWorkSingleStageIsentropicJKg: number;
  specificWorkPolytropicJKg: number; // sum across stages
  specificWorkActualGasJKg: number; // actual work per kg absorbed by gas
  intercoolingSavingPercent: number;
  volumetricEfficiencyPct: number;
  isentropicEfficiencyPct: number;
  polytropicEfficiencyPct: number;
  suctionFlowM3h: number; // real inlet volumetric flow rate
  sweptFlowM3h: number; // theoretical geometric swept rate (or nominal corrected for centrifugal)
  massFlowKgS: number;
  shaftTorqueNm: number;
  speedRpm: number;
  machTip: number;
  energyBalance: CompressorEnergyBalance;
  diagrams: ThermodynamicDiagramState;
  pistonCycleDetails?: {
    vCylCm3: number;
    vDeadCm3: number;
    etaVolTheoreticalPct: number;
    indicatedWorkPerCycleJ: number;
    specSnapshot: PistonCompressorSpec;
  };
  centrifugalMap?: CentrifugalMapData;
  warnings: string[];
}

export function computeGasConstants(
  gasId: GasPresetId,
  p1Bar: number,
  t1Celsius: number,
  customGas?: {
    label?: string;
    molarMassKgMol?: number;
    gamma?: number;
  }
): GasThermoConstants {
  const baseGas = GAS_PRESETS[gasId] ?? GAS_PRESETS.air;
  const gas: GasSpec =
    gasId === 'custom'
      ? {
          id: 'custom',
          labelFr: customGas?.label?.trim() || baseGas.labelFr,
          formula: customGas?.label?.trim() || baseGas.formula,
          molarMassKgMol: Math.max(0.002, Math.min(0.25, customGas?.molarMassKgMol ?? baseGas.molarMassKgMol)),
          gamma: Math.max(1.05, Math.min(1.75, customGas?.gamma ?? baseGas.gamma)),
        }
      : baseGas;
  const rSpecificJKgK = UNIVERSAL_GAS_CONSTANT_J_MOL_K / gas.molarMassKgMol;
  const gamma = gas.gamma;
  const cvJKgK = rSpecificJKgK / (gamma - 1);
  const cpJKgK = gamma * cvJKgK;
  const p1Pa = Math.max(0.1, p1Bar) * 1e5;
  const t1K = Math.max(150, t1Celsius + 273.15);
  const rho1KgM3 = p1Pa / (rSpecificJKgK * t1K);
  return {
    gas,
    rSpecificJKgK,
    cpJKgK,
    cvJKgK,
    gamma,
    rho1KgM3,
  };
}

export function computePolytropicSpecificWorkJKg(
  rSpecificJKgK: number,
  tInK: number,
  ratioStage: number,
  n: number
): number {
  const r = Math.max(1, ratioStage);
  if (r <= 1 + 1e-9) return 0;
  if (Math.abs(n - 1) < 1e-5) {
    return rSpecificJKgK * tInK * Math.log(r);
  }
  const exp = (n - 1) / n;
  return (n / (n - 1)) * rSpecificJKgK * tInK * (Math.pow(r, exp) - 1);
}

/**
 * Computes exact piston thermodynamics, crank kinematics, and 4-phase cycle state at any crank angle thetaRad in [0, 2*PI).
 */
export function evaluatePistonCyclePoint(
  spec: PistonCompressorSpec,
  thetaRadRaw: number
): PistonCyclePoint {
  const twoPi = Math.PI * 2;
  const theta = ((thetaRadRaw % twoPi) + twoPi) % twoPi;
  const gas = computeGasConstants(spec.gasId, spec.p1Bar, spec.t1Celsius, {
    label: spec.customGasLabel,
    molarMassKgMol: spec.customMolarMassKgMol,
    gamma: spec.customGamma,
  });
  const t1K = Math.max(150, spec.t1Celsius + 273.15);
  const p1Bar = Math.max(0.1, spec.p1Bar);
  const p2Bar = Math.max(p1Bar * 1.01, spec.p2Bar);
  const ratioTotal = p2Bar / p1Bar;
  const stages = Math.max(1, Math.min(3, spec.stagesCount));
  const ratioStage = Math.pow(ratioTotal, 1 / stages);
  const n = Math.max(1.01, Math.min(1.8, spec.polytropicExponentN));
  const eps0 = Math.max(0.01, Math.min(0.22, spec.clearanceRatio));

  const boreM = Math.max(0.02, spec.boreMm / 1000);
  const strokeM = Math.max(0.02, spec.strokeMm / 1000);
  const vCyl = ((Math.PI * boreM * boreM) / 4) * strokeM;
  const vDead = eps0 * vCyl;
  const vMax = vDead + vCyl;

  // Slider-crank volume V(theta): theta = 0 is TDC (PMH), theta = PI is BDC (PMB)
  const lambda = 0.25; // crank radius / rod length
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const xFrac = 0.5 * (1 - cosT + (1 / lambda) * (1 - Math.sqrt(Math.max(0.01, 1 - lambda * lambda * sinT * sinT))));
  const vNow = vDead + Math.max(0, Math.min(1, xFrac)) * vCyl;
  const volumeNorm = vNow / vMax;

  // Valve drop + fault distortion
  const sucDropFrac = spec.valveLeakFault ? 0.08 : 0.025;
  const disOverFrac = spec.valveLeakFault ? 0.1 : 0.03;
  const pSucBar = p1Bar * (1 - sucDropFrac);
  const pDisBar = p1Bar * ratioStage * (1 + disOverFrac);
  const rEff = pDisBar / pSucBar;

  // Effective polytropic exponent weakened on compression if rings or valve leak
  const nComp = spec.ringLeakFault
    ? Math.max(1.05, n - 0.14)
    : spec.valveLeakFault
      ? Math.max(1.05, n - 0.18)
      : n;
  const nExp = spec.valveLeakFault ? Math.max(1.05, n - 0.15) : n;

  const vOpenSuc = Math.min(vMax, vDead * Math.pow(rEff, 1 / nExp));
  const vOpenDis = Math.max(vDead, vMax * Math.pow(rEff, -1 / nComp));

  let pressureBar = pSucBar;
  let phaseId: PistonCyclePhaseId = 'suction';
  let phaseLabelFr = 'Admission';
  let suctionValveOpen = 0;
  let dischargeValveOpen = 0;

  if (theta <= Math.PI) {
    // Downstroke: Expansion of clearance gas -> Suction
    if (vNow < vOpenSuc) {
      pressureBar = Math.max(pSucBar, pDisBar * Math.pow(vDead / vNow, nExp));
      phaseId = 'expansion';
      phaseLabelFr = 'Détente espace mort';
      suctionValveOpen = spec.valveLeakFault ? 0.18 : 0;
      dischargeValveOpen = spec.valveLeakFault ? 0.15 : 0;
    } else {
      pressureBar = pSucBar;
      phaseId = 'suction';
      phaseLabelFr = 'Admission';
      suctionValveOpen = Math.sin(
        Math.min(1, Math.max(0, (vNow - vOpenSuc) / Math.max(1e-9, vMax - vOpenSuc))) * Math.PI
      );
      suctionValveOpen = Math.max(0.25, suctionValveOpen);
      dischargeValveOpen = spec.valveLeakFault ? 0.15 : 0;
    }
  } else {
    // Upstroke: Compression -> Discharge
    if (vNow > vOpenDis) {
      pressureBar = Math.min(pDisBar, pSucBar * Math.pow(vMax / vNow, nComp));
      phaseId = 'compression';
      phaseLabelFr = 'Compression';
      suctionValveOpen = spec.valveLeakFault ? 0.15 : 0;
    } else {
      pressureBar = pDisBar;
      phaseId = 'discharge';
      phaseLabelFr = 'Refoulement';
      dischargeValveOpen = Math.max(
        0.3,
        Math.sin(
          Math.min(1, Math.max(0, (vOpenDis - vNow) / Math.max(1e-9, vOpenDis - vDead))) * Math.PI
        )
      );
    }
  }

  const t2StageK = t1K * Math.pow(ratioStage, (n - 1) / n) + (spec.valveLeakFault ? 14 : 0);
  let tempK = t1K;
  if (phaseId === 'compression') {
    tempK = t1K * Math.pow(Math.max(1, pressureBar / pSucBar), (n - 1) / n);
  } else if (phaseId === 'discharge') {
    tempK = t2StageK;
  } else if (phaseId === 'expansion') {
    tempK = t2StageK * Math.pow(Math.max(0.1, pressureBar / pDisBar), (n - 1) / n);
  } else {
    tempK = t1K + (spec.ringLeakFault ? 6 : 0);
  }

  const entropyJkgK =
    gas.cpJKgK * Math.log(tempK / t1K) - gas.rSpecificJKgK * Math.log(pressureBar / p1Bar);

  return {
    thetaRad: theta,
    thetaDeg: (theta * 180) / Math.PI,
    volumeM3: vNow,
    volumeNorm,
    pressureBar,
    tempK,
    tempCelsius: tempK - 273.15,
    entropyJkgK,
    phaseId,
    phaseLabelFr,
    suctionValveOpen,
    dischargeValveOpen,
  };
}
