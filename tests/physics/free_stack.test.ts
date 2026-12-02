import { describe, expect, it } from 'vitest';
import { getTutorStatusPayload, processTutorRequest } from '../../api/_tutorCore';
import { BibliographicSource } from '../../src/core/models';
import { normalizeLatexForDisplay } from '../../src/components/scientific/MathFormula';
import { fitPolynomial } from '../../src/physics/calculations/pumps';
import { toPdfSafeText } from '../../src/services/export/pdfReport';
import {
  buildLocalRagFallbackAnswer,
  normalizeRagText,
  searchLocalFluidKnowledge,
} from '../../src/services/rag/localRag';
import { escapeChartHtml, safeCssColor } from '../../src/components/scientific/ScientificChart';
import {
  MAX_TABULAR_COLS,
  MAX_TABULAR_ROWS,
  parseDelimitedText,
  sanitizeCsvCell,
} from '../../src/services/data/tabularImport';
import {
  createDefaultProject,
  parseImportedProjectJson,
  sanitizeAndHydrateState,
} from '../../src/services/storage/localStore';

describe('Local RAG documentary search engine (offline)', () => {
  it('normalizes French accents and punctuation consistently', () => {
    expect(normalizeRagText('Écoulement — Pertes de charge (Colebrook-White)')).toBe(
      'ecoulement pertes de charge colebrook white'
    );
  });

  it('ranks Darcy-Weisbach & Colebrook-White highest for friction/roughness queries', () => {
    const hits = searchLocalFluidKnowledge('Colebrook-White rugosité perte de charge conduite');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].entryId).toBe('lib_darcy');
    expect(hits[0].score).toBe(100);
    expect(hits[0].citations.length).toBeGreaterThan(0);
  });

  it('retrieves cavitation, NPSHa and affinity laws sheets accurately', () => {
    const hitsNpsh = searchLocalFluidKnowledge('cavitation NPSHa NPSHr pompe');
    expect(hitsNpsh.some((h) => h.entryId === 'lib_pumps_affinity_npsh')).toBe(true);

    const hitsPitot = searchLocalFluidKnowledge('tube de Pitot ISO 3966 vitesse locale');
    expect(hitsPitot.some((h) => h.entryId === 'lib_pitot')).toBe(true);
  });

  it('indexes custom user bibliographic sources and active project data', () => {
    const customSources: BibliographicSource[] = [
      {
        id: 'custom_ksb',
        title: 'Notice technique KSB Etanorm 80-200',
        authorsOrBody: 'KSB Hydraulics',
        editionOrYear: '2024',
        sectionOrPage: 'Courbes page 18',
        identifierOrUrl: 'KSB-ETN-2024',
        classification: 'manufacturer_manual',
        verificationNote: 'Catalogue utilisateur importé',
      },
    ];

    const proj = createDefaultProject('Chercheur');
    proj.pumpStudies.push({
      id: 'p_test',
      name: 'Pompe Station Nord KSB',
      manufacturer: 'KSB',
      modelRef: 'Etanorm 80-200',
      provenance: 'user_import',
      sourceNote: 'Essai banc',
      qUnit: 'm3/h',
      hUnit: 'm',
      pUnit: 'kW',
      ratedSpeedRpm: 1450,
      impellerDiameterMm: 210,
      fluidName: 'Eau 20 °C',
      fluidDensityKgM3: 998.2,
      fluidViscosityPaS: 0.001002,
      points: [],
      network: {
        mode: 'physical_pipe',
        staticHeadM: 12,
        deltaPressureKpa: 0,
        pipeDiameterMm: 100,
        pipeLengthM: 60,
        roughnessMm: 0.045,
        kSingular: 2,
        quadCoeffK: 0.002,
        customPoints: [],
      },
      suction: {
        pAtmKpa: 101.325,
        pTankRelKpa: 0,
        zSuctionM: 1.5,
        hfSuctionM: 0.6,
        vaporPressureKpa: 2.34,
      },
      updatedAt: new Date().toISOString(),
    });

    const hits = searchLocalFluidKnowledge('Etanorm KSB Station Nord', {
      customSources,
      project: proj,
    });
    expect(hits.some((h) => h.kind === 'bibliography' && h.title.includes('Etanorm'))).toBe(true);
    expect(hits.some((h) => h.kind === 'project_data' && h.title.includes('Station Nord'))).toBe(true);
  });

  it('returns empty results rather than inventing hits for unrelated queries', () => {
    const hits = searchLocalFluidKnowledge('zzzzz inexistant qwerty xyz');
    expect(hits).toEqual([]);
  });

  it('builds a strictly grounded fallback answer preserving deterministic context numbers', () => {
    const res = buildLocalRagFallbackAnswer('Explique cette perte de charge', {
      context: {
        source: 'calculator',
        toolTitle: 'Pertes de charge Darcy-Weisbach',
        result: {
          label: 'Perte de charge ΔH',
          symbol: 'ΔH',
          value: 4.182,
          unit: 'm',
        },
        warnings: ['Rugosité supposée acier neuf (0,045 mm).'],
      },
      reasonLabel: 'Quota gratuit épuisé',
    });

    expect(res.answer).toContain('4.182 m');
    expect(res.answer).toContain('Quota gratuit épuisé');
    expect(res.answer).toContain('Rugosité supposée acier neuf');
    expect(res.answer).toContain('$$');
    expect(res.hits.length).toBeGreaterThan(0);
  });

  it('normalizes French decimal commas for KaTeX and formats pump polynomial fit LaTeX', () => {
    expect(normalizeLatexForDisplay('  1,002 \\times 9,81 = 9,83  ')).toBe(
      '1{,}002 \\times 9{,}81 = 9{,}83'
    );
    const fit = fitPolynomial([0, 10, 20, 30], [45, 42, 35, 24], 2);
    expect(fit).not.toBeNull();
    expect(fit?.equationLatex).toContain('Q^{2}');
    expect(fit?.equationLatex).toContain('\\,Q');
  });
});

