import { PumpFaultSpec, PumpStudyRecord } from '../../core/models';
import { fromSI, toSI } from '../units/units';
import { DEFAULT_GRAVITY_SI } from '../calculations/engine';
import {
  analyzePumpStudy,
  PumpAnalysisOutput,
} from '../calculations/pumps';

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

/**
 * Computes both the nominal baseline and the live coupled centrifugal state
 * including affinity speed/trimming ratios (N, D) and pedagogical faults
 * (wear ring leakage & priming/air ingress).
 */
export function simulateCentrifugalLive(
  study: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI
): CentrifugalLiveSimulation {
  const baseline = analyzePumpStudy(study, gravity);

  const ratedRpm = study.ratedSpeedRpm && study.ratedSpeedRpm > 0 ? study.ratedSpeedRpm : 1450;
  const ratedDia =
    study.impellerDiameterMm && study.impellerDiameterMm > 0 ? study.impellerDiameterMm : 220;

  const effectiveSpeedRpm =
    study.liveSpeedRpm && study.liveSpeedRpm > 0 ? study.liveSpeedRpm : ratedRpm;
  const effectiveDiameterMm =
    study.liveImpellerDiameterMm && study.liveImpellerDiameterMm > 0
      ? study.liveImpellerDiameterMm
      : ratedDia;

  const nRatio = effectiveSpeedRpm / ratedRpm;
  const dRatio = effectiveDiameterMm / ratedDia;

  const faultSummary = computeCentrifugalFaultFactors(study.faults);
  const isNominalSpeedAndDia =
    Math.abs(nRatio - 1) < 1e-9 && Math.abs(dRatio - 1) < 1e-9;

  if (isNominalSpeedAndDia && !faultSummary.hasActiveFault) {
    return {
      baseline,
      effective: baseline,
      effectiveSpeedRpm,
      effectiveDiameterMm,
      nRatio: 1,
      dRatio: 1,
      faultSummary,
    };
  }

  // Constant-width impeller trim + speed affinity scaling
  const qAffScale = nRatio * dRatio;
  const hAffScale = nRatio * nRatio * dRatio * dRatio;
  const pAffScale = Math.pow(nRatio, 3) * Math.pow(dRatio, 3);
  const npshAffScale = nRatio * nRatio * dRatio * dRatio;

  const transformedStudy: PumpStudyRecord = {
    ...study,
    ratedSpeedRpm: effectiveSpeedRpm,
    impellerDiameterMm: effectiveDiameterMm,
    points: study.points.map((pt) => {
      const qScaled =
        pt.q !== null ? pt.q * qAffScale * faultSummary.flowFaultFactor : null;
      const hScaled =
        pt.h !== null ? pt.h * hAffScale * faultSummary.headFaultFactor : null;
      const pScaled =
        pt.pAbs !== null ? pt.pAbs * pAffScale * faultSummary.powerFaultFactor : null;

      let etaScaled: number | null = null;
      if (pt.etaPercent !== null) {
        etaScaled =
          pt.etaPercent *
          ((faultSummary.flowFaultFactor * faultSummary.headFaultFactor) /
            faultSummary.powerFaultFactor);
      }

      const npshrScaled = pt.npshr !== null ? pt.npshr * npshAffScale : null;

      return {
        ...pt,
        q: qScaled,
        h: hScaled,
        pAbs: pScaled,
        etaPercent: etaScaled,
        npshr: npshrScaled,
      };
    }),
  };

  const effective = analyzePumpStudy(transformedStudy, gravity);
  if (faultSummary.diagnosticMessages.length > 0) {
    effective.warnings = [...faultSummary.diagnosticMessages, ...effective.warnings];
  }

  return {
    baseline,
    effective,
    effectiveSpeedRpm,
    effectiveDiameterMm,
    nRatio,
    dRatio,
    faultSummary,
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

export function evaluateGearPump(
  spec: GearPumpSpec,
  gravity = DEFAULT_GRAVITY_SI
): GearPumpEvaluation {
  const warnings: string[] = [];
  const cylSi = Math.max(1e-7, spec.displacementCm3PerRev * 1e-6);
  const rpm = Math.max(10, spec.speedRpm);
  const dpPa = Math.max(0, spec.deltaPressureBar * 1e5);
  const rho = Math.max(100, spec.fluidDensityKgM3);
  const mu = Math.max(1e-4, spec.fluidViscosityPaS);
  const kLeak = Math.max(0, spec.leakageGeomFactorE13 * 1e-13);
  const etaM = Math.max(0.1, Math.min(1, spec.mechanicalEfficiencyPercent / 100));

  const qThSi = cylSi * (rpm / 60);
  const qLeakRaw = kLeak * (dpPa / mu);
  const qLeakSi = Math.min(qThSi, qLeakRaw);
  const qNetSi = Math.max(0, qThSi - qLeakSi);
  const etaV = qThSi > 0 ? qNetSi / qThSi : 0;
  const etaGlobal = etaV * etaM;

  const headM = dpPa / (rho * gravity);
  const hydraulicPowerKw = (dpPa * qNetSi) / 1000;
  const shaftPowerKw = etaM > 0 ? (dpPa * qThSi) / (1000 * etaM) : 0;
  const omegaRadS = (2 * Math.PI * rpm) / 60;
  const torqueNm = omegaRadS > 0 ? (shaftPowerKw * 1000) / omegaRadS : 0;

  if (etaV < 0.7) {
    warnings.push(
      `Glissement interne élevé (η_v = ${(etaV * 100).toFixed(1)} %) : viscosité trop faible (${(mu * 1000).toFixed(1)} mPa·s) ou ΔP excessive (${spec.deltaPressureBar.toFixed(0)} bar).`
    );
  }
  if (qLeakRaw >= qThSi) {
    warnings.push(
      'Débit de fuite interne supérieur au débit théorique : perte de pompage à haute pression.'
    );
  }

  const maxSweepBar = Math.max(120, spec.deltaPressureBar * 1.4);
  const pressureSweepCurve = Array.from({ length: 25 }, (_, i) => {
    const pBar = (maxSweepBar * i) / 24;
    const pPa = pBar * 1e5;
    const ql = Math.min(qThSi, kLeak * (pPa / mu));
    const qn = Math.max(0, qThSi - ql);
    const ev = qThSi > 0 ? (qn / qThSi) * 100 : 0;
    const pAbs = (pPa * qThSi) / (1000 * etaM);
    return {
      deltaPBar: pBar,
      qNetM3h: fromSI(qn, 'm3/h', 'flowRate'),
      qNetLMin: fromSI(qn, 'L/min', 'flowRate'),
      etaVolPct: ev,
      pAbsKw: pAbs,
      headM: pPa / (rho * gravity),
    };
  });

  return {
    displacementM3PerRev: cylSi,
    qTheoreticalSi: qThSi,
    qTheoreticalM3h: fromSI(qThSi, 'm3/h', 'flowRate'),
    qLeakageSi: qLeakSi,
    qLeakageM3h: fromSI(qLeakSi, 'm3/h', 'flowRate'),
    qNetSi,
    qNetM3h: fromSI(qNetSi, 'm3/h', 'flowRate'),
    qNetLMin: fromSI(qNetSi, 'L/min', 'flowRate'),
    headM,
    volumetricEfficiencyPercent: etaV * 100,
    globalEfficiencyPercent: etaGlobal * 100,
    hydraulicPowerKw,
    shaftPowerKw,
    torqueNm,
    omegaRadS,
    warnings,
    pressureSweepCurve,
  };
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

export function evaluatePistonPump(
  spec: PistonPumpSpec,
  gravity = DEFAULT_GRAVITY_SI
): PistonPumpEvaluation {
  const warnings: string[] = [];
  const dM = Math.max(0.005, spec.pistonDiameterMm / 1000);
  const strokeM = Math.max(0.005, spec.strokeMm / 1000);
  const z = spec.cylinderCount;
  const kEffet = spec.actingMode === 'double' ? 2 : 1;
  const rpm = Math.max(5, spec.speedRpm);
  const etaV = Math.max(0.1, Math.min(1, spec.volumetricEfficiencyPercent / 100));
  const etaM = Math.max(0.1, Math.min(1, spec.mechanicalEfficiencyPercent / 100));
  const etaGlobal = etaV * etaM;
  const headM = Math.max(0, spec.dischargeHeadM);
  const rho = Math.max(100, spec.fluidDensityKgM3);

  const area = (Math.PI * dM * dM) / 4;
  const sweptVolumePerRevM3 = z * kEffet * area * strokeM;
  const qTheoreticalSi = sweptVolumePerRevM3 * (rpm / 60);
  const qMeanSi = qTheoreticalSi * etaV;
  const qMeanM3h = fromSI(qMeanSi, 'm3/h', 'flowRate');
  const qMeanLMin = fromSI(qMeanSi, 'L/min', 'flowRate');

  const deltaPPa = rho * gravity * headM;
  const deltaPBar = deltaPPa / 1e5;
  const hydraulicPowerKw = (deltaPPa * qMeanSi) / 1000;
  const shaftPowerKw = etaGlobal > 0 ? hydraulicPowerKw / etaGlobal : 0;
  const omega = (2 * Math.PI * rpm) / 60;
  const torqueNm = omega > 0 ? (shaftPowerKw * 1000) / omega : 0;

  // Instantaneous discharge flow waveform q(theta) over 0..360 deg
  const rodRatio = 0.24; // r / L_bielle
  const samples = 72;
  const rawInst: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    let totalCoeff = 0;
    for (let c = 0; c < z; c++) {
      const phi = theta + (2 * Math.PI * c) / z;
      const v1 = Math.sin(phi) + (rodRatio / 2) * Math.sin(2 * phi);
      if (v1 > 0) totalCoeff += v1;
      if (spec.actingMode === 'double') {
        const v2 = Math.sin(phi + Math.PI) + (rodRatio / 2) * Math.sin(2 * (phi + Math.PI));
        if (v2 > 0) totalCoeff += v2;
      }
    }
    rawInst.push(totalCoeff);
  }

  // Normalize waveform mean strictly to qMeanLMin (integral average over 0..360)
  const avgRaw = rawInst.slice(0, samples).reduce((s, v) => s + v, 0) / samples;
  const norm = avgRaw > 1e-9 ? qMeanLMin / avgRaw : 0;
  const kinematicWaveform = rawInst.map((v, i) => ({
    angleDeg: (360 * i) / samples,
    qInstantLMin: v * norm,
    qMeanLMin,
  }));

  const qMaxWave = Math.max(...kinematicWaveform.map((p) => p.qInstantLMin));
  const qMinWave = Math.min(...kinematicWaveform.map((p) => p.qInstantLMin));
  const pulsationIndexPercent = qMeanLMin > 0 ? ((qMaxWave - qMinWave) / qMeanLMin) * 100 : 0;

  if (spec.cylinderCount === 1 && spec.actingMode === 'single') {
    warnings.push(
      'Pompe monocylindre simple effet : forte pulsation de débit (~314 %). Prévoir un amortisseur de pulsations (accumulateur hydropneumatique) au refoulement.'
    );
  }
  if (rpm > 650) {
    warnings.push(
      `Vitesse élevée pour une pompe à piston (${rpm} tr/min) : risque de retard de fermeture des clapets et cavitation d’inertie.`
    );
  }

  return {
    sweptVolumePerRevM3,
    qTheoreticalSi,
    qMeanSi,
    qMeanM3h,
    qMeanLMin,
    deltaPPa,
    deltaPBar,
    globalEfficiencyPercent: etaGlobal * 100,
    hydraulicPowerKw,
    shaftPowerKw,
    torqueNm,
    pulsationIndexPercent,
    kinematicWaveform,
    warnings,
  };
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

export function evaluateAxialPump(
  spec: AxialPumpSpec,
  gravity = DEFAULT_GRAVITY_SI
): AxialPumpEvaluation {
  const warnings: string[] = [];
  const dTip = Math.max(0.08, spec.tipDiameterMm / 1000);
  const nu = Math.max(0.25, Math.min(0.7, spec.hubRatio));
  const rpm = Math.max(100, spec.speedRpm);
  const betaDeg = Math.max(10, Math.min(38, spec.bladePitchDeg));
  const etaMax = Math.max(0.2, Math.min(0.95, spec.maxEfficiencyPercent / 100));
  const rho = Math.max(100, spec.fluidDensityKgM3);

  const dMean = (dTip * (1 + nu)) / 2;
  const omega = (2 * Math.PI * rpm) / 60;
  const meanTipSpeedMs = omega * (dMean / 2);
  const annularAreaM2 = ((Math.PI * dTip * dTip) / 4) * (1 - nu * nu);

  // Flow coefficient scales with tan(bladePitch) around typical Kaplan/propeller cascade
  const phiDes = 0.82 * Math.tan((betaDeg * Math.PI) / 180);
  const bepQSi = phiDes * meanTipSpeedMs * annularAreaM2;
  const bepQM3h = fromSI(bepQSi, 'm3/h', 'flowRate');

  // Axial head coefficient psi_m ≈ 0.34 at BEP (steep shutoff 2.25 * H_BEP)
  const bepHeadM = 0.34 * ((meanTipSpeedMs * meanTipSpeedMs) / gravity);
  const shutoffHeadM = 2.25 * bepHeadM;
  const bepHydKw = (rho * gravity * bepQSi * bepHeadM) / 1000;
  const bepShaftPowerKw = bepHydKw / etaMax;

  const evalAtRatio = (qRatio: number) => {
    const h = Math.max(0, bepHeadM * (2.25 - 1.05 * qRatio - 0.2 * qRatio * qRatio));
    const eta = etaMax * Math.max(0, 2 * qRatio - qRatio * qRatio);
    // Cancel qRatio algebraically in P_hyd/eta = rho*g*Q_BEP*H / (eta_max*(2 - qRatio))
    const pAbs =
      (rho * gravity * bepQSi * h) / (1000 * etaMax * Math.max(0.25, 2 - qRatio));
    return { h, etaPct: eta * 100, pAbs };
  };

  const shutoffPowerKw = evalAtRatio(0).pAbs;

  // Find intersection with network H_res(Q) = H_static + k * Q_m3h^2 on qRatio in [0, 1.45]
  const kNet = Math.max(0, spec.networkQuadCoeffMPerM3h2);
  const netHeadAt = (qM3h: number) => spec.networkStaticHeadM + kNet * qM3h * qM3h;
  const diffAtRatio = (qr: number) => evalAtRatio(qr).h - netHeadAt(qr * bepQM3h);

  let found = false;
  let opQr = 1;
  let prevQr = 0;
  let prevD = diffAtRatio(prevQr);

  for (let i = 1; i <= 145; i++) {
    const qr = (1.45 * i) / 145;
    const d = diffAtRatio(qr);
    if (prevD >= 0 && d <= 0) {
      let lo = prevQr;
      let hi = qr;
      let fLo = prevD;
      for (let it = 0; it < 40; it++) {
        const mid = (lo + hi) / 2;
        const fMid = diffAtRatio(mid);
        if (fLo * fMid <= 0) hi = mid;
        else {
          lo = mid;
          fLo = fMid;
        }
      }
      opQr = (lo + hi) / 2;
      found = true;
      break;
    }
    prevQr = qr;
    prevD = d;
  }

  const opMetrics = evalAtRatio(opQr);
  const opQM3h = opQr * bepQM3h;
  const opQSi = toSI(opQM3h, 'm3/h', 'flowRate');
  const opHydKw = (rho * gravity * opQSi * opMetrics.h) / 1000;
  const opTorque = omega > 0 ? (opMetrics.pAbs * 1000) / omega : 0;

  if (!found) {
    warnings.push(
      'Aucune intersection sur la plage nominale [0 ; 1,45·Q_BEP] : vérifiez H_g ou le calage des pales.'
    );
  }
  if (opQr < 0.65) {
    warnings.push(
      `Débit réduit (Q/Q_BEP = ${(opQr * 100).toFixed(0)} %) : surcharge mécanique typique des pompes hélices (P_arbre = ${opMetrics.pAbs.toFixed(1)} kW vs ${bepShaftPowerKw.toFixed(1)} kW au BEP) et risque de pompage.`
    );
  }

  const curvePoints = Array.from({ length: 30 }, (_, i) => {
    const qr = (1.45 * i) / 29;
    const qM3h = qr * bepQM3h;
    const m = evalAtRatio(qr);
    return {
      qM3h,
      headM: m.h,
      netHeadM: netHeadAt(qM3h),
      etaPercent: m.etaPct,
      shaftPowerKw: m.pAbs,
    };
  });

  return {
    annularAreaM2,
    meanTipSpeedMs,
    bepQSi,
    bepQM3h,
    bepHeadM,
    bepShaftPowerKw,
    shutoffHeadM,
    shutoffPowerKw,
    operatingPoint: {
      found,
      qM3h: found ? opQM3h : 0,
      qSi: found ? opQSi : 0,
      headM: found ? opMetrics.h : 0,
      etaPercent: found ? opMetrics.etaPct : 0,
      hydraulicPowerKw: found ? opHydKw : 0,
      shaftPowerKw: found ? opMetrics.pAbs : 0,
      torqueNm: found ? opTorque : 0,
    },
    curvePoints,
    warnings,
  };
}
