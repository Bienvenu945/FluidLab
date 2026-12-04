import katex from 'katex';
import { describe, expect, it } from 'vitest';
import {
  normalizeLatexForDisplay,
  parseMathSegments,
  stripMathDelimiters,
} from '../../src/components/scientific/MathFormula';
import { EXERCISES_BANK } from '../../src/data/exercises/exercisesData';
import { LIBRARY_ENTRIES } from '../../src/data/formulas/libraryData';
import { CALCULATOR_TOOLS } from '../../src/features/calculator/calculatorToolsMeta';
import {
  calculateCompressibleFlow,
  calculateStokesPoiseuille,
  calculateVolumetricPump,
} from '../../src/physics/calculations/books_models';
import {
  calculateBernoulli,
  calculateCircularArea,
  calculateDensity,
  calculateFlowAndVelocity,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateReynolds,
  calculateVenturi,
} from '../../src/physics/calculations/engine';
import {
  calculateNpshaTool,
  calculateOrificeFlow,
  calculateParallelPipes,
  calculatePitotVelocity,
} from '../../src/physics/calculations/instruments_networks';
import { CalculationOutput } from '../../src/physics/types';

function assertLatexParses(latex: string, context: string) {
  const normalized = normalizeLatexForDisplay(latex);
  expect(() => {
    const html = katex.renderToString(normalized, {
      displayMode: false,
      throwOnError: true,
      strict: false,
      trust: false,
      maxSize: 500,
      maxExpand: 120,
    });
    expect(html.length, `Empty KaTeX output for ${context}`).toBeGreaterThan(0);
  }, `KaTeX parse error in ${context}: "${latex}"`).not.toThrow();
}

function assertProseMathParses(text: string | undefined, context: string) {
  if (!text) return;
  const segments = parseMathSegments(text);
  // Ensure no stray unclosed single '$' in prose (ignoring escaped '\$' and valid '$...$' / '$$...$$')
  for (const seg of segments) {
    if (seg.type === 'inline' || seg.type === 'block') {
      assertLatexParses(seg.content, `${context} (${seg.type})`);
    } else {
      const bareDollars = seg.content.match(/\$/g);
      expect(
        bareDollars,
        `Unmatched '$' delimiter left in text segment for ${context}: "${text}"`
      ).toBeNull();
    }
  }
}

function assertCalculationOutputMath(out: CalculationOutput, context: string) {
  assertLatexParses(out.model.formulaLatex, `${context}.model.formulaLatex`);
  out.model.assumptions.forEach((a, i) => assertProseMathParses(a, `${context}.model.assumptions[${i}]`));
  assertProseMathParses(out.model.validityDomain, `${context}.model.validityDomain`);
  assertProseMathParses(out.model.numericalMethod, `${context}.model.numericalMethod`);

  out.inputs.forEach((inp, i) => {
    assertProseMathParses(inp.label, `${context}.inputs[${i}].label`);
    assertLatexParses(inp.symbol, `${context}.inputs[${i}].symbol`);
  });

  out.steps.forEach((step, i) => {
    assertProseMathParses(step.title, `${context}.steps[${i}].title`);
    if (step.formulaLatex) assertLatexParses(step.formulaLatex, `${context}.steps[${i}].formulaLatex`);
    if (step.substitution) assertLatexParses(step.substitution, `${context}.steps[${i}].substitution`);
    assertProseMathParses(step.resultText, `${context}.steps[${i}].resultText`);
  });

  assertProseMathParses(out.primaryResult.label, `${context}.primaryResult.label`);
  assertLatexParses(out.primaryResult.symbol, `${context}.primaryResult.symbol`);
  assertProseMathParses(out.primaryResult.categoryLabel, `${context}.primaryResult.categoryLabel`);

  out.secondaryResults.forEach((sec, i) => {
    assertProseMathParses(sec.label, `${context}.secondaryResults[${i}].label`);
    assertLatexParses(sec.symbol, `${context}.secondaryResults[${i}].symbol`);
    assertProseMathParses(sec.note, `${context}.secondaryResults[${i}].note`);
  });

  assertProseMathParses(out.interpretation, `${context}.interpretation`);
  out.warnings.forEach((w, i) => assertProseMathParses(w, `${context}.warnings[${i}]`));
}

