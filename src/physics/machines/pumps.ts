import { PumpFaultSpec, PumpStudyRecord } from '../../core/models';
import {
  analyzePumpStudy,
  DEFAULT_GRAVITY_SI,
  PumpAnalysisOutput,
} from '../calculations/pumps';
import { fromSI, toSI } from '../units/units';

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

export function simulateCentrifugalLive(
  study: PumpStudyRecord,
  gravity = DEFAULT_GRAVITY_SI,
  nSamples = 61
): CentrifugalLiveSimulation {
  const baseline = analyzePumpStudy(study, gravity, nSamples);

  const ratedRpm =
    study.ratedSpeedRpm && study.ratedSpeedRpm > 0 ? study.ratedSpeedRpm : 1450;
  const ratedDia =
    study.impellerDiameterMm && study.impellerDiameterMm > 0
      ? study.impellerDiameterMm
      : 220;
  const effectiveSpeedRpm =
    study.liveSpeedRpm && study.liveSpeedRpm > 0 ? study.liveSpeedRpm : ratedRpm;
  const effectiveDiameterMm =
    study.liveImpellerDiameterMm && study.liveImpellerDiameterMm > 0
      ? study.liveImpellerDiameterMm
      : ratedDia;
  const nRatio = effectiveSpeedRpm / ratedRpm;
  const dRatio = effectiveDiameterMm / ratedDia;

  const faultSummary = computeCentrifugalFaultFactors(study.faults);
  const isNom = Math.abs(nRatio - 1) < 1e-9 && Math.abs(dRatio - 1) < 1e-9;

  let effective: PumpAnalysisOutput;
  if (isNom && !faultSummary.hasActiveFault) {
    effective = baseline;
  } else {
    const qAff = nRatio * dRatio;
    const hAff = nRatio * nRatio * dRatio * dRatio;
    const pAff = Math.pow(nRatio, 3) * Math.pow(dRatio, 3);
    const scaledPoints = study.points.map((pt) => ({
      ...pt,
      q: pt.q !== null ? pt.q * qAff * faultSummary.flowFaultFactor : null,
      h: pt.h !== null ? pt.h * hAff * faultSummary.headFaultFactor : null,
      pAbs: pt.pAbs !== null ? pt.pAbs * pAff * faultSummary.powerFaultFactor : null,
      etaPercent:
        pt.etaPercent !== null
          ? pt.etaPercent *
            ((faultSummary.flowFaultFactor * faultSummary.headFaultFactor) /
              faultSummary.powerFaultFactor)
          : null,
      npshr: pt.npshr !== null ? pt.npshr * hAff : null,
    }));
    const transformedStudy: PumpStudyRecord = {
      ...study,
      ratedSpeedRpm: effectiveSpeedRpm,
      impellerDiameterMm: effectiveDiameterMm,
      points: scaledPoints,
    };
    effective = analyzePumpStudy(transformedStudy, gravity, nSamples);
    if (faultSummary.diagnosticMessages.length > 0) {
      effective = {
        ...effective,
        warnings: [...faultSummary.diagnosticMessages, ...effective.warnings],
      };
    }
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

export function evaluateGearPump(
  spec: GearPumpSpec,
  gravity = DEFAULT_GRAVITY_SI,
  nPoints = 25
): GearPumpEvaluation {
  const warnings: string[] = [];
  const displacementM3PerRev = Math.max(1e-7, spec.displacementCm3PerRev * 1e-6);
  const rpm = Math.max(10, spec.speedRpm);
  const dpPa = Math.max(0, spec.deltaPressureBar * 1e5);
  const rho = Math.max(100, spec.fluidDensityKgM3);
  const mu = Math.max(1e-4, spec.fluidViscosityPaS);
  const kLeak = Math.max(0, spec.leakageGeomFactorE13 * 1e-13);
  const etaM = Math.max(0.1, Math.min(1, spec.mechanicalEfficiencyPercent / 100));

  const qTheoreticalSi = displacementM3PerRev * (rpm / 60);
  const qLeakRaw = kLeak * (dpPa / mu);
  const qLeakageSi = Math.min(qTheoreticalSi, qLeakRaw);
  const qNetSi = Math.max(0, qTheoreticalSi - qLeakageSi);
  const etaV = qTheoreticalSi > 0 ? qNetSi / qTheoreticalSi : 0;
  const etaGlobal = etaV * etaM;

  const headM = dpPa / (rho * gravity);
  const hydraulicPowerKw = (dpPa * qNetSi) / 1000;
  const shaftPowerKw = etaM > 0 ? (dpPa * qTheoreticalSi) / (1000 * etaM) : 0;
  const omegaRadS = (2 * Math.PI * rpm) / 60;
  const torqueNm = omegaRadS > 0 ? (shaftPowerKw * 1000) / omegaRadS : 0;

  if (etaV < 0.7) {
    warnings.push(
      `Glissement interne élevé (η_v = ${(etaV * 100).toFixed(1)} %) : viscosité trop faible (${(mu * 1000).toFixed(1)} mPa·s) ou ΔP excessive (${spec.deltaPressureBar.toFixed(0)} bar).`
    );
  }
  if (qLeakRaw >= qTheoreticalSi) {
    warnings.push(
      'Débit de fuite interne supérieur au débit théorique : perte de pompage à haute pression.'
    );
  }

  const maxSweepBar = Math.max(120, spec.deltaPressureBar * 1.4);
  const pressureSweepCurve: GearPumpEvaluation['pressureSweepCurve'] = [];
  for (let i = 0; i < nPoints; i++) {
    const pBar = nPoints > 1 ? (maxSweepBar * i) / (nPoints - 1) : 0;
    const pPa = pBar * 1e5;
    const ql = Math.min(qTheoreticalSi, kLeak * (pPa / mu));
    const qn = Math.max(0, qTheoreticalSi - ql);
    pressureSweepCurve.push({
      deltaPBar: pBar,
      qNetM3h: fromSI(qn, 'm3/h', 'flowRate'),
      qNetLMin: fromSI(qn, 'L/min', 'flowRate'),
      etaVolPct: qTheoreticalSi > 0 ? (qn / qTheoreticalSi) * 100 : 0,
      pAbsKw: (pPa * qTheoreticalSi) / (1000 * etaM),
      headM: pPa / (rho * gravity),
    });
  }

  return {
    displacementM3PerRev,
    qTheoreticalSi,
    qTheoreticalM3h: fromSI(qTheoreticalSi, 'm3/h', 'flowRate'),
    qLeakageSi,
    qLeakageM3h: fromSI(qLeakageSi, 'm3/h', 'flowRate'),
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

export function evaluatePistonPump(
  spec: PistonPumpSpec,
  gravity = DEFAULT_GRAVITY_SI,
  nPoints = 73
): PistonPumpEvaluation {
  const warnings: string[] = [];
  const dM = Math.max(0.005, spec.pistonDiameterMm / 1000);
  const strokeM = Math.max(0.005, spec.strokeMm / 1000);
  const z = Math.max(1, Math.min(3, Math.round(spec.cylinderCount)));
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

  const rodRatio = 0.24;
  const samples = Math.max(12, nPoints - 1);
  const rawInst: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    let sum = 0;
    for (let c = 0; c < z; c++) {
      const phi = theta + (2 * Math.PI * c) / z;
      const v1 = Math.sin(phi) + (rodRatio / 2) * Math.sin(2 * phi);
      sum += Math.max(0, v1);
      if (spec.actingMode === 'double') {
        const v2 = Math.sin(phi + Math.PI) + (rodRatio / 2) * Math.sin(2 * (phi + Math.PI));
        sum += Math.max(0, v2);
      }
    }
    rawInst.push(sum);
  }

  let avgRaw = 0;
  for (let i = 0; i < samples; i++) avgRaw += rawInst[i];
  avgRaw /= samples;
  const norm = avgRaw > 1e-9 ? qMeanLMin / avgRaw : 0;

  const kinematicWaveform: PistonPumpEvaluation['kinematicWaveform'] = rawInst.map((r, i) => ({
    angleDeg: (360 * i) / samples,
    qInstantLMin: r * norm,
    qMeanLMin,
  }));

  const qMaxW = Math.max(...kinematicWaveform.map((p) => p.qInstantLMin));
  const qMinW = Math.min(...kinematicWaveform.map((p) => p.qInstantLMin));
  const pulsationIndexPercent = qMeanLMin > 0 ? ((qMaxW - qMinW) / qMeanLMin) * 100 : 0;

  if (z === 1 && spec.actingMode === 'single') {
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

export function evaluateAxialPump(
  spec: AxialPumpSpec,
  gravity = DEFAULT_GRAVITY_SI,
  nPoints = 30
): AxialPumpEvaluation {
  const warnings: string[] = [];
  const dTip = Math.max(0.08, spec.tipDiameterMm / 1000);
  const nu = Math.max(0.25, Math.min(0.7, spec.hubRatio));
  const rpm = Math.max(100, spec.speedRpm);
  const betaDeg = Math.max(10, Math.min(38, spec.bladePitchDeg));
  const etaMax = Math.max(0.2, Math.min(0.95, spec.maxEfficiencyPercent / 100));
  const rho = Math.max(100, spec.fluidDensityKgM3);
  const hStatic = spec.networkStaticHeadM;
  const kNet = Math.max(0, spec.networkQuadCoeffMPerM3h2);

  const dMean = (dTip * (1 + nu)) / 2;
  const omega = (2 * Math.PI * rpm) / 60;
  const meanTipSpeedMs = omega * (dMean / 2);
  const annularAreaM2 = ((Math.PI * dTip * dTip) / 4) * (1 - nu * nu);

  const phiDes = 0.82 * Math.tan((betaDeg * Math.PI) / 180);
  const bepQSi = phiDes * meanTipSpeedMs * annularAreaM2;
  const bepQM3h = fromSI(bepQSi, 'm3/h', 'flowRate');

  const bepHeadM = 0.34 * ((meanTipSpeedMs * meanTipSpeedMs) / gravity);
  const shutoffHeadM = 2.25 * bepHeadM;
  const bepHydKw = (rho * gravity * bepQSi * bepHeadM) / 1000;
  const bepShaftPowerKw = bepHydKw / etaMax;

  const evalAtRatio = (qRatio: number) => {
    const h = Math.max(0, bepHeadM * (2.25 - 1.05 * qRatio - 0.2 * qRatio * qRatio));
    const eta = etaMax * Math.max(0, 2 * qRatio - qRatio * qRatio);
    const pAbs = (rho * gravity * bepQSi * h) / (1000 * etaMax * Math.max(0.25, 2 - qRatio));
    return { h, etaPct: eta * 100, pAbs };
  };

  const shutoffPowerKw = evalAtRatio(0).pAbs;
  const netHeadAt = (qM3h: number) => hStatic + kNet * qM3h * qM3h;
  const diffAtRatio = (qr: number) => evalAtRatio(qr).h - netHeadAt(qr * bepQM3h);

  let found = false;
  let opQr = 1;
  let prevQr = 0;
  let prevD = diffAtRatio(prevQr);
  for (let i = 1; i <= 145; i++) {
    const qr = (1.45 * i) / 145;
    const d = diffAtRatio(qr);
    if (prevD >= 0 && d <= 0) {
      let a = prevQr;
      let b = qr;
      let fa = prevD;
      for (let it = 0; it < 50; it++) {
        const mid = 0.5 * (a + b);
        const fm = diffAtRatio(mid);
        if (Math.abs(fm) < 1e-8 || b - a < 1e-8) {
          opQr = mid;
          break;
        }
        if (fa * fm <= 0) {
          b = mid;
        } else {
          a = mid;
          fa = fm;
        }
        opQr = mid;
      }
      found = true;
      break;
    }
    prevQr = qr;
    prevD = d;
  }

  const opEval = evalAtRatio(opQr);
  const opQM3h = opQr * bepQM3h;
  const opQSi = toSI(opQM3h, 'm3/h', 'flowRate');
  const opHydKw = (rho * gravity * opQSi * opEval.h) / 1000;
  const opTorque = omega > 0 ? (opEval.pAbs * 1000) / omega : 0;

  if (!found) {
    warnings.push(
      'Aucune intersection sur la plage nominale [0 ; 1,45·Q_BEP] : vérifiez H_g ou le calage des pales.'
    );
  }
  if (opQr < 0.65) {
    warnings.push(
      `Débit réduit (Q/Q_BEP = ${(opQr * 100).toFixed(0)} %) : surcharge mécanique typique des pompes hélices (P_arbre = ${opEval.pAbs.toFixed(1)} kW vs ${bepShaftPowerKw.toFixed(1)} kW au BEP) et risque de pompage.`
    );
  }

  const curvePoints: AxialPumpEvaluation['curvePoints'] = [];
  for (let i = 0; i < nPoints; i++) {
    const qr = nPoints > 1 ? (1.45 * i) / (nPoints - 1) : 0;
    const qM3h = qr * bepQM3h;
    const ev = evalAtRatio(qr);
    curvePoints.push({
      qM3h,
      headM: ev.h,
      netHeadM: netHeadAt(qM3h),
      etaPercent: ev.etaPct,
      shaftPowerKw: ev.pAbs,
    });
  }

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
      headM: found ? opEval.h : 0,
      etaPercent: found ? opEval.etaPct : 0,
      hydraulicPowerKw: found ? opHydKw : 0,
      shaftPowerKw: found ? opEval.pAbs : 0,
      torqueNm: found ? opTorque : 0,
    },
    curvePoints,
    warnings,
  };
}
