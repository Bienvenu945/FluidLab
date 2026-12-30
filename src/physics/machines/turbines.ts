import { DEFAULT_GRAVITY_SI } from '../calculations/engine';

export type TurbineType = 'pelton' | 'francis' | 'kaplan';
export type MicroHydroType = 'turgo' | 'banki';

export interface VelocityTriangle {
  u1Ms: number;
  c1Ms: number;
  w1Ms: number;
  cu1Ms: number;
  cm1Ms: number;
  alpha1Deg: number;
  u2Ms: number;
  c2Ms: number;
  w2Ms: number;
  cu2Ms: number;
  cm2Ms: number;
  beta2Deg: number;
}

export interface PeltonGrevesseDetails {
  wheelToJetNominalRatio: number;
  wheelToJetActiveRatio: number;
  jetDiameterMm: number;
  jetSectionCm2: number;
  devAngleAlphaDeg: number;
  uOptMs: number;
  specificWorkJKg: number;
  bucketDimsMm: {
    M: number;
    N: number;
    P: number;
  };
}

export interface FrancisGrevesseDetails {
  draftTubeAreaRatio: number;
  diffuserExitVelMs: number;
  draftTubeRecoveryJKg: number;
  draftTubeRecoveryKw: number;
  suctionDepressionKpa: number;
  runnerExitAbsPressureKpa: number;
}

export interface KaplanGrevesseDetails {
  annularAreaM2: number;
  annularVelMs: number;
}

export interface TurbineCommonMetrics {
  type: TurbineType;
  qM3s: number;
  qMaxM3s: number;
  headNetM: number;
  conduitLossM: number;
  grossHeadM: number;
  usefulHeadM: number;
  speedRpm: number;
  runawaySpeedRpm: number;
  hydraulicPowerGrossKw: number;
  hydraulicPowerKw: number;
  eulerPowerKw: number;
  hydraulicLossesKw: number;
  mechanicalLossesKw: number;
  totalLossesKw: number;
  shaftPowerKw: number;
  hydraulicEfficiencyPercent: number;
  mechanicalEfficiencyPercent: number;
  efficiencyPercent: number;
  installEfficiencyPercent: number;
  torqueNm: number;
  nqMetric: number;
  nsKwMetric: number;
  thomaSigmaPlant: number;
  thomaSigmaCritical: number;
  cavitationSafe: boolean;
  eulerHeadM: number;
  triangle: VelocityTriangle;
  efficiencyCurve: Array<{
    openingPct: number;
    qM3s: number;
    shaftPowerKw: number;
    efficiencyPercent: number;
  }>;
  hillGrid: {
    xValues: number[]; // Q (m3/s)
    yValues: number[]; // N (rpm)
    zGrid: number[][]; // eta (%)
  };
  peltonDetails?: PeltonGrevesseDetails;
  francisDetails?: FrancisGrevesseDetails;
  kaplanDetails?: KaplanGrevesseDetails;
  warnings: string[];
}

export interface GrevesseNsRangeRow {
  id: string;
  family: TurbineType;
  labelFr: string;
  configurationFr: string;
  nsMin: number;
  nsMax: number | null;
  headGuideFr: string;
}

/**
 * Tableau exact du choix des turbines hydrauliques selon la vitesse spécifique n_s (kW)
 * Source : Grévesse, Mécanique Appliquée, Imprimerie Saint-Paul (1985), pp. 161 & 182.
 */
export const GREVESSE_NS_CLASSIFICATION_TABLE: GrevesseNsRangeRow[] = [
  {
    id: 'pelton_1r_1j',
    family: 'pelton',
    labelFr: 'Pelton lente',
    configurationFr: '1 roue, 1 jet',
    nsMin: 2,
    nsMax: 31,
    headGuideFr: 'Haute chute (H > 300 m)',
  },
  {
    id: 'pelton_2r1j_1r2j',
    family: 'pelton',
    labelFr: 'Pelton moyenne',
    configurationFr: '2 roues, 1 jet ou 1 roue, 2 jets',
    nsMin: 31,
    nsMax: 44,
    headGuideFr: 'Haute chute (H > 300 m)',
  },
  {
    id: 'pelton_2r_2j',
    family: 'pelton',
    labelFr: 'Pelton multiple',
    configurationFr: '2 roues, 2 jets (ou 1 roue 4 jets vert.)',
    nsMin: 44,
    nsMax: 62,
    headGuideFr: 'H > 160–300 m (recouvrement Francis)',
  },
  {
    id: 'francis_normale_1r',
    family: 'francis',
    labelFr: 'Francis normale',
    configurationFr: '1 roue',
    nsMin: 50,
    nsMax: 250,
    headGuideFr: 'Moyenne chute (20 < H < 300 m)',
  },
  {
    id: 'francis_normale_2r',
    family: 'francis',
    labelFr: 'Francis normale',
    configurationFr: '2 roues',
    nsMin: 250,
    nsMax: 352,
    headGuideFr: 'Moyenne à basse chute',
  },
  {
    id: 'francis_rapide_1r',
    family: 'francis',
    labelFr: 'Francis rapide',
    configurationFr: '1 roue',
    nsMin: 250,
    nsMax: 400,
    headGuideFr: 'Moyenne à basse chute',
  },
  {
    id: 'francis_normale_4r',
    family: 'francis',
    labelFr: 'Francis normale',
    configurationFr: '4 roues',
    nsMin: 352,
    nsMax: 500,
    headGuideFr: 'Basse/moyenne chute à fort débit',
  },
  {
    id: 'francis_rapide_4r',
    family: 'francis',
    labelFr: 'Francis rapide',
    configurationFr: '4 roues',
    nsMin: 400,
    nsMax: 800,
    headGuideFr: 'Basse chute à fort débit',
  },
  {
    id: 'kaplan',
    family: 'kaplan',
    labelFr: 'Kaplan (hélice)',
    configurationFr: '1 roue axiale à double réglage',
    nsMin: 500,
    nsMax: null,
    headGuideFr: 'Basse chute (H < 20–40 m)',
  },
];

export interface TurbineSelectionRecommendation {
  recommendedType: TurbineType;
  subConfigFr: string;
  headDomainFr: string;
  alternatives: TurbineType[];
  hydraulicPowerKw: number;
  estimatedShaftPowerKw: number;
  nqMetric: number;
  nsKwMetric: number;
  nominalSpeedUsedRpm: number;
  matchingRowIds: string[];
  microHydroNoteFr?: string;
  rationaleFr: string;
  sourceCitation: string;
}

/**
 * Recommande la famille et la configuration de turbine hydraulique selon le tableau n_s de Grévesse (p. 182),
 * avec gestion explicite des recouvrements (ex. n_s = 58,6 : Francis normale 1 roue privilégiée sur Pelton 2r2j, p. 183)
 * et détection du domaine micro-centrales (Turgo / Michell-Banki, pp. 184–189).
 */
