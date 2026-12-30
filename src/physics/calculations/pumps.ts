import {
  DataProvenance,
  NetworkSystemSpec,
  PumpStudyRecord,
  SuctionConditionSpec,
} from '../../core/models';
import { fromSI, toSI } from '../units/units';
import { DEFAULT_GRAVITY_SI, solveFrictionFactor } from './engine';
export { DEFAULT_GRAVITY_SI };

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

export function evaluatePolynomial(coefficients: number[], x: number): number {
  let acc = 0;
  for (let i = coefficients.length - 1; i >= 0; i--) {
    acc = acc * x + coefficients[i];
  }
  return acc;
}

function solveLinearSystem(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const a = matrix.map((row, idx) => [...row, rhs[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(a[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r][col]) > maxVal) {
        maxVal = Math.abs(a[r][col]);
        pivotRow = r;
      }
    }
    if (maxVal < 1e-14) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = a[col];
      a[col] = a[pivotRow];
      a[pivotRow] = tmp;
    }
    const pivot = a[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = a[r][col] / pivot;
      for (let k = col; k <= n; k++) {
        a[r][k] -= factor * a[col][k];
      }
    }
  }

  const sol = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = a[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= a[i][j] * sol[j];
    }
    sol[i] = sum / a[i][i];
    if (!Number.isFinite(sol[i])) return null;
  }
  return sol;
}

function solvePolynomialOLS(xs: number[], ys: number[], degree: number): number[] | null {
  const m = degree + 1;
  // Scale x into [-1, 1] for numerical stability, then expand or solve normal equations directly with centering?
  // Direct normal equations with centered/scaled u = (x - shift) / scale, then convert back via binomial expansion
  let xMin = xs[0];
  let xMax = xs[0];
  for (const x of xs) {
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
  }
  const shift = 0.5 * (xMin + xMax);
  const scale = Math.max(1e-9, 0.5 * (xMax - xMin));
  const us = xs.map((x) => (x - shift) / scale);

  const mat: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);

  for (let idx = 0; idx < us.length; idx++) {
    const u = us[idx];
    const y = ys[idx];
    const pows = new Array<number>(2 * m).fill(1);
    for (let p = 1; p < 2 * m; p++) {
      pows[p] = pows[p - 1] * u;
    }
    for (let r = 0; r < m; r++) {
      rhs[r] += pows[r] * y;
      for (let c = 0; c < m; c++) {
        mat[r][c] += pows[r + c];
      }
    }
  }

  const coeffsU = solveLinearSystem(mat, rhs);
  if (!coeffsU) return null;

  // Convert P(u) = sum_{k=0..deg} coeffsU[k] * ((x - shift)/scale)^k to P(x) = sum a_j x^j
  const coeffsX = new Array<number>(m).fill(0);
  // Precompute binomial rows
  for (let k = 0; k < m; k++) {
    const ck = coeffsU[k] / Math.pow(scale, k);
    let binom = 1;
    for (let j = 0; j <= k; j++) {
      if (j > 0) binom = (binom * (k - j + 1)) / j;
      const signPow = Math.pow(-shift, k - j);
      coeffsX[j] += ck * binom * signPow;
    }
  }
  return coeffsX.every((c) => Number.isFinite(c)) ? coeffsX : null;
}

