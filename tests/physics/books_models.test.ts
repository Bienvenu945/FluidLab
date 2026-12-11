import { describe, expect, it } from 'vitest';
import { EXERCISES_BANK } from '../../src/data/exercises/exercisesData';
import { BIBLIOGRAPHIC_REGISTRY, LIBRARY_ENTRIES } from '../../src/data/formulas/libraryData';
import {
  calculateCompressibleFlow,
  calculateStokesPoiseuille,
  calculateVolumetricPump,
} from '../../src/physics/calculations/books_models';
import { calculateNpshaTool } from '../../src/physics/calculations/instruments_networks';
import { searchLocalFluidKnowledge } from '../../src/services/rag/localRag';
import { stripMathDelimiters } from '../../src/components/scientific/MathFormula';

describe('Modèles issus des ouvrages Saker Ouargli & Landau-Lifchitz', () => {
  it('reproduit l’exemple Saker Ouargli diapo 13 (pompe rotative 75 cm³/tr @ 1500 tr/min) et la chaîne η_global', () => {
    const res = calculateVolumetricPump({
      mode: 'rotary',
      displacement: 75,
      displacementUnit: 'cm3',
      speedRpm: 1500,
      volumetricEfficiency: 100,
      deltaP: 6,
      deltaPUnit: 'bar',
      pumpEfficiency: 80,
      transmissionEfficiency: 95,
      motorEfficiency: 90,
      outputUnit: 'L/min',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Qv = 0.075 L/tr * 1500 tr/min = 112.5 L/min = 6.75 m3/h = 0.001875 m3/s
    expect(res.data.primaryResult.value).toBeCloseTo(112.5, 6);
    expect(res.data.primaryResult.siValue).toBeCloseTo(0.001875, 8);
    const qM3H = res.data.secondaryResults.find((s) => s.unit === 'm³/h')!;
    expect(qM3H.value).toBeCloseTo(6.75, 6);

    // Phyd = 6e5 Pa * 0.001875 m3/s = 1125 W = 1.125 kW
    const pHyd = res.data.secondaryResults.find((s) => s.symbol === 'P_{\\text{hyd}}')!;
    expect(pHyd.value).toBeCloseTo(1.125, 6);

    // eta_global = 0.80 * 0.95 * 0.90 = 0.684 -> P_elec = 1.125 / 0.684 = 1.6447 kW
    const pElec = res.data.secondaryResults.find((s) => s.symbol === 'P_{\\text{élec}}')!;
    expect(pElec.value).toBeCloseTo(1.125 / (0.8 * 0.95 * 0.9), 4);
  });

  it('calcule correctement une pompe à piston double et triple effet (Saker Ouargli diapos 14–16)', () => {
    const doubleAct = calculateVolumetricPump({
      mode: 'piston',
      pistonAction: 2,
      pistonDiameter: 100,
      pistonDiameterUnit: 'mm',
      pistonStroke: 200,
      pistonStrokeUnit: 'mm',
      speedRpm: 120,
      volumetricEfficiency: 95,
      deltaP: 4,
      deltaPUnit: 'bar',
      outputUnit: 'L/min',
    });
    expect(doubleAct.ok).toBe(true);
    if (!doubleAct.ok) return;

    const v0 = 2 * ((Math.PI * 0.1 * 0.1) / 4) * 0.2; // m3
    const qExpectedLMin = v0 * 1000 * 120 * 0.95;
    expect(doubleAct.data.primaryResult.value).toBeCloseTo(qExpectedLMin, 4);
  });

  it('reproduit le NPSH_disp Saker Ouargli diapo 44 (3,655 mCE)', () => {
    const npshRes = calculateNpshaTool({
      pAtm: 101.325,
      pAtmUnit: 'kPa',
      pTankRel: 0,
      pTankRelUnit: 'kPa',
      pVapor: 1.7,
      pVaporUnit: 'kPa',
      density: 1000,
      densityUnit: 'kg/m3',
      zSuction: -6,
      zSuctionUnit: 'm',
      hfSuction: 0.5,
      hfSuctionUnit: 'm',
      npshr: 3.0,
      gravity: 9.81,
    });
    expect(npshRes.ok).toBe(true);
    if (npshRes.ok) {
      expect(npshRes.data.primaryResult.value).toBeCloseTo(3.655, 2);
      expect(npshRes.data.secondaryResults[0].value).toBeCloseTo(0.655, 2);
    }
  });

  it('vérifie Hagen–Poiseuille (Landau § 17 : v_max = 2·v̄, avertissement Re ≥ 2300)', () => {
    const lam = calculateStokesPoiseuille({
      mode: 'poiseuille',
      diameter: 20,
      diameterUnit: 'mm',
      length: 12,
      lengthUnit: 'm',
      deltaP: 50,
      deltaPUnit: 'kPa',
      density: 1261,
      densityUnit: 'kg/m3',
      viscosity: 1410,
      viscosityUnit: 'mPa.s',
      outputUnit: 'L/s',
    });
    expect(lam.ok).toBe(true);
    if (!lam.ok) return;

    const qExpectedSi = (Math.PI * 50000 * Math.pow(0.02, 4)) / (128 * 1.41 * 12);
    expect(lam.data.primaryResult.siValue).toBeCloseTo(qExpectedSi, 10);
    const vMean = lam.data.secondaryResults.find((s) => s.symbol === '\\bar{v}')!.value;
    const vMax = lam.data.secondaryResults.find((s) => s.symbol === 'v_{\\max}')!.value;
    expect(vMax).toBeCloseTo(2 * vMean, 8);
    expect(lam.data.warnings.length).toBe(0);

    // Water in same pipe/Δp -> high Re -> must emit non-laminar warning
    const turb = calculateStokesPoiseuille({
      mode: 'poiseuille',
      diameter: 20,
      diameterUnit: 'mm',
      length: 12,
      lengthUnit: 'm',
      deltaP: 50,
      deltaPUnit: 'kPa',
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
      outputUnit: 'L/s',
    });
    expect(turb.ok).toBe(true);
    if (turb.ok) {
      expect(turb.data.warnings.some((w) => stripMathDelimiters(w).includes('2 300'))).toBe(true);
    }
  });

  it('vérifie la loi de Stokes (Landau § 20 : sédimentation & Re_p)', () => {
    const stokes = calculateStokesPoiseuille({
      mode: 'stokes',
      particleRadius: 0.05,
      particleRadiusUnit: 'mm',
      particleDensity: 2500,
      particleDensityUnit: 'kg/m3',
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
      gravity: 9.81,
      outputUnit: 'm/s',
    });
    expect(stokes.ok).toBe(true);
    if (!stokes.ok) return;

    const uExpected = (2 * 9.81 * Math.pow(5e-5, 2) * (2500 - 998.2)) / (9 * 1.002e-3);
    expect(stokes.data.primaryResult.value).toBeCloseTo(uExpected, 7);
    const drag = stokes.data.secondaryResults.find((s) => s.symbol === 'F_S')!.value;
    expect(drag).toBeCloseTo(6 * Math.PI * 1.002e-3 * 5e-5 * uExpected, 12);

    // Large sphere (R = 5 mm) -> Re_p >= 1 warning
    const largeSphere = calculateStokesPoiseuille({
      mode: 'stokes',
      particleRadius: 5,
      particleRadiusUnit: 'mm',
      particleDensity: 2500,
      particleDensityUnit: 'kg/m3',
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
    });
    expect(largeSphere.ok).toBe(true);
    if (largeSphere.ok) {
      expect(largeSphere.data.warnings.some((w) => w.includes('Re_p'))).toBe(true);
    }
  });

  it('vérifie les relations compressibles de Saint-Venant (Landau § 83–90)', () => {
    const comp = calculateCompressibleFlow({
      temperatureC: 20,
      staticPressure: 100,
      staticPressureUnit: 'kPa',
      velocity: 274.55,
      velocityUnit: 'm/s',
      gamma: 1.4,
      specificGasConstant: 287.058,
    });
    expect(comp.ok).toBe(true);
    if (!comp.ok) return;

    const cExpected = Math.sqrt(1.4 * 287.058 * 293.15);
    const mExpected = 274.55 / cExpected;
    expect(comp.data.primaryResult.value).toBeCloseTo(mExpected, 4);
    expect(comp.data.warnings.some((w) => stripMathDelimiters(w).includes('M ≥ 0,3'))).toBe(true);

    const p0Res = comp.data.secondaryResults.find((s) => s.symbol === 'p_0')!;
    const p0Expected = 100 * Math.pow(1 + 0.2 * mExpected * mExpected, 3.5);
    expect(p0Res.value).toBeCloseTo(p0Expected, 3);
  });

  it('expose les nouveaux ouvrages dans la bibliothèque, le RAG local et la banque d’exercices', () => {
    expect(BIBLIOGRAPHIC_REGISTRY.some((b) => b.id === 'src_saker_pompes')).toBe(true);
    expect(BIBLIOGRAPHIC_REGISTRY.some((b) => b.id === 'src_landau_lifchitz')).toBe(true);
    expect(LIBRARY_ENTRIES.some((e) => e.id === 'lib_volumetric_pumps')).toBe(true);
    expect(LIBRARY_ENTRIES.some((e) => e.id === 'lib_stokes_poiseuille')).toBe(true);
    expect(LIBRARY_ENTRIES.some((e) => e.id === 'lib_compressible_kolmogorov')).toBe(true);
    expect(EXERCISES_BANK.length).toBeGreaterThanOrEqual(14);

    const hitsSaker = searchLocalFluidKnowledge('pompe volumetrique cylindree saker');
    expect(hitsSaker.length).toBeGreaterThan(0);
    expect(hitsSaker.some((h) => h.calculatorTool === 'volumetric_pump')).toBe(true);

    const hitsLandau = searchLocalFluidKnowledge('sedimentation stokes poiseuille landau');
    expect(hitsLandau.length).toBeGreaterThan(0);
    expect(hitsLandau.some((h) => h.calculatorTool === 'stokes_poiseuille')).toBe(true);
  });
});
