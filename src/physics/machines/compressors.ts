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
 * Evaluates a multi-stage compression train with stage ratio r^(1/N) and intercooler effectiveness.
 */
function evaluateMultiStageTrain(
  gas: GasThermoConstants,
  p1Bar: number,
  p2Bar: number,
  t1K: number,
  nPolytropic: number,
  stagesCount: 1 | 2 | 3,
  intercoolerEffectiveness: number,
  valveAndIrrPenaltyMultiplier: number
) {
  const ratioTotal = Math.max(1.01, p2Bar / Math.max(0.1, p1Bar));
  const stages = Math.max(1, Math.min(3, stagesCount)) as 1 | 2 | 3;
  const ratioStage = Math.pow(ratioTotal, 1 / stages);
  const gamma = gas.gamma;
  const expIsen = (gamma - 1) / gamma;
  const expPoly = Math.abs(nPolytropic - 1) < 1e-5 ? 0 : (nPolytropic - 1) / nPolytropic;

  // Single-stage isentropic reference (benchmark for intercooling savings)
  const t2SingleStageIsenK = t1K * Math.pow(ratioTotal, expIsen);
  const wSingleStageIsenJKg = gas.cpJKgK * (t2SingleStageIsenK - t1K);

  let wIsenTotalJKg = 0;
  let wPolyTotalJKg = 0;
  let tStageInK = t1K;
  let t2IsenFirstStageK = t1K * Math.pow(ratioStage, expIsen);
  let t2ActualLastStageK = t1K;

  const tsIsentropic: Array<{ sJkgK: number; tempK: number; label: string }> = [
    { sJkgK: 0, tempK: t1K, label: '1 (Aspiration)' },
  ];
  const tsReal: Array<{ sJkgK: number; tempK: number; label: string }> = [
    { sJkgK: 0, tempK: t1K, label: '1 (Aspiration)' },
  ];

  let pCurrentBar = p1Bar;
  const epsCool = Math.max(0, Math.min(1, intercoolerEffectiveness));

  for (let st = 1; st <= stages; st++) {
    const t2sStageK = tStageInK * Math.pow(ratioStage, expIsen);
    const wIsenStage = gas.cpJKgK * (t2sStageK - tStageInK);
    wIsenTotalJKg += wIsenStage;

    const wPolyStage = computePolytropicSpecificWorkJKg(
      gas.rSpecificJKgK,
      tStageInK,
      ratioStage,
      nPolytropic
    );
    wPolyTotalJKg += wPolyStage;

    const t2PolyK =
      Math.abs(nPolytropic - 1) < 1e-5
        ? tStageInK
        : tStageInK * Math.pow(ratioStage, expPoly);

    // Extra irreversible heating from valve throttling / fault penalty
    const extraHeatDeltaT =
      ((wPolyStage * Math.max(0, valveAndIrrPenaltyMultiplier - 1)) / gas.cpJKgK) * 0.75;
    const t2RealStageK = Math.max(t1K, t2PolyK + extraHeatDeltaT);

    if (st === 1) {
      t2IsenFirstStageK = t2sStageK;
    }
    t2ActualLastStageK = t2RealStageK;

    pCurrentBar *= ratioStage;
    const sIsenPoint =
      gas.cpJKgK * Math.log(t2sStageK / t1K) -
      gas.rSpecificJKgK * Math.log(pCurrentBar / p1Bar);
    const sRealPoint =
      gas.cpJKgK * Math.log(t2RealStageK / t1K) -
      gas.rSpecificJKgK * Math.log(pCurrentBar / p1Bar);

    tsIsentropic.push({
      sJkgK: Number(sIsenPoint.toFixed(2)),
      tempK: Number(t2sStageK.toFixed(2)),
      label: stages > 1 ? `2s.${st}` : '2s (Isentropique)',
    });
    tsReal.push({
      sJkgK: Number(sRealPoint.toFixed(2)),
      tempK: Number(t2RealStageK.toFixed(2)),
      label: stages > 1 ? `2.${st}` : '2 (Réel)',
    });

    if (st < stages) {
      const tNextInK = t2RealStageK - epsCool * (t2RealStageK - t1K);
      const tNextIsenInK = t2sStageK - epsCool * (t2sStageK - t1K);
      const sNextIsen =
        gas.cpJKgK * Math.log(tNextIsenInK / t1K) -
        gas.rSpecificJKgK * Math.log(pCurrentBar / p1Bar);
      const sNextReal =
        gas.cpJKgK * Math.log(tNextInK / t1K) -
        gas.rSpecificJKgK * Math.log(pCurrentBar / p1Bar);

      tsIsentropic.push({
        sJkgK: Number(sNextIsen.toFixed(2)),
        tempK: Number(tNextIsenInK.toFixed(2)),
        label: `1'.${st + 1}`,
      });
      tsReal.push({
        sJkgK: Number(sNextReal.toFixed(2)),
        tempK: Number(tNextInK.toFixed(2)),
        label: `1'.${st + 1} (Refroidi)`,
      });
      tStageInK = tNextInK;
    }
  }

  const wActualGasJKg = wPolyTotalJKg * valveAndIrrPenaltyMultiplier;
  const savingPct =
    wSingleStageIsenJKg > 1e-6
      ? Math.max(0, ((wSingleStageIsenJKg - wIsenTotalJKg) / wSingleStageIsenJKg) * 100)
      : 0;

  return {
    ratioTotal,
    ratioStage,
    t2SingleStageIsenK,
    t2IsenFirstStageK,
    t2ActualLastStageK,
    wSingleStageIsenJKg,
    wIsenTotalJKg,
    wPolyTotalJKg,
    wActualGasJKg,
    savingPct,
    tsIsentropic,
    tsReal,
  };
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

export function evaluatePistonCompressor(spec: PistonCompressorSpec): CompressorMetrics {
  const warnings: string[] = [];
  const gas = computeGasConstants(spec.gasId, spec.p1Bar, spec.t1Celsius, {
    label: spec.customGasLabel,
    molarMassKgMol: spec.customMolarMassKgMol,
    gamma: spec.customGamma,
  });
  const t1K = Math.max(150, spec.t1Celsius + 273.15);
  const p1Bar = Math.max(0.1, spec.p1Bar);
  const p2Bar = Math.max(p1Bar * 1.01, spec.p2Bar);
  const n = Math.max(1.01, Math.min(1.8, spec.polytropicExponentN));
  const eps0 = Math.max(0.01, Math.min(0.22, spec.clearanceRatio));

  const boreM = Math.max(0.02, spec.boreMm / 1000);
  const strokeM = Math.max(0.02, spec.strokeMm / 1000);
  const z = Math.max(1, Math.round(spec.cylindersCount));
  const vCyl = ((Math.PI * boreM * boreM) / 4) * strokeM;
  const vDead = eps0 * vCyl;
  const speedRpm = Math.max(100, spec.speedRpm);

  const irrMultiplier =
    1.08 + (spec.ringLeakFault ? 0.14 : 0) + (spec.valveLeakFault ? 0.19 : 0);
  const train = evaluateMultiStageTrain(
    gas,
    p1Bar,
    p2Bar,
    t1K,
    n,
    spec.stagesCount,
    spec.intercoolerEffectiveness,
    irrMultiplier
  );

  // Theoretical clearance volumetric efficiency on first stage
  const etaVolTh = Math.max(0, 1 - eps0 * (Math.pow(train.ratioStage, 1 / n) - 1));
  const valveLossFrac = 0.03;
  const ringFaultLoss = spec.ringLeakFault ? 0.22 : 0;
  const valveFaultLoss = spec.valveLeakFault ? 0.28 : 0;
  const etaVolReal = Math.max(0.02, etaVolTh * (1 - valveLossFrac - ringFaultLoss - valveFaultLoss));

  const sweptFlowM3h = vCyl * z * (speedRpm / 60) * 3600;
  const suctionFlowM3h = sweptFlowM3h * etaVolReal;
  const massFlowKgS = (suctionFlowM3h / 3600) * gas.rho1KgM3;

  const isentropicPowerKw = (massFlowKgS * train.wIsenTotalJKg) / 1000;
  const singleStageIsentropicPowerKw = (massFlowKgS * train.wSingleStageIsenJKg) / 1000;
  const gasIndicatedPowerKw = (massFlowKgS * train.wActualGasJKg) / 1000;

  const etaMech = Math.max(0.5, Math.min(0.99, spec.mechanicalEfficiencyPercent / 100));
  const shaftPowerKw = gasIndicatedPowerKw / etaMech;
  const mechanicalLossesKw = shaftPowerKw - gasIndicatedPowerKw;

  // Closed First-Law thermal split: gasIndicated = enthalpyRise + heatRejected
  const enthalpyRiseKw =
    (massFlowKgS * gas.cpJKgK * (train.t2ActualLastStageK - t1K)) / 1000;
  const heatRejectedKw = gasIndicatedPowerKw - enthalpyRiseKw;
  const residualKw = Math.abs(
    shaftPowerKw - (enthalpyRiseKw + heatRejectedKw + mechanicalLossesKw)
  );

  const etaIsentropic =
    gasIndicatedPowerKw > 1e-9 ? Math.min(0.99, isentropicPowerKw / gasIndicatedPowerKw) : 0;
  const etaPolytropic =
    train.wActualGasJKg > 1e-9 ? Math.min(0.99, train.wPolyTotalJKg / train.wActualGasJKg) : 0;

  const omega = (2 * Math.PI * speedRpm) / 60;
  const shaftTorqueNm = omega > 1e-6 ? (shaftPowerKw * 1000) / omega : 0;
  const meanPistonSpeed = 2 * strokeM * (speedRpm / 60);
  const cSound1 = Math.sqrt(gas.gamma * gas.rSpecificJKgK * t1K);
  const machTip = meanPistonSpeed / cSound1;

  // Generate 73-point P-V cycle + isentropic baseline
  const steps = 72;
  const pvCurve = Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    const pt = evaluatePistonCyclePoint(spec, theta);
    return {
      vNorm: Number(pt.volumeNorm.toFixed(4)),
      vCm3: Number((pt.volumeM3 * 1e6).toFixed(2)),
      pBar: Number(pt.pressureBar.toFixed(3)),
      thetaDeg: Number(pt.thetaDeg.toFixed(1)),
      phaseLabelFr: pt.phaseLabelFr,
    };
  });

  const pvIsentropicRef = Array.from({ length: 25 }, (_, i) => {
    const vNorm = 1 - (i / 24) * (1 - eps0 / (1 + eps0));
    const vAbs = vNorm * (vCyl + vDead);
    const pIso = Math.min(
      p1Bar * train.ratioStage * 1.15,
      p1Bar * Math.pow((vCyl + vDead) / vAbs, gas.gamma)
    );
    return {
      vNorm: Number(vNorm.toFixed(4)),
      vCm3: Number((vAbs * 1e6).toFixed(2)),
      pBar: Number(pIso.toFixed(3)),
    };
  });

  // Numerical trapezoidal integral of closed P-V loop -> indicated work per cylinder cycle (J)
  let pvIntegralBarM3 = 0;
  for (let i = 0; i < pvCurve.length - 1; i++) {
    const a = pvCurve[i];
    const b = pvCurve[i + 1];
    pvIntegralBarM3 += -0.5 * (a.pBar + b.pBar) * ((b.vCm3 - a.vCm3) * 1e-6);
  }
  const indicatedWorkPerCycleJ = Math.max(0, pvIntegralBarM3 * 1e5);

  if (etaVolTh < 0.35) {
    warnings.push(
      `Rendement volumétrique faible (${(etaVolReal * 100).toFixed(1)} %) : l’espace mort ε₀ = ${(eps0 * 100).toFixed(1)} % et r_étage = ${train.ratioStage.toFixed(2)} limitent le débit aspiré. Envisagez ${spec.stagesCount < 3 ? spec.stagesCount + 1 : 3} étages.`
    );
  }
  if (train.t2ActualLastStageK - 273.15 > 180) {
    warnings.push(
      `Température de refoulement élevée (${(train.t2ActualLastStageK - 273.15).toFixed(0)} °C) : risque de cokéfaction de l’huile ou fatigue thermique des clapets ; activez la compression étagée refroidie.`
    );
  }
  if (spec.ringLeakFault) {
    warnings.push(
      'Défaut actif — Fuite aux segments : blow-by vers le carter, chute de η_v et augmentation de la température.'
    );
  }
  if (spec.valveLeakFault) {
    warnings.push(
      'Défaut actif — Clapet défaillant : ré-aspiration au refoulement, déformation du cycle P–V et surcharge thermique.'
    );
  }

  return {
    type: 'piston',
    labelFr: 'Compresseur alternatif à piston',
    gas,
    pressureRatioTotal: train.ratioTotal,
    pressureRatioPerStage: train.ratioStage,
    p1Bar,
    p2Bar,
    t1K,
    t2IsentropicStageK: train.t2IsenFirstStageK,
    t2ActualStageK: train.t2ActualLastStageK,
    t2SingleStageIsentropicK: train.t2SingleStageIsenK,
    specificWorkIsentropicJKg: train.wIsenTotalJKg,
    specificWorkSingleStageIsentropicJKg: train.wSingleStageIsenJKg,
    specificWorkPolytropicJKg: train.wPolyTotalJKg,
    specificWorkActualGasJKg: train.wActualGasJKg,
    intercoolingSavingPercent: train.savingPct,
    volumetricEfficiencyPct: etaVolReal * 100,
    isentropicEfficiencyPct: etaIsentropic * 100,
    polytropicEfficiencyPct: etaPolytropic * 100,
    suctionFlowM3h,
    sweptFlowM3h,
    massFlowKgS,
    shaftTorqueNm,
    speedRpm,
    machTip,
    energyBalance: {
      isentropicPowerKw,
      singleStageIsentropicPowerKw,
      gasIndicatedPowerKw,
      enthalpyRiseKw,
      heatRejectedKw,
      mechanicalLossesKw,
      shaftPowerKw,
      energyBalanceResidualKw: residualKw,
    },
    diagrams: {
      pvCurve,
      pvIsentropicRef,
      tsIsentropic: train.tsIsentropic,
      tsReal: train.tsReal,
    },
    pistonCycleDetails: {
      vCylCm3: vCyl * 1e6,
      vDeadCm3: vDead * 1e6,
      etaVolTheoreticalPct: etaVolTh * 100,
      indicatedWorkPerCycleJ,
      specSnapshot: spec,
    },
    warnings,
  };
}