export function recommendTurbineType(params: {
  headNetM: number;
  flowRateM3s: number;
  speedRpm?: number;
  fluidDensityKgM3?: number;
  gravity?: number;
  referenceEfficiency?: number;
}): TurbineSelectionRecommendation {
  const g = params.gravity ?? DEFAULT_GRAVITY_SI;
  const rho = Math.max(100, params.fluidDensityKgM3 ?? 998.2);
  const H = Math.max(0.5, params.headNetM);
  const Q = Math.max(0.001, params.flowRateM3s);
  const etaRef = Math.max(0.5, Math.min(0.95, params.referenceEfficiency ?? 0.85));

  const N =
    params.speedRpm && params.speedRpm > 0
      ? params.speedRpm
      : H >= 300
        ? 500
        : H >= 150
          ? 600
          : H >= 30
            ? 428.6
            : 214.3;

  const pHydKw = (rho * g * Q * H) / 1000;
  const pRefKw = pHydKw * etaRef;
  const nqMetric = (N * Math.sqrt(Q)) / Math.pow(H, 0.75);
  const nsKwMetric = (N * Math.sqrt(pRefKw)) / Math.pow(H, 1.25);

  const headDomainFr =
    H > 300
      ? `Haute chute ($H_n = ${H.toFixed(1)}\\text{ m} > 300\\text{ m}$) — domaine Pelton`
      : H >= 20
        ? `Chute moyenne ($20 < H_n = ${H.toFixed(1)}\\text{ m} \\le 300\\text{ m}$) — domaine Francis`
        : `Basse chute ($H_n = ${H.toFixed(1)}\\text{ m} < 20\\text{ m}$) — domaine Hélice / Kaplan`;

  const matchingRows = GREVESSE_NS_CLASSIFICATION_TABLE.filter(
    (r) => nsKwMetric >= r.nsMin && (r.nsMax === null || nsKwMetric <= r.nsMax)
  );
  const matchingRowIds = matchingRows.map((r) => r.id);

  let recommendedType: TurbineType;
  let subConfigFr: string;
  const alternatives: TurbineType[] = [];
  let rationaleFr = '';

  if (nsKwMetric < 31) {
    recommendedType = 'pelton';
    subConfigFr = 'Pelton — 1 roue, 1 jet (n_s ∈ [2 ; 31])';
    rationaleFr = `Vitesse spécifique basse ($n_s = ${nsKwMetric.toFixed(1)}$, $n_q = ${nqMetric.toFixed(1)}$) : **Pelton 1 roue, 1 jet** selon le tableau de Grévesse ($n_s \\in [2 ; 31]$, p. 182).`;
  } else if (nsKwMetric <= 44) {
    recommendedType = 'pelton';
    subConfigFr = 'Pelton — 2 roues 1 jet ou 1 roue 2 jets (n_s ∈ [31 ; 44])';
    rationaleFr = `Vitesse spécifique ($n_s = ${nsKwMetric.toFixed(1)}$) : **Pelton 2 roues 1 jet ou 1 roue 2 jets** (Grévesse, p. 182 : $[31 ; 44]$).`;
  } else if (nsKwMetric < 50 || (nsKwMetric <= 62 && H > 300)) {
    recommendedType = 'pelton';
    subConfigFr = 'Pelton — 2 roues, 2 jets (n_s ∈ [44 ; 62])';
    if (nsKwMetric >= 50) alternatives.push('francis');
    rationaleFr = `Vitesse spécifique ($n_s = ${nsKwMetric.toFixed(1)}$) et forte chute ($H_n = ${H.toFixed(1)}\\text{ m}$) : **Pelton 2 roues, 2 jets** (Grévesse, p. 182 : $[44 ; 62]$).`;
  } else if (nsKwMetric <= 250) {
    recommendedType = 'francis';
    subConfigFr = 'Francis normale — 1 roue (n_s ∈ [50 ; 250])';
    if (nsKwMetric <= 62) {
      alternatives.push('pelton');
      rationaleFr = `Zone de recouvrement ($n_s = ${nsKwMetric.toFixed(1)} \\in [50 ; 62]$) : **Francis normale 1 roue** préférée à une Pelton 2 roues 2 jets plus coûteuse et encombrante (Grévesse, Ex. 2 p. 183).`;
    } else {
      rationaleFr = `Vitesse spécifique intermédiaire ($n_s = ${nsKwMetric.toFixed(1)}$, $n_q = ${nqMetric.toFixed(1)}$) : **Francis normale 1 roue** (Grévesse, p. 182 : $[50 ; 250]$).`;
    }
  } else if (nsKwMetric <= 352) {
    recommendedType = 'francis';
    subConfigFr = 'Francis normale (2 roues) ou Francis rapide (1 roue) — [250 ; 352]';
    rationaleFr = `Vitesse spécifique ($n_s = ${nsKwMetric.toFixed(1)}$) : **Francis normale (2 roues) ou Francis rapide (1 roue)** selon le tableau de Grévesse ($[250 ; 352]$, p. 182).`;
  } else if (nsKwMetric <= 400) {
    recommendedType = 'francis';
    subConfigFr = 'Francis rapide (1 roue) ou Francis normale (4 roues) — [352 ; 400]';
    rationaleFr = `Vitesse spécifique ($n_s = ${nsKwMetric.toFixed(1)}$) : **Francis rapide 1 roue** ou Francis normale 4 roues (Grévesse, p. 182).`;
  } else if (nsKwMetric < 500) {
    recommendedType = 'francis';
    subConfigFr = 'Francis normale ou rapide (4 roues) — [400 ; 500]';
    alternatives.push('kaplan');
    rationaleFr = `Forte débitance ($n_s = ${nsKwMetric.toFixed(1)}$) : **Francis rapide/normale multi-roues** (Grévesse, p. 182), proche du domaine Kaplan ($\\ge 500$).`;
  } else {
    recommendedType = 'kaplan';
    subConfigFr = 'Kaplan / hélice à double réglage — n_s ∈ [500 ; 1000+]';
    if (nsKwMetric <= 800 && H >= 20) alternatives.push('francis');
    rationaleFr = `Vitesse spécifique élevée ($n_s = ${nsKwMetric.toFixed(1)}$, $n_q = ${nqMetric.toFixed(1)}$) : **turbine axiale Kaplan à double réglage** (Grévesse, p. 182 : $n_s \\in [500 ; 1000\\text{ et plus}]$).`;
  }

  let microHydroNoteFr: string | undefined;
  if (pRefKw <= 2000) {
    const hints: string[] = [];
    if (H >= 15) {
      hints.push('Turgo (jet oblique, $D/d \\ge 4$ offrant une vitesse doublée face à une Pelton)');
    }
    if (H >= 1 && H <= 200 && Q >= 0.02 && Q <= 7) {
      hints.push('Michell–Banki à double impulsion radiale ($\\eta = 80\\text{–}88\\,\\%$, distributeur $1/3 + 2/3$)');
    }
    if (hints.length > 0) {
      microHydroNoteFr = `Puissance compatible micro-centrale ($${pRefKw.toFixed(0)}\\text{ kW} \\le 2\\,000\\text{ kW}$, Grévesse pp. 184–189) : envisagez aussi ${hints.join(' ou ')}.`;
    }
  }

  return {
    recommendedType,
    subConfigFr,
    headDomainFr,
    alternatives,
    hydraulicPowerKw: pHydKw,
    estimatedShaftPowerKw: pRefKw,
    nqMetric,
    nsKwMetric,
    nominalSpeedUsedRpm: N,
    matchingRowIds,
    microHydroNoteFr,
    rationaleFr,
    sourceCitation:
      'Grévesse (Mécanique Appliquée, pp. 146–191) ; White (Ch. 11) ; Çengel & Cimbala (Ch. 14) ; Comolet (T.2)',
  };
}