describe('Rendu mathématique KaTeX universel', () => {
  it('découpe correctement prose, inline $...$ et blocs $$...$$ sans perte de texte', () => {
    const segs = parseMathSegments(
      'Équation $$\\Delta H = f \\frac{L}{D} \\frac{v^2}{2g}$$ avec $Re = 10^5$ et coût \\$5.'
    );
    expect(segs).toEqual([
      { type: 'text', content: 'Équation ' },
      { type: 'block', content: '\\Delta H = f \\frac{L}{D} \\frac{v^2}{2g}' },
      { type: 'text', content: ' avec ' },
      { type: 'inline', content: 'Re = 10^5' },
      { type: 'text', content: ' et coût $5.' },
    ]);

    expect(stripMathDelimiters('$Re \\ge 2\\,300$ et $\\eta_{\\text{global}} = 68{,}4\\text{ \\%}$')).toBe(
      'Re ≥ 2 300 et η_global = 68,4 %'
    );
    expect(stripMathDelimiters('$M \\ge 0{,}3$')).toBe('M ≥ 0,3');
  });

  it('valide toutes les formules et textes de la bibliothèque scientifique sans erreur KaTeX', () => {
    for (const entry of LIBRARY_ENTRIES) {
      assertLatexParses(entry.formulaLatex, `library:${entry.id}.formulaLatex`);
      assertProseMathParses(entry.title, `library:${entry.id}.title`);
      assertProseMathParses(entry.summary, `library:${entry.id}.summary`);
      assertProseMathParses(entry.definition, `library:${entry.id}.definition`);
      assertProseMathParses(entry.validityDomain, `library:${entry.id}.validityDomain`);
      assertProseMathParses(entry.signConvention, `library:${entry.id}.signConvention`);
      assertProseMathParses(entry.derivation, `library:${entry.id}.derivation`);
      entry.assumptions.forEach((a, i) => assertProseMathParses(a, `library:${entry.id}.assumptions[${i}]`));
      entry.symbols.forEach((v, i) => {
        assertLatexParses(v.symbol, `library:${entry.id}.symbols[${i}].symbol`);
        assertProseMathParses(v.meaning, `library:${entry.id}.symbols[${i}].meaning`);
        assertProseMathParses(v.unit, `library:${entry.id}.symbols[${i}].unit`);
      });
      assertProseMathParses(entry.solvedExample.statement, `library:${entry.id}.solvedExample.statement`);
      entry.solvedExample.solutionSteps.forEach((st, i) =>
        assertProseMathParses(st, `library:${entry.id}.solvedExample.solutionSteps[${i}]`)
      );
      assertProseMathParses(entry.solvedExample.finalAnswer, `library:${entry.id}.solvedExample.finalAnswer`);
    }
  });

  it('valide tous les exercices, indices, formules et corrigés pas-à-pas sans erreur KaTeX', () => {
    for (const ex of EXERCISES_BANK) {
      assertProseMathParses(ex.title, `exercise:${ex.id}.title`);
      assertProseMathParses(ex.statement, `exercise:${ex.id}.statement`);
      assertProseMathParses(ex.hint, `exercise:${ex.id}.hint`);
      if (ex.type === 'numeric' && ex.formulaHintLatex) {
        assertLatexParses(ex.formulaHintLatex, `exercise:${ex.id}.formulaHintLatex`);
      }
      if (ex.type === 'qcm') {
        ex.options.forEach((opt, i) => assertProseMathParses(opt, `exercise:${ex.id}.options[${i}]`));
      }
      ex.correctionSteps.forEach((step, i) => {
        assertProseMathParses(step, `exercise:${ex.id}.correctionSteps[${i}]`);
      });
    }
  });

  it('valide les symboles et formules canoniques de tous les outils calculateurs', () => {
    for (const tool of CALCULATOR_TOOLS) {
      assertLatexParses(tool.symbol, `tool:${tool.id}.symbol`);
      assertLatexParses(tool.formulaLatex, `tool:${tool.id}.formulaLatex`);
    }
  });

  it('valide les étapes, unités, symboles et interprétations des 15 solveurs physiques', () => {
    const cases: Array<{ name: string; res: ReturnType<typeof calculateCircularArea> }> = [
      { name: 'section', res: calculateCircularArea({ diameter: 100, diameterUnit: 'mm' }) },
      {
        name: 'flow:find_velocity',
        res: calculateFlowAndVelocity({
          mode: 'find_velocity',
          diameter: 50,
          diameterUnit: 'mm',
          flowRate: 2,
          flowRateUnit: 'L/s',
        }),
      },
      {
        name: 'flow:find_flow',
        res: calculateFlowAndVelocity({
          mode: 'find_flow',
          diameter: 50,
          diameterUnit: 'mm',
          velocity: 1.5,
          velocityUnit: 'm/s',
        }),
      },
      {
        name: 'flow:volume_time',
        res: calculateFlowAndVelocity({
          mode: 'volume_time',
          volume: 30,
          volumeUnit: 'L',
          time: 15,
          timeUnit: 's',
        }),
      },
      {
        name: 'density',
        res: calculateDensity({ mass: 5, massUnit: 'kg', volume: 4, volumeUnit: 'L' }),
      },
      {
        name: 'hydrostatics',
        res: calculateHydrostaticPressure({
          p0: 101.325,
          p0Unit: 'kPa',
          density: 1000,
          densityUnit: 'kg/m3',
          depth: 10,
          depthUnit: 'm',
        }),
      },
      {
        name: 'reynolds',
        res: calculateReynolds({
          density: 998.2,
          densityUnit: 'kg/m3',
          velocity: 2,
          velocityUnit: 'm/s',
          diameter: 50,
          diameterUnit: 'mm',
          viscosity: 1.002,
          viscosityUnit: 'mPa.s',
        }),
      },
      {
        name: 'bernoulli',
        res: calculateBernoulli({
          density: 1000,
          densityUnit: 'kg/m3',
          flowRate: 10,
          flowRateUnit: 'L/s',
          d1: 100,
          d1Unit: 'mm',
          z1: 0,
          z1Unit: 'm',
          p1: 200,
          p1Unit: 'kPa',
          d2: 50,
          d2Unit: 'mm',
          z2: 0,
          z2Unit: 'm',
          headLoss: 0.5,
        }),
      },
      {
        name: 'head_loss',
        res: calculateHeadLoss({
          density: 998.2,
          densityUnit: 'kg/m3',
          viscosity: 1.002,
          viscosityUnit: 'mPa.s',
          diameter: 100,
          diameterUnit: 'mm',
          length: 50,
          lengthUnit: 'm',
          roughness: 0.045,
          roughnessUnit: 'mm_r',
          flowRate: 15,
          flowRateUnit: 'L/s',
          kSingular: 2.5,
        }),
      },
      {
        name: 'venturi',
        res: calculateVenturi({
          d1: 100,
          d1Unit: 'mm',
          d2: 50,
          d2Unit: 'mm',
          deltaP: 12,
          deltaPUnit: 'kPa',
          density: 1000,
          densityUnit: 'kg/m3',
          cd: 0.98,
        }),
      },
      {
        name: 'pitot',
        res: calculatePitotVelocity({
          deltaP: 4.5,
          deltaPUnit: 'kPa',
          density: 1.204,
          densityUnit: 'kg/m3',
          cp: 1,
        }),
      },
      {
        name: 'orifice',
        res: calculateOrificeFlow({
          pipeDiameter: 100,
          pipeDiameterUnit: 'mm',
          orificeDiameter: 50,
          orificeDiameterUnit: 'mm',
          deltaP: 15,
          deltaPUnit: 'kPa',
          density: 1000,
          densityUnit: 'kg/m3',
          cd: 0.61,
        }),
      },
      {
        name: 'parallel_pipes',
        res: calculateParallelPipes({
          totalFlow: 30,
          totalFlowUnit: 'L/s',
          density: 998.2,
          densityUnit: 'kg/m3',
          viscosity: 1.002,
          viscosityUnit: 'mPa.s',
          d1: 100,
          d1Unit: 'mm',
          l1: 100,
          l1Unit: 'm',
          eps1: 0.045,
          eps1Unit: 'mm_r',
          k1: 2,
          d2: 80,
          d2Unit: 'mm',
          l2: 80,
          l2Unit: 'm',
          eps2: 0.045,
          eps2Unit: 'mm_r',
          k2: 1.5,
        }),
      },
      {
        name: 'npsha',
        res: calculateNpshaTool({
          pAtm: 101.325,
          pAtmUnit: 'kPa',
          pTankRel: 0,
          pTankRelUnit: 'kPa',
          pVapor: 2.34,
          pVaporUnit: 'kPa',
          density: 998.2,
          densityUnit: 'kg/m3',
          zSuction: -3.0,
          zSuctionUnit: 'm',
          hfSuction: 0.8,
          hfSuctionUnit: 'm',
          npshr: 3.2,
        }),
      },
      {
        name: 'volumetric_pump:rotary',
        res: calculateVolumetricPump({
          mode: 'rotary',
          displacement: 75,
          displacementUnit: 'cm3',
          speedRpm: 1500,
          volumetricEfficiency: 96,
          deltaP: 6,
          deltaPUnit: 'bar',
          pumpEfficiency: 82,
          transmissionEfficiency: 95,
          motorEfficiency: 90,
        }),
      },
      {
        name: 'volumetric_pump:piston',
        res: calculateVolumetricPump({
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
        }),
      },
      {
        name: 'stokes_poiseuille:poiseuille',
        res: calculateStokesPoiseuille({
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
        }),
      },
      {
        name: 'stokes_poiseuille:stokes',
        res: calculateStokesPoiseuille({
          mode: 'stokes',
          particleRadius: 5,
          particleRadiusUnit: 'mm',
          particleDensity: 2500,
          particleDensityUnit: 'kg/m3',
          density: 998.2,
          densityUnit: 'kg/m3',
          viscosity: 1.002,
          viscosityUnit: 'mPa.s',
        }),
      },
      {
        name: 'compressible',
        res: calculateCompressibleFlow({
          temperatureC: 20,
          staticPressure: 100,
          staticPressureUnit: 'kPa',
          velocity: 274.55,
          velocityUnit: 'm/s',
          gamma: 1.4,
          specificGasConstant: 287.058,
        }),
      },
    ];

    for (const c of cases) {
      expect(c.res.ok, `Solver ${c.name} should succeed`).toBe(true);
      if (c.res.ok) {
        assertCalculationOutputMath(c.res.data, `solver:${c.name}`);
      }
    }
  });
});
