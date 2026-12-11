import {
  DataProvenance,
  NetworkSystemSpec,
  PumpStudyRecord,
  SuctionConditionSpec,
} from '../../core/models';
import { toSI } from '../units/units';
import { DEFAULT_GRAVITY_SI, solveFrictionFactor } from './engine';

export interface PolynomialFit {
  degree: number;
  coefficients: number[]; // a0 + a1*x + a2*x^2 + ...
  r2: number;
  rmse: number;
  xMin: number;
  xMax: number;
  equationText: string;
  equationLatex: string;
}

export interface HydratedPumpPoint {
  id: string;
  qUser: number;
  qSi: number;
  hM: number;
  pHydKw: number;
  pAbsKw: number | null;
  pAbsSource: DataProvenance | 'missing';
  etaPercent: number | null;
  etaSource: DataProvenance | 'missing';
  npshrM: number | null;
  npshrSource: DataProvenance | 'missing';
  provenance: DataProvenance;
  note?: string;
}

/**
 * Hydrates derived hydraulic variables ONLY when mathematically defined from real inputs.
 * Never invents missing power, efficiency, or NPSHr curves.
 */
export function hydratePumpPoints(
  study: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI
): {
  validPoints: HydratedPumpPoint[];
  ignoredRows: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  const validPoints: HydratedPumpPoint[] = [];
  let ignoredRows = 0;

  for (const pt of study.points) {
    if (pt.q === null || pt.h === null || !Number.isFinite(pt.q) || !Number.isFinite(pt.h)) {
      ignoredRows++;
      continue;
    }
    if (pt.q < 0) {
      warnings.push(`Point ignoré : débit négatif (${pt.q} ${study.qUnit}).`);
      ignoredRows++;
      continue;
    }
    const qSi = toSI(pt.q, study.qUnit, 'flowRate');
    const hM = pt.h;
    const pHydKw = (study.fluidDensityKgM3 * gravity * qSi * hM) / 1000;

    let pAbsKw: number | null = null;
    let pAbsSource: DataProvenance | 'missing' = 'missing';
    if (pt.pAbs !== null && Number.isFinite(pt.pAbs) && pt.pAbs > 0) {
      pAbsKw = study.pUnit === 'W' ? pt.pAbs / 1000 : pt.pAbs;
      pAbsSource = pt.provenance;
    }

    let etaPercent: number | null = null;
    let etaSource: DataProvenance | 'missing' = 'missing';
    if (pt.etaPercent !== null && Number.isFinite(pt.etaPercent) && pt.etaPercent > 0) {
      etaPercent = pt.etaPercent;
      etaSource = pt.provenance;
    }

    // Cross-derive P_abs or eta strictly from P_hyd = rho*g*Q*H when one is supplied
    if (etaPercent === null && pAbsKw !== null && pAbsKw > 0 && qSi > 0 && hM >= 0) {
      const computedEta = (pHydKw / pAbsKw) * 100;
      if (computedEta > 100.5) {
        warnings.push(
          `Incohérence physique à Q=${pt.q} ${study.qUnit} : P_hyd (${pHydKw.toFixed(2)} kW) > P_abs (${pAbsKw.toFixed(2)} kW), rendement calculé > 100 %.`
        );
      }
      etaPercent = computedEta;
      etaSource = 'calculated';
    } else if (pAbsKw === null && etaPercent !== null && etaPercent > 0 && qSi > 0 && hM >= 0) {
      pAbsKw = pHydKw / (etaPercent / 100);
      pAbsSource = 'calculated';
    }

    const npshrM = pt.npshr !== null && Number.isFinite(pt.npshr) && pt.npshr >= 0 ? pt.npshr : null;
    const npshrSource: DataProvenance | 'missing' = npshrM !== null ? pt.provenance : 'missing';

    validPoints.push({
      id: pt.id,
      qUser: pt.q,
      qSi,
      hM,
      pHydKw,
      pAbsKw,
      pAbsSource,
      etaPercent,
      etaSource,
      npshrM,
      npshrSource,
      provenance: pt.provenance,
      note: pt.note,
    });
  }

  validPoints.sort((a, b) => a.qUser - b.qUser);

  if (ignoredRows > 0) {
    warnings.push(`${ignoredRows} ligne(s) incomplète(s) sans couple (Q, H) valide ont été exclues des ajustements.`);
  }

  return { validPoints, ignoredRows, warnings };
}

