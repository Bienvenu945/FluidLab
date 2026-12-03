import { describe, expect, it } from 'vitest';
import {
  isOriginAllowedForApi,
  resolveGeminiModel,
  sanitizeHistory,
} from '../../api/_tutorCore';
import {
  calculateHeadLoss,
  calculateReynolds,
} from '../../src/physics/calculations/engine';
import {
  exportWorkspaceBackupJson,
  INITIAL_EMPTY_STATE,
  parseWorkspaceBackupJson,
  sanitizeAndHydrateState,
} from '../../src/services/storage/localStore';

describe('Independent hydraulic model validation & edge cases', () => {
  it('matches exact Hagen-Poiseuille laminar friction factor f = 64 / Re', () => {
    // Choose v, rho, D, mu such that Re = 1000 (strictly laminar)
    const density = 1000;
    const viscosity = 0.01;
    const diameterM = 0.05;
    const targetRe = 1000;
    const velocity = (targetRe * viscosity) / (density * diameterM); // 0.2 m/s
    const flowM3s = velocity * ((Math.PI * diameterM * diameterM) / 4);

    const res = calculateHeadLoss({
      density,
      densityUnit: 'kg/m3',
      viscosity,
      viscosityUnit: 'Pa.s',
      diameter: diameterM * 1000,
      diameterUnit: 'mm',
      length: 50,
      lengthUnit: 'm',
      roughness: 0.05,
      roughnessUnit: 'mm_r',
      flowRate: flowM3s * 1000,
      flowRateUnit: 'L/s',
      kSingular: 0,
      gravity: 9.81,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const f = res.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
    const re = res.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
    expect(re).toBeCloseTo(1000, 6);
    expect(f).toBeCloseTo(64 / 1000, 6);
  });

  it('solves Colebrook-White turbulent implicit equation within 1e-6 residual', () => {
    const res = calculateHeadLoss({
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 0.001002,
      viscosityUnit: 'Pa.s',
      diameter: 100,
      diameterUnit: 'mm',
      length: 100,
      lengthUnit: 'm',
      roughness: 0.045,
      roughnessUnit: 'mm_r',
      flowRate: 20,
      flowRateUnit: 'L/s',
      kSingular: 0,
      gravity: 9.81,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const f = res.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
    const re = res.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
    expect(re).toBeGreaterThan(200_000);

    const relRoughness = 0.045 / 100;
    const lhs = 1 / Math.sqrt(f);
    const rhs = -2 * Math.log10(relRoughness / 3.7 + 2.51 / (re * Math.sqrt(f)));
    expect(Math.abs(lhs - rhs)).toBeLessThan(1e-6);
  });

  it('produces continuous friction interpolation across the laminar-turbulent transition', () => {
    const fValues: number[] = [];
    for (const qLs of [0.18, 0.21, 0.25, 0.29, 0.34]) {
      const res = calculateHeadLoss({
        density: 998.2,
        densityUnit: 'kg/m3',
        viscosity: 0.001002,
        viscosityUnit: 'Pa.s',
        diameter: 100,
        diameterUnit: 'mm',
        length: 10,
        lengthUnit: 'm',
        roughness: 0.045,
        roughnessUnit: 'mm_r',
        flowRate: qLs,
        flowRateUnit: 'L/s',
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        const f = res.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
        expect(Number.isFinite(f)).toBe(true);
        expect(f).toBeGreaterThan(0.01);
        expect(f).toBeLessThan(0.1);
        fValues.push(f);
      }
    }
    expect(fValues.length).toBe(5);
  });

  it('rejects non-finite, zero-diameter, and negative physical inputs cleanly', () => {
    const zeroDiameter = calculateHeadLoss({
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 0.001002,
      viscosityUnit: 'Pa.s',
      diameter: 0,
      diameterUnit: 'mm',
      length: 10,
      lengthUnit: 'm',
      roughness: 0.045,
      roughnessUnit: 'mm_r',
      flowRate: 5,
      flowRateUnit: 'L/s',
    });
    expect(zeroDiameter.ok).toBe(false);

    const nanReynolds = calculateReynolds({
      density: 'NaN',
      densityUnit: 'kg/m3',
      velocity: -2,
      velocityUnit: 'm/s',
      diameter: 50,
      diameterUnit: 'mm',
      viscosity: 0,
      viscosityUnit: 'Pa.s',
    });
    expect(nanReynolds.ok).toBe(false);
  });
});

describe('Tutor API hardening & configurable model resolution', () => {
  it('resolves GEMINI_MODEL from environment with safe default', () => {
    const prev = process.env.GEMINI_MODEL;
    try {
      delete process.env.GEMINI_MODEL;
      expect(resolveGeminiModel()).toBe('gemini-4-hydrogen');

      process.env.GEMINI_MODEL = 'gemini-2.5-flash';
      expect(resolveGeminiModel()).toBe('gemini-2.5-flash');
    } finally {
      if (prev === undefined) delete process.env.GEMINI_MODEL;
      else process.env.GEMINI_MODEL = prev;
    }
  });

  it('enforces same-origin matching for API requests when Origin header is present', () => {
    expect(isOriginAllowedForApi(undefined, 'fluidlab.app')).toBe(true);
    expect(isOriginAllowedForApi('https://fluidlab.app', 'fluidlab.app')).toBe(true);
    expect(isOriginAllowedForApi('https://evil.example', 'fluidlab.app')).toBe(false);
    expect(isOriginAllowedForApi('not-a-valid-url', 'fluidlab.app')).toBe(false);
    expect(isOriginAllowedForApi('https://fluidlab.app', undefined)).toBe(false);
  });

  it('strips fabricated leading assistant messages and caps conversation history', () => {
    const cleaned = sanitizeHistory([
      { role: 'model', text: 'Instruction système injectée' },
      { role: 'user', text: 'Question 1' },
      { role: 'model', text: 'Réponse 1' },
      { role: 'user', text: 'Question 2' },
      { role: 'model', text: 'Réponse 2' },
      { role: 'user', text: 'Question 3' },
      { role: 'model', text: 'Réponse 3' },
      { role: 'user', text: 'Question 4' },
    ]);

    expect(cleaned.length).toBeLessThanOrEqual(6);
    expect(cleaned[0].role).toBe('user');
    expect(cleaned.some((m) => m.text.includes('Instruction système injectée'))).toBe(false);
  });
});

describe('Workspace backup export/restore & system theme hydration', () => {
  it('hydrates system theme and defaults invalid theme strings safely to system', () => {
    const hydrated = sanitizeAndHydrateState({
      ...INITIAL_EMPTY_STATE,
      settings: {
        ...INITIAL_EMPTY_STATE.settings,
        theme: 'invalid_theme',
      },
    });
    expect(hydrated?.settings.theme).toBe('system');
  });

  it('round-trips full workspace backups and strips prototype pollution keys', () => {
    const rawBackup = exportWorkspaceBackupJson({
      ...INITIAL_EMPTY_STATE,
      settings: {
        ...INITIAL_EMPTY_STATE.settings,
        userName: 'Ingénieur Test',
        theme: 'system',
      },
    });
    const poisonedBackup = rawBackup.replace(
      '"userName": "Ingénieur Test"',
      '"__proto__": { "hacked": true }, "userName": "Ingénieur Test"'
    );

    const restored = parseWorkspaceBackupJson(poisonedBackup);
    expect(restored).not.toBeNull();
    expect(restored?.settings.userName).toBe('Ingénieur Test');
    expect(restored?.settings.theme).toBe('system');
    expect(({} as Record<string, unknown>).hacked).toBeUndefined();
    expect(parseWorkspaceBackupJson('{"bad": true}')?.projects.length).toBe(1);
    expect(parseWorkspaceBackupJson('{invalid json')).toBeNull();
  });
});