export function evaluateScrewCompressor(spec: ScrewCompressorSpec): CompressorMetrics {
  const warnings: string[] = [];
  const gas = computeGasConstants(spec.gasId, spec.p1Bar, spec.t1Celsius, {
    label: spec.customGasLabel,
    molarMassKgMol: spec.customMolarMassKgMol,
    gamma: spec.customGamma,
  });
  const t1K = Math.max(150, spec.t1Celsius + 273.15);
  const p1Bar = Math.max(0.1, spec.p1Bar);
  const p2Bar = Math.max(p1Bar * 1.01, spec.p2Bar);
  const n = Math.max(1.02, Math.min(1.75, spec.polytropicExponentN));
  const speedRpm = Math.max(400, spec.speedRpm);
  const vi = Math.max(1.5, Math.min(5.5, spec.builtInVolumeRatioVi));
  const slideLoad = Math.max(0.3, Math.min(1.0, spec.slideValveLoadPercent / 100));

  const stages = Math.max(1, Math.min(3, spec.stagesCount)) as 1 | 2 | 3;
  const ratioTotal = p2Bar / p1Bar;
  const ratioStage = Math.pow(ratioTotal, 1 / stages);

  // Under / over-compression work per stage compared against built-in Vi
  const rBuiltIn = Math.pow(vi, n);
  const wBuiltInFactor =
    Math.abs(n - 1) < 1e-5
      ? Math.log(vi) + ratioStage / vi - 1
      : (Math.pow(vi, n - 1) - 1) / (n - 1) + ratioStage / vi - 1;
  const wStageIdealPoly = computePolytropicSpecificWorkJKg(gas.rSpecificJKgK, t1K, ratioStage, n);
  const wStageFixedVi = Math.max(wStageIdealPoly, gas.rSpecificJKgK * t1K * wBuiltInFactor);
  const mismatchMultiplier = wStageIdealPoly > 1e-6 ? wStageFixedVi / wStageIdealPoly : 1;

  // Slide-valve part-load reduces internal leakage penalty but hurts low-load efficiency slightly
  const slidePenalty = 1 + 0.14 * Math.pow(1 - slideLoad, 1.4);
  const faultSlip = spec.rotorClearanceFault ? 0.16 : 0;
  const irrMultiplier = Math.max(1.06, mismatchMultiplier * slidePenalty * (spec.rotorClearanceFault ? 1.15 : 1.06));

  const train = evaluateMultiStageTrain(
    gas,
    p1Bar,
    p2Bar,
    t1K,
    n,
    stages,
    spec.intercoolerEffectiveness,
    irrMultiplier
  );

  // Screw volumetric efficiency: blowhole leakage scales with (ratioStage - 1) / speed
  const slipLeakage = (0.045 + faultSlip) * ((ratioStage - 1) / 3.5) * (3000 / speedRpm);
  const etaVolReal = Math.max(0.25, Math.min(0.96, 0.94 - slipLeakage));

  const dispM3PerRev = Math.max(0.0001, spec.displacementLPerRev / 1000);
  const sweptFlowM3h = dispM3PerRev * (speedRpm / 60) * 3600;
  const suctionFlowM3h = sweptFlowM3h * slideLoad * etaVolReal;
  const massFlowKgS = (suctionFlowM3h / 3600) * gas.rho1KgM3;

  const isentropicPowerKw = (massFlowKgS * train.wIsenTotalJKg) / 1000;
  const singleStageIsentropicPowerKw = (massFlowKgS * train.wSingleStageIsenJKg) / 1000;
  const gasIndicatedPowerKw = (massFlowKgS * train.wActualGasJKg) / 1000;

  const etaMech = Math.max(0.5, Math.min(0.99, spec.mechanicalEfficiencyPercent / 100));
  const shaftPowerKw = gasIndicatedPowerKw / etaMech;
  const mechanicalLossesKw = shaftPowerKw - gasIndicatedPowerKw;
  const enthalpyRiseKw =
    (massFlowKgS * gas.cpJKgK * (train.t2ActualLastStageK - t1K)) / 1000;
  const heatRejectedKw = gasIndicatedPowerKw - enthalpyRiseKw;
  const residualKw = Math.abs(
    shaftPowerKw - (enthalpyRiseKw + heatRejectedKw + mechanicalLossesKw)
  );

  const etaIsentropic =
    gasIndicatedPowerKw > 1e-9 ? Math.min(0.98, isentropicPowerKw / gasIndicatedPowerKw) : 0;
  const etaPolytropic =
    train.wActualGasJKg > 1e-9 ? Math.min(0.98, train.wPolyTotalJKg / train.wActualGasJKg) : 0;
  const omega = (2 * Math.PI * speedRpm) / 60;
  const shaftTorqueNm = omega > 1e-6 ? (shaftPowerKw * 1000) / omega : 0;

  // Indicative P-V loop for fixed-Vi screw cycle (no clearance space, fixed compression then step to p2)
  const pvIsentropicRef = Array.from({ length: 25 }, (_, i) => {
    const vNorm = 1 - (i / 24) * (1 - 1 / Math.max(1.2, vi));
    const pIso = Math.min(
      p1Bar * ratioStage * 1.25,
      p1Bar * Math.pow(1 / vNorm, gas.gamma)
    );
    return {
      vNorm: Number(vNorm.toFixed(4)),
      vCm3: Number((vNorm * spec.displacementLPerRev * 1000).toFixed(1)),
      pBar: Number(pIso.toFixed(3)),
    };
  });

  const vCloseNorm = 1 / vi;
  const pBuiltInBar = p1Bar * Math.pow(vi, n);
  const pDisBar = p1Bar * ratioStage;
  const pvCurve: ThermodynamicDiagramState['pvCurve'] = [
    { vNorm: 0.04, vCm3: 0, pBar: Number(p1Bar.toFixed(3)), thetaDeg: 0, phaseLabelFr: 'Admission' },
    {
      vNorm: 1,
      vCm3: Number((spec.displacementLPerRev * 1000).toFixed(1)),
      pBar: Number(p1Bar.toFixed(3)),
      thetaDeg: 140,
      phaseLabelFr: 'Fermeture lobes',
    },
    ...Array.from({ length: 16 }, (_, i) => {
      const u = (i + 1) / 16;
      const vn = 1 - u * (1 - vCloseNorm);
      return {
        vNorm: Number(vn.toFixed(4)),
        vCm3: Number((vn * spec.displacementLPerRev * 1000).toFixed(1)),
        pBar: Number((p1Bar * Math.pow(1 / vn, n)).toFixed(3)),
        thetaDeg: Number((140 + u * 120).toFixed(1)),
        phaseLabelFr: 'Compression interne',
      };
    }),
    {
      vNorm: Number(vCloseNorm.toFixed(4)),
      vCm3: Number((vCloseNorm * spec.displacementLPerRev * 1000).toFixed(1)),
      pBar: Number(pDisBar.toFixed(3)),
      thetaDeg: 265,
      phaseLabelFr: pBuiltInBar < pDisBar ? 'Sous-compression' : 'Sur-compression',
    },
    {
      vNorm: 0.04,
      vCm3: 0,
      pBar: Number(pDisBar.toFixed(3)),
      thetaDeg: 360,
      phaseLabelFr: 'Refoulement',
    },
  ];

  if (Math.abs(ratioStage - rBuiltIn) / rBuiltIn > 0.22) {
    warnings.push(
      `Désadaptation du rapport interne V_i = ${vi.toFixed(2)} (r_i = V_i^n = ${rBuiltIn.toFixed(2)} vs r_étage = ${ratioStage.toFixed(2)}) : pertes par ${rBuiltIn < ratioStage ? 'sous-compression' : 'sur-compression'}.`
    );
  }
  if (spec.rotorClearanceFault) {
    warnings.push(
      'Défaut actif — Jeu excessif aux rotors hélicoïdaux : fuite interne au blowhole et baisse de rendement volumétrique.'
    );
  }

  return {
    type: 'screw',
    labelFr: 'Compresseur volumétrique à vis hélicoïdale',
    gas,
    pressureRatioTotal: ratioTotal,
    pressureRatioPerStage: ratioStage,
    p1Bar,
    p2Bar,
    t1K,
    t2IsentropicStageK: train.t2IsenFirstStageK,
    t2ActualStageK: train.t2ActualLastStageK,
    t2SingleStageIsentropicK: train.t2SingleStageIsenK,
    specificWorkIsentropicJKg: train.wIsenTotalJKg,
    specificWorkSingleStageIsentropicJKg: train.wSingleStageIsenJKg,
    specificWorkPolytropicJKg: train.wPolyTotalJKg,
    specificWorkActualGasJKg: train.wActualGasJKg,
    intercoolingSavingPercent: train.savingPct,
    volumetricEfficiencyPct: etaVolReal * 100,
    isentropicEfficiencyPct: etaIsentropic * 100,
    polytropicEfficiencyPct: etaPolytropic * 100,
    suctionFlowM3h,
    sweptFlowM3h,
    massFlowKgS,
    shaftTorqueNm,
    speedRpm,
    machTip: 0.18 * (speedRpm / 3000),
    energyBalance: {
      isentropicPowerKw,
      singleStageIsentropicPowerKw,
      gasIndicatedPowerKw,
      enthalpyRiseKw,
      heatRejectedKw,
      mechanicalLossesKw,
      shaftPowerKw,
      energyBalanceResidualKw: residualKw,
    },
    diagrams: {
      pvCurve,
      pvIsentropicRef,
      tsIsentropic: train.tsIsentropic,
      tsReal: train.tsReal,
    },
    warnings,
  };
}