// ============================================================================
// 1. TURBINE PELTON (ACTION, JET LIBRE — GRÉVESSE PP. 161–169, 185)
// ============================================================================

export interface PeltonSpec {
  headNetM: number;
  conduitLossM?: number; // Y/g (pertes conduite forcée, optionnel — Grévesse p. 157)
  wheelDiameterMm: number; // D diamètre Pelton
  nozzleMaxDiameterMm: number; // d_max du jet
  jetCount: number; // 1..6 (≤ 2 axe horizontal, ≤ 4 axe vertical à 90°)
  needleOpeningPercent: number; // 5..100 %
  deflectorCutPercent: number; // 0..100 % (étrier-écran déflecteur)
  speedRpm: number;
  nozzleVelocityCoeffCv: number; // typiquement 0.97..0.99
  bucketExitAngleDeg: number; // beta2 = 180° - alpha ; Grévesse alpha = 5°..10° => beta2 = 170°..175°
  bucketFrictionCoeff: number; // psi ~ 0.88..0.95
  mechanicalEfficiencyPercent: number; // eta_m (~98 % chez Grévesse p. 158)
  fluidDensityKgM3: number;
}

// ============================================================================
// 2. TURBINE FRANCIS & DIFFUSEUR (GRÉVESSE PP. 169–177)
// ============================================================================

export interface FrancisSpec {
  headNetM: number;
  conduitLossM?: number;
  runnerInletDiameterMm: number; // D1
  runnerOutletRatio: number; // D2 / D1 (~ 0.65..0.95)
  distributorHeightRatio: number; // b0 / D1 (~ 0.15..0.38)
  guideVaneOpeningPercent: number; // 15..100 % (nominal design = 82 %)
  speedRpm: number;
  mechanicalEfficiencyPercent: number;
  suctionHeightM: number; // H_AV (H_s) above tailwater
  draftTubeAreaRatio?: number; // S3 / S2 (Grévesse p. 174 exemple : 1.5)
  fluidDensityKgM3: number;
  pAtmKpa: number;
  vaporPressureKpa: number;
}

/**
 * Calcul analytique direct du diffuseur Francis selon Grévesse (pp. 172–174) :
 * W_{2-3} = g·H_AV + (v_2² - v_3²)/2 ; (p_a - p_2)/ρ = v_2²/2 + g·H_AV - Y_{2-3} (avec Y_{2-3} = v_3²/2).
 */
export function evaluateFrancisDraftTube(params: {
  runnerExitVelMs: number;
  suctionHeightM: number;
  areaRatioS3S2?: number;
  pAtmKpa?: number;
  fluidDensityKgM3?: number;
  gravity?: number;
}): {
  diffuserExitVelMs: number;
  recoveryJKg: number;
  exitLossJKg: number;
  suctionDepressionKpa: number;
  runnerExitAbsPressureKpa: number;
} {
  const g = params.gravity ?? DEFAULT_GRAVITY_SI;
  const rho = Math.max(100, params.fluidDensityKgM3 ?? 998.2);
  const pAtmKpa = params.pAtmKpa ?? 101.325;
  const areaRatio = Math.max(1.0, params.areaRatioS3S2 ?? 1.5);
  const v2 = Math.max(0, params.runnerExitVelMs);
  const v3 = v2 / areaRatio;
  const exitLossJKg = 0.5 * v3 * v3;
  const recoveryJKg = g * params.suctionHeightM + 0.5 * (v2 * v2 - v3 * v3);
  const dpOverRho = 0.5 * v2 * v2 + g * params.suctionHeightM - exitLossJKg;
  const suctionDepressionKpa = (rho * dpOverRho) / 1000;
  const runnerExitAbsPressureKpa = Math.max(0.5, pAtmKpa - suctionDepressionKpa);
  return {
    diffuserExitVelMs: v3,
    recoveryJKg,
    exitLossJKg,
    suctionDepressionKpa,
    runnerExitAbsPressureKpa,
  };
}

// ============================================================================
// 3. TURBINE KAPLAN (AXIALE DOUBLE RÉGLAGE — GRÉVESSE PP. 178–182)
// ============================================================================

export interface KaplanSpec {
  headNetM: number;
  conduitLossM?: number;
  runnerDiameterMm: number; // D_ext
  hubRatio: number; // D_moy / D_ext (~0.35..0.55)
  guideVaneOpeningPercent: number; // 15..100 %
  bladePitchDeg: number; // beta_p: 8..34 deg
  conjugateCamEnabled: boolean; // True = Kaplan double réglage ; False = Hélice fixe
  speedRpm: number;
  mechanicalEfficiencyPercent: number;
  suctionHeightM: number;
  fluidDensityKgM3: number;
  pAtmKpa: number;
  vaporPressureKpa: number;
}

// ============================================================================
// 4. MICRO-CENTRALES HYDRO-ÉLECTRIQUES : TURGO & MICHELL-BANKI (GRÉVESSE PP. 184–189)
// ============================================================================

export type BankiAdmissionMode = '1/3' | '2/3' | '3/3';
export type BankiDrumLengthClass = 'court' | 'moyen' | 'long';

export interface MicroHydroSpec {
  type: MicroHydroType;
  headNetM: number;
  flowRateM3s: number;
  wheelDiameterMm: number;
  speedRpm: number;
  // Turgo parameters
  turgoJets?: number;
  turgoCv?: number;
  // Michell-Banki parameters
  bankiAdmission?: BankiAdmissionMode;
  bankiDrumClass?: BankiDrumLengthClass;
  fluidDensityKgM3?: number;
}

export interface MicroHydroMetrics {
  type: MicroHydroType;
  headNetM: number;
  qEffectiveM3s: number;
  hydraulicPowerKw: number;
  shaftPowerKw: number;
  efficiencyPercent: number;
  nsKwMetric: number;
  torqueNm: number;
  peripheralSpeedMs: number;
  jetSpeedMs: number;
  wheelToJetRatio?: number;
  jetDiameterMm?: number;
  peltonSpeedAdvantageRatio?: number;
  firstImpulsePowerKw?: number;
  secondImpulsePowerKw?: number;
  warnings: string[];
}

