import { PumpFaultSpec } from '../../core/models';
import { PumpAnalysisOutput } from '../calculations/pumps';

export * from '../calculations/pumps';

export interface CentrifugalFaultSummary {
  wearRingWearPercent: number;
  airIngressPercent: number;
  wearClearanceMm: number;
  volumetricEfficiencyFactor: number;
  headFaultFactor: number;
  powerFaultFactor: number;
  flowFaultFactor: number;
  hasActiveFault: boolean;
  diagnosticMessages: string[];
}

export interface CentrifugalLiveSimulation {
  baseline: PumpAnalysisOutput;
  effective: PumpAnalysisOutput;
  effectiveSpeedRpm: number;
  effectiveDiameterMm: number;
  nRatio: number;
  dRatio: number;
  faultSummary: CentrifugalFaultSummary;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function computeCentrifugalFaultFactors(
  faults?: PumpFaultSpec
): CentrifugalFaultSummary {
  const wearPct = Math.max(0, Math.min(100, faults?.wearRingWearPercent ?? 0));
  const airPct = Math.max(0, Math.min(100, faults?.airIngressPercent ?? 0));

  const uW = clamp01(wearPct / 100);
  const uA = clamp01(airPct / 100);

  // Radial wear clearance from 0.25 mm nominal up to 1.25 mm at 100% wear
  const wearClearanceMm = 0.25 * (1 + 4 * uW);

  // Volumetric recirculation across wear ring reduces net delivered flow & efficiency
  const volumetricEfficiencyFactor = 1 - 0.28 * uW;

  // Combined head derating from internal bypass + air/vapor loss of priming
  const headWearFactor = 1 - 0.12 * uW;
  const headAirFactor = uA === 0 ? 1 : Math.max(0.05, 1 - 0.85 * Math.pow(uA, 1.15));
  const headFaultFactor = headWearFactor * headAirFactor;

  // Flow collapse from wear-ring bypass and air pocket slugging
  const flowAirFactor = uA === 0 ? 1 : Math.max(0.08, 1 - 0.75 * uA);
  const flowFaultFactor = volumetricEfficiencyFactor * flowAirFactor;

  // Wear slightly adds fluid friction power, whereas air pockets unload the rotor mass density
  const powerFaultFactor = (1 + 0.05 * uW) * Math.max(0.15, 1 - 0.55 * uA);

  const diagnosticMessages: string[] = [];
  if (wearPct > 0) {
    diagnosticMessages.push(
      `Usure bagues ${wearPct.toFixed(0)} % (jeu radial ${wearClearanceMm.toFixed(2)} mm) : fuites internes réduisant le rendement volumétrique de ${((1 - volumetricEfficiencyFactor) * 100).toFixed(1)} %.`
    );
  }
  if (airPct > 0) {
    diagnosticMessages.push(
      airPct >= 65
        ? `Désamorçage critique (${airPct.toFixed(0)} % d’air à l’aspiration) : effondrement de la hauteur manométrique (−${((1 - headAirFactor) * 100).toFixed(0)} %) et blocage de l’écoulement.`
        : `Entrée d’air partielle (${airPct.toFixed(0)} %) : poches diphasiques dans l’œil de roue dégradant H et Q.`
    );
  }

  return {
    wearRingWearPercent: wearPct,
    airIngressPercent: airPct,
    wearClearanceMm,
    volumetricEfficiencyFactor,
    headFaultFactor,
    powerFaultFactor,
    flowFaultFactor,
    hasActiveFault: wearPct > 0 || airPct > 0,
    diagnosticMessages,
  };
}

// ============================================================================
// 2.2 AUTRES POMPES : ENGRENAGES, PISTON, AXIALE
// ============================================================================

export interface GearPumpSpec {
  displacementCm3PerRev: number;
  speedRpm: number;
  deltaPressureBar: number;
  fluidDensityKgM3: number;
  fluidViscosityPaS: number;
  /** Conductance géométrique de fuite interne k_jeu en 10^-13 m^3 */
  leakageGeomFactorE13: number;
  mechanicalEfficiencyPercent: number;
}

export interface GearPumpEvaluation {
  displacementM3PerRev: number;
  qTheoreticalSi: number;
  qTheoreticalM3h: number;
  qLeakageSi: number;
  qLeakageM3h: number;
  qNetSi: number;
  qNetM3h: number;
  qNetLMin: number;
  headM: number;
  volumetricEfficiencyPercent: number;
  globalEfficiencyPercent: number;
  hydraulicPowerKw: number;
  shaftPowerKw: number;
  torqueNm: number;
  omegaRadS: number;
  warnings: string[];
  pressureSweepCurve: Array<{
    deltaPBar: number;
    qNetM3h: number;
    qNetLMin: number;
    etaVolPct: number;
    pAbsKw: number;
    headM: number;
  }>;
}

export interface PistonPumpSpec {
  pistonDiameterMm: number;
  strokeMm: number;
  cylinderCount: 1 | 2 | 3;
  actingMode: 'single' | 'double';
  speedRpm: number;
  volumetricEfficiencyPercent: number;
  mechanicalEfficiencyPercent: number;
  dischargeHeadM: number;
  fluidDensityKgM3: number;
}

export interface PistonPumpEvaluation {
  sweptVolumePerRevM3: number;
  qTheoreticalSi: number;
  qMeanSi: number;
  qMeanM3h: number;
  qMeanLMin: number;
  deltaPPa: number;
  deltaPBar: number;
  globalEfficiencyPercent: number;
  hydraulicPowerKw: number;
  shaftPowerKw: number;
  torqueNm: number;
  pulsationIndexPercent: number;
  kinematicWaveform: Array<{
    angleDeg: number;
    qInstantLMin: number;
    qMeanLMin: number;
  }>;
  warnings: string[];
}

export interface AxialPumpSpec {
  tipDiameterMm: number;
  hubRatio: number; // D_moyeu / D_ext in [0.3, 0.65]
  speedRpm: number;
  bladePitchDeg: number; // 12..34 deg
  maxEfficiencyPercent: number;
  fluidDensityKgM3: number;
  networkStaticHeadM: number;
  networkQuadCoeffMPerM3h2: number;
}

export interface AxialPumpEvaluation {
  annularAreaM2: number;
  meanTipSpeedMs: number;
  bepQSi: number;
  bepQM3h: number;
  bepHeadM: number;
  bepShaftPowerKw: number;
  shutoffHeadM: number;
  shutoffPowerKw: number;
  operatingPoint: {
    found: boolean;
    qM3h: number;
    qSi: number;
    headM: number;
    etaPercent: number;
    hydraulicPowerKw: number;
    shaftPowerKw: number;
    torqueNm: number;
  };
  curvePoints: Array<{
    qM3h: number;
    headM: number;
    netHeadM: number;
    etaPercent: number;
    shaftPowerKw: number;
  }>;
  warnings: string[];
}