export function fitPolynomial(
  xsRaw: number[],
  ysRaw: number[],
  requestedDegree: number
): PolynomialFit | null {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(xsRaw.length, ysRaw.length); i++) {
    const x = xsRaw[i];
    const y = ysRaw[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      pairs.push([x, y]);
    }
  }
  if (pairs.length < 2) return null;

  const xs = pairs.map((p) => p[0]);
  const ys = pairs.map((p) => p[1]);
  const uniqueX = new Set(xs).size;
  let deg = Math.max(1, Math.min(Math.round(requestedDegree), uniqueX - 1, 4));

  let coefficients: number[] | null = null;
  while (deg >= 1) {
    coefficients = solvePolynomialOLS(xs, ys, deg);
    if (coefficients) break;
    deg--;
  }
  if (!coefficients) return null;

  const meanY = ys.reduce((s, v) => s + v, 0) / ys.length;
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < xs.length; i++) {
    const pred = evaluatePolynomial(coefficients, xs[i]);
    const diff = ys[i] - pred;
    ssRes += diff * diff;
    const dev = ys[i] - meanY;
    ssTot += dev * dev;
  }
  const r2 = ssTot < 1e-18 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  const rmse = Math.sqrt(ssRes / xs.length);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);

  const fmtCoeff = (c: number) => Number(Math.abs(c).toPrecision(3)).toString();
  const terms: string[] = [];
  const latexTerms: string[] = [];
  for (let d = 0; d < coefficients.length; d++) {
    const c = coefficients[d];
    const sign = c >= 0 ? (d === 0 ? '' : ' + ') : d === 0 ? '-' : ' - ';
    const mag = fmtCoeff(c);
    if (d === 0) {
      terms.push(`${sign}${mag}`);
      latexTerms.push(`${sign}${mag}`);
    } else if (d === 1) {
      terms.push(`${sign}${mag}·Q`);
      latexTerms.push(`${sign}${mag}\\,Q`);
    } else {
      terms.push(`${sign}${mag}·Q^${d}`);
      latexTerms.push(`${sign}${mag}\\,Q^{${d}}`);
    }
  }

  return {
    degree: deg,
    coefficients,
    r2,
    rmse,
    xMin,
    xMax,
    equationText: `y(Q) = ${terms.join('')}`,
    equationLatex: `y(Q) = ${latexTerms.join('')}`,
  };
}

export function computeNetworkHeadMeters(
  qUser: number,
  qUnit: PumpStudyRecord['qUnit'],
  network: NetworkSystemSpec,
  densityKgM3: number,
  viscosityPaS: number,
  gravity = DEFAULT_GRAVITY_SI
): number | null {
  if (!Number.isFinite(qUser) || qUser < 0) return null;
  const qSi = toSI(qUser, qUnit, 'flowRate');
  const baseStatic = network.staticHeadM + (network.deltaPressureKpa * 1000) / (densityKgM3 * gravity);

  if (network.mode === 'quadratic_k') {
    const qM3h = fromSI(qSi, 'm3/h', 'flowRate');
    return baseStatic + Math.max(0, network.quadCoeffK) * qM3h * qM3h;
  }

  if (network.mode === 'tabulated') {
    const pts = [...network.customPoints]
      .filter((p) => Number.isFinite(p.q) && Number.isFinite(p.h))
      .sort((a, b) => a.q - b.q);
    if (pts.length < 2 || qUser < pts[0].q || qUser > pts[pts.length - 1].q) {
      return null;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      if (pts[i].q <= qUser && qUser <= pts[i + 1].q) {
        const span = pts[i + 1].q - pts[i].q;
        if (span <= 0) return pts[i].h;
        const frac = (qUser - pts[i].q) / span;
        return pts[i].h + frac * (pts[i + 1].h - pts[i].h);
      }
    }
    return null;
  }

  const dM = network.pipeDiameterMm / 1000;
  if (dM <= 0) return null;
  if (qSi === 0) return baseStatic;
  const area = (Math.PI * dM * dM) / 4;
  const v = qSi / area;
  const re = (densityKgM3 * v * dM) / Math.max(1e-9, viscosityPaS);
  const relRough = Math.max(0, network.roughnessMm / 1000) / dM;
  const { f } = solveFrictionFactor(re, relRough);
  const dyn = (v * v) / (2 * gravity);
  const hf = f * (Math.max(0, network.pipeLengthM) / dM) * dyn;
  const hs = Math.max(0, network.kSingular) * dyn;
  return baseStatic + hf + hs;
}

