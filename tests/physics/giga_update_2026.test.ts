import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { parseMarkdownBlocks } from '../../src/components/scientific/RichMarkdownBlock';
import {
  OFFICIAL_3D_UNAVAILABLE_MESSAGE,
  OFFICIAL_3D_UNAVAILABLE_TITLE,
} from '../../src/components/scientific/three/LazyThreeViewers';
import { EXERCISES_BANK } from '../../src/data/exercises/exercisesData';
import { UNIVERSITY_DISCIPLINE_SHEETS } from '../../src/data/formulas/universityDisciplinesData';
import { EXTERNAL_RESOURCES_CATALOG } from '../../src/data/library/externalCatalogData';

const ROOT = path.resolve(__dirname, '../..');

describe('Giga Update 2026 — Vérifications transversales', () => {
  it('applique le message officiel d’indisponibilité 3D et n’initialise aucun moteur WebGL', () => {
    expect(OFFICIAL_3D_UNAVAILABLE_TITLE).toBe('Prévisualisation 3D indisponible');
    expect(OFFICIAL_3D_UNAVAILABLE_MESSAGE).toBe(
      'La prévisualisation 3D n’est pas disponible dans cette version de FLUIDLAB. Veuillez patienter jusqu’à une prochaine version pour retrouver cette fonctionnalité.'
    );

    const lazyViewers = fs.readFileSync(
      path.join(ROOT, 'src/components/scientific/three/LazyThreeViewers.tsx'),
      'utf8'
    );
    expect(lazyViewers).not.toContain('new THREE.');
    expect(lazyViewers).not.toContain('WebGLRenderer');
    expect(lazyViewers).not.toContain('En cours de développement');
  });

  it('enregistre LegendComponent dans la configuration ECharts 2D', () => {
    const echartsSetup = fs.readFileSync(
      path.join(ROOT, 'src/components/scientific/echartsSetup.ts'),
      'utf8'
    );
    expect(echartsSetup).toContain('LegendComponent');
    expect(echartsSetup).toContain('LegendComponentOption');
  });

  it('supporte le Markdown inline sécurisé dans MathText sans dangerouslySetInnerHTML', () => {
    const mathFormula = fs.readFileSync(
      path.join(ROOT, 'src/components/scientific/MathFormula.tsx'),
      'utf8'
    );
    expect(mathFormula).toContain('function renderInlineMarkdown');
    expect(mathFormula).toContain('<strong');
    expect(mathFormula).toContain('<em');
    expect(mathFormula).toContain('<code');
  });

  it('fournit un catalogue externe en libre accès complet, unique et marqué En ligne', () => {
    expect(EXTERNAL_RESOURCES_CATALOG.length).toBeGreaterThanOrEqual(8);
    const ids = new Set<string>();
    const urls = new Set<string>();
    for (const item of EXTERNAL_RESOURCES_CATALOG) {
      expect(ids.has(item.id)).toBe(false);
      expect(urls.has(item.url)).toBe(false);
      ids.add(item.id);
      urls.add(item.url);

      expect(item.url.startsWith('https://')).toBe(true);
      expect(item.availability).toBe('online_only');
      expect(item.authorOrOrg.trim().length).toBeGreaterThan(2);
      expect(item.license.trim().length).toBeGreaterThan(2);
      expect(item.discipline.trim().length).toBeGreaterThan(2);
    }
  });

  it('vérifie numériquement les nouveaux exercices ajoutés à la banque', () => {
    const byId = new Map(EXERCISES_BANK.map((e) => [e.id, e]));

    const affinity = byId.get('ex_pump_affinity_1');
    expect(affinity && affinity.type === 'numeric' ? affinity.expectedValue : null).toBeCloseTo(
      25 * Math.pow(1740 / 1450, 2),
      6
    );

    const hammer = byId.get('ex_water_hammer_1');
    expect(hammer && hammer.type === 'numeric' ? hammer.expectedValue : null).toBeCloseTo(
      (1000 * 1000 * 2.0) / 1e5,
      6
    );

    const turbine = byId.get('ex_turbine_power_1');
    expect(turbine && turbine.type === 'numeric' ? turbine.expectedValue : null).toBeCloseTo(
      (0.85 * 1000 * 9.81 * 0.8 * 50) / 1000,
      6
    );

    const cavitation = byId.get('ex_cavitation_qcm_1');
    expect(cavitation?.type).toBe('qcm');
  });

  it('empêche le retour de séparateurs décoratifs | dans le pied de page et les panneaux pompes', () => {
    const appShell = fs.readFileSync(
      path.join(ROOT, 'src/components/layout/AppShell.tsx'),
      'utf8'
    );
    expect(appShell).not.toContain('<span aria-hidden="true">|</span>');

    const pumpSetup = fs.readFileSync(
      path.join(ROOT, 'src/features/pumps/PumpSetupPanel.tsx'),
      'utf8'
    );
    expect(pumpSetup).not.toContain('Pa·s |');
  });

  it('parse correctement les blocs Markdown (titres, listes, citations, tableaux, code) sans altérer LaTeX', () => {
    const sample = [
      '# Titre principal',
      'Paragraphe avec **gras** et $\\lvert x \\rvert$.',
      '> Citation pédagogique',
      '- Point 1',
      '- Point 2',
      '1. Étape A',
      '2. Étape B',
      '| Grandeur | Unité |',
      '| --- | --- |',
      '| Débit | m³/s |',
      '```ts',
      'const Re = (rho * v * D) / mu;',
      '```',
    ].join('\n');

    const blocks = parseMarkdownBlocks(sample);
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'quote',
      'ul',
      'ol',
      'table',
      'code',
    ]);
    const table = blocks.find((b) => b.type === 'table');
    expect(table && table.type === 'table' ? table.headers : []).toEqual(['Grandeur', 'Unité']);
    expect(table && table.type === 'table' ? table.rows[0] : []).toEqual(['Débit', 'm³/s']);
  });

  it('valide les fiches universitaires interdisciplinaires (métadonnées + KaTeX sans erreur)', () => {
    expect(UNIVERSITY_DISCIPLINE_SHEETS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set<string>();
    for (const sheet of UNIVERSITY_DISCIPLINE_SHEETS) {
      expect(ids.has(sheet.id)).toBe(false);
      ids.add(sheet.id);
      expect(sheet.offlineAvailable).toBe(true);
      expect(sheet.language).toBe('fr');
      expect(sheet.source.trim().length).toBeGreaterThan(5);
      expect(sheet.license.trim().length).toBeGreaterThan(5);
      expect(() =>
        katex.renderToString(sheet.formulaLatex, { displayMode: true, throwOnError: true })
      ).not.toThrow();
    }
  });

  it('active la légende défilante ECharts dans ScientificChart pour plusieurs courbes', () => {
    const chartSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/scientific/ScientificChart.tsx'),
      'utf8'
    );
    expect(chartSrc).toContain("type: 'scroll'");
    expect(chartSrc).toContain('visibleSeries.length > 1');
  });
});
