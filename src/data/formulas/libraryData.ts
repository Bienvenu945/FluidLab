import { BibliographicSource } from '../../core/models';
import { CalculatorToolId } from '../../physics/types';

export interface LibrarySymbol {
  symbol: string;
  meaning: string;
  unit: string;
}

export interface LibraryEntry {
  id: string;
  chapterId: string;
  chapterTitle: string;
  title: string;
  summary: string;
  definition: string;
  formulaLatex: string;
  symbols: LibrarySymbol[];
  assumptions: string[];
  validityDomain: string;
  signConvention: string;
  derivation: string;
  solvedExample: {
    statement: string;
    solutionSteps: string[];
    finalAnswer: string;
  };
  references: string[];
  structuredSources: BibliographicSource[];
  calculatorTool?: CalculatorToolId;
  labExperiment?: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi';
  opensPumpModule?: boolean;
}

export const BIBLIOGRAPHIC_REGISTRY: BibliographicSource[] = [
  {
    id: 'src_white',
    title: 'Fluid Mechanics',
    authorsOrBody: 'White, F. M.',
    editionOrYear: '8e édition, McGraw-Hill, 2016 (ou éditions équivalentes)',
    sectionOrPage: 'Chap. 3 (Integral Relations), Chap. 6 (Viscous Flow in Ducts), Chap. 11 (Turbomachinery)',
    identifierOrUrl: 'ISBN 978-0-07-339827-3',
    classification: 'textbook',
    verificationNote: 'Ouvrage universitaire standard ; formules fondamentales synthétisées sans reproduction textuelle.',
  },
  {
    id: 'src_cengel',
    title: 'Fluid Mechanics: Fundamentals and Applications (Mécanique des fluides : fondements et applications)',
    authorsOrBody: 'Çengel, Y. A. & Cimbala, J. M.',
    editionOrYear: '4e édition, McGraw-Hill / De Boeck, 2018',
    sectionOrPage: 'Chap. 3 (Hydrostatique), Chap. 8 (Écoulements en conduite), Chap. 14 (Turbomachines)',
    identifierOrUrl: 'ISBN 978-1-259-69653-4',
    classification: 'textbook',
    verificationNote: 'Ouvrage de référence pour les bilans de charge, pertes singulières et NPSH.',
  },
  {
    id: 'src_comolet',
    title: 'Mécanique expérimentale des fluides — Tomes 1 et 2',
    authorsOrBody: 'Comolet, R.',
    editionOrYear: 'Dunod / Masson',
    sectionOrPage: 'Tome 1 (Statique et cinématique), Tome 2 (Dynamique des fluides réels, turbomachines)',
    identifierOrUrl: 'Référence académique francophone classique',
    classification: 'textbook',
    verificationNote: 'Ouvrage francophone de référence pour les TP, la similitude des pompes et la mesure de débit.',
  },
  {
    id: 'src_colebrook',
    title: 'Turbulent flow in pipes, with particular reference to the transition region between the smooth and rough pipe laws',
    authorsOrBody: 'Colebrook, C. F.',
    editionOrYear: 'Journal of the Institution of Civil Engineers, Vol. 11, No. 4, 1939',
    sectionOrPage: 'pp. 133–156',
    identifierOrUrl: 'DOI: 10.1680/ijoti.1939.13150',
    classification: 'paper',
    verificationNote: 'Article original établissant la relation implicite implémentée numériquement dans le moteur FLUIDLAB.',
  },
  {
    id: 'src_moody',
    title: 'Friction factors for pipe flow',
    authorsOrBody: 'Moody, L. F.',
    editionOrYear: 'Transactions of the ASME, Vol. 66, No. 8, 1944',
    sectionOrPage: 'pp. 671–684',
    identifierOrUrl: 'ASME Trans. 66 (1944)',
    classification: 'paper',
    verificationNote: 'Abaque et domaine de rugosité relative pour conduites circulaires.',
  },
  {
    id: 'src_iso_5167',
    title: 'ISO 5167 (Parties 1, 2 et 4) — Mesure de débit des fluides au moyen d’appareils déprimogènes',
    authorsOrBody: 'Organisation internationale de normalisation (ISO / TC 30)',
    editionOrYear: 'ISO 5167-2 (Diaphragmes) & ISO 5167-4 (Tubes de Venturi)',
    sectionOrPage: 'Sections géométriques β et équations de débit volumique',
    identifierOrUrl: 'https://www.iso.org/standard/79180.html',
    classification: 'standard',
    verificationNote: 'Norme citée pour la formulation de débit Q(Δp, β, Cd). Texte normatif protégé : le lecteur doit saisir Cd ou vérifier les longueurs droites selon la norme officielle.',
  },
  {
    id: 'src_iso_3966',
    title: 'ISO 3966 — Mesurage du débit des fluides dans les conduites fermées : Méthode d’exploration du champ des vitesses au moyen de tubes de Pitot doubles',
    authorsOrBody: 'Organisation internationale de normalisation (ISO)',
    editionOrYear: 'Édition en vigueur (ISO 3966)',
    sectionOrPage: 'Relation vitesse locale / pression dynamique et intégration Log-Tchebycheff',
    identifierOrUrl: 'https://www.iso.org/standard/43997.html',
    classification: 'standard',
    verificationNote: 'Référence normative pour les sondes de Pitot-Prandtl en conduite.',
  },
  {
    id: 'src_iso_9906',
    title: 'ISO 9906 — Pompes rotodynamiques : Essais de fonctionnement hydraulique',
    authorsOrBody: 'Organisation internationale de normalisation (ISO / TC 115)',
    editionOrYear: 'ISO 9906:2012 (Classes d’acceptation 1, 2, 3)',
    sectionOrPage: 'Définition de H, η, puissance absorbée et critères NPSH3 / cavitation',
    identifierOrUrl: 'https://www.iso.org/standard/44711.html',
    classification: 'standard',
    verificationNote: 'Norme de référence pour la réception des pompes centrifuges et les essais NPSHr.',
  },
  {
    id: 'src_karassik',
    title: 'Pump Handbook',
    authorsOrBody: 'Karassik, I. J., Messina, J. P., Cooper, P. & Heald, C. C.',
    editionOrYear: '4e édition, McGraw-Hill, 2008',
    sectionOrPage: 'Section 2 (Centrifugal Pumps), lois d’affinité, rognage de roue et associations',
    identifierOrUrl: 'ISBN 978-0-07-146044-6',
    classification: 'manufacturer_manual',
    verificationNote: 'Manuel de référence sur l’exploitation des pompes, limites du rognage (D₂/D₁ ≤ 15 %) et fonctionnement en parallèle.',
  },
  {
    id: 'src_nist_webbook',
    title: 'NIST Chemistry WebBook — Thermophysical Properties of Fluid Systems',
    authorsOrBody: 'National Institute of Standards and Technology (NIST)',
    editionOrYear: 'Mise à jour continue (accès public institutionnel)',
    sectionOrPage: 'Propriétés ρ, μ et pression de vapeur saturante p_v(T) de l’eau',
    identifierOrUrl: 'https://webbook.nist.gov/chemistry/fluid/',
    classification: 'institutional',
    verificationNote: 'Ressource publique institutionnelle vérifiable pour les propriétés thermophysiques de référence.',
  },
];