function evalCentrifugalStageRatioAndEta(
  gas: GasThermoConstants,
  t1K: number,
  speedRatio: number,
  qCorrM3h: number,
  qCorrNomM3h: number,
  igvAngleDeg: number,
  nominalStageRatio: number,
  impellerDiameterMm: number
) {
  const igvFactor = Math.max(0.55, 1 - 0.0065 * igvAngleDeg);
  const qRefAtSpeed = Math.max(50, qCorrNomM3h * speedRatio * igvFactor);
  const phi = qCorrM3h / qRefAtSpeed;

  const phiSurge = 0.62 * (1 - 0.002 * Math.max(0, igvAngleDeg));
  const phiChoke = 1.28;

  // Nominal stage isentropic enthalpy rise from nominalStageRatio
  const expIsen = (gas.gamma - 1) / gas.gamma;
  const dhStageNom =
    gas.cpJKgK * t1K * (Math.pow(Math.max(1.05, nominalStageRatio), expIsen) - 1);

  // Dimensionless head curve: peaks near phi=0.72 (surge onset to its left), drops steeply into choke
  let psi = 1.03 - 0.42 * Math.pow(phi - 0.72, 2);
  if (phi > 1.05) {
    psi -= 2.4 * Math.pow((phi - 1.05) / (phiChoke - 1.02), 2.1);
  }
  if (phi < phiSurge) {
    // Surge region: unstable drop
    psi -= 0.75 * Math.pow(phiSurge - phi, 1.4);
  }
  psi = Math.max(0.05, psi);

  // Pre-swirl reduces Euler work slightly when IGV > 0
  const igvHeadFactor = Math.max(0.75, 1 - 0.003 * igvAngleDeg);
  const dhStage = dhStageNom * speedRatio * speedRatio * psi * igvHeadFactor * (impellerDiameterMm / 320);

  const stageRatio = Math.pow(
    Math.max(1.01, 1 + dhStage / (gas.cpJKgK * t1K)),
    gas.gamma / (gas.gamma - 1)
  );

  // Isentropic efficiency bell curve peaking around phi = 0.98
  let etaIsen = 0.84 - 0.58 * Math.pow(phi - 0.98, 2);
  if (phi < phiSurge) etaIsen -= 0.25;
  if (phi > 1.15) etaIsen -= 0.35 * (phi - 1.15);
  etaIsen = Math.max(0.28, Math.min(0.87, etaIsen));

  return {
    phi,
    phiSurge,
    phiChoke,
    qSurgeM3h: phiSurge * qRefAtSpeed,
    qChokeM3h: phiChoke * qRefAtSpeed,
    stageRatio,
    etaIsen,
  };
}

