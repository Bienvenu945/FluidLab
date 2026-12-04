import {
  DataProvenance,
  NetworkSystemSpec,
  PumpCurvePoint,
  PumpStudyRecord,
  SuctionConditionSpec,
} from '../../core/models';
import { fromSI, toSI } from '../units/units';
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

export function evaluatePolynomial(coefficients: number[], x: number): number {
  let acc = 0;
  for (let i = coefficients.length - 1; i >= 0; i--) {
    acc = acc * x + coefficients[i];
  }
  return acc;
}

/**
 * Deterministic Ordinary Least Squares polynomial regression using Gaussian elimination
 * with partial pivoting. Never invents data outside [xMin, xMax].
 */
export function fitPolynomial(
  xs: number[],
  ys: number[],
  requestedDegree: number
): PolynomialFit | null {
  if (xs.length !== ys.length || xs.length < 2) return null;
  const pairs = xs
    .map((x, idx) => ({ x, y: ys[idx] }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

  if (pairs.length < 2) return null;

  const uniqueX = new Set(pairs.map((p) => p.x));
  const maxAllowedDegree = Math.max(1, Math.min(requestedDegree, uniqueX.size - 1, 4));
  const n = pairs.length;
  const m = maxAllowedDegree + 1;

  // Build normal equations matrix A * c = b
  const A: number[][] = Array.from({ length: m }, () => Array(m).fill(0));
  const b: number[] = Array(m).fill(0);

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (const p of pairs) {
        sum += Math.pow(p.x, i + j);
      }
      A[i][j] = sum;
    }
    let sumY = 0;
    for (const p of pairs) {
      sumY += p.y * Math.pow(p.x, i);
    }
    b[i] = sumY;
  }

  // Gaussian elimination with partial pivoting
  for (let col = 0; col < m; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < m; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivotRow][col])) {
        pivotRow = row;
      }
    }
    if (Math.abs(A[pivotRow][col]) < 1e-18) {
      if (requestedDegree > 1) {
        return fitPolynomial(xs, ys, requestedDegree - 1);
      }
      return null;
    }
    [A[col], A[pivotRow]] = [A[pivotRow], A[col]];
    [b[col], b[pivotRow]] = [b[pivotRow], b[col]];

    for (let row = col + 1; row < m; row++) {
      const factor = A[row][col] / A[col][col];
      for (let k = col; k < m; k++) {
        A[row][k] -= factor * A[col][k];
      }
      b[row] -= factor * b[col];
    }
  }

  const coefficients = Array(m).fill(0);
  for (let row = m - 1; row >= 0; row--) {
    let sum = b[row];
    for (let k = row + 1; k < m; k++) {
      sum -= A[row][k] * coefficients[k];
    }
    coefficients[row] = sum / A[row][row];
  }

  if (coefficients.some((c) => !Number.isFinite(c))) return null;

  const meanY = pairs.reduce((s, p) => s + p.y, 0) / n;
  let ssRes = 0;
  let ssTot = 0;
  for (const p of pairs) {
    const pred = evaluatePolynomial(coefficients, p.x);
    ssRes += Math.pow(p.y - pred, 2);
    ssTot += Math.pow(p.y - meanY, 2);
  }
  const r2 = ssTot < 1e-18 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  const rmse = Math.sqrt(ssRes / n);

  const xMin = Math.min(...pairs.map((p) => p.x));
  const xMax = Math.max(...pairs.map((p) => p.x));

  const terms = coefficients
    .map((c, deg) => {
      const absC = Math.abs(c).toPrecision(3);
      const sign = c >= 0 ? (deg === 0 ? '' : ' + ') : deg === 0 ? '-' : ' - ';
      if (deg === 0) return `${sign}${absC}`;
      if (deg === 1) return `${sign}${absC}·Q`;
      return `${sign}${absC}·Q^${deg}`;
    })
    .join('');

  const latexTerms = coefficients
    .map((c, deg) => {
      const absC = Math.abs(c).toPrecision(3);
      const sign = c >= 0 ? (deg === 0 ? '' : ' + ') : deg === 0 ? '-' : ' - ';
      if (deg === 0) return `${sign}${absC}`;
      if (deg === 1) return `${sign}${absC}\\,Q`;
      return `${sign}${absC}\\,Q^{${deg}}`;
    })
    .join('');

  return {
    degree: maxAllowedDegree,
    coefficients,
    r2,
    rmse,
    xMin,
    xMax,
    equationText: `y(Q) = ${terms}`,
    equationLatex: `y(Q) = ${latexTerms}`,
  };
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

