import {
  BibliographicSource,
  EngineeringProject,
  PROVENANCE_LABELS,
} from '../../core/models';
import {
  DIMENSIONLESS_NUMBERS_TABLE,
  FLUID_THERMOPHYSICAL_TABLE,
  PIPE_ROUGHNESS_TABLE,
  SINGULAR_LOSSES_TABLE,
  STANDARDS_NORMS_TABLE,
} from '../../data/formulas/engineeringTablesData';
import {
  BIBLIOGRAPHIC_REGISTRY,
  LIBRARY_ENTRIES,
  LibraryEntry,
} from '../../data/formulas/libraryData';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { CalculatorToolId } from '../../physics/types';

export interface DocumentaryContext {
  source: 'calculator' | 'lab' | 'library' | 'pump' | 'exercise' | 'general';
  toolTitle?: string;
  formulaLatex?: string;
  assumptions?: string[];
  inputs?: Array<{ label: string; symbol: string; value: number; unit: string }>;
  result?: { label: string; symbol: string; value: number; unit: string; categoryLabel?: string };
  warnings?: string[];
}

export type LocalRagDocKind =
  | 'library_sheet'
  | 'bibliography'
  | 'fluid_property'
  | 'roughness'
  | 'engineering_table'
  | 'project_data';

export interface LocalRagHit {
  id: string;
  kind: LocalRagDocKind;
  title: string;
  subtitle: string;
  excerpt: string;
  formulaLatex?: string;
  validityDomain?: string;
  assumptions?: string[];
  citations: string[];
  provenanceLabel: string;
  score: number; // Normalized 0..100
  matchedTerms: string[];
  entryId?: string;
  calculatorTool?: CalculatorToolId;
  opensPumpModule?: boolean;
}

interface InternalRagDocument {
  id: string;
  kind: LocalRagDocKind;
  title: string;
  subtitle: string;
  keywords: string;
  body: string;
  formulaLatex?: string;
  validityDomain?: string;
  assumptions?: string[];
  citations: string[];
  provenanceLabel: string;
  entryId?: string;
  calculatorTool?: CalculatorToolId;
  opensPumpModule?: boolean;
}