export function evaluateCentrifugalCompressor(
  spec: CentrifugalCompressorSpec
): CompressorMetrics {
  const warnings: string[] = [];
  const gas = computeGasConstants(spec.gasId, spec.p1Bar, spec.t1Celsius, {
    label: spec.customGasLabel,
    molarMassKgMol: spec.customMolarMassKgMol,
    gamma: spec.customGamma,
  });
  const t1K = Math.max(150, spec.t1Celsius + 273.15);
  const p1Bar = Math.max(0.1, spec.p1Bar);
  const nNom = Math.max(2000, spec.nominalSpeedRpm);
  const speedRpm = Math.max(1000, spec.speedRpm);
  const speedRatio = speedRpm / nNom;
  const stages = Math.max(1, Math.min(3, spec.stagesCount)) as 1 | 2 | 3;

  // Corrected flow at standard reference (15°C, 1.01325 bar)
  const tRef = 288.15;
  const pRefBar = 1.01325;
  const qCorrNom = Math.max(100, spec.nominalCorrectedFlowM3h);

  // If surgeDemoForce is toggled, intentionally drive flow below surge threshold
  const rawQ = spec.actualInletFlowM3h;
  const preview = evalCentrifugalStageRatioAndEta(
    gas,
    t1K,
    speedRatio,
    rawQ * Math.sqrt(tRef / t1K) * (pRefBar / p1Bar),
    qCorrNom,
    spec.igvAngleDeg,
    spec.nominalStageRatio,
    spec.impellerDiameterMm
  );

  const actualInletFlowM3h = spec.surgeDemoForce
    ? Math.min(rawQ, preview.qSurgeM3h * 0.84 / (Math.sqrt(tRef / t1K) * (pRefBar / p1Bar)))
    : Math.max(30, rawQ);

  const qCorrOperating = actualInletFlowM3h * Math.sqrt(tRef / t1K) * (pRefBar / p1Bar);
  const op = evalCentrifugalStageRatioAndEta(
    gas,
    t1K,
    speedRatio,
    qCorrOperating,
    qCorrNom,
    spec.igvAngleDeg,
    spec.nominalStageRatio,
    spec.impellerDiameterMm
  );

  const regimeStatus: 'normal' | 'surge' | 'choke' =
    qCorrOperating < op.qSurgeM3h
      ? 'surge'
      : qCorrOperating > op.qChokeM3h * 0.96
        ? 'choke'
        : 'normal';

  const ratioTotal = Math.pow(op.stageRatio, stages);
  const p2Bar = p1Bar * ratioTotal;

  // Deduce effective polytropic exponent from stage isentropic efficiency
  const etaS = op.etaIsen;
  const gamma = gas.gamma;
  const nEff =
    1 /
    Math.max(
      0.15,
      1 - (gamma - 1) / (gamma * Math.max(0.35, etaS))
    );

  const train = evaluateMultiStageTrain(
    gas,
    p1Bar,
    p2Bar,
    t1K,
    nEff,
    stages,
    spec.intercoolerEffectiveness,
    Math.max(1.02, 1 / Math.max(0.4, etaS * 1.15))
  );

  const massFlowKgS = (actualInletFlowM3h / 3600) * gas.rho1KgM3;
  const isentropicPowerKw = (massFlowKgS * train.wIsenTotalJKg) / 1000;
  const singleStageIsentropicPowerKw = (massFlowKgS * train.wSingleStageIsenJKg) / 1000;
  const gasIndicatedPowerKw = isentropicPowerKw / Math.max(0.3, etaS);

  const etaMech = Math.max(0.5, Math.min(0.99, spec.mechanicalEfficiencyPercent / 100));
  const shaftPowerKw = gasIndicatedPowerKw / etaMech;
  const mechanicalLossesKw = shaftPowerKw - gasIndicatedPowerKw;
  const enthalpyRiseKw =
    (massFlowKgS * gas.cpJKgK * (train.t2ActualLastStageK - t1K)) / 1000;
  const heatRejectedKw = gasIndicatedPowerKw - enthalpyRiseKw;
  const residualKw = Math.abs(
    shaftPowerKw - (enthalpyRiseKw + heatRejectedKw + mechanicalLossesKw)
  );

  const omega = (2 * Math.PI * speedRpm) / 60;
  const shaftTorqueNm = omega > 1e-6 ? (shaftPowerKw * 1000) / omega : 0;
  const tipSpeedMs = (Math.PI * (spec.impellerDiameterMm / 1000) * speedRpm) / 60;
  const cSound1 = Math.sqrt(gas.gamma * gas.rSpecificJKgK * t1K);
  const machTip = tipSpeedMs / cSound1;

  // Build map curves across [0.42 * qCorrNom, 1.38 * qCorrNom]
  const sampleGrid = Array.from({ length: 28 }, (_, i) => qCorrNom * (0.42 + (i / 27) * 0.96));
  const activeCurve: CentrifugalMapPoint[] = sampleGrid.map((q) => {
    const pt = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      speedRatio,
      q,
      qCorrNom,
      spec.igvAngleDeg,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    return {
      flowM3h: Number(q.toFixed(0)),
      ratio: Number(Math.pow(pt.stageRatio, stages).toFixed(3)),
      efficiencyPct: Number((pt.etaIsen * 100).toFixed(1)),
    };
  });

  const nominalCurve: CentrifugalMapPoint[] = sampleGrid.map((q) => {
    const pt = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      1.0,
      q,
      qCorrNom,
      0,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    return {
      flowM3h: Number(q.toFixed(0)),
      ratio: Number(Math.pow(pt.stageRatio, stages).toFixed(3)),
      efficiencyPct: Number((pt.etaIsen * 100).toFixed(1)),
    };
  });

  const speedPoints = [0.65, 0.78, 0.9, 1.0, 1.1, 1.18];
  const surgeLine = speedPoints.map((sr) => {
    const base = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      sr,
      qCorrNom * sr,
      qCorrNom,
      spec.igvAngleDeg,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    const pt = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      sr,
      base.qSurgeM3h,
      qCorrNom,
      spec.igvAngleDeg,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    return {
      flowM3h: Number(base.qSurgeM3h.toFixed(0)),
      ratio: Number(Math.pow(pt.stageRatio, stages).toFixed(3)),
    };
  });

  const chokeLine = speedPoints.map((sr) => {
    const base = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      sr,
      qCorrNom * sr,
      qCorrNom,
      spec.igvAngleDeg,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    const pt = evalCentrifugalStageRatioAndEta(
      gas,
      t1K,
      sr,
      base.qChokeM3h * 0.95,
      qCorrNom,
      spec.igvAngleDeg,
      spec.nominalStageRatio,
      spec.impellerDiameterMm
    );
    return {
      flowM3h: Number((base.qChokeM3h * 0.95).toFixed(0)),
      ratio: Number(Math.pow(pt.stageRatio, stages).toFixed(3)),
    };
  });

  // Continuous P-V trace through centrifugal rotor + diffuser + intercooler
  const pvCurve = Array.from({ length: 24 }, (_, i) => {
    const u = i / 23;
    const pNow = p1Bar * Math.pow(op.stageRatio, u);
    const vn = Math.pow(p1Bar / pNow, 1 / nEff);
    return {
      vNorm: Number(vn.toFixed(4)),
      vCm3: Number((vn * 1000).toFixed(1)),
      pBar: Number(pNow.toFixed(3)),
      thetaDeg: Number((u * 360).toFixed(1)),
      phaseLabelFr: u < 0.65 ? 'Roue (impulse)' : 'Diffuseur & Volute',
    };
  });

  const pvIsentropicRef = Array.from({ length: 24 }, (_, i) => {
    const u = i / 23;
    const pNow = p1Bar * Math.pow(op.stageRatio, u);
    const vn = Math.pow(p1Bar / pNow, 1 / gas.gamma);
    return {
      vNorm: Number(vn.toFixed(4)),
      vCm3: Number((vn * 1000).toFixed(1)),
      pBar: Number(pNow.toFixed(3)),
    };
  });

  if (regimeStatus === 'surge') {
    warnings.push(
      `POMPAGE (SURGE) DÉTECTÉ : débit corrigé ${qCorrOperating.toFixed(0)} m³/h < limite de pompage ${op.qSurgeM3h.toFixed(0)} m³/h. Risque d’inversion de flux, pulsations violentes et échauffement — ouvrez le recyclage ou réduisez la vitesse / augmentez le pré-rotation IGV.`
    );
  } else if (regimeStatus === 'choke') {
    warnings.push(
      `BLOCAGE SONIQUE (CHOKE) : débit corrigé ${qCorrOperating.toFixed(0)} m³/h proche de la limite sonique ${op.qChokeM3h.toFixed(0)} m³/h. Chute brutale du rapport de pression et du rendement.`
    );
  }
  if (machTip > 0.95) {
    warnings.push(
      `Nombre de Mach périphérique Ma_u2 = ${machTip.toFixed(2)} élevé : effets de compressibilité transsoniques marqués en entrée de roue.`
    );
  }

  return {
    type: 'centrifugal',
    labelFr: 'Compresseur centrifuge à diffuseur',
    gas,
    pressureRatioTotal: ratioTotal,
    pressureRatioPerStage: op.stageRatio,
    p1Bar,
    p2Bar,
    t1K,
    t2IsentropicStageK: train.t2IsenFirstStageK,
    t2ActualStageK: train.t2ActualLastStageK,
    t2SingleStageIsentropicK: train.t2SingleStageIsenK,
    specificWorkIsentropicJKg: train.wIsenTotalJKg,
    specificWorkSingleStageIsentropicJKg: train.wSingleStageIsenJKg,
    specificWorkPolytropicJKg: train.wPolyTotalJKg,
    specificWorkActualGasJKg: train.wActualGasJKg,
    intercoolingSavingPercent: train.savingPct,
    volumetricEfficiencyPct: 97,
    isentropicEfficiencyPct: etaS * 100,
    polytropicEfficiencyPct: Math.min(96, (etaS + 0.04) * 100),
    suctionFlowM3h: actualInletFlowM3h,
    sweptFlowM3h: qCorrNom,
    massFlowKgS,
    shaftTorqueNm,
    speedRpm,
    machTip,
    energyBalance: {
      isentropicPowerKw,
      singleStageIsentropicPowerKw,
      gasIndicatedPowerKw,
      enthalpyRiseKw,
      heatRejectedKw,
      mechanicalLossesKw,
      shaftPowerKw,
      energyBalanceResidualKw: residualKw,
    },
    diagrams: {
      pvCurve,
      pvIsentropicRef,
      tsIsentropic: train.tsIsentropic,
      tsReal: train.tsReal,
    },
    centrifugalMap: {
      activeCurve,
      nominalCurve,
      surgeLine,
      chokeLine,
      surgeFlowM3h: op.qSurgeM3h,
      chokeFlowM3h: op.qChokeM3h,
      operatingFlowM3h: qCorrOperating,
      operatingRatio: ratioTotal,
      regimeStatus,
    },
    warnings,
  };
}