export const LIBRARY_CHAPTERS = [
  { id: 'all', label: 'Tous les domaines' },
  { id: 'hydrostatics', label: 'Hydrostatique' },
  { id: 'kinematics', label: 'Cinématique' },
  { id: 'dynamics', label: 'Dynamique & Bernoulli' },
  { id: 'reynolds', label: 'Régimes d’écoulement' },
  { id: 'head_loss', label: 'Pertes de charge & Réseaux' },
  { id: 'instruments', label: 'Instruments de mesure' },
  { id: 'pumps', label: 'Pompes & Turbomachines' },
];

function pickSources(ids: string[]): BibliographicSource[] {
  return ids
    .map((id) => BIBLIOGRAPHIC_REGISTRY.find((s) => s.id === id))
    .filter((s): s is BibliographicSource => Boolean(s));
}

export const LIBRARY_ENTRIES: LibraryEntry[] = [
  {
    id: 'lib_hydrostatics',
    chapterId: 'hydrostatics',
    chapterTitle: 'Hydrostatique',
    title: 'Loi fondamentale de l’hydrostatique',
    summary: 'Variation linéaire de la pression statique avec la profondeur dans un fluide incompressible au repos.',
    definition:
      'Dans un fluide continu au repos soumis uniquement au champ de pesanteur uniforme, les surfaces isobares sont des plans horizontaux et la pression croît proportionnellement à la profondeur h.',
    formulaLatex: 'p(h) = p_0 + \\rho g h',
    symbols: [
      { symbol: 'p(h)', meaning: 'Pression absolue à la profondeur h', unit: 'Pa' },
      { symbol: 'p_0', meaning: 'Pression de référence à la surface libre (h = 0)', unit: 'Pa' },
      { symbol: '\\rho', meaning: 'Masse volumique du fluide', unit: 'kg/m³' },
      { symbol: 'g', meaning: 'Accélération de la pesanteur', unit: 'm/s²' },
      { symbol: 'h', meaning: 'Profondeur mesurée verticalement vers le bas', unit: 'm' },
    ],
    assumptions: [
      'Fluide au repos absolu (aucune contrainte visqueuse de cisaillement).',
      'Fluide incompressible : ρ uniforme dans tout le volume étudié.',
      'Champ de pesanteur g constant et uniforme.',
    ],
    validityDomain: 'Liquides au repos ou gaz sur de faibles dénivelés (quelques mètres).',
    signConvention: 'h est compté positivement vers le bas à partir de la surface libre.',
    derivation:
      'L’équilibre mécanique d’une tranche horizontale d’épaisseur dz s’écrit dp/dz = -ρg. En intégrant pour ρ constante entre z₀ et z, on obtient p - p₀ = ρg(z₀ - z) = ρgh.',
    solvedExample: {
      statement:
        'Pression absolue à 12 m de profondeur dans l’eau douce (ρ = 998,2 kg/m³) sous p₀ = 101,325 kPa :',
      solutionSteps: [
        'Surpression hydrostatique : Δp = 998,2 × 9,81 × 12 = 117 508 Pa ≈ 117,51 kPa.',
        'Pression absolue : p = 101,325 + 117,508 = 218,83 kPa.',
      ],
      finalAnswer: 'p = 218,8 kPa (absolue) ; Δp = 117,5 kPa (relative)',
    },
    references: [
      'Çengel & Cimbala — Chap. 3',
      'Comolet, R. — Tome 1',
    ],
    structuredSources: pickSources(['src_cengel', 'src_comolet']),
    calculatorTool: 'hydrostatics',
    labExperiment: 'hydrostatics',
  },
  {
    id: 'lib_continuity',
    chapterId: 'kinematics',
    chapterTitle: 'Cinématique',
    title: 'Débit volumique et conservation de la masse',
    summary: 'Relation entre débit volumique Q, section de passage A et vitesse moyenne débitante v.',
    definition:
      'Le débit volumique mesure le volume de fluide traversant une section droite par unité de temps. En régime stationnaire et incompressible, ce débit se conserve le long d’une conduite sans dérivation.',
    formulaLatex: 'Q = A \\cdot v = \\frac{\\pi D^2}{4} v = \\text{constante}',
    symbols: [
      { symbol: 'Q', meaning: 'Débit volumique', unit: 'm³/s' },
      { symbol: 'A', meaning: 'Aire de la section droite d’écoulement', unit: 'm²' },
      { symbol: 'v', meaning: 'Vitesse moyenne débitante', unit: 'm/s' },
      { symbol: 'D', meaning: 'Diamètre intérieur d’une conduite circulaire', unit: 'm' },
    ],
    assumptions: [
      'Écoulement stationnaire et fluide incompressible (ρ = constante).',
      'Conduite fermée remplie en charge sans fuite ni apport latéral.',
    ],
    validityDomain: 'Liquides et gaz à faible nombre de Mach (Ma < 0,3).',
    signConvention: 'Q > 0 dans le sens conventionnel de l’écoulement.',
    derivation:
      'Le flux massique ṁ = ∫ ρ (v⃗ · n⃗) dA s’intègre en ṁ = ρ·A·v lorsque ρ est uniforme, d’où Q = ṁ/ρ = A·v.',
    solvedExample: {
      statement: 'Débit d’eau Q = 4 L/s dans D = 50 mm :',
      solutionSteps: [
        'A = π × (0,05)² / 4 = 1,9635 × 10⁻³ m².',
        'v = 0,004 / 1,9635 × 10⁻³ = 2,037 m/s.',
      ],
      finalAnswer: 'v = 2,04 m/s',
    },
    references: ['White, F. M. — Fluid Mechanics, Chap. 3'],
    structuredSources: pickSources(['src_white']),
    calculatorTool: 'flow',
    labExperiment: 'pipe_flow',
  },
  {
    id: 'lib_bernoulli',
    chapterId: 'dynamics',
    chapterTitle: 'Dynamique & Bernoulli',
    title: 'Théorème de Bernoulli et charge hydraulique',
    summary: 'Conservation de l’énergie mécanique le long d’une ligne de courant pour un fluide parfait incompressible.',
    definition:
      'Exprimée en hauteur de fluide (m), la charge hydraulique totale H somme la hauteur piézométrique p/(ρg), la hauteur cinétique v²/(2g) et la cote z.',
    formulaLatex: 'H = \\frac{p}{\\rho g} + \\frac{v^2}{2g} + z = \\text{constante} \\quad \\text{(sans pertes)}',
    symbols: [
      { symbol: 'H', meaning: 'Charge hydraulique totale', unit: 'm' },
      { symbol: 'p/(\\rho g)', meaning: 'Hauteur de pression', unit: 'm' },
      { symbol: 'v^2/(2g)', meaning: 'Hauteur cinétique', unit: 'm' },
      { symbol: 'z', meaning: 'Altitude géométrique', unit: 'm' },
      { symbol: '\\Delta H', meaning: 'Perte de charge entre (1) et (2)', unit: 'm' },
    ],
    assumptions: [
      'Écoulement permanent, fluide incompressible.',
      'Sans machine hydraulique entre (1) et (2) ; pertes ΔH intégrées au bilan généralisé H₂ = H₁ - ΔH.',
    ],
    validityDomain: 'Ma < 0,3 pour les gaz, écoulement 1D permanent.',
    signConvention: 'z orienté vers le haut ; ΔH ≥ 0 dans le sens de l’écoulement.',
    derivation:
      'Intégration de l’équation d’Euler le long d’une ligne de courant stationnaire : v dv + dp/ρ + g dz = 0.',
    solvedExample: {
      statement: 'Eau à Q = 10 L/s, D₁ = 100 mm (p₁ = 200 kPa) vers D₂ = 50 mm horizontal sans pertes :',
      solutionSteps: [
        'v₁ = 1,273 m/s ; v₂ = 5,093 m/s.',
        'p₂ = 200 000 + 500 × (1,621 - 25,938) = 187 841 Pa.',
      ],
      finalAnswer: 'p₂ ≈ 187,8 kPa',
    },
    references: ['White, F. M. — Chap. 3', 'Çengel & Cimbala — Chap. 5'],
    structuredSources: pickSources(['src_white', 'src_cengel']),
    calculatorTool: 'bernoulli',
    labExperiment: 'bernoulli',
  },
  {
    id: 'lib_reynolds',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes d’écoulement',
    title: 'Nombre de Reynolds et transition laminaire / turbulent',
    summary: 'Rapport adimensionnel entre forces d’inertie et forces visqueuses en conduite.',
    definition:
      'Le nombre de Reynolds Re caractérise la transition entre un régime laminaire ordonné (Re < 2 300) et un régime turbulent agité (Re > 4 000).',
    formulaLatex: 'Re = \\frac{\\rho v D}{\\mu} = \\frac{v D}{\\nu}',
    symbols: [
      { symbol: 'Re', meaning: 'Nombre de Reynolds', unit: '-' },
      { symbol: '\\rho', meaning: 'Masse volumique', unit: 'kg/m³' },
      { symbol: 'v', meaning: 'Vitesse moyenne', unit: 'm/s' },
      { symbol: 'D', meaning: 'Diamètre hydraulique', unit: 'm' },
      { symbol: '\\mu', meaning: 'Viscosité dynamique', unit: 'Pa·s' },
    ],
    assumptions: [
      'Fluide newtonien à viscosité constante.',
      'Conduite circulaire (pour une section quelconque, utiliser Dh = 4A/Pm).',
    ],
    validityDomain: 'Tout fluide newtonien incompressible.',
    signConvention: 'Grandeur positive.',
    derivation: 'Rapport des échelles inertie/viscosité : (ρv²/D) / (μv/D²) = ρvD/μ.',
    solvedExample: {
      statement: 'Glycérine (ρ = 1261 kg/m³, μ = 1,41 Pa·s), v = 0,5 m/s, D = 50 mm :',
      solutionSteps: ['Re = (1261 × 0,5 × 0,05) / 1,41 = 22,36 (< 2300 : laminaire).'],
      finalAnswer: 'Re ≈ 22,4',
    },
    references: ['White, F. M. — Chap. 6', 'NIST Chemistry WebBook'],
    structuredSources: pickSources(['src_white', 'src_nist_webbook']),
    calculatorTool: 'reynolds',
    labExperiment: 'pipe_flow',
  },
  {
    id: 'lib_darcy',
    chapterId: 'head_loss',
    chapterTitle: 'Pertes de charge & Réseaux',
    title: 'Équation de Darcy-Weisbach et corrélation de Colebrook-White',
    summary: 'Pertes de charge linéaires et singulières en conduite circulaire, et résolution de branches parallèles.',
    definition:
      'La formule de Darcy-Weisbach calcule la dissipation de charge mécanique par frottement pariétal. En régime turbulent, le facteur de frottement f est résolu itérativement par l’équation implicite de Colebrook-White.',
    formulaLatex:
      'h_f = f \\frac{L}{D} \\frac{v^2}{2g}, \\quad \\frac{1}{\\sqrt{f}} = -2\\log_{10}\\left(\\frac{\\varepsilon/D}{3{,}7} + \\frac{2{,}51}{Re\\sqrt{f}}\\right)',
    symbols: [
      { symbol: 'h_f', meaning: 'Perte de charge régulière', unit: 'm' },
      { symbol: 'f', meaning: 'Facteur de frottement de Darcy', unit: '-' },
      { symbol: 'L', meaning: 'Longueur droite', unit: 'm' },
      { symbol: '\\varepsilon', meaning: 'Rugosité absolue de la paroi', unit: 'm' },
      { symbol: 'K', meaning: 'Coefficient de perte singulière', unit: '-' },
    ],
    assumptions: [
      'Régime laminaire (Re < 2 300) : f = 64/Re (Poiseuille).',
      'Régime turbulent (Re > 4 000) : Colebrook-White résolu à 10⁻¹⁰ près.',
      'Dans deux branches parallèles entre mêmes nœuds : Q_tot = Q₁ + Q₂ et ΔH₁(Q₁) = ΔH₂(Q₂).',
    ],
    validityDomain: 'Conduites circulaires en charge, Re > 0, ε/D ≤ 0,05.',
    signConvention: 'h_f ≥ 0 et h_s ≥ 0 dans le sens de l’écoulement.',
    derivation: 'Bilan de quantité de mouvement sur tronçon cylindrique : Δp = 4τ_p(L/D) et f = 8τ_p/(ρv²).',
    solvedExample: {
      statement: 'Eau 20 °C à Q = 15 L/s dans L = 50 m acier (D = 100 mm, ε = 0,045 mm) :',
      solutionSteps: [
        'v = 1,910 m/s ; Re = 190 264 ; ε/D = 0,00045.',
        'Colebrook-White : f ≈ 0,0187 → h_f ≈ 1,74 m.',
      ],
      finalAnswer: 'f ≈ 0,0187 ; h_f ≈ 1,74 m',
    },
    references: ['Colebrook, C. F. (1939)', 'Moody, L. F. (1944)'],
    structuredSources: pickSources(['src_colebrook', 'src_moody', 'src_cengel']),
    calculatorTool: 'head_loss',
    labExperiment: 'pipe_flow',
  },
  {
    id: 'lib_parallel_pipes',
    chapterId: 'head_loss',
    chapterTitle: 'Pertes de charge & Réseaux',
    title: 'Réseaux à conduites en parallèle (égalité des pertes de charge)',
    summary: 'Répartition du débit total entre deux branches reliant deux mêmes nœuds hydrauliques.',
    definition:
      'Lorsque deux conduites relient les mêmes nœuds amont et aval, la différence de charge piézométrique est identique sur chaque branche. Le débit se répartit de sorte que ΔH₁(Q₁) = ΔH₂(Q₂) avec Q₁ + Q₂ = Q_tot.',
    formulaLatex: 'Q_{tot} = Q_1 + Q_2, \\qquad \\left(f_1\\frac{L_1}{D_1} + K_1\\right)\\frac{v_1^2}{2g} = \\left(f_2\\frac{L_2}{D_2} + K_2\\right)\\frac{v_2^2}{2g}',
    symbols: [
      { symbol: 'Q_{tot}', meaning: 'Débit total entrant au nœud amont', unit: 'm³/s' },
      { symbol: 'Q_1, Q_2', meaning: 'Débits respectifs des branches 1 et 2', unit: 'm³/s' },
      { symbol: '\\Delta H', meaning: 'Perte de charge commune entre les deux nœuds', unit: 'm' },
    ],
    assumptions: [
      'Régime permanent incompressible sans machine ni dérivation intermédiaire.',
      'Facteur f_i recalculé à chaque itération de dichotomie via Colebrook-White.',
    ],
    validityDomain: 'Réseau à 2 branches parallèles (réseaux maillés multi-boucles Hardy-Cross non implémentés à ce stade).',
    signConvention: 'Q₁, Q₂ ≥ 0 dans le sens amont → aval.',
    derivation:
      'La perte de charge de chaque branche ΔH_i(Q_i) étant strictement croissante avec Q_i, la fonction g(Q₁) = ΔH₁(Q₁) - ΔH₂(Q_tot - Q₁) est strictement croissante et possède une racine unique sur [0, Q_tot].',
    solvedExample: {
      statement: 'Répartition de Q_tot = 32 L/s entre D₁ = 100 mm (L₁ = 80 m) et D₂ = 80 mm (L₂ = 100 m) :',
      solutionSteps: [
        'La dichotomie sur ΔH₁(Q₁) = ΔH₂(32 - Q₁) converge vers une perte de charge commune.',
        'La conduite de plus grand diamètre et plus courte capte environ 66–68 % du débit total.',
      ],
      finalAnswer: 'Utilisez le calculateur « Conduites parallèles » pour obtenir la répartition exacte.',
    },
    references: ['White, F. M. — Chap. 6', 'Çengel & Cimbala — Chap. 8'],
    structuredSources: pickSources(['src_white', 'src_cengel']),
    calculatorTool: 'parallel_pipes',
  },
  {
    id: 'lib_venturi_orifice',
    chapterId: 'instruments',
    chapterTitle: 'Instruments de mesure',
    title: 'Débitmètres déprimogènes : Venturi et diaphragme (ISO 5167)',
    summary: 'Mesure de débit par pression différentielle dans un rétrécissement calibré.',
    definition:
      'Un appareil déprimogène crée une restriction locale de section. La dépression Δp = p₁ - p₂ mesurée entre l’amont et la section contractée permet de remonter au débit volumique moyennant un coefficient de décharge Cd.',
    formulaLatex: 'Q = C_d \\frac{A_2}{\\sqrt{1 - \\beta^4}} \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}, \\quad \\beta = \\frac{d}{D}',
    symbols: [
      { symbol: 'Q', meaning: 'Débit volumique réel', unit: 'm³/s' },
      { symbol: 'C_d', meaning: 'Coefficient de décharge (≈ 0,98 Venturi ; ≈ 0,61 diaphragme)', unit: '-' },
      { symbol: '\\beta', meaning: 'Rapport des diamètres d / D', unit: '-' },
      { symbol: '\\Delta p', meaning: 'Pression différentielle statique', unit: 'Pa' },
    ],
    assumptions: [
      'Fluide incompressible et écoulement établi en amont (longueurs droites respectées).',
      'Le diaphragme engendre une perte de charge résiduelle nettement plus élevée que le tube de Venturi.',
    ],
    validityDomain: 'ISO 5167-2 / 5167-4 : 0,20 ≤ β ≤ 0,75 recommandé.',
    signConvention: 'Δp = p_amont - p_col ≥ 0.',
    derivation: 'Combinaison de l’équation de Bernoulli entre (1) et (2) avec Q = A₁v₁ = A₂v₂.',
    solvedExample: {
      statement: 'Venturi D₁ = 100 mm, D₂ = 50 mm, Cd = 0,98, Δp = 12 kPa sur eau :',
      solutionSteps: ['β = 0,5 ; 1 - β⁴ = 0,9375 ; Q = 0,98 × 1,9635e-3 × √(24000/937,5) = 9,74 L/s.'],
      finalAnswer: 'Q ≈ 9,74 L/s',
    },
    references: ['ISO 5167-2 (Diaphragmes)', 'ISO 5167-4 (Venturi)'],
    structuredSources: pickSources(['src_iso_5167', 'src_comolet']),
    calculatorTool: 'orifice',
    labExperiment: 'venturi',
  },
  {
    id: 'lib_pitot',
    chapterId: 'instruments',
    chapterTitle: 'Instruments de mesure',
    title: 'Tube de Pitot et sonde de Prandtl (ISO 3966)',
    summary: 'Mesure de vitesse locale ponctuelle par pression dynamique différentielle.',
    definition:
      'La sonde de Prandtl mesure simultanément la pression d’arrêt totale au nez de la sonde et la pression statique pariétale sur le fût. La différence Δp = ρv²/2 donne accès à la vitesse locale.',
    formulaLatex: 'v = C_p \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}',
    symbols: [
      { symbol: 'v', meaning: 'Vitesse locale au point d’exploration', unit: 'm/s' },
      { symbol: 'C_p', meaning: 'Coefficient d’étalonnage de la sonde (proche de 1)', unit: '-' },
      { symbol: '\\Delta p', meaning: 'Pression dynamique p_arrêt - p_statique', unit: 'Pa' },
    ],
    assumptions: [
      'Écoulement incompressible (Ma < 0,3 pour les gaz).',
      'Sonde alignée dans l’axe de l’écoulement.',
    ],
    validityDomain: 'Δp ≥ 0, Ma < 0,3.',
    signConvention: 'p_arrêt ≥ p_statique.',
    derivation: 'Application de Bernoulli jusqu’au point d’arrêt où la vitesse s’annule.',
    solvedExample: {
      statement: 'Air (ρ = 1,204 kg/m³), Δp = 320 Pa, Cp = 0,99 :',
      solutionSteps: ['v = 0,99 × √(2 × 320 / 1,204) = 22,82 m/s.'],
      finalAnswer: 'v ≈ 22,8 m/s',
    },
    references: ['ISO 3966', 'Comolet, R. — Tome 2'],
    structuredSources: pickSources(['src_iso_3966', 'src_comolet']),
    calculatorTool: 'pitot',
  },
  {
    id: 'lib_pumps_operating_point',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    title: 'Pompes rotodynamiques : courbes caractéristiques et point de fonctionnement',
    summary: 'Intersection entre la hauteur manométrique totale de la pompe H_p(Q) et la courbe résistante du réseau H_res(Q).',
    definition:
      'Une pompe centrifuge est caractérisée expérimentalement (norme ISO 9906) par sa hauteur manométrique totale H(Q), sa puissance absorbée P_abs(Q), son rendement global η(Q) = ρgQH / P_abs et son NPSHr(Q). En service, le débit réel s’établit à l’intersection avec la courbe du réseau H_res(Q) = H_géo + Δp/(ρg) + ΔH(Q).',
    formulaLatex: 'H_p(Q_f) = H_{res}(Q_f), \\qquad \\eta = \\frac{\\rho g Q H}{P_{abs}}',
    symbols: [
      { symbol: 'H_p(Q)', meaning: 'Hauteur manométrique totale fournie par la pompe', unit: 'm' },
      { symbol: 'H_{res}(Q)', meaning: 'Hauteur requise par le circuit (statique + pertes)', unit: 'm' },
      { symbol: 'P_{abs}', meaning: 'Puissance absorbée à l’arbre ou électrique selon essai', unit: 'W' },
      { symbol: '\\eta', meaning: 'Rendement hydraulique / global de la pompe', unit: '-' },
    ],
    assumptions: [
      'Régime permanent incompressible sans phénomène transitoire (coup de bélier).',
      'Courbe pompe ajustée uniquement sur les points saisis/importés par l’utilisateur (sans extrapolation ou génération fictive).',
      'En parallèle, les pompes ajoutent leurs débits à hauteur égale ; les pompes coupées par clapet anti-retour au-dessus de leur H₀ sont exclues.',
    ],
    validityDomain: 'Plage de débit couverte par les données constructeur ou d’essai [Q_min, Q_max].',
    signConvention: 'H ≥ 0 ; Q ≥ 0.',
    derivation:
      'Le théorème de Bernoulli généralisé sur l’ensemble du circuit inclut l’énergie apportée par la pompe (+H_p) et les pertes (+ΔH). À l’équilibre permanent, H_p(Q) = (z₂ - z₁) + (p₂ - p₁)/(ρg) + ΔH(Q).',
    solvedExample: {
      statement: 'Une pompe fournit H = 36,2 m à Q = 80 m³/h (eau, P_abs = 10,9 kW). Calculer η :',
      solutionSteps: [
        'Q = 80 / 3600 = 0,02222 m³/s ; P_hyd = 998,2 × 9,81 × 0,02222 × 36,2 = 7 877 W = 7,88 kW.',
        'η = 7,88 / 10,9 = 72,3 %.',
      ],
      finalAnswer: 'η ≈ 72,3 %',
    },
    references: ['ISO 9906:2012', 'Karassik — Pump Handbook', 'White — Chap. 11'],
    structuredSources: pickSources(['src_iso_9906', 'src_karassik', 'src_white']),
    opensPumpModule: true,
  },
  {
    id: 'lib_pumps_affinity_npsh',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    title: 'Lois d’affinité, rognage de roue et cavitation (NPSHa / NPSHr)',
    summary: 'Homothétie de fonctionnement (N, D) et condition de non-cavitation à l’aspiration.',
    definition:
      'À rendement supposé constant au point homologue, les lois d’affinité relient Q, H et P à la vitesse de rotation N et au diamètre de roue D. Par ailleurs, la pression à l’aspiration doit rester supérieure à la pression de vapeur saturante p_v(T) augmentée du NPSHr constructeur.',
    formulaLatex:
      '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\left(\\frac{D_2}{D_1}\\right)^3, \\quad \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\quad NPSH_a = \\frac{p_{atm} + p_{rel} - p_v}{\\rho g} + z_{asp} - h_{f,asp}',
    symbols: [
      { symbol: 'N', meaning: 'Vitesse de rotation', unit: 'tr/min' },
      { symbol: 'D', meaning: 'Diamètre extérieur de la roue', unit: 'mm' },
      { symbol: 'NPSH_a', meaning: 'Net Positive Suction Head disponible sur l’installation', unit: 'm' },
      { symbol: 'NPSH_r', meaning: 'NPSH requis (critère 3 % de chute de H selon ISO 9906)', unit: 'm' },
    ],
    assumptions: [
      'Variation de vitesse N : rendement approximativement conservé si 0,5 ≤ N₂/N₁ ≤ 1,5 et si le réseau ne comporte pas une forte hauteur statique.',
      'Rognage de roue D : la similitude géométrique est altérée ; l’exposant réel s’écarte du modèle dès que |ΔD/D| > 10–15 % (limite usuelle 15–20 %).',
      'Sécurité cavitation : NPSHa ≥ NPSHr + 0,5 m recommandé.',
    ],
    validityDomain: '0,5 ≤ N₂/N₁ ≤ 1,5 ; rognage de roue ≤ 15 % ; fluides peu visqueux.',
    signConvention: 'z_asp > 0 si le réservoir est au-dessus de l’axe pompe (en charge), < 0 s’il est en dessous (en aspiration).',
    derivation:
      'La conservation des triangles des vitesses en similitude cinématique impose u ∝ N·D et c_m ∝ Q/(D²·b), d’où Q ∝ N·D³ (ou N·D² à largeur constante lors d’un rognage) et H ∝ u²/g ∝ N²·D².',
    solvedExample: {
      statement: 'Une pompe à 1450 tr/min (Q₁ = 80 m³/h, H₁ = 36,2 m) passe à 1750 tr/min :',
      solutionSteps: [
        'k_N = 1750 / 1450 = 1,2069.',
        'Q₂ = 80 × 1,2069 = 96,6 m³/h ; H₂ = 36,2 × 1,2069² = 52,7 m ; P₂ = P₁ × 1,2069³.',
      ],
      finalAnswer: 'Q₂ ≈ 96,6 m³/h ; H₂ ≈ 52,7 m',
    },
    references: ['ISO 9906:2012', 'Karassik — Pump Handbook (Section 2)'],
    structuredSources: pickSources(['src_iso_9906', 'src_karassik']),
    calculatorTool: 'npsha',
    opensPumpModule: true,
  },
];