export interface OperatingPointResult {
  found: boolean;
  qUser: number | null;
  qSi: number | null;
  hM: number | null;
  pHydKw: number | null;
  pAbsKw: number | null;
  etaPercent: number | null;
  globalEfficiencyPercent?: number | null;
  electricalPowerKw?: number | null;
  npshrM: number | null;
  npshaM: number | null;
  cavitationMarginM: number | null;
  bepQUser: number | null;
  bepEtaPercent: number | null;
  bepRatio: number | null;
  diagnostic: string;
}

export interface PumpAnalysisOutput {
  canAnalyze: boolean;
  missingData: string[];
  warnings: string[];
  points: HydratedPumpPoint[];
  fitH: PolynomialFit | null;
  fitP: PolynomialFit | null;
  fitEta: PolynomialFit | null;
  fitNpshr: PolynomialFit | null;
  sampledPumpCurve: Array<{
    q: number;
    h: number;
    hNet: number | null;
    pAbs: number | null;
    eta: number | null;
    npshr: number | null;
    npshrWithMargin?: number | null;
    npsha?: number;
  }>;
  operatingPoint: OperatingPointResult;
  npshaAtZeroFlowM: number;
  qMaxCavitationUser?: number | null;
  qMaxCavitationStrictUser?: number | null;
}

export function calculateNpshaMeters(
  suction: SuctionConditionSpec,
  densityKgM3: number,
  gravity = DEFAULT_GRAVITY_SI
): number {
  const pAbsSuctionPa = (suction.pAtmKpa + suction.pTankRelKpa) * 1000;
  const pvPa = suction.vaporPressureKpa * 1000;
  return (pAbsSuctionPa - pvPa) / (densityKgM3 * gravity) + suction.zSuctionM - suction.hfSuctionM;
}

/**
 * Computes flow-dependent suction friction loss and NPSHa(Q) when dynamic suction pipe parameters
 * are enabled (Dr. R. Saker Ouargli, diapos 44–45 : NPSHdisp(Q) décroît avec Q).
 */
export function calculateNpshaAtFlowMeters(
  qUser: number,
  qUnit: PumpStudyRecord['qUnit'],
  suction: SuctionConditionSpec,
  densityKgM3: number,
  viscosityPaS: number,
  gravity = DEFAULT_GRAVITY_SI
): number {
  const pAbsSuctionPa = (suction.pAtmKpa + suction.pTankRelKpa) * 1000;
  const pvPa = suction.vaporPressureKpa * 1000;
  const staticTerm = (pAbsSuctionPa - pvPa) / (densityKgM3 * gravity) + suction.zSuctionM;

  if (!suction.useDynamicSuctionLoss || !suction.suctionPipeDiameterMm || suction.suctionPipeDiameterMm <= 0) {
    return staticTerm - suction.hfSuctionM;
  }

  const qSi = Math.max(0, toSI(qUser, qUnit, 'flowRate'));
  if (qSi === 0) return staticTerm;

  const D = suction.suctionPipeDiameterMm / 1000;
  const L = Math.max(0, suction.suctionPipeLengthM ?? 0);
  const eps = Math.max(0, (suction.suctionRoughnessMm ?? 0.045) / 1000);
  const kSing = Math.max(0, suction.suctionKSingular ?? 0);
  const A = (Math.PI * D * D) / 4;
  const v = qSi / A;
  const re = (densityKgM3 * v * D) / Math.max(1e-9, viscosityPaS);
  const { f } = solveFrictionFactor(re, eps / D);
  const hfDyn = (f * (L / D) + kSing) * ((v * v) / (2 * gravity));
  return staticTerm - hfDyn;
}

export interface AffinityResult {
  valid: boolean;
  warnings: string[];
  assumptions: string[];
  transformedPoints: Array<{
    q: number;
    h: number;
    pAbs: number | null;
    etaPercent: number | null;
    npshr: number | null;
  }>;
  fitH: PolynomialFit | null;
}

export interface CombinedPumpPoint {
  q: number;
  h: number;
  note?: string;
}