export function evaluateMicroHydroTurbine(
  spec: MicroHydroSpec,
  gravity = DEFAULT_GRAVITY_SI
): MicroHydroMetrics {
  const warnings: string[] = [];
  const rho = Math.max(100, spec.fluidDensityKgM3 ?? 998.2);
  const Hn = Math.max(1, spec.headNetM);
  const D = Math.max(0.08, spec.wheelDiameterMm / 1000);
  const rpm = Math.max(30, spec.speedRpm);
  const u = (Math.PI * D * rpm) / 60;
  const omega = (2 * Math.PI * rpm) / 60;

  if (spec.type === 'turgo') {
    const nJets = Math.max(1, Math.min(2, Math.round(spec.turgoJets ?? 1)));
    const cv = Math.max(0.9, Math.min(0.995, spec.turgoCv ?? 0.98));
    const v3 = cv * Math.sqrt(2 * gravity * Hn);
    const q = Math.max(0.002, spec.flowRateM3s);
    const jetAreaPerNozzle = q / (nJets * v3);
    const dJetMm = Math.sqrt((4 * jetAreaPerNozzle) / Math.PI) * 1000;
    const wheelToJetRatio = spec.wheelDiameterMm / Math.max(1, dJetMm);
    const phi = v3 > 0 ? u / v3 : 0;
    const offSpeed = Math.abs(phi - 0.48);
    const etaFrac = Math.max(0.45, Math.min(0.87, 0.86 - 0.9 * offSpeed * offSpeed));

    const pHydKw = (rho * gravity * q * Hn) / 1000;
    const pShaftKw = pHydKw * etaFrac;
    const torqueNm = omega > 0 ? (pShaftKw * 1000) / omega : 0;
    const nsKwMetric = (rpm * Math.sqrt(pShaftKw)) / Math.pow(Hn, 1.25);
    // D_pelton_min = 9 * dJet -> speed advantage ratio
    const peltonMinDiamMm = 9 * dJetMm;
    const peltonSpeedAdvantageRatio = peltonMinDiamMm / Math.max(1, spec.wheelDiameterMm);

    if (wheelToJetRatio < 4) {
      warnings.push(
        `Rapport $D/d = ${wheelToJetRatio.toFixed(2)} < 4$ (critère minimal Turgo, Grévesse p. 185) : augmentez $D$ ou utilisez $2$ jets.`
      );
    }
    if (offSpeed > 0.14) {
      warnings.push(
        `Rapport $U/v_3 = ${phi.toFixed(2)}$ éloigné de $0{,}48\\text{–}0{,}50$ : vitesse optimale $\\approx ${Math.round((60 * 0.48 * v3) / (Math.PI * D))}\\text{ tr/min}$.`
      );
    }

    return {
      type: 'turgo',
      headNetM: Hn,
      qEffectiveM3s: q,
      hydraulicPowerKw: pHydKw,
      shaftPowerKw: pShaftKw,
      efficiencyPercent: etaFrac * 100,
      nsKwMetric,
      torqueNm,
      peripheralSpeedMs: u,
      jetSpeedMs: v3,
      wheelToJetRatio,
      jetDiameterMm: dJetMm,
      peltonSpeedAdvantageRatio,
      warnings,
    };
  }

  // Michell-Banki (Crossflow — Grévesse pp. 186–189)
  const admission = spec.bankiAdmission ?? '3/3';
  const admissionFrac = admission === '1/3' ? 1 / 3 : admission === '2/3' ? 2 / 3 : 1;
  const drumClass = spec.bankiDrumClass ?? 'moyen';
  const baseEta = drumClass === 'court' ? 0.8 : drumClass === 'moyen' ? 0.85 : 0.88;
  // Flat efficiency curve from 1/3 to 3/3 admission thanks to compartmented distributor
  const admissionPenalty = admission === '1/3' ? 0.02 : admission === '2/3' ? 0.008 : 0;
  const v3 = 0.96 * Math.sqrt(2 * gravity * Hn);
  const phi = v3 > 0 ? u / v3 : 0;
  const offSpeedPenalty = Math.min(0.25, 0.7 * Math.pow(phi - 0.48, 2));
  const etaFrac = Math.max(0.45, baseEta - admissionPenalty - offSpeedPenalty);

  const qEff = Math.max(0.005, spec.flowRateM3s) * admissionFrac;
  const pHydKw = (rho * gravity * qEff * Hn) / 1000;
  const pShaftKw = pHydKw * etaFrac;
  const torqueNm = omega > 0 ? (pShaftKw * 1000) / omega : 0;
  const nsKwMetric = (rpm * Math.sqrt(pShaftKw)) / Math.pow(Hn, 1.25);

  if (Hn > 200) {
    warnings.push(
      `Chute $H_n = ${Hn.toFixed(1)}\\text{ m} > 200\\text{ m}$ (limite usuelle Michell–Banki, Grévesse p. 188) : préférez Pelton ou Turgo.`
    );
  }
  if (qEff < 0.02 || qEff > 7) {
    warnings.push(
      `Débit ${qEff.toFixed(3)} m³/s hors plage typique Michell–Banki [0,02 ; 7] m³/s (Grévesse p. 188).`
    );
  }
  if (pShaftKw > 1000) {
    warnings.push(
      `Puissance ${pShaftKw.toFixed(0)} kW > 1 000 kW (plafond usuel Michell–Banki, Grévesse p. 188).`
    );
  }
  if (rpm < 50 || rpm > 2000) {
    warnings.push(`Vitesse ${rpm.toFixed(0)} tr/min hors plage usuelle [50 ; 2000] tr/min.`);
  }

  return {
    type: 'banki',
    headNetM: Hn,
    qEffectiveM3s: qEff,
    hydraulicPowerKw: pHydKw,
    shaftPowerKw: pShaftKw,
    efficiencyPercent: etaFrac * 100,
    nsKwMetric,
    torqueNm,
    peripheralSpeedMs: u,
    jetSpeedMs: v3,
    firstImpulsePowerKw: pShaftKw * 0.72,
    secondImpulsePowerKw: pShaftKw * 0.28,
    warnings,
  };
}

// ============================================================================
// 5. ÉVALUATEURS DÉTERMINISTES PELTON / FRANCIS / KAPLAN (COURBES & COLLINES)
// ============================================================================