const STOP_WORDS = new Set([
  'le',
  'la',
  'les',
  'un',
  'une',
  'des',
  'du',
  'de',
  'd',
  'et',
  'ou',
  'en',
  'dans',
  'sur',
  'par',
  'pour',
  'avec',
  'sans',
  'est',
  'sont',
  'que',
  'qui',
  'quoi',
  'quel',
  'quelle',
  'quels',
  'quelles',
  'comment',
  'pourquoi',
  'ce',
  'cet',
  'cette',
  'ces',
  'mon',
  'ma',
  'mes',
  'ton',
  'sa',
  'son',
  'ses',
  'au',
  'aux',
  'il',
  'elle',
  'on',
  'nous',
  'vous',
  'plus',
  'moins',
  'entre',
  'lors',
  'faire',
  'peut',
  'faut',
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  npsh: ['cavitation', 'npsha', 'npshr', 'aspiration', 'vapeur', 'saturante'],
  cavitation: ['npsh', 'npsha', 'npshr', 'vapeur', 'iso 9906'],
  darcy: ['colebrook', 'pertes', 'charge', 'frottement', 'moody', 'weisbach'],
  colebrook: ['darcy', 'moody', 'frottement', 'rugosite', 'turbulent'],
  moody: ['colebrook', 'darcy', 'frottement', 'reynolds', 'rugosite'],
  venturi: ['deprimogene', 'iso 5167', 'diaphragme', 'debitmetre', 'col'],
  diaphragme: ['venturi', 'iso 5167', 'deprimogene', 'orifice'],
  pitot: ['prandtl', 'iso 3966', 'vitesse locale', 'arret', 'dynamique'],
  affinite: ['similitude', 'rognage', 'vitesse', 'diametre', 'roue', 'pompe'],
  rognage: ['affinite', 'diametre', 'roue', 'karassik', '15'],
  pompe: ['hauteur', 'manometrique', 'rendement', 'fonctionnement', 'reseau', 'iso 9906'],
  reseau: ['parallele', 'branche', 'intersection', 'fonctionnement', 'pertes'],
  bernoulli: ['charge', 'piezometrique', 'cinetique', 'euler'],
  reynolds: ['laminaire', 'turbulent', 'viscosite', 'transition', '2300'],
  hydrostatique: ['pression', 'profondeur', 'pascal', 'surface'],
  viscosite: ['reynolds', 'mu', 'nu', 'fluide', 'glycerine', 'huile'],
  volumetrique: ['cylindree', 'piston', 'rotative', 'engrenage', 'palettes', 'saker', 'soupape'],
  cylindree: ['volumetrique', 'piston', 'debit', 'tour', 'saker'],
  piston: ['volumetrique', 'cylindree', 'course', 'effet', 'saker'],
  rendement: ['global', 'moteur', 'transmission', 'pompe', 'puissance', 'electrique', 'saker'],
  poiseuille: ['laminaire', 'parabolique', 'tube', 'landau', 'lifchitz', 'debit'],
  stokes: ['sedimentation', 'sphere', 'traine', 'rampant', 'landau', 'lifchitz'],
  sedimentation: ['stokes', 'sphere', 'vitesse', 'limite', 'traine'],
  compressible: ['mach', 'son', 'isentropique', 'saint venant', 'arret', 'choc', 'landau'],
  mach: ['compressible', 'son', 'isentropique', 'subsonique', 'supersonique', 'saint venant'],
  kolmogorov: ['turbulence', 'cascade', 'dissipation', 'spectre', 'landau'],
  landau: ['lifchitz', 'poiseuille', 'stokes', 'kolmogorov', 'compressible', 'mach'],
  saker: ['pompe', 'volumetrique', 'hmt', 'npsh', 'cavitation', 'rendement'],
  coude: ['singuliere', 'idelchik', 'miller', 'borda', 'vanne', 'pertes'],
  vanne: ['kv', 'cv', 'singuliere', 'cavitation', 'reglage', 'soupape', 'papillon'],
  singuliere: ['idelchik', 'borda', 'carnot', 'coude', 'vanne', 'elargissement'],
  froude: ['manning', 'strickler', 'canal', 'surface libre', 'fluvial', 'torrentiel', 'ressaut'],
  manning: ['strickler', 'froude', 'canal', 'surface libre', 'belanger'],
  belier: ['allievi', 'joukowsky', 'celerite', 'onde', 'transitoire', 'surpression'],
  allievi: ['belier', 'joukowsky', 'celerite', 'transitoire'],
  navier: ['stokes', 'euler', 'viscosite', 'particulaire', 'batchelor'],
  euler: ['navier', 'quantite de mouvement', 'coude', 'turbomachine'],
  cordier: ['specifique', 'omega', 'diametre', 'pompe', 'turbine', 'cavitation'],
  bingham: ['rheologie', 'non newtonien', 'seuil', 'herschel', 'ostwald', 'chhabra'],
  rheologie: ['non newtonien', 'bingham', 'ostwald', 'herschel', 'chhabra'],
  blasius: ['couche limite', 'prandtl', 'schlichting', 'paroi', 'logarithmique'],
  buckingham: ['similitude', 'maquette', 'adimensionnel', 'pi'],
};

export function normalizeRagText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, ' ')
    .replace(/[-—–_/\\(){}[\],;:!?."“”«»=+*<>|$^]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeRagText(raw: string): string[] {
  const norm = normalizeRagText(raw);
  if (!norm) return [];
  const rawTokens = norm.split(' ');
  const out: string[] = [];
  for (const tok of rawTokens) {
    if (tok.length < 2) continue;
    if (STOP_WORDS.has(tok)) continue;
    out.push(tok);
  }
  return out;
}

function expandQueryTokens(baseTokens: string[]): Array<{ token: string; weight: number; isBase: boolean }> {
  const map = new Map<string, { weight: number; isBase: boolean }>();
  for (const tok of baseTokens) {
    map.set(tok, { weight: 1.8, isBase: true });
    const syns = QUERY_SYNONYMS[tok];
    if (syns) {
      for (const s of syns) {
        for (const sub of tokenizeRagText(s)) {
          const prev = map.get(sub);
          if (!prev) {
            map.set(sub, { weight: 0.35, isBase: false });
          }
        }
      }
    }
  }
  return Array.from(map.entries()).map(([token, info]) => ({
    token,
    weight: info.weight,
    isBase: info.isBase,
  }));
}

function tokenMatchesSet(queryToken: string, tokenSet: Set<string>): boolean {
  if (tokenSet.has(queryToken)) return true;
  if (queryToken.length < 4) return false;
  for (const cand of tokenSet) {
    if (
      cand.startsWith(queryToken) &&
      cand.length <= queryToken.length + 2
    ) {
      return true;
    }
    if (
      queryToken.startsWith(cand) &&
      cand.length >= 4 &&
      queryToken.length <= cand.length + 2
    ) {
      return true;
    }
  }
  return false;
}

function formatLibraryCitation(entry: LibraryEntry): string[] {
  if (entry.structuredSources.length > 0) {
    return entry.structuredSources.map(
      (s) => `${s.authorsOrBody} — ${s.title} (${s.sectionOrPage})`
    );
  }
  return entry.references;
}

function buildCorpus(
  customSources: BibliographicSource[] = [],
  project?: EngineeringProject | null
): InternalRagDocument[] {
  const docs: InternalRagDocument[] = [];

  // 1. Verified physics & engineering sheets
  for (const entry of LIBRARY_ENTRIES) {
    const symbolsText = entry.symbols
      .map((s) => `${s.symbol} ${s.meaning} ${s.unit}`)
      .join(' · ');
    const fullBody = [
      entry.summary,
      entry.definition,
      `Hypothèses : ${entry.assumptions.join(' ; ')}`,
      `Domaine de validité : ${entry.validityDomain}`,
      `Conventions : ${entry.signConvention}`,
      `Démonstration : ${entry.derivation}`,
      `Exemple : ${entry.solvedExample.statement} ${entry.solvedExample.solutionSteps.join(' ')} Résultat : ${entry.solvedExample.finalAnswer}`,
    ].join('\n');

    docs.push({
      id: `rag_${entry.id}`,
      kind: 'library_sheet',
      title: entry.title,
      subtitle: `Fiche modèle · ${entry.chapterTitle}`,
      keywords: `${entry.chapterTitle} ${symbolsText} ${entry.references.join(' ')}`,
      body: fullBody,
      formulaLatex: entry.formulaLatex,
      validityDomain: entry.validityDomain,
      assumptions: entry.assumptions,
      citations: formatLibraryCitation(entry),
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      entryId: entry.id,
      calculatorTool: entry.calculatorTool,
      opensPumpModule: entry.opensPumpModule,
    });
  }

  // 2. Bibliographic registry (official + custom user sources)
  const allSources: Array<{ src: BibliographicSource; isUser: boolean }> = [
    ...BIBLIOGRAPHIC_REGISTRY.map((src) => ({ src, isUser: false })),
    ...customSources.map((src) => ({ src, isUser: true })),
  ];

  for (const { src, isUser } of allSources) {
    docs.push({
      id: `rag_bib_${src.id}`,
      kind: 'bibliography',
      title: src.title,
      subtitle: `${src.authorsOrBody} · ${src.editionOrYear}`,
      keywords: `${src.classification} ${src.authorsOrBody} ${src.identifierOrUrl}`,
      body: `Portée : ${src.sectionOrPage}. Note de vérification : ${src.verificationNote}. Référence : ${src.identifierOrUrl}.`,
      citations: [`${src.authorsOrBody} (${src.editionOrYear}) — ${src.identifierOrUrl}`],
      provenanceLabel: isUser ? PROVENANCE_LABELS.manual_entry : PROVENANCE_LABELS.reference_source,
    });
  }

  // 3. Reference fluid properties (SI)
  for (const fl of FLUID_PRESETS) {
    docs.push({
      id: `rag_fluid_${fl.id}`,
      kind: 'fluid_property',
      title: `Propriétés fluide : ${fl.name}`,
      subtitle: `Fluide de référence SI (${fl.category}, ${fl.temperatureC} °C)`,
      keywords: `${fl.name} ${fl.category} masse volumique viscosite vapeur`,
      body: `ρ = ${fl.density} kg/m³ ; μ = ${fl.dynamicViscosity} Pa·s ; ν = ${fl.kinematicViscosity} m²/s ; pression de vapeur saturante p_v = ${fl.vaporPressurePa} Pa. ${fl.notes}`,
      citations: ['NIST Chemistry WebBook — Thermophysical Properties of Fluid Systems'],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      calculatorTool: 'reynolds',
    });
  }

  // 4. Pipe wall roughness presets
  for (const rp of ROUGHNESS_PRESETS) {
    docs.push({
      id: `rag_rough_${rp.id}`,
      kind: 'roughness',
      title: `Rugosité absolue : ${rp.material}`,
      subtitle: 'Tableau de rugosité ε (Darcy-Weisbach / Colebrook-White)',
      keywords: `rugosite epsilon conduite materiau darcy colebrook ${rp.material}`,
      body: `Matériau : ${rp.material}. Rugosité absolue ε = ${rp.roughnessMeters} m (${(
        rp.roughnessMeters * 1000
      ).toFixed(4)} mm). ${rp.notes}`,
      citations: ['Moody, L. F. (1944) — ASME Trans. 66', 'Çengel & Cimbala — Chap. 8'],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      calculatorTool: 'head_loss',
    });
  }

  // 4b. Expanded SI engineering tables (roughness, singular losses, dimensionless, fluids, norms)
  for (const r of PIPE_ROUGHNESS_TABLE) {
    docs.push({
      id: `rag_tbl_${r.id}`,
      kind: 'engineering_table',
      title: `Table rugosité : ${r.material}`,
      subtitle: `Abaque SI · ${r.roughnessMmLabel}`,
      keywords: `rugosite table si conduite ${r.material} ${r.standardOrSource}`,
      body: `Rugosité absolue : ${r.roughnessMmLabel} (${r.roughnessMetersLabel}). ${r.regimeNote}.`,
      citations: [r.standardOrSource],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      calculatorTool: 'head_loss',
    });
  }

  for (const s of SINGULAR_LOSSES_TABLE) {
    docs.push({
      id: `rag_tbl_${s.id}`,
      kind: 'engineering_table',
      title: `Perte singulière : ${s.component}`,
      subtitle: `Abaque Idelchik / Miller · $K \\approx ${s.kNominal}$`,
      keywords: `singuliere pertes charge coude vanne idelchik miller ${s.component}`,
      body: `${s.geometryOrCondition}. Coefficient $K$ dans la plage ${s.kRange}.`,
      formulaLatex: s.formulaLatex,
      citations: [s.source],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      calculatorTool: 'head_loss',
    });
  }

  for (const d of DIMENSIONLESS_NUMBERS_TABLE) {
    docs.push({
      id: `rag_tbl_${d.id}`,
      kind: 'engineering_table',
      title: `${d.name} (${d.symbolLatex})`,
      subtitle: `Nombre adimensionnel · ${d.physicalRatio}`,
      keywords: `adimensionnel similitude buckingham ${d.name} ${d.domain}`,
      body: `${d.formulaLatex}. Seuils : ${d.criticalThreshold}. Domaine : ${d.domain}.`,
      citations: ['Buckingham–Vaschy', 'White, F. M.'],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
    });
  }

  for (const f of FLUID_THERMOPHYSICAL_TABLE) {
    docs.push({
      id: `rag_tbl_${f.id}`,
      kind: 'engineering_table',
      title: `Table SI fluide : ${f.fluid}`,
      subtitle: `${f.phase} · $\\rho = ${f.densityKgM3}\\text{ kg/m}^3$`,
      keywords: `fluide table thermophysique iapws nist viscosite vapeur ${f.fluid}`,
      body: `Masse volumique $\\rho = ${f.densityKgM3}\\text{ kg/m}^3$ ; $\\mu = ${f.dynamicViscosityLabel}\\text{ Pa}\\cdot\\text{s}$ ; $\\nu = ${f.kinematicViscosityLabel}\\text{ m}^2\\text{/s}$ ; ${f.vaporOrSoundLabel}.`,
      citations: [f.source],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
      calculatorTool: 'reynolds',
    });
  }

  for (const std of STANDARDS_NORMS_TABLE) {
    docs.push({
      id: `rag_tbl_${std.id}`,
      kind: 'engineering_table',
      title: `Norme / Référence : ${std.code}`,
      subtitle: `${std.organization} · ${std.domain}`,
      keywords: `norme standard iso cei api en ${std.code} ${std.domain}`,
      body: `${std.scopeAndEquations}. Usage FLUIDLAB : ${std.applicationInFluidLab}.`,
      citations: [`${std.code} (${std.organization})`],
      provenanceLabel: PROVENANCE_LABELS.reference_source,
    });
  }

  // 5. Optional active user project items (datasets, pump studies, recent calculations)
  if (project) {
    for (const ds of project.datasets.slice(0, 15)) {
      const cols = ds.columns.map((c) => `${c.label} (${c.unit})`).join(', ');
      docs.push({
        id: `rag_proj_ds_${ds.id}`,
        kind: 'project_data',
        title: `Jeu de mesures : ${ds.name}`,
        subtitle: `Projet actif « ${project.name} » · ${ds.quality.validRows}/${ds.quality.totalRows} lignes valides`,
        keywords: `dataset csv xlsx mesures ${cols} ${ds.fileName || ''}`,
        body: `Description : ${ds.description || 'Aucune'}. Colonnes : ${cols}. Origine : ${ds.sourceDetail}.`,
        citations: [`Projet local : ${project.name} (${ds.provenance})`],
        provenanceLabel: PROVENANCE_LABELS[ds.provenance],
      });
    }

    for (const ps of project.pumpStudies.slice(0, 15)) {
      docs.push({
        id: `rag_proj_pump_${ps.id}`,
        kind: 'project_data',
        title: `Étude pompe : ${ps.name}`,
        subtitle: `${ps.manufacturer || 'Constructeur N/C'} ${ps.modelRef || ''} · ${ps.points.length} points`,
        keywords: `pompe courbe h(q) npsh debit ${ps.fluidName} ${ps.manufacturer} ${ps.modelRef}`,
        body: `Fluide : ${ps.fluidName} (ρ = ${ps.fluidDensityKgM3} kg/m³). Vitesse nominale : ${ps.ratedSpeedRpm ?? 'N/C'} tr/min. Diamètre roue : ${ps.impellerDiameterMm ?? 'N/C'} mm. Réseau mode : ${ps.network.mode} (H_géo = ${ps.network.staticHeadM} m). Note source : ${ps.sourceNote}.`,
        citations: [`Étude pompe locale : ${ps.name} (${PROVENANCE_LABELS[ps.provenance]})`],
        provenanceLabel: PROVENANCE_LABELS[ps.provenance],
        opensPumpModule: true,
      });
    }

    for (const calc of project.calculations.slice(0, 15)) {
      docs.push({
        id: `rag_proj_calc_${calc.id}`,
        kind: 'project_data',
        title: `Calcul enregistré : ${calc.toolTitle}`,
        subtitle: `${calc.primaryResult.label} = ${calc.primaryResult.value.toPrecision(4)} ${calc.primaryResult.unit}`,
        keywords: `calcul ${calc.toolId} ${calc.toolTitle} ${calc.primaryResult.label}`,
        body: `Entrées : ${calc.inputs.map((i) => `${i.symbol}=${i.value} ${i.unit}`).join(', ')}. Résultat : ${calc.primaryResult.label} = ${calc.primaryResult.value} ${calc.primaryResult.unit}. ${calc.interpretation}`,
        formulaLatex: calc.model.formulaLatex,
        citations: [`Moteur déterministe FLUIDLAB (${calc.model.name})`],
        provenanceLabel: PROVENANCE_LABELS.calculated,
        calculatorTool: calc.toolId,
      });
    }
  }

  return docs;
}

function buildBestExcerpt(doc: InternalRagDocument, queryTokens: string[]): string {
  const sentences = doc.body
    .split(/\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return doc.subtitle;

  let best = sentences[0];
  let bestCount = -1;
  for (const s of sentences) {
    const norm = normalizeRagText(s);
    let count = 0;
    for (const t of queryTokens) {
      if (norm.includes(t)) count++;
    }
    if (count > bestCount) {
      bestCount = count;
      best = s;
    }
  }

  const combined =
    best.length < 110 && sentences.length > 1 && best !== sentences[0]
      ? `${sentences[0]} ${best}`
      : best;
  return combined.length > 280 ? `${combined.slice(0, 277)}…` : combined;
}

export function searchLocalFluidKnowledge(
  query: string,
  options: {
    customSources?: BibliographicSource[];
    project?: EngineeringProject | null;
    limit?: number;
  } = {}
): LocalRagHit[] {
  const { customSources = [], project = null, limit = 6 } = options;
  const trimmed = query.trim();
  if (!trimmed) return [];

  const baseTokens = tokenizeRagText(trimmed);
  const normQuery = normalizeRagText(trimmed);
  if (baseTokens.length === 0 && normQuery.length < 2) return [];

  const expanded = expandQueryTokens(
    baseTokens.length > 0 ? baseTokens : [normQuery]
  );
  const corpus = buildCorpus(customSources, project);

  // Compute document frequency (DF) across corpus for BM25-like IDF weighting
  const docTokensCache = corpus.map((doc) => {
    const titleNorm = normalizeRagText(doc.title);
    const kwNorm = normalizeRagText(`${doc.subtitle} ${doc.keywords}`);
    const bodyNorm = normalizeRagText(doc.body);
    const titleSet = new Set(tokenizeRagText(titleNorm));
    const kwSet = new Set(tokenizeRagText(kwNorm));
    const bodySet = new Set(tokenizeRagText(bodyNorm));
    const allTokens = new Set([...titleSet, ...kwSet, ...bodySet]);
    return { doc, titleNorm, kwNorm, bodyNorm, titleSet, kwSet, bodySet, allTokens };
  });

  const N = corpus.length;
  const dfMap = new Map<string, number>();
  for (const { token } of expanded) {
    let df = 0;
    for (const item of docTokensCache) {
      if (tokenMatchesSet(token, item.allTokens)) {
        df++;
      }
    }
    dfMap.set(token, df);
  }

  const scored: Array<{ rawScore: number; hit: LocalRagHit }> = [];

  for (const item of docTokensCache) {
    let score = 0;
    let baseMatches = 0;
    const matched = new Set<string>();

    // Exact multi-word phrase boost
    if (normQuery.length >= 4) {
      if (item.titleNorm.includes(normQuery)) score += 12;
      else if (item.kwNorm.includes(normQuery)) score += 7;
      else if (item.bodyNorm.includes(normQuery)) score += 4;
    }

    for (const { token, weight, isBase } of expanded) {
      const df = dfMap.get(token) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      let tfBoost = 0;

      if (tokenMatchesSet(token, item.titleSet)) {
        tfBoost += 3.5;
      }
      if (tokenMatchesSet(token, item.kwSet)) {
        tfBoost += 2.2;
      }
      if (tokenMatchesSet(token, item.bodySet)) {
        tfBoost += 1.0;
      }

      if (tfBoost > 0) {
        score += weight * idf * tfBoost;
        matched.add(token);
        if (isBase) baseMatches += 1;
      }
    }

    if (score <= 0 || baseMatches === 0) continue;

    // Slight priority boost for core scientific sheets over generic project snippets
    if (item.doc.kind === 'library_sheet') score *= 1.15;

    scored.push({
      rawScore: score,
      hit: {
        id: item.doc.id,
        kind: item.doc.kind,
        title: item.doc.title,
        subtitle: item.doc.subtitle,
        excerpt: buildBestExcerpt(item.doc, Array.from(matched)),
        formulaLatex: item.doc.formulaLatex,
        validityDomain: item.doc.validityDomain,
        assumptions: item.doc.assumptions,
        citations: item.doc.citations,
        provenanceLabel: item.doc.provenanceLabel,
        score: 0,
        matchedTerms: Array.from(matched),
        entryId: item.doc.entryId,
        calculatorTool: item.doc.calculatorTool,
        opensPumpModule: item.doc.opensPumpModule,
      },
    });
  }

  if (scored.length === 0) return [];

  scored.sort((a, b) => b.rawScore - a.rawScore);
  const topScore = scored[0].rawScore;

  return scored.slice(0, limit).map((s) => ({
    ...s.hit,
    score: Math.max(15, Math.min(100, Math.round((s.rawScore / topScore) * 100))),
  }));
}

export function buildLocalRagFallbackAnswer(
  query: string,
  options: {
    customSources?: BibliographicSource[];
    project?: EngineeringProject | null;
    context?: DocumentaryContext | null;
    reasonLabel?: string;
  } = {}
): { answer: string; hits: LocalRagHit[] } {
  const { customSources = [], project = null, context = null, reasonLabel } = options;

  // Augment search query with active context title so contextual questions match relevant sheets
  const enrichedQuery = context?.toolTitle ? `${query} ${context.toolTitle}` : query;
  const hits = searchLocalFluidKnowledge(enrichedQuery, {
    customSources,
    project,
    limit: 4,
  });

  const sections: string[] = [];

  sections.push(
    `## Synthèse documentaire locale (hors ligne)`
  );
  if (reasonLabel) {
    sections.push(`*Mode actif : ${reasonLabel}.*`);
  }

  // 1. Exact deterministic context recap (never modified)
  if (context) {
    sections.push(`### 1. Données exactes du contexte actif`);
    if (context.toolTitle) {
      sections.push(`- **Module / Étude :** ${context.toolTitle}`);
    }
    if (context.result) {
      sections.push(
        `- **Résultat moteur :** \`${context.result.label} (${context.result.symbol}) = ${context.result.value} ${context.result.unit}\``
      );
    }
    if (context.inputs && context.inputs.length > 0) {
      const inputsLine = context.inputs
        .slice(0, 6)
        .map((i) => `${i.symbol}=${i.value} ${i.unit}`)
        .join(' · ');
      sections.push(`- **Grandeurs d'entrée :** \`${inputsLine}\``);
    }
    if (context.assumptions && context.assumptions.length > 0) {
      sections.push(
        `- **Hypothèses actives :** ${context.assumptions.slice(0, 3).join(' ; ')}`
      );
    }
    if (context.warnings && context.warnings.length > 0) {
      sections.push(
        `- **Avertissements / Données manquantes :** ${context.warnings.join(' ; ')}`
      );
    }
  }

  // 2. Retrieved verified sheets & references
  if (hits.length > 0) {
    sections.push(
      `### ${context ? '2' : '1'}. Passages et modèles pertinents de la base locale`
    );
    for (const hit of hits) {
      sections.push(`**${hit.title}** (${hit.subtitle} · pertinence ${hit.score} %)`);
      sections.push(`- ${hit.excerpt}`);
      if (hit.formulaLatex) {
        sections.push(`$$\n${hit.formulaLatex}\n$$`);
      }
      if (hit.validityDomain) {
        sections.push(`- **Domaine de validité :** ${hit.validityDomain}`);
      }
      if (hit.assumptions && hit.assumptions.length > 0) {
        sections.push(`- **Hypothèses clés :** ${hit.assumptions.slice(0, 2).join(' ; ')}`);
      }
      sections.push(`- **Source :** ${hit.citations[0] || hit.provenanceLabel}`);
    }
  } else {
    sections.push(
      `### ${context ? '2' : '1'}. Résultat de recherche locale`
    );
    sections.push(
      `Aucune fiche ou source locale ne correspond directement aux mots-clés de votre requête. Aucune valeur ou référence n'a été fabriquée.`
    );
    sections.push(
      `- Essayez des termes techniques explicites : \`Colebrook-White\`, \`NPSHa NPSHr\`, \`affinité\`, \`rognage\`, \`ISO 5167\`, \`Pitot\`, \`Bernoulli\`, \`Reynolds\` ou \`Eau 20 °C\`.`
    );
  }

  return {
    answer: sections.join('\n\n'),
    hits,
  };
}