function bisectRoot(fn: (x: number) => number, lo: number, hi: number, tol = 1e-7): number {
  let a = lo;
  let b = hi;
  let fa = fn(a);
  if (Math.abs(fa) <= tol) return a;
  let fb = fn(b);
  if (Math.abs(fb) <= tol) return b;
  if (fa * fb > 0) return 0.5 * (a + b);

  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (a + b);
    const fm = fn(mid);
    if (Math.abs(fm) <= tol || b - a <= tol) return mid;
    if (fa * fm <= 0) {
      b = mid;
      fb = fm;
    } else {
      a = mid;
      fa = fm;
    }
  }
  return 0.5 * (a + b);
}

export function analyzePumpStudy(
  study: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI,
  nSamples = 61
): PumpAnalysisOutput {
  const missingData: string[] = [];
  const { validPoints, warnings } = hydratePumpPoints(study, gravity);
  const npshaAtZeroFlowM = calculateNpshaAtFlowMeters(
    0,
    study.qUnit,
    study.suction,
    study.fluidDensityKgM3,
    study.fluidViscosityPaS,
    gravity
  );

  if (validPoints.length < 3) {
    missingData.push(
      `Données insuffisantes : $${validPoints.length}$ point(s) $(Q, H)$ saisi(s). Saisissez ou importez au moins $3$ points constructeur ou expérimentaux pour ajuster $H(Q)$ et déterminer le point de fonctionnement.`
    );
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
        npshaM: npshaAtZeroFlowM,
        cavitationMarginM: null,
        bepQUser: null,
        bepEtaPercent: null,
        bepRatio: null,
        diagnostic: 'Calcul impossible sans au moins $3$ points de courbe $H(Q)$.',
      },
      npshaAtZeroFlowM,
      qMaxCavitationUser: null,
      qMaxCavitationStrictUser: null,
    };
  }

  const pPts = validPoints.filter((p) => p.pAbsKw !== null);
  const etaPts = validPoints.filter((p) => p.etaPercent !== null);
  const npshPts = validPoints.filter((p) => p.npshrM !== null);

  if (pPts.length < 3) {
    missingData.push('Puissance absorbée $P_{\\text{abs}}(Q)$ non fournie (ni rendement $\\eta$ permettant de la déduire).');
  }
  if (etaPts.length < 3) {
    missingData.push('Rendement $\\eta(Q)$ non calculable ($< 3$ points avec $P_{\\text{abs}}$ ou $\\eta$).');
  }
  if (npshPts.length < 3) {
    missingData.push('Courbe $\\mathrm{NPSH}_r(Q)$ constructeur absente ($< 3$ points).');
  }

  const fitH = fitPolynomial(
    validPoints.map((p) => p.qUser),
    validPoints.map((p) => p.hM),
    Math.min(2, validPoints.length - 1)
  );
  const fitP =
    pPts.length >= 3
      ? fitPolynomial(
          pPts.map((p) => p.qUser),
          pPts.map((p) => p.pAbsKw!),
          Math.min(2, pPts.length - 1)
        )
      : null;
  const fitEta =
    etaPts.length >= 3
      ? fitPolynomial(
          etaPts.map((p) => p.qUser),
          etaPts.map((p) => p.etaPercent!),
          Math.min(3, etaPts.length - 1)
        )
      : null;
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
  const sampledPumpCurve: PumpAnalysisOutput['sampledPumpCurve'] = [];
  for (let i = 0; i < nSamples; i++) {
    const qf = nSamples > 1 ? qMin + ((qMax - qMin) * i) / (nSamples - 1) : qMin;
    const hVal = fitH ? evaluatePolynomial(fitH.coefficients, qf) : 0;
    const hNet = computeNetworkHeadMeters(
      qf,
      study.qUnit,
      study.network,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      gravity
    );
    const pAbs =
      fitP && qf >= fitP.xMin && qf <= fitP.xMax
        ? Math.max(0, evaluatePolynomial(fitP.coefficients, qf))
        : null;
    const eta =
      fitEta && qf >= fitEta.xMin && qf <= fitEta.xMax
        ? Math.max(0, Math.min(100, evaluatePolynomial(fitEta.coefficients, qf)))
        : null;
    const npshr =
      fitNpshr && qf >= fitNpshr.xMin && qf <= fitNpshr.xMax
        ? Math.max(0, evaluatePolynomial(fitNpshr.coefficients, qf))
        : null;
    const npsha = calculateNpshaAtFlowMeters(
      qf,
      study.qUnit,
      study.suction,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      gravity
    );
    sampledPumpCurve.push({
      q: qf,
      h: hVal,
      hNet,
      pAbs,
      eta,
      npshr,
      npshrWithMargin: npshr !== null ? npshr + 0.5 : null,
      npsha,
    });
  }

  let qMaxCavitationUser: number | null = null;
  let qMaxCavitationStrictUser: number | null = null;
  if (fitNpshr) {
    const findCavLimit = (margin: number): number | null => {
      const fn = (qv: number) =>
        calculateNpshaAtFlowMeters(
          qv,
          study.qUnit,
          study.suction,
          study.fluidDensityKgM3,
          study.fluidViscosityPaS,
          gravity
        ) -
        (Math.max(0, evaluatePolynomial(fitNpshr.coefficients, qv)) + margin);

      let prevQ = fitNpshr.xMin;
      let prevF = fn(prevQ);
      for (let i = 1; i <= 120; i++) {
        const curQ = fitNpshr.xMin + ((fitNpshr.xMax - fitNpshr.xMin) * i) / 120;
        const curF = fn(curQ);
        if (prevF >= 0 && curF <= 0) {
          return bisectRoot(fn, prevQ, curQ, 1e-7);
        }
        prevQ = curQ;
        prevF = curF;
      }
      return null;
    };
    qMaxCavitationUser = findCavLimit(0.5);
    qMaxCavitationStrictUser = findCavLimit(0);
  }

  let bepQ: number | null = null;
  let bepEta: number | null = null;
  if (fitEta) {
    for (let i = 0; i <= 200; i++) {
      const qv = fitEta.xMin + ((fitEta.xMax - fitEta.xMin) * i) / 200;
      const ev = evaluatePolynomial(fitEta.coefficients, qv);
      if (bepEta === null || ev > bepEta) {
        bepEta = ev;
        bepQ = qv;
      }
    }
  }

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
    bepQUser: bepQ,
    bepEtaPercent: bepEta,
    bepRatio: null,
    diagnostic: '',
  };

  if (fitH) {
    const diffAt = (qv: number): number | null => {
      const hp = evaluatePolynomial(fitH.coefficients, qv);
      const hn = computeNetworkHeadMeters(
        qv,
        study.qUnit,
        study.network,
        study.fluidDensityKgM3,
        study.fluidViscosityPaS,
        gravity
      );
      return hn === null ? null : hp - hn;
    };

    let bracket: [number, number] | null = null;
    let prevQ = qMin;
    let prevD = diffAt(prevQ);
    for (let i = 1; i <= 120; i++) {
      const qv = qMin + ((qMax - qMin) * i) / 120;
      const d = diffAt(qv);
      if (prevD !== null && d !== null) {
        if (Math.abs(d) < 1e-7) {
          bracket = [qv, qv];
          break;
        }
        if ((prevD >= 0 && d <= 0) || (prevD <= 0 && d >= 0)) {
          bracket = [prevQ, qv];
          break;
        }
      }
      prevQ = qv;
      prevD = d;
    }

    if (bracket) {
      const qOp =
        bracket[0] === bracket[1]
          ? bracket[0]
          : bisectRoot((qv) => diffAt(qv) ?? 0, bracket[0], bracket[1], 1e-8);
      const hOp = evaluatePolynomial(fitH.coefficients, qOp);
      const qSiOp = toSI(qOp, study.qUnit, 'flowRate');
      const pHydOp = (study.fluidDensityKgM3 * gravity * qSiOp * hOp) / 1000;
      const pAbsOp =
        fitP && qOp >= fitP.xMin && qOp <= fitP.xMax
          ? evaluatePolynomial(fitP.coefficients, qOp)
          : null;
      const etaOp =
        fitEta && qOp >= fitEta.xMin && qOp <= fitEta.xMax
          ? evaluatePolynomial(fitEta.coefficients, qOp)
          : null;
      const npshrOp =
        fitNpshr && qOp >= fitNpshr.xMin && qOp <= fitNpshr.xMax
          ? evaluatePolynomial(fitNpshr.coefficients, qOp)
          : null;
      const npshaOp = calculateNpshaAtFlowMeters(
        qOp,
        study.qUnit,
        study.suction,
        study.fluidDensityKgM3,
        study.fluidViscosityPaS,
        gravity
      );
      const cavMargin = npshrOp !== null ? npshaOp - npshrOp : null;
      const bepRatio = bepQ && bepQ > 0 ? qOp / bepQ : null;

      const etaTrans = (study.transmissionEfficiencyPercent ?? 100) / 100;
      const etaMotor = (study.motorEfficiencyPercent ?? 100) / 100;
      const hasChain =
        etaOp !== null &&
        etaOp > 0 &&
        (study.motorEfficiencyPercent !== undefined ||
          study.transmissionEfficiencyPercent !== undefined);
      const globalEff = hasChain && etaOp !== null ? etaOp * etaTrans * etaMotor : null;
      const elecKw =
        globalEff !== null && globalEff > 0
          ? pHydOp / (globalEff / 100)
          : pAbsOp !== null &&
              (study.motorEfficiencyPercent !== undefined ||
                study.transmissionEfficiencyPercent !== undefined)
            ? pAbsOp / (etaTrans * etaMotor)
            : null;

      if (cavMargin !== null && cavMargin < 0) {
        warnings.push(
          `Risque critique de cavitation au point de fonctionnement : $\\mathrm{NPSH}_a = ${npshaOp.toFixed(2)}\\text{ m} < \\mathrm{NPSH}_r = ${npshrOp!.toFixed(2)}\\text{ m}$.`
        );
      } else if (cavMargin !== null && cavMargin < 0.5) {
        warnings.push(
          `Marge de cavitation faible ($${cavMargin.toFixed(2)}\\text{ m} < 0{,}50\\text{ m}$ recommandé par les bonnes pratiques ISO 9906).`
        );
      }
      if (bepRatio !== null && (bepRatio < 0.7 || bepRatio > 1.2)) {
        warnings.push(
          `Point de fonctionnement éloigné du $\\mathrm{BEP}$ ($Q/Q_{\\text{BEP}} = ${(bepRatio * 100).toFixed(0)}\\,\\%$) : vibrations, recirculation ou surcharge possibles hors plage $[70\\,\\%\\, ; 120\\,\\%]$.`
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
        globalEfficiencyPercent: globalEff,
        electricalPowerKw: elecKw,
        npshrM: npshrOp,
        npshaM: npshaOp,
        cavitationMarginM: cavMargin,
        bepQUser: bepQ,
        bepEtaPercent: bepEta,
        bepRatio,
        diagnostic: `Intersection trouvée dans l’intervalle mesuré $[${qMin}, ${qMax}]\\text{ ${study.qUnit}}$.`,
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
          'La courbe de pompe reste au-dessus de la courbe du réseau jusqu’au débit maximal saisi ($Q_{\\text{op}} > Q_{\\max}$ mesuré : risque de fonctionnement en bout de courbe hors domaine validé).';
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

export function computeAffinityTransform(
  study: PumpStudyRecord,
  targetSpeedRpm: number,
  targetDiameterMm: number,
  trimmingModel: 'constant_width_trim' | 'full_similarity' = 'constant_width_trim',
  gravity = DEFAULT_GRAVITY_SI
): AffinityResult {
  const warnings: string[] = [];
  const assumptions: string[] = [];
  const { validPoints } = hydratePumpPoints(study, gravity);

  if (validPoints.length < 3) {
    return {
      valid: false,
      warnings: ['Au moins $3$ points $(Q, H)$ sont nécessaires pour appliquer les lois d’affinité.'],
      assumptions: [],
      transformedPoints: [],
      fitH: null,
    };
  }

  if (!study.ratedSpeedRpm || study.ratedSpeedRpm <= 0 || targetSpeedRpm <= 0) {
    return {
      valid: false,
      warnings: ['Vitesse nominale $N_1$ ou vitesse cible $N_2$ manquante ou invalide ($> 0\\text{ tr/min}$ requise).'],
      assumptions: [],
      transformedPoints: [],
      fitH: null,
    };
  }

  const nRatio = targetSpeedRpm / study.ratedSpeedRpm;
  const hasDia = Boolean(study.impellerDiameterMm && study.impellerDiameterMm > 0 && targetDiameterMm > 0);
  const dRatio = hasDia ? targetDiameterMm / study.impellerDiameterMm! : 1;

  if (!hasDia && targetDiameterMm !== (study.impellerDiameterMm ?? targetDiameterMm)) {
    warnings.push('Diamètre nominal $D_1$ non renseigné : seul le rapport de vitesse $N_2/N_1$ a été appliqué.');
  }
  if (nRatio < 0.5 || nRatio > 1.25) {
    warnings.push(
      `Rapport de vitesse $N_2/N_1 = ${nRatio.toFixed(2)}$ hors plage recommandée $[0{,}50\\, ; 1{,}25]$ : les pertes mécaniques fixes et la chute du nombre de Reynolds $Re$ altèrent le rendement réel.`
    );
  }
  if (hasDia && Math.abs(dRatio - 1) > 1e-4) {
    if (dRatio > 1) {
      warnings.push(
        `Diamètre cible $D_2 > D_1$ ($D_2/D_1 = ${dRatio.toFixed(3)}$) : il n’est pas physiquement possible d’usiner une roue vers un diamètre plus grand sans changer de corps de pompe.`
      );
    } else if (dRatio < 0.85) {
      warnings.push(
        `Rognage important ($D_2/D_1 = ${dRatio.toFixed(3)} < 0{,}85$, soit $> 15\\,\\%$ de réduction) : la loi d’affinité sur le rognage devient imprécise et le rendement $\\eta$ chute sensiblement.`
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
  // En similitude de vitesse pure, NPSHr varie comme (N2/N1)^2. Lors d'un rognage de roue (D2 < D1),
  // la réduction du diamètre tend à augmenter le NPSHr réel : il ne faut jamais le minorer par (D2/D1)^2.
  const npshScale = Math.pow(nRatio, 2);
  if (hasDia && dRatio < 1 - 1e-4) {
    warnings.push(
      '$\\mathrm{NPSH}_r$ après rognage : à confirmer par la courbe constructeur (le rognage ne diminue pas le $\\mathrm{NPSH}_r$ requis).'
    );
  }

  assumptions.push(
    `Rapport de vitesse appliqué : $N_2/N_1 = ${nRatio.toFixed(3)}$ (${targetSpeedRpm} / ${study.ratedSpeedRpm} tr/min).`
  );
  if (hasDia) {
    assumptions.push(
      trimmingModel === 'constant_width_trim'
        ? `Rognage à largeur de sortie $b_2$ constante ($D_2/D_1 = ${dRatio.toFixed(3)}$) : $Q \\propto (N_2/N_1)(D_2/D_1)$, $H \\propto (N_2/N_1)^2(D_2/D_1)^2$, $P \\propto (N_2/N_1)^3(D_2/D_1)^3$, $\\mathrm{NPSH}_r$ non minoré par $D_2/D_1$.`
        : `Similitude géométrique complète 3D ($D_2/D_1 = ${dRatio.toFixed(3)}$) : $Q \\propto (N_2/N_1)(D_2/D_1)^3$, $H \\propto (N_2/N_1)^2(D_2/D_1)^2$, $P \\propto (N_2/N_1)^3(D_2/D_1)^5$, $\\mathrm{NPSH}_r$ non minoré par $D_2/D_1$.`
    );
  }
  assumptions.push(
    'Hypothèse de similitude : le rendement hydraulique $\\eta_h$ est supposé conservé aux points homologues pour de faibles variations, et le fluide reste identique sans cavitation.'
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

export function combinePumpsSeries(
  studyA: PumpStudyRecord,
  studyB: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI,
  nSamples = 41
): { points: CombinedPumpPoint[]; warnings: string[] } {
  const analysisA = analyzePumpStudy(studyA, gravity, nSamples);
  const analysisB = analyzePumpStudy(studyB, gravity, nSamples);
  const fitA = analysisA.fitH;
  const fitB = analysisB.fitH;
  const warnings: string[] = [];
  const points: CombinedPumpPoint[] = [];

  if (!fitA || !fitB) {
    warnings.push(
      'Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en série.'
    );
    return { points, warnings };
  }

  const qMin = Math.max(fitA.xMin, fitB.xMin);
  const qMax = Math.min(fitA.xMax, fitB.xMax);
  if (qMax <= qMin) {
    warnings.push(
      'Les plages de débit des deux pompes ne se recouvrent pas : impossible de tracer la série sans extrapolation.'
    );
    return { points, warnings };
  }

  for (let i = 0; i < nSamples; i++) {
    const q = nSamples > 1 ? qMin + ((qMax - qMin) * i) / (nSamples - 1) : qMin;
    const h =
      evaluatePolynomial(fitA.coefficients, q) + evaluatePolynomial(fitB.coefficients, q);
    points.push({ q, h });
  }

  warnings.push(
    `Association en série calculée strictement sur le domaine de débit commun [${qMin.toFixed(2)} ; ${qMax.toFixed(2)}]. Vérifiez la tenue en pression des corps de pompe en aval.`
  );
  return { points, warnings };
}

export function combinePumpsParallel(
  studyA: PumpStudyRecord,
  studyB: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI,
  nSamples = 41
): { points: CombinedPumpPoint[]; warnings: string[] } {
  const analysisA = analyzePumpStudy(studyA, gravity, nSamples);
  const analysisB = analyzePumpStudy(studyB, gravity, nSamples);
  const fitA = analysisA.fitH;
  const fitB = analysisB.fitH;
  const warnings: string[] = [];
  const points: CombinedPumpPoint[] = [];

  if (!fitA || !fitB) {
    warnings.push(
      'Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en parallèle.'
    );
    return { points, warnings };
  }

  const sampleInverse = (fit: PolynomialFit, hTarget: number): number | null => {
    const hMinQ = evaluatePolynomial(fit.coefficients, fit.xMin);
    const hMaxQ = evaluatePolynomial(fit.coefficients, fit.xMax);
    const hHigh = Math.max(hMinQ, hMaxQ);
    const hLow = Math.min(hMinQ, hMaxQ);
    if (hTarget > hHigh) return 0;
    if (hTarget < hLow) return null;

    let bestQ = fit.xMin;
    let bestErr = Infinity;
    for (let i = 0; i <= 120; i++) {
      const qv = fit.xMin + ((fit.xMax - fit.xMin) * i) / 120;
      const hv = evaluatePolynomial(fit.coefficients, qv);
      const err = Math.abs(hv - hTarget);
      if (err < bestErr) {
        bestErr = err;
        bestQ = qv;
      }
    }
    return bestQ;
  };

  const hA0 = evaluatePolynomial(fitA.coefficients, fitA.xMin);
  const hA1 = evaluatePolynomial(fitA.coefficients, fitA.xMax);
  const hB0 = evaluatePolynomial(fitB.coefficients, fitB.xMin);
  const hB1 = evaluatePolynomial(fitB.coefficients, fitB.xMax);
  const hMin = Math.max(Math.min(hA0, hA1), Math.min(hB0, hB1));
  const hMax = Math.max(hA0, hA1, hB0, hB1);

  if (hMax <= hMin) {
    warnings.push('Impossible d’établir une plage de hauteur commune valide pour les deux pompes.');
    return { points, warnings };
  }

  for (let i = 0; i < nSamples; i++) {
    const hTarget = nSamples > 1 ? hMin + ((hMax - hMin) * i) / (nSamples - 1) : hMin;
    const q1 = sampleInverse(fitA, hTarget);
    const q2 = sampleInverse(fitB, hTarget);
    if (q1 !== null && q2 !== null) {
      points.push({ q: q1 + q2, h: hTarget });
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