/**
 * Computes network resistance head H_res(Q) in meters of pumped fluid.
 */
export function computeNetworkHeadM(
  qUser: number,
  qUnit: PumpStudyRecord['qUnit'],
  network: NetworkSystemSpec,
  densityKgM3: number,
  viscosityPaS: number,
  gravity = DEFAULT_GRAVITY_SI
): number | null {
  if (!Number.isFinite(qUser) || qUser < 0) return null;
  const qSi = toSI(qUser, qUnit, 'flowRate');
  const pressureHeadM = (network.deltaPressureKpa * 1000) / (densityKgM3 * gravity);
  const baseStaticM = network.staticHeadM + pressureHeadM;

  if (network.mode === 'quadratic_k') {
    const qM3h = fromSI(qSi, 'm3/h', 'flowRate');
    return baseStaticM + Math.max(0, network.quadCoeffK) * qM3h * qM3h;
  }

  if (network.mode === 'tabulated') {
    const pts = [...network.customPoints]
      .filter((p) => Number.isFinite(p.q) && Number.isFinite(p.h))
      .sort((a, b) => a.q - b.q);
    if (pts.length < 2) return null;
    if (qUser < pts[0].q || qUser > pts[pts.length - 1].q) return null;
    for (let i = 0; i < pts.length - 1; i++) {
      if (qUser >= pts[i].q && qUser <= pts[i + 1].q) {
        const span = pts[i + 1].q - pts[i].q;
        if (span <= 0) return pts[i].h;
        const frac = (qUser - pts[i].q) / span;
        return pts[i].h + frac * (pts[i + 1].h - pts[i].h);
      }
    }
    return null;
  }

  // physical_pipe: real Darcy-Weisbach + Colebrook-White at exact Q
  const D = network.pipeDiameterMm / 1000;
  if (D <= 0) return null;
  if (qSi === 0) return baseStaticM;

  const A = (Math.PI * D * D) / 4;
  const v = qSi / A;
  const re = (densityKgM3 * v * D) / Math.max(1e-9, viscosityPaS);
  const relRoughness = Math.max(0, network.roughnessMm / 1000) / D;
  const { f } = solveFrictionFactor(re, relRoughness);
  const dynHead = (v * v) / (2 * gravity);
  const hf = f * (Math.max(0, network.pipeLengthM) / D) * dynHead;
  const hs = Math.max(0, network.kSingular) * dynHead;
  return baseStaticM + hf + hs;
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

export function analyzePumpStudy(
  study: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI
): PumpAnalysisOutput {
  const missingData: string[] = [];
  const { validPoints, warnings } = hydratePumpPoints(study, gravity);
  const npshaBase = calculateNpshaMeters(study.suction, study.fluidDensityKgM3, gravity);

  if (validPoints.length < 3) {
    missingData.push(
      `Données insuffisantes : ${validPoints.length} point(s) (Q, H) saisi(s). Saisissez ou importez au moins 3 points constructeur ou expérimentaux pour ajuster H(Q) et déterminer le point de fonctionnement.`
    );
  }

  const hasPower = validPoints.filter((p) => p.pAbsKw !== null).length;
  const hasEta = validPoints.filter((p) => p.etaPercent !== null).length;
  const hasNpshr = validPoints.filter((p) => p.npshrM !== null).length;

  if (validPoints.length >= 3 && hasPower < 3) {
    missingData.push('Puissance absorbée P_abs(Q) non fournie (ni rendement η permettant de la déduire).');
  }
  if (validPoints.length >= 3 && hasEta < 3) {
    missingData.push('Rendement η(Q) non calculable (< 3 points avec P_abs ou η).');
  }
  if (validPoints.length >= 3 && hasNpshr < 3) {
    missingData.push('Courbe NPSHr(Q) constructeur absente (< 3 points).');
  }

  if (validPoints.length < 3) {
    return {
      canAnalyze: false,
      missingData,
      warnings,
      points: validPoints,
      fitH: null,
      fitP: null,
      fitEta: null,
      fitNpshr: null,
      sampledPumpCurve: [],
      operatingPoint: {
        found: false,
        qUser: null,
        qSi: null,
        hM: null,
        pHydKw: null,
        pAbsKw: null,
        etaPercent: null,
        npshrM: null,
        npshaM: npshaBase,
        cavitationMarginM: null,
        bepQUser: null,
        bepEtaPercent: null,
        bepRatio: null,
        diagnostic: 'Calcul impossible sans au moins 3 points de courbe H(Q).',
      },
      npshaAtZeroFlowM: calculateNpshaAtFlowMeters(0, study.qUnit, study.suction, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity),
      qMaxCavitationUser: null,
      qMaxCavitationStrictUser: null,
    };
  }

  const qArr = validPoints.map((p) => p.qUser);
  const hArr = validPoints.map((p) => p.hM);
  const fitH = fitPolynomial(qArr, hArr, Math.min(2, validPoints.length - 1));

  const pPts = validPoints.filter((p) => p.pAbsKw !== null);
  const fitP =
    pPts.length >= 3
      ? fitPolynomial(
          pPts.map((p) => p.qUser),
          pPts.map((p) => p.pAbsKw!),
          Math.min(2, pPts.length - 1)
        )
      : null;

  const etaPts = validPoints.filter((p) => p.etaPercent !== null);
  const fitEta =
    etaPts.length >= 3
      ? fitPolynomial(
          etaPts.map((p) => p.qUser),
          etaPts.map((p) => p.etaPercent!),
          Math.min(3, etaPts.length - 1)
        )
      : null;

  const npshPts = validPoints.filter((p) => p.npshrM !== null);
  const fitNpshr =
    npshPts.length >= 3
      ? fitPolynomial(
          npshPts.map((p) => p.qUser),
          npshPts.map((p) => p.npshrM!),
          Math.min(2, npshPts.length - 1)
        )
      : null;

  const qMin = validPoints[0].qUser;
  const qMax = validPoints[validPoints.length - 1].qUser;
  const npshaAtZeroFlowM = calculateNpshaAtFlowMeters(
    0,
    study.qUnit,
    study.suction,
    study.fluidDensityKgM3,
    study.fluidViscosityPaS,
    gravity
  );
  const samples = 60;
  const sampledPumpCurve = Array.from({ length: samples + 1 }, (_, idx) => {
    const q = qMin + ((qMax - qMin) * idx) / samples;
    const h = fitH ? evaluatePolynomial(fitH.coefficients, q) : 0;
    const hNet = computeNetworkHeadM(
      q,
      study.qUnit,
      study.network,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      gravity
    );
    const pAbs = fitP && q >= fitP.xMin && q <= fitP.xMax ? Math.max(0, evaluatePolynomial(fitP.coefficients, q)) : null;
    const eta = fitEta && q >= fitEta.xMin && q <= fitEta.xMax ? Math.max(0, Math.min(100, evaluatePolynomial(fitEta.coefficients, q))) : null;
    const npshr = fitNpshr && q >= fitNpshr.xMin && q <= fitNpshr.xMax ? Math.max(0, evaluatePolynomial(fitNpshr.coefficients, q)) : null;
    const npsha = calculateNpshaAtFlowMeters(
      q,
      study.qUnit,
      study.suction,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      gravity
    );
    return {
      q,
      h,
      hNet,
      pAbs,
      eta,
      npshr,
      npshrWithMargin: npshr !== null ? npshr + 0.5 : null,
      npsha,
    };
  });

  // Compute Q_max cavitation boundaries inside NPSHr domain (NPSHa(Q) = NPSHr(Q) + 0.5 and NPSHa(Q) = NPSHr(Q))
  let qMaxCavitationUser: number | null = null;
  let qMaxCavitationStrictUser: number | null = null;
  if (fitNpshr) {
    const findCavLimit = (safetyMarginM: number): number | null => {
      const scan = 120;
      const fn = (q: number) =>
        calculateNpshaAtFlowMeters(
          q,
          study.qUnit,
          study.suction,
          study.fluidDensityKgM3,
          study.fluidViscosityPaS,
          gravity
        ) -
        (Math.max(0, evaluatePolynomial(fitNpshr.coefficients, q)) + safetyMarginM);

      let prevQ = fitNpshr.xMin;
      let prevF = fn(prevQ);
      for (let i = 1; i <= scan; i++) {
        const q = fitNpshr.xMin + ((fitNpshr.xMax - fitNpshr.xMin) * i) / scan;
        const curF = fn(q);
        if (prevF >= 0 && curF <= 0) {
          let lo = prevQ;
          let hi = q;
          let fLo = prevF;
          for (let it = 0; it < 30; it++) {
            const mid = (lo + hi) / 2;
            const fMid = fn(mid);
            if (fLo * fMid <= 0) hi = mid;
            else {
              lo = mid;
              fLo = fMid;
            }
          }
          return (lo + hi) / 2;
        }
        prevQ = q;
        prevF = curF;
      }
      return null;
    };
    qMaxCavitationUser = findCavLimit(0.5);
    qMaxCavitationStrictUser = findCavLimit(0);
  }

  // Compute BEP (Best Efficiency Point) inside eta domain
  let bepQUser: number | null = null;
  let bepEtaPercent: number | null = null;
  if (fitEta) {
    for (let i = 0; i <= 200; i++) {
      const q = fitEta.xMin + ((fitEta.xMax - fitEta.xMin) * i) / 200;
      const eta = evaluatePolynomial(fitEta.coefficients, q);
      if (bepEtaPercent === null || eta > bepEtaPercent) {
        bepEtaPercent = eta;
        bepQUser = q;
      }
    }
  }

  // Root finding for H_pump(Q) - H_network(Q) = 0 on [qMin, qMax]
  let operatingPoint: OperatingPointResult = {
    found: false,
    qUser: null,
    qSi: null,
    hM: null,
    pHydKw: null,
    pAbsKw: null,
    etaPercent: null,
    globalEfficiencyPercent: null,
    electricalPowerKw: null,
    npshrM: null,
    npshaM: npshaAtZeroFlowM,
    cavitationMarginM: null,
    bepQUser,
    bepEtaPercent,
    bepRatio: null,
    diagnostic: '',
  };

  if (fitH) {
    const diffAt = (q: number): number | null => {
      const hp = evaluatePolynomial(fitH.coefficients, q);
      const hn = computeNetworkHeadM(
        q,
        study.qUnit,
        study.network,
        study.fluidDensityKgM3,
        study.fluidViscosityPaS,
        gravity
      );
      if (hn === null) return null;
      return hp - hn;
    };

    const scanSteps = 120;
    let bracket: [number, number] | null = null;
    let prevQ = qMin;
    let prevDiff = diffAt(prevQ);

    for (let i = 1; i <= scanSteps; i++) {
      const q = qMin + ((qMax - qMin) * i) / scanSteps;
      const d = diffAt(q);
      if (prevDiff !== null && d !== null) {
        if (Math.abs(d) < 1e-7) {
          bracket = [q, q];
          break;
        }
        if ((prevDiff >= 0 && d <= 0) || (prevDiff <= 0 && d >= 0)) {
          bracket = [prevQ, q];
          break;
        }
      }
      prevQ = q;
      prevDiff = d;
    }

    if (bracket) {
      let lo = bracket[0];
      let hi = bracket[1];
      let fLo = diffAt(lo) ?? 0;
      for (let iter = 0; iter < 50 && Math.abs(hi - lo) > 1e-8; iter++) {
        const mid = (lo + hi) / 2;
        const fMid = diffAt(mid) ?? 0;
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      const qOp = (lo + hi) / 2;
      const hOp = evaluatePolynomial(fitH.coefficients, qOp);
      const qSiOp = toSI(qOp, study.qUnit, 'flowRate');
      const pHydOp = (study.fluidDensityKgM3 * gravity * qSiOp * hOp) / 1000;
      const pAbsOp = fitP && qOp >= fitP.xMin && qOp <= fitP.xMax ? evaluatePolynomial(fitP.coefficients, qOp) : null;
      const etaOp = fitEta && qOp >= fitEta.xMin && qOp <= fitEta.xMax ? evaluatePolynomial(fitEta.coefficients, qOp) : null;
      const npshrOp = fitNpshr && qOp >= fitNpshr.xMin && qOp <= fitNpshr.xMax ? evaluatePolynomial(fitNpshr.coefficients, qOp) : null;
      const npshaOp = calculateNpshaAtFlowMeters(
        qOp,
        study.qUnit,
        study.suction,
        study.fluidDensityKgM3,
        study.fluidViscosityPaS,
        gravity
      );
      const cavMargin = npshrOp !== null ? npshaOp - npshrOp : null;
      const bepRatio = bepQUser && bepQUser > 0 ? qOp / bepQUser : null;

      // 3-stage efficiency chain (Dr. R. Saker Ouargli, diapo 49 : η_global = η_moteur * η_pompe * η_transmission)
      const etaTrans = (study.transmissionEfficiencyPercent ?? 100) / 100;
      const etaMotor = (study.motorEfficiencyPercent ?? 100) / 100;
      const hasChain =
        etaOp !== null &&
        etaOp > 0 &&
        (study.motorEfficiencyPercent != null || study.transmissionEfficiencyPercent != null);
      const globalEffPct = hasChain ? etaOp! * etaTrans * etaMotor : null;
      const elecPowerKw =
        globalEffPct !== null && globalEffPct > 0
          ? pHydOp / (globalEffPct / 100)
          : pAbsOp !== null && (study.motorEfficiencyPercent != null || study.transmissionEfficiencyPercent != null)
            ? pAbsOp / (etaTrans * etaMotor)
            : null;

      if (cavMargin !== null && cavMargin < 0) {
        warnings.push(
          `Risque critique de cavitation au point de fonctionnement : NPSHa (${npshaOp.toFixed(2)} m) < NPSHr (${npshrOp!.toFixed(2)} m).`
        );
      } else if (cavMargin !== null && cavMargin < 0.5) {
        warnings.push(
          `Marge de cavitation faible (${cavMargin.toFixed(2)} m < 0,50 m recommandé par les bonnes pratiques ISO 9906).`
        );
      }

      if (bepRatio !== null && (bepRatio < 0.7 || bepRatio > 1.2)) {
        warnings.push(
          `Point de fonctionnement éloigné du BEP (Q/Q_BEP = ${(bepRatio * 100).toFixed(0)} %) : vibrations, recirculation ou surcharge possibles hors plage 70 %–120 %.`
        );
      }

      operatingPoint = {
        found: true,
        qUser: qOp,
        qSi: qSiOp,
        hM: hOp,
        pHydKw: pHydOp,
        pAbsKw: pAbsOp,
        etaPercent: etaOp,
        globalEfficiencyPercent: globalEffPct,
        electricalPowerKw: elecPowerKw,
        npshrM: npshrOp,
        npshaM: npshaOp,
        cavitationMarginM: cavMargin,
        bepQUser,
        bepEtaPercent,
        bepRatio,
        diagnostic: `Intersection trouvée dans l’intervalle mesuré [${qMin}, ${qMax}] ${study.qUnit}.`,
      };
    } else {
      const dStart = diffAt(qMin);
      const dEnd = diffAt(qMax);
      let reason =
        'Aucune intersection trouvée dans le domaine de débit saisi (pas d’extrapolation silencieuse hors courbe).';
      if (dStart !== null && dStart < 0 && dEnd !== null && dEnd < 0) {
        reason =
          'La hauteur manométrique de la pompe reste inférieure à la courbe résistante du réseau sur tout le domaine saisi : débit nul ou clapet fermé.';
      } else if (dStart !== null && dStart > 0 && dEnd !== null && dEnd > 0) {
        reason =
          'La courbe de pompe reste au-dessus de la courbe du réseau jusqu’au débit maximal saisi (Q_op > Q_max mesuré : risque de fonctionnement en bout de courbe hors domaine validé).';
      }
      warnings.push(reason);
      operatingPoint.diagnostic = reason;
    }
  }

  return {
    canAnalyze: true,
    missingData,
    warnings,
    points: validPoints,
    fitH,
    fitP,
    fitEta,
    fitNpshr,
    sampledPumpCurve,
    operatingPoint,
    npshaAtZeroFlowM,
    qMaxCavitationUser,
    qMaxCavitationStrictUser,
  };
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

/**
 * Computes transformed pump curves under Affinity Laws:
 * - Speed variation (D2 = D1): Q2 = Q1*(N2/N1), H2 = H1*(N2/N1)^2, P2 = P1*(N2/N1)^3, NPSHr2 ≈ NPSHr1*(N2/N1)^2
 * - Impeller trimming at constant width (N2 = N1): Q2 ≈ Q1*(D2/D1), H2 ≈ H1*(D2/D1)^2, P2 ≈ P1*(D2/D1)^3
 */
export function computeAffinityTransform(
  study: PumpStudyRecord,
  targetSpeedRpm: number,
  targetDiameterMm: number,
  trimmingModel: 'constant_width_trim' | 'full_geometric_3d' = 'constant_width_trim'
): AffinityResult {
  const warnings: string[] = [];
  const assumptions: string[] = [];
  const { validPoints } = hydratePumpPoints(study);

  if (validPoints.length < 3) {
    return {
      valid: false,
      warnings: ['Au moins 3 points (Q, H) sont nécessaires pour appliquer les lois d’affinité.'],
      assumptions: [],
      transformedPoints: [],
      fitH: null,
    };
  }

  if (!study.ratedSpeedRpm || study.ratedSpeedRpm <= 0 || targetSpeedRpm <= 0) {
    return {
      valid: false,
      warnings: ['Vitesse nominale N₁ ou vitesse cible N₂ manquante ou invalide (> 0 tr/min requise).'],
      assumptions: [],
      transformedPoints: [],
      fitH: null,
    };
  }

  const nRatio = targetSpeedRpm / study.ratedSpeedRpm;
  const hasDiameter = Boolean(study.impellerDiameterMm && study.impellerDiameterMm > 0 && targetDiameterMm > 0);
  const dRatio = hasDiameter ? targetDiameterMm / study.impellerDiameterMm! : 1;

  if (!hasDiameter && targetDiameterMm !== (study.impellerDiameterMm ?? targetDiameterMm)) {
    warnings.push('Diamètre nominal D₁ non renseigné : seul le rapport de vitesse N₂/N₁ a été appliqué.');
  }

  if (nRatio < 0.5 || nRatio > 1.25) {
    warnings.push(
      `Rapport de vitesse N₂/N₁ = ${nRatio.toFixed(2)} hors plage recommandée [0,50 ; 1,25] : les pertes mécaniques fixes et la chute du nombre de Reynolds altèrent le rendement réel.`
    );
  }

  if (hasDiameter && Math.abs(dRatio - 1) > 1e-4) {
    if (dRatio > 1) {
      warnings.push(
        `Diamètre cible D₂ > D₁ (D₂/D₁ = ${dRatio.toFixed(3)}) : il n’est pas physiquement possible d’usiner une roue vers un diamètre plus grand sans changer de corps de pompe.`
      );
    } else if (dRatio < 0.85) {
      warnings.push(
        `Rognage important (D₂/D₁ = ${dRatio.toFixed(3)} < 0,85, soit > 15 % de réduction) : la loi d’affinité sur le rognage devient imprécise et le rendement η chute sensiblement.`
      );
    }
  }

  const qScale =
    trimmingModel === 'constant_width_trim' ? nRatio * dRatio : nRatio * Math.pow(dRatio, 3);
  const hScale = Math.pow(nRatio, 2) * Math.pow(dRatio, 2);
  const pScale =
    trimmingModel === 'constant_width_trim'
      ? Math.pow(nRatio, 3) * Math.pow(dRatio, 3)
      : Math.pow(nRatio, 3) * Math.pow(dRatio, 5);
  const npshScale = Math.pow(nRatio, 2) * Math.pow(dRatio, 2);

  assumptions.push(
    `Rapport de vitesse appliqué : N₂/N₁ = ${nRatio.toFixed(3)} (${targetSpeedRpm} / ${study.ratedSpeedRpm} tr/min).`
  );
  if (hasDiameter) {
    assumptions.push(
      trimmingModel === 'constant_width_trim'
        ? `Rognage à largeur de sortie b₂ constante (D₂/D₁ = ${dRatio.toFixed(3)}) : Q ∝ (N₂/N₁)(D₂/D₁), H ∝ (N₂/N₁)²(D₂/D₁)², P ∝ (N₂/N₁)³(D₂/D₁)³.`
        : `Similitude géométrique complète 3D (D₂/D₁ = ${dRatio.toFixed(3)}) : Q ∝ (N₂/N₁)(D₂/D₁)³, H ∝ (N₂/N₁)²(D₂/D₁)², P ∝ (N₂/N₁)³(D₂/D₁)⁵.`
    );
  }
  assumptions.push(
    'Hypothèse de similitude : le rendement hydraulique est supposé conservé aux points homologues pour de faibles variations, et le fluide reste identique sans cavitation.'
  );

  const transformedPoints = validPoints.map((pt) => ({
    q: pt.qUser * qScale,
    h: pt.hM * hScale,
    pAbs: pt.pAbsKw !== null ? pt.pAbsKw * pScale : null,
    etaPercent: pt.etaPercent,
    npshr: pt.npshrM !== null ? pt.npshrM * npshScale : null,
  }));

  const fitH = fitPolynomial(
    transformedPoints.map((p) => p.q),
    transformedPoints.map((p) => p.h),
    Math.min(2, transformedPoints.length - 1)
  );

  return {
    valid: true,
    warnings,
    assumptions,
    transformedPoints,
    fitH,
  };
}

export interface CombinedPumpPoint {
  q: number;
  h: number;
  note?: string;
}

/**
 * Series association (identical flow Q, heads add H = H1(Q) + H2(Q))
 * Strictly bounded to the overlapping valid flow domain of both pumps.
 */
export function combinePumpsSeries(
  pumpA: PumpAnalysisOutput,
  pumpB: PumpAnalysisOutput
): { points: CombinedPumpPoint[]; warnings: string[] } {
  const warnings: string[] = [];
  if (!pumpA.fitH || !pumpB.fitH) {
    return {
      points: [],
      warnings: ['Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en série.'],
    };
  }

  const qMin = Math.max(pumpA.fitH.xMin, pumpB.fitH.xMin);
  const qMax = Math.min(pumpA.fitH.xMax, pumpB.fitH.xMax);
  if (qMax <= qMin) {
    return {
      points: [],
      warnings: ['Les plages de débit des deux pompes ne se recouvrent pas : impossible de tracer la série sans extrapolation.'],
    };
  }

  const points: CombinedPumpPoint[] = Array.from({ length: 41 }, (_, i) => {
    const q = qMin + ((qMax - qMin) * i) / 40;
    const h =
      evaluatePolynomial(pumpA.fitH!.coefficients, q) +
      evaluatePolynomial(pumpB.fitH!.coefficients, q);
    return { q, h };
  });

  warnings.push(
    `Association en série calculée strictement sur le domaine de débit commun [${qMin.toFixed(2)} ; ${qMax.toFixed(2)}]. Vérifiez la tenue en pression des corps de pompe en aval.`
  );

  return { points, warnings };
}

/**
 * Parallel association (identical head H, flows add Q = Q1(H) + Q2(H))
 * Handles check-valve closure when H exceeds one pump's shutoff/max head.
 */
export function combinePumpsParallel(
  pumpA: PumpAnalysisOutput,
  pumpB: PumpAnalysisOutput
): { points: CombinedPumpPoint[]; warnings: string[] } {
  const warnings: string[] = [];
  if (!pumpA.fitH || !pumpB.fitH) {
    return {
      points: [],
      warnings: ['Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en parallèle.'],
    };
  }

  const sampleInverse = (fit: PolynomialFit, hTarget: number): number | null => {
    const steps = 120;
    let bestQ: number | null = null;
    let minDiff = Infinity;
    for (let i = 0; i <= steps; i++) {
      const q = fit.xMin + ((fit.xMax - fit.xMin) * i) / steps;
      const h = evaluatePolynomial(fit.coefficients, q);
      const d = Math.abs(h - hTarget);
      if (d < minDiff) {
        minDiff = d;
        bestQ = q;
      }
    }
    const hAtMinQ = evaluatePolynomial(fit.coefficients, fit.xMin);
    const hAtMaxQ = evaluatePolynomial(fit.coefficients, fit.xMax);
    const hHigh = Math.max(hAtMinQ, hAtMaxQ);
    const hLow = Math.min(hAtMinQ, hAtMaxQ);
    if (hTarget > hHigh) return 0; // Clapet anti-retour fermé
    if (hTarget < hLow) return null; // Hors domaine bas de courbe
    return bestQ;
  };

  const hA0 = evaluatePolynomial(pumpA.fitH.coefficients, pumpA.fitH.xMin);
  const hA1 = evaluatePolynomial(pumpA.fitH.coefficients, pumpA.fitH.xMax);
  const hB0 = evaluatePolynomial(pumpB.fitH.coefficients, pumpB.fitH.xMin);
  const hB1 = evaluatePolynomial(pumpB.fitH.coefficients, pumpB.fitH.xMax);

  const hMin = Math.max(Math.min(hA0, hA1), Math.min(hB0, hB1));
  const hMax = Math.max(hA0, hA1, hB0, hB1);

  if (hMax <= hMin) {
    return {
      points: [],
      warnings: ['Impossible d’établir une plage de hauteur commune valide pour les deux pompes.'],
    };
  }

  const points: CombinedPumpPoint[] = [];
  for (let i = 0; i <= 40; i++) {
    const h = hMin + ((hMax - hMin) * i) / 40;
    const q1 = sampleInverse(pumpA.fitH, h);
    const q2 = sampleInverse(pumpB.fitH, h);
    if (q1 !== null && q2 !== null) {
      points.push({ q: q1 + q2, h });
    }
  }
  points.sort((a, b) => a.q - b.q);

  if (Math.abs(hA0 - hB0) > 0.05 * Math.max(hA0, hB0)) {
    warnings.push(
      'Hauteurs à débit minimal différentes entre les deux pompes : au-dessus de la hauteur maximale de la plus faible pompe, son clapet anti-retour se ferme (Q = 0).'
    );
  }

  return { points, warnings };
}