export function evaluatePeltonTurbine(
  spec: PeltonSpec,
  gravity = DEFAULT_GRAVITY_SI
): TurbineCommonMetrics {
  if (!Number.isFinite(spec.headNetM) || spec.headNetM <= 0) {
    throw new RangeError('La chute nette H_n doit être strictement positive (> 0 m).');
  }
  if (!Number.isFinite(spec.fluidDensityKgM3) || spec.fluidDensityKgM3 <= 0) {
    throw new RangeError('La masse volumique ρ doit être strictement positive (> 0 kg/m³).');
  }
  if (!Number.isFinite(spec.speedRpm) || spec.speedRpm <= 0) {
    throw new RangeError('La vitesse de rotation N doit être strictement positive (> 0 tr/min).');
  }

  const warnings: string[] = [];
  const rho = spec.fluidDensityKgM3;
  const Hn = spec.headNetM;
  const conduitLossM = Math.max(0, spec.conduitLossM ?? 0);
  const grossHeadM = Hn + conduitLossM;
  const D = Math.max(0.1, spec.wheelDiameterMm / 1000);
  const dMax = Math.max(0.005, spec.nozzleMaxDiameterMm / 1000);
  const nJets = Math.max(1, Math.min(6, Math.round(spec.jetCount)));
  const openFrac = Math.max(0.02, Math.min(1, spec.needleOpeningPercent / 100));
  const defFrac = Math.max(0, Math.min(1, spec.deflectorCutPercent / 100));
  const rpm = spec.speedRpm;
  const cv = Math.max(0.85, Math.min(1, spec.nozzleVelocityCoeffCv));
  const clampedBeta2 = Math.max(130, Math.min(176, spec.bucketExitAngleDeg));
  const beta2Rad = (clampedBeta2 * Math.PI) / 180;
  const psi = Math.max(0.7, Math.min(1, spec.bucketFrictionCoeff));
  const etaM = Math.max(0.7, Math.min(0.995, spec.mechanicalEfficiencyPercent / 100));

  const computeAt = (opFrac: number, rpmVal: number, defCutFrac: number) => {
    const nozzleQuality = 1 - 0.14 * Math.pow(1 - opFrac, 2);
    const c1Ideal = cv * Math.sqrt(2 * gravity * Hn);
    const c1 = c1Ideal * Math.sqrt(nozzleQuality);
    const areaMax = nJets * ((Math.PI * dMax * dMax) / 4);
    const qMax = areaMax * c1Ideal;
    const q = areaMax * c1 * opFrac;
    const u = (Math.PI * D * rpmVal) / 60;
    const w1 = c1 - u;
    const w2 = psi * w1;
    const cu1 = c1;
    const cu2 = u + w2 * Math.cos(beta2Rad);
    const eulerHead = Math.max(0, (u * (cu1 - cu2)) / gravity);
    const pHydKw = (rho * gravity * q * Hn) / 1000;
    const qWheel = q * (1 - defCutFrac);
    const pEulerKw = (rho * gravity * qWheel * eulerHead) / 1000;
    const hydLossKw = Math.max(0, pHydKw - pEulerKw);
    const mechLossKw = pEulerKw * (1 - etaM);
    const pShaftKw = Math.max(0, pEulerKw - mechLossKw);
    const etaPct = pHydKw > 0 ? (pShaftKw / pHydKw) * 100 : 0;
    return {
      c1,
      u,
      w1,
      w2,
      cu1,
      cu2,
      q,
      qMax,
      eulerHead,
      pHydKw,
      pEulerKw,
      hydLossKw,
      mechLossKw,
      pShaftKw,
      etaPct,
    };
  };

  const cur = computeAt(openFrac, rpm, defFrac);
  const omega = (2 * Math.PI * rpm) / 60;
  const torqueNm = omega > 0 ? (cur.pShaftKw * 1000) / omega : 0;
  const nqMetric = (rpm * Math.sqrt(cur.q)) / Math.pow(Hn, 0.75);
  const nsKwMetric = (rpm * Math.sqrt(Math.max(0, cur.pShaftKw))) / Math.pow(Hn, 1.25);
  const runawaySpeedRpm = (60 * 0.92 * cur.c1) / (Math.PI * D);

  const dEffMm = spec.nozzleMaxDiameterMm * Math.sqrt(openFrac);
  const wheelToJetNominalRatio = spec.wheelDiameterMm / Math.max(1, spec.nozzleMaxDiameterMm);
  const wheelToJetActiveRatio = spec.wheelDiameterMm / Math.max(1, dEffMm);
  const cm2 = cur.w2 * Math.sin(beta2Rad);
  const c2 = Math.hypot(cur.cu2, cm2);
  const specificWorkJKg = 0.5 * (cur.c1 * cur.c1 - c2 * c2);

  const phi = cur.c1 > 0 ? cur.u / cur.c1 : 0;
  if (phi < 0.35 || phi > 0.58) {
    warnings.push(
      `Rapport périphérique $U/v_3 = ${phi.toFixed(2)}$ éloigné de l’optimum théorique $0{,}50$ ($[0{,}44\\, ; 0{,}50]$) : ajustez $n$ ou le diamètre $D$.`
    );
  }
  if (wheelToJetNominalRatio < 9) {
    warnings.push(
      `Rapport critique $D/d = ${wheelToJetNominalRatio.toFixed(1)} < 9$ (Grévesse, p. 185) : risque d’interférence du jet sur les augets ; augmentez $D$ ou envisagez une turbine Turgo ($D/d \\ge 4$).`
    );
  }
  if (nJets > 2) {
    warnings.push(
      `Configuration à ${nJets} jets : arbre vertical requis pour éviter l’interférence des jets retombants (Grévesse, pp. 167–168 : ≤ 2 jets à axe horizontal, jusqu’à 4 jets à 90° à axe vertical).`
    );
  }
  if (spec.deflectorCutPercent > 5) {
    warnings.push(
      `Déflecteur (étrier-écran) engagé à ${spec.deflectorCutPercent.toFixed(0)} % : déviation du jet hors augets pendant la fermeture lente de l’aiguille (protection anti-coup de bélier, Grévesse p. 166).`
    );
  }

  const efficiencyCurve: TurbineCommonMetrics['efficiencyCurve'] = [];
  for (let i = 0; i < 20; i++) {
    const oPct = 5 + (95 * i) / 19;
    const m = computeAt(oPct / 100, rpm, defFrac);
    efficiencyCurve.push({
      openingPct: oPct,
      qM3s: m.q,
      shaftPowerKw: m.pShaftKw,
      efficiencyPercent: m.etaPct,
    });
  }

  const xValues = Array.from({ length: 13 }, (_, i) => cur.qMax * (0.1 + (0.9 * i) / 12));
  const nOpt = (60 * 0.48 * cur.c1) / (Math.PI * D);
  const yValues = Array.from({ length: 11 }, (_, j) => nOpt * (0.55 + (0.9 * j) / 10));
  const zGrid = yValues.map((nRow) =>
    xValues.map((qCol) => {
      const m = computeAt(cur.qMax > 0 ? qCol / cur.qMax : 0.5, nRow, 0);
      return Math.round(m.etaPct * 100) / 100;
    })
  );

  const hydraulicEfficiencyPercent = cur.pHydKw > 0 ? (cur.pEulerKw / cur.pHydKw) * 100 : 0;
  const hydraulicPowerGrossKw = (rho * gravity * cur.q * grossHeadM) / 1000;
  const installEfficiencyPercent =
    hydraulicPowerGrossKw > 0 ? (cur.pShaftKw / hydraulicPowerGrossKw) * 100 : cur.etaPct;
  const usefulHeadM = (Hn * cur.etaPct) / 100;

  return {
    type: 'pelton',
    qM3s: cur.q,
    qMaxM3s: cur.qMax,
    headNetM: Hn,
    conduitLossM,
    grossHeadM,
    usefulHeadM,
    speedRpm: rpm,
    runawaySpeedRpm,
    hydraulicPowerGrossKw,
    hydraulicPowerKw: cur.pHydKw,
    eulerPowerKw: cur.pEulerKw,
    hydraulicLossesKw: cur.hydLossKw,
    mechanicalLossesKw: cur.mechLossKw,
    totalLossesKw: cur.hydLossKw + cur.mechLossKw,
    shaftPowerKw: cur.pShaftKw,
    hydraulicEfficiencyPercent,
    mechanicalEfficiencyPercent: etaM * 100,
    efficiencyPercent: cur.etaPct,
    installEfficiencyPercent,
    torqueNm,
    nqMetric,
    nsKwMetric,
    thomaSigmaPlant: 0,
    thomaSigmaCritical: 0,
    cavitationSafe: true,
    eulerHeadM: cur.eulerHead,
    triangle: {
      u1Ms: cur.u,
      c1Ms: cur.c1,
      w1Ms: Math.abs(cur.w1),
      cu1Ms: cur.cu1,
      cm1Ms: 0,
      alpha1Deg: 0,
      u2Ms: cur.u,
      c2Ms: c2,
      w2Ms: Math.abs(cur.w2),
      cu2Ms: cur.cu2,
      cm2Ms: cm2,
      beta2Deg: spec.bucketExitAngleDeg,
    },
    efficiencyCurve,
    hillGrid: { xValues, yValues, zGrid },
    peltonDetails: {
      wheelToJetNominalRatio,
      wheelToJetActiveRatio,
      jetDiameterMm: dEffMm,
      jetSectionCm2: (cur.q / Math.max(0.1, cur.c1)) * 1e4,
      devAngleAlphaDeg: 180 - clampedBeta2,
      uOptMs: cur.c1 / 2,
      specificWorkJKg,
      bucketDimsMm: {
        M: 3.0 * dEffMm,
        N: 2.5 * dEffMm,
        P: dEffMm,
      },
    },
    warnings,
  };
}