describe('Offline PDF export text sanitizer & IndexedDB state hydration', () => {
  it('preserves French diacritics while converting non-WinAnsi hydraulic symbols cleanly', () => {
    const clean = toPdfSafeText('Rendement η = 74,2 % ; ΔH ≤ 3,5 m ; ρ = 998 kg/m³ ; T = 20 °C');
    expect(clean).toContain('eta = 74,2 %');
    expect(clean).toContain('Delta H <= 3,5 m');
    expect(clean).toContain('rho = 998 kg/m³');
    expect(clean).toContain('20 °C');
  });

  it('rejects malformed payloads and sanitizes valid workspace state safely', () => {
    expect(sanitizeAndHydrateState(null)).toBeNull();
    expect(sanitizeAndHydrateState('bad')).toBeNull();

    const validProj = createDefaultProject('Testeur');
    const hydrated = sanitizeAndHydrateState({
      projects: [validProj],
      activeProjectId: validProj.id,
      settings: {
        theme: 'dark',
        decimals: 4,
        useFrenchComma: false,
        gravity: 9.80665,
        userName: 'Alice',
        userRole: 'Enseignant',
      },
    });
    expect(hydrated).not.toBeNull();
    expect(hydrated?.settings.theme).toBe('dark');
    expect(hydrated?.settings.decimals).toBe(4);
    expect(hydrated?.projects[0].name).toBe(validProj.name);
  });
});

describe('Vercel/Express shared Gemini tutor handler', () => {
  it('validates empty or oversized prompts with 400 and exposes quota status safely', async () => {
    const emptyRes = await processTutorRequest({ body: { question: '   ' }, clientIp: '127.0.0.1' });
    expect(emptyRes.statusCode).toBe(400);

    const hugeRes = await processTutorRequest({
      body: { question: 'a'.repeat(2005) },
      clientIp: '127.0.0.1',
    });
    expect(hugeRes.statusCode).toBe(400);

    const status = getTutorStatusPayload();
    expect(typeof status.dailyLimit).toBe('number');
    expect(typeof status.dailyRemaining).toBe('number');
  });

  it('returns explicit 503 when GEMINI_API_KEY is absent instead of fabricating an AI answer', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const res = await processTutorRequest({
        body: { question: 'Explique Colebrook-White' },
        clientIp: '10.0.0.1',
      });
      expect(res.statusCode).toBe(503);
      expect(res.payload.answer).toBeUndefined();
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});

describe('Security hardening: tooltip escaping, tabular import limits & JSON sanitization', () => {
  it('escapes HTML payloads in chart tooltip labels/units and restricts color values', () => {
    const payload = '<img src=x onerror="alert(1)"> & \'test\'';
    expect(escapeChartHtml(payload)).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;test&#39;'
    );
    expect(safeCssColor('#0284c7')).toBe('#0284c7');
    expect(safeCssColor('red; background:url(javascript:alert(1))')).toBe('#0284c7');
  });

  it('neutralizes spreadsheet formula prefixes and enforces row/column limits on delimited imports', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe('"\'+SUM(A1:A2)"');

    const tooManyCols = Array.from({ length: MAX_TABULAR_COLS + 1 }, (_, i) => `C${i}`).join(';');
    expect(() => parseDelimitedText(`${tooManyCols}\n1`)).toThrow();

    const header = 'Q;H';
    const manyRows = Array.from({ length: MAX_TABULAR_ROWS + 1 }, (_, i) => `${i};${i * 2}`).join('\n');
    expect(() => parseDelimitedText(`${header}\n${manyRows}`)).toThrow();
  });

  it('strips prototype-pollution keys when parsing imported JSON projects', () => {
    const maliciousJson = JSON.stringify({
      schemaVersion: 'fluidlab_project_v1',
      project: {
        id: 'p1',
        name: 'Projet sûr',
        datasets: [],
        pumpStudies: [],
        calculations: [],
      },
    }).replace('"name":"Projet sûr"', '"__proto__":{"polluted":true},"name":"Projet sûr"');

    const imported = parseImportedProjectJson(maliciousJson);
    expect(imported).not.toBeNull();
    expect(imported?.name).toBe('Projet sûr');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