export function evaluateFrancisTurbine(
  spec: FrancisSpec,
  gravity = DEFAULT_GRAVITY_SI
): TurbineCommonMetrics {
  if (!Number.isFinite(spec.headNetM) || spec.headNetM <= 0) {
    throw new RangeError('La chute nette H_n doit être strictement positive (> 0 m).');
  }
  if (!Number.isFinite(spec.fluidDensityKgM3) || spec.fluidDensityKgM3 <= 0) {
    throw new RangeError('La masse volumique ρ doit être strictement positive (> 0 kg/m³).');
  }
  if (!Number.isFinite(spec.speedRpm) || spec.speedRpm <= 0) {
    throw new RangeError('La vitesse de rotation N doit être strictement positive (> 0 tr/min).');
  }

  const warnings: string[] = [];
  const rho = spec.fluidDensityKgM3;
  const Hn = spec.headNetM;
  const conduitLossM = Math.max(0, spec.conduitLossM ?? 0);
  const grossHeadM = Hn + conduitLossM;
  const d1 = Math.max(0.15, spec.runnerInletDiameterMm / 1000);
  const r2Ratio = Math.max(0.55, Math.min(1, spec.runnerOutletRatio));
  const b0Ratio = Math.max(0.1, Math.min(0.45, spec.distributorHeightRatio));
  const b0 = d1 * b0Ratio;
  const openPct = Math.max(15, Math.min(100, spec.guideVaneOpeningPercent));
  const rpm = spec.speedRpm;
  const etaM = Math.max(0.75, Math.min(0.995, spec.mechanicalEfficiencyPercent / 100));
  const suctionH = spec.suctionHeightM;
  const areaRatioS3S2 = Math.max(1.0, Math.min(4.0, spec.draftTubeAreaRatio ?? 1.5));
  const pAtm = spec.pAtmKpa;
  const pv = spec.vaporPressureKpa;

  const nominalOpenFrac = 0.82;

  const computeAt = (opPct: number, rpmVal: number) => {
    const opFrac = Math.max(0.15, Math.min(1, opPct / 100));
    const alpha1Deg = 6 + 21 * opFrac;
    const alpha1Rad = (alpha1Deg * Math.PI) / 180;
    const u1 = (Math.PI * d1 * rpmVal) / 60;
    const u2 = u1 * r2Ratio;
    const cJetRef = Math.sqrt(2 * gravity * Hn);
    const cm1 = 0.285 * cJetRef * (opFrac / nominalOpenFrac);
    const cu1 = cm1 / Math.tan(alpha1Rad);
    const c1 = Math.hypot(cm1, cu1);
    const w1 = Math.hypot(cm1, cu1 - u1);
    const qMax = Math.PI * d1 * b0 * (0.285 * cJetRef * (1 / nominalOpenFrac));
    const q = Math.PI * d1 * b0 * cm1;

    const cm2 = cm1 * (1 / Math.max(0.4, r2Ratio * r2Ratio)) * 0.72;
    const uOpt = 0.68 * cJetRef;
    const offOp = 0.36 * Math.pow(opFrac - nominalOpenFrac, 2);
    const offSpd = 0.45 * Math.pow((u1 - uOpt) / Math.max(1, uOpt), 2);
    const etaHyd = Math.max(0.25, 1 - 0.075 - offOp - offSpd);
    const eulerHead = Hn * etaHyd;
    // Résoudre cu2 depuis la loi d'Euler exacte : H_Euler = (U1*cu1 - U2*cu2) / g
    const cu2 = (u1 * cu1 - gravity * eulerHead) / Math.max(0.1, u2);
    const c2 = Math.hypot(cm2, cu2);
    const w2 = Math.hypot(cm2, u2 - cu2);

    const pHydKw = (rho * gravity * q * Hn) / 1000;
    const pEulerKw = (rho * gravity * q * eulerHead) / 1000;
    const hydLossKw = Math.max(0, pHydKw - pEulerKw);
    const mechLossKw = pEulerKw * (1 - etaM);
    const pShaftKw = Math.max(0, pEulerKw - mechLossKw);
    const etaPct = pHydKw > 0 ? (pShaftKw / pHydKw) * 100 : 0;

    return {
      alpha1Deg,
      u1,
      c1,
      w1,
      cu1,
      cm1,
      u2,
      c2,
      w2,
      cu2,
      cm2,
      q,
      qMax,
      eulerHead,
      etaHyd,
      pHydKw,
      pEulerKw,
      hydLossKw,
      mechLossKw,
      pShaftKw,
      etaPct,
    };
  };

  const cur = computeAt(openPct, rpm);
  const omega = (2 * Math.PI * rpm) / 60;
  const torqueNm = omega > 0 ? (cur.pShaftKw * 1000) / omega : 0;
  const nqMetric = (rpm * Math.sqrt(cur.q)) / Math.pow(Hn, 0.75);
  const nsKwMetric = (rpm * Math.sqrt(Math.max(0, cur.pShaftKw))) / Math.pow(Hn, 1.25);

  const baroHead = ((pAtm - pv) * 1000) / (rho * gravity);
  const thomaSigmaPlant = (baroHead - suctionH) / Hn;
  const thomaSigmaCritical = 0.035 + 0.0011 * Math.pow(Math.max(10, nqMetric), 1.4);
  const cavitationSafe = thomaSigmaPlant >= thomaSigmaCritical;

  const dt = evaluateFrancisDraftTube({
    runnerExitVelMs: cur.c2,
    suctionHeightM: suctionH,
    areaRatioS3S2,
    pAtmKpa: pAtm,
    fluidDensityKgM3: rho,
    gravity,
  });
  const draftTubeRecoveryKw = (rho * cur.q * dt.recoveryJKg) / 1000;
  const runawaySpeedRpm = rpm * (1.72 + Math.min(0.45, nqMetric / 260));

  if (!cavitationSafe) {
    warnings.push(
      `Risque de cavitation à l’aspirateur-diffuseur ($\\sigma_{\\text{inst}} = ${thomaSigmaPlant.toFixed(3)} < \\sigma_{\\text{crit}} = ${thomaSigmaCritical.toFixed(3)}$, $p_2 \\approx ${dt.runnerExitAbsPressureKpa.toFixed(1)}\\text{ kPa}$) : abaissez la cote $H_{\\text{AV}}$ sous le bief aval.`
    );
  }
  if (openPct < 40) {
    warnings.push(
      `Charge partielle (${openPct.toFixed(0)} %) : précession de torche dans le diffuseur et chute du rendement.`
    );
  }

  const efficiencyCurve: TurbineCommonMetrics['efficiencyCurve'] = [];
  for (let i = 0; i < 18; i++) {
    const oPct = 15 + (85 * i) / 17;
    const m = computeAt(oPct, rpm);
    efficiencyCurve.push({
      openingPct: oPct,
      qM3s: m.q,
      shaftPowerKw: m.pShaftKw,
      efficiencyPercent: m.etaPct,
    });
  }

  const xValues = Array.from({ length: 13 }, (_, i) => cur.qMax * (0.2 + (0.8 * i) / 12));
  const nDesign = (60 * 0.68 * Math.sqrt(2 * gravity * Hn)) / (Math.PI * d1);
  const yValues = Array.from({ length: 11 }, (_, j) => nDesign * (0.65 + (0.7 * j) / 10));
  const zGrid = yValues.map((nRow) =>
    xValues.map((qCol) => {
      const opApprox = Math.max(15, Math.min(100, (qCol / Math.max(1e-6, cur.qMax)) * 100));
      return Math.round(computeAt(opApprox, nRow).etaPct * 100) / 100;
    })
  );

  const hydraulicPowerGrossKw = (rho * gravity * cur.q * grossHeadM) / 1000;
  const installEfficiencyPercent =
    hydraulicPowerGrossKw > 0 ? (cur.pShaftKw / hydraulicPowerGrossKw) * 100 : cur.etaPct;
  const usefulHeadM = (Hn * cur.etaPct) / 100;

  return {
    type: 'francis',
    qM3s: cur.q,
    qMaxM3s: cur.qMax,
    headNetM: Hn,
    conduitLossM,
    grossHeadM,
    usefulHeadM,
    speedRpm: rpm,
    runawaySpeedRpm,
    hydraulicPowerGrossKw,
    hydraulicPowerKw: cur.pHydKw,
    eulerPowerKw: cur.pEulerKw,
    hydraulicLossesKw: cur.hydLossKw,
    mechanicalLossesKw: cur.mechLossKw,
    totalLossesKw: cur.hydLossKw + cur.mechLossKw,
    shaftPowerKw: cur.pShaftKw,
    hydraulicEfficiencyPercent: cur.etaHyd * 100,
    mechanicalEfficiencyPercent: etaM * 100,
    efficiencyPercent: cur.etaPct,
    installEfficiencyPercent,
    torqueNm,
    nqMetric,
    nsKwMetric,
    thomaSigmaPlant,
    thomaSigmaCritical,
    cavitationSafe,
    eulerHeadM: cur.eulerHead,
    triangle: {
      u1Ms: cur.u1,
      c1Ms: cur.c1,
      w1Ms: cur.w1,
      cu1Ms: cur.cu1,
      cm1Ms: cur.cm1,
      alpha1Deg: cur.alpha1Deg,
      u2Ms: cur.u2,
      c2Ms: cur.c2,
      w2Ms: cur.w2,
      cu2Ms: cur.cu2,
      cm2Ms: cur.cm2,
      beta2Deg: (Math.atan2(cur.cm2, Math.max(0.05, cur.u2 - cur.cu2)) * 180) / Math.PI,
    },
    efficiencyCurve,
    hillGrid: { xValues, yValues, zGrid },
    francisDetails: {
      draftTubeAreaRatio: areaRatioS3S2,
      diffuserExitVelMs: dt.diffuserExitVelMs,
      draftTubeRecoveryJKg: dt.recoveryJKg,
      draftTubeRecoveryKw,
      suctionDepressionKpa: dt.suctionDepressionKpa,
      runnerExitAbsPressureKpa: dt.runnerExitAbsPressureKpa,
    },
    warnings,
  };
}

export function evaluateKaplanTurbine(
  spec: KaplanSpec,
  gravity = DEFAULT_GRAVITY_SI
): TurbineCommonMetrics {
  if (!Number.isFinite(spec.headNetM) || spec.headNetM <= 0) {
    throw new RangeError('La chute nette H_n doit être strictement positive (> 0 m).');
  }
  if (!Number.isFinite(spec.fluidDensityKgM3) || spec.fluidDensityKgM3 <= 0) {
    throw new RangeError('La masse volumique ρ doit être strictement positive (> 0 kg/m³).');
  }
  if (!Number.isFinite(spec.speedRpm) || spec.speedRpm <= 0) {
    throw new RangeError('La vitesse de rotation N doit être strictement positive (> 0 tr/min).');
  }

  const warnings: string[] = [];
  const rho = spec.fluidDensityKgM3;
  const Hn = spec.headNetM;
  const conduitLossM = Math.max(0, spec.conduitLossM ?? 0);
  const grossHeadM = Hn + conduitLossM;
  const dExt = Math.max(0.2, spec.runnerDiameterMm / 1000);
  const nu = Math.max(0.3, Math.min(0.6, spec.hubRatio));
  const dMean = (dExt * (1 + nu)) / 2;
  const annularArea = ((Math.PI * dExt * dExt) / 4) * (1 - nu * nu);
  const openPct = Math.max(15, Math.min(100, spec.guideVaneOpeningPercent));
  const pitchDeg = spec.bladePitchDeg;
  const conjugate = spec.conjugateCamEnabled;
  const rpm = spec.speedRpm;
  const etaM = Math.max(0.75, Math.min(0.995, spec.mechanicalEfficiencyPercent / 100));
  const suctionH = spec.suctionHeightM;
  const pAtm = spec.pAtmKpa;
  const pv = spec.vaporPressureKpa;

  const computeAt = (opPct: number, rpmVal: number, pitchVal: number, conj: boolean) => {
    const opFrac = Math.max(0.15, Math.min(1, opPct / 100));
    const optPitch = 8 + 24 * opFrac;
    const effPitchDeg = conj ? optPitch : pitchVal;

    const uMean = (Math.PI * dMean * rpmVal) / 60;
    const cRef = Math.sqrt(2 * gravity * Hn);
    const qMax = annularArea * 0.56 * cRef;
    const q = qMax * (0.65 * opFrac + 0.35 * (effPitchDeg / 32));
    const cm = annularArea > 0 ? q / annularArea : 0;

    const alpha1Deg = 14 + 34 * opFrac;
    const alpha1Rad = (alpha1Deg * Math.PI) / 180;
    const cu1 = cm / Math.tan(alpha1Rad);
    const c1 = Math.hypot(cm, cu1);
    const w1 = Math.hypot(cm, cu1 - uMean);

    const speedOpt = 1.35 * cRef;
    const offSpeed = 0.32 * Math.pow((uMean - speedOpt) / Math.max(1, speedOpt), 2);
    const mismatch = conj
      ? 0.04 * Math.pow(opFrac - 0.72, 2)
      : (0.75 * Math.pow(effPitchDeg - optPitch, 2)) / 400;
    const etaHyd = Math.max(0.28, 0.945 - offSpeed - mismatch);
    const eulerHead = Hn * etaHyd;
    // Résoudre cu2 depuis la loi d'Euler exacte : H_Euler = U_moy * (cu1 - cu2) / g
    const cu2 = (uMean * cu1 - gravity * eulerHead) / Math.max(0.1, uMean);
    const c2 = Math.hypot(cm, cu2);
    const w2 = Math.hypot(cm, uMean - cu2);

    const pHydKw = (rho * gravity * q * Hn) / 1000;
    const pEulerKw = (rho * gravity * q * eulerHead) / 1000;
    const hydLossKw = Math.max(0, pHydKw - pEulerKw);
    const mechLossKw = pEulerKw * (1 - etaM);
    const pShaftKw = Math.max(0, pEulerKw - mechLossKw);
    const etaPct = pHydKw > 0 ? (pShaftKw / pHydKw) * 100 : 0;

    return {
      effPitchDeg,
      alpha1Deg,
      uMean,
      cm,
      cu1,
      c1,
      w1,
      cu2,
      c2,
      w2,
      q,
      qMax,
      eulerHead,
      etaHyd,
      pHydKw,
      pEulerKw,
      hydLossKw,
      mechLossKw,
      pShaftKw,
      etaPct,
    };
  };

  const cur = computeAt(openPct, rpm, pitchDeg, conjugate);
  const omega = (2 * Math.PI * rpm) / 60;
  const torqueNm = omega > 0 ? (cur.pShaftKw * 1000) / omega : 0;
  const nqMetric = (rpm * Math.sqrt(cur.q)) / Math.pow(Hn, 0.75);
  const nsKwMetric = (rpm * Math.sqrt(Math.max(0, cur.pShaftKw))) / Math.pow(Hn, 1.25);

  const baroHead = ((pAtm - pv) * 1000) / (rho * gravity);
  const thomaSigmaPlant = (baroHead - suctionH) / Hn;
  const thomaSigmaCritical = 0.25 + 0.00018 * Math.pow(Math.max(40, nqMetric), 1.6);
  const cavitationSafe = thomaSigmaPlant >= thomaSigmaCritical;
  const runawaySpeedRpm = rpm * (2.35 + Math.min(0.45, Math.abs(30 - cur.effPitchDeg) * 0.02));

  if (!cavitationSafe) {
    warnings.push(
      `Cavitation probable en bout de pale ($\\sigma_{\\text{inst}} = ${thomaSigmaPlant.toFixed(3)} < \\sigma_{\\text{crit}} = ${thomaSigmaCritical.toFixed(3)}$) : prévoyez une immersion négative $H_{\\text{AV}} < 0\\text{ m}$.`
    );
  }
  if (!conjugate) {
    warnings.push(
      'Mode turbine hélice à pales fixes (sans double réglage conjugué, Grévesse p. 178) : la pale n’est plus tangente à $\\vec{w}$ hors point nominal, entraînant une chute de rendement.'
    );
  }

  const efficiencyCurve: TurbineCommonMetrics['efficiencyCurve'] = [];
  for (let i = 0; i < 18; i++) {
    const oPct = 15 + (85 * i) / 17;
    const m = computeAt(oPct, rpm, pitchDeg, conjugate);
    efficiencyCurve.push({
      openingPct: oPct,
      qM3s: m.q,
      shaftPowerKw: m.pShaftKw,
      efficiencyPercent: m.etaPct,
    });
  }

  const xValues = Array.from({ length: 13 }, (_, i) => cur.qMax * (0.2 + (0.8 * i) / 12));
  const nDesign = (60 * 1.35 * Math.sqrt(2 * gravity * Hn)) / (Math.PI * dMean);
  const yValues = Array.from({ length: 11 }, (_, j) => nDesign * (0.65 + (0.7 * j) / 10));
  const zGrid = yValues.map((nRow) =>
    xValues.map((qCol) => {
      const opApprox = Math.max(15, Math.min(100, (qCol / Math.max(1e-6, cur.qMax)) * 100));
      return Math.round(computeAt(opApprox, nRow, pitchDeg, conjugate).etaPct * 100) / 100;
    })
  );

  const hydraulicPowerGrossKw = (rho * gravity * cur.q * grossHeadM) / 1000;
  const installEfficiencyPercent =
    hydraulicPowerGrossKw > 0 ? (cur.pShaftKw / hydraulicPowerGrossKw) * 100 : cur.etaPct;
  const usefulHeadM = (Hn * cur.etaPct) / 100;

  return {
    type: 'kaplan',
    qM3s: cur.q,
    qMaxM3s: cur.qMax,
    headNetM: Hn,
    conduitLossM,
    grossHeadM,
    usefulHeadM,
    speedRpm: rpm,
    runawaySpeedRpm,
    hydraulicPowerGrossKw,
    hydraulicPowerKw: cur.pHydKw,
    eulerPowerKw: cur.pEulerKw,
    hydraulicLossesKw: cur.hydLossKw,
    mechanicalLossesKw: cur.mechLossKw,
    totalLossesKw: cur.hydLossKw + cur.mechLossKw,
    shaftPowerKw: cur.pShaftKw,
    hydraulicEfficiencyPercent: cur.etaHyd * 100,
    mechanicalEfficiencyPercent: etaM * 100,
    efficiencyPercent: cur.etaPct,
    installEfficiencyPercent,
    torqueNm,
    nqMetric,
    nsKwMetric,
    thomaSigmaPlant,
    thomaSigmaCritical,
    cavitationSafe,
    eulerHeadM: cur.eulerHead,
    triangle: {
      u1Ms: cur.uMean,
      c1Ms: cur.c1,
      w1Ms: cur.w1,
      cu1Ms: cur.cu1,
      cm1Ms: cur.cm,
      alpha1Deg: cur.alpha1Deg,
      u2Ms: cur.uMean,
      c2Ms: cur.c2,
      w2Ms: cur.w2,
      cu2Ms: cur.cu2,
      cm2Ms: cur.cm,
      beta2Deg: cur.effPitchDeg,
    },
    efficiencyCurve,
    hillGrid: { xValues, yValues, zGrid },
    kaplanDetails: {
      annularAreaM2: annularArea,
      annularVelMs: cur.cm,
    },
    warnings,
  };
}
