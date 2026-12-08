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
  {
    id: 'src_saker_pompes',
    title: 'Chapitre I : Les turbomachines — I.1. Pompes (volumétriques, centrifuges, HMT, NPSH & rendements)',
    authorsOrBody: 'Dr. R. Saker Ouargli',
    editionOrYear: 'Cours d’ingénierie des turbomachines (49 diapos)',
    sectionOrPage: 'Diapos 12–20 (pompes volumétriques), diapos 21–38 (centrifuges & HMT), diapos 39–49 (cavitation, NPSH, chaîne de rendement)',
    identifierOrUrl: '/assets/aistudio/Cours-sur-Pompes-_4f41c3fa.pdf',
    classification: 'textbook',
    verificationNote: 'Support pédagogique de référence utilisé pour la classification des pompes, la HMT d’installation, le NPSH_disp/Q_max et la chaîne η_global = η_m·η_p·η_t.',
  },
  {
    id: 'src_landau_lifchitz',
    title: 'Physique Théorique — Tome 6 : Mécanique des fluides',
    authorsOrBody: 'Landau, L. D. & Lifchitz, E. M.',
    editionOrYear: 'Éditions Mir, Moscou, 1971',
    sectionOrPage: '§ 17 (Poiseuille), § 20 (Stokes), § 31–33 (Turbulence de Kolmogorov), Ch. IX–X § 83–90 (Gaz compressibles & ondes de choc)',
    identifierOrUrl: '/assets/aistudio/Landau__Lifchitz_-_Physique_The_orique_Vol_06_-_Me_canique_des_fluides_-_Mir_-_1971_22806511.pdf',
    classification: 'textbook',
    verificationNote: 'Traité théorique de référence pour les écoulements visqueux analytiques, la cascade de Kolmogorov et la dynamique des gaz.',
  },
  {
    id: 'src_grevesse',
    title: 'Mécanique Appliquée — Turbines hydrauliques & Micro-centrales hydro-électriques',
    authorsOrBody: 'Grévesse',
    editionOrYear: 'Imprimerie Saint-Paul, Dépôt légal n° 046/85, 1985',
    sectionOrPage: 'pp. 146–191 (Hauteurs H/Hn/Hu, Pelton, Francis, Diffuseur, Kaplan, Tableau ns p. 182, Turgo & Michell-Banki) ; QCM pp. 276–283',
    identifierOrUrl: '/assets/aistudio/m_canique_appliquer_Grevesse__1__3c57b84b.pdf',
    classification: 'textbook',
    verificationNote: 'Ouvrage de référence francophone pilotant le module Turbines hydrauliques : tableau exact ns (p. 182), critères D/d ≥ 9 (Pelton) et D/d ≥ 4 (Turgo), diffuseur W_{2-3} et micro-centrales.',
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
  { id: 'compressible', label: 'Compressible & Turbulence' },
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
      'Dans un fluide continu au repos soumis uniquement au champ de pesanteur uniforme, les surfaces isobares sont des plans horizontaux et la pression croît proportionnellement à la profondeur $h$.',
    formulaLatex: 'p(h) = p_0 + \\rho g h',
    symbols: [
      { symbol: 'p(h)', meaning: 'Pression absolue à la profondeur $h$', unit: 'Pa' },
      { symbol: 'p_0', meaning: 'Pression de référence à la surface libre ($h = 0$)', unit: 'Pa' },
      { symbol: '\\rho', meaning: 'Masse volumique du fluide', unit: 'kg/m³' },
      { symbol: 'g', meaning: 'Accélération de la pesanteur', unit: 'm/s²' },
      { symbol: 'h', meaning: 'Profondeur mesurée verticalement vers le bas', unit: 'm' },
    ],
    assumptions: [
      'Fluide au repos absolu (aucune contrainte visqueuse de cisaillement).',
      'Fluide incompressible : $\\rho$ uniforme dans tout le volume étudié.',
      'Champ de pesanteur $g$ constant et uniforme.',
    ],
    validityDomain: 'Liquides au repos ou gaz sur de faibles dénivelés (quelques mètres).',
    signConvention: '$h$ est compté positivement vers le bas à partir de la surface libre.',
    derivation:
      'L’équilibre mécanique d’une tranche horizontale d’épaisseur $dz$ s’écrit $\\frac{dp}{dz} = -\\rho g$. En intégrant pour $\\rho$ constante entre $z_0$ et $z$, on obtient $p - p_0 = \\rho g(z_0 - z) = \\rho g h$.',
    solvedExample: {
      statement:
        'Pression absolue à $12\\text{ m}$ de profondeur dans l’eau douce ($\\rho = 998{,}2\\text{ kg/m}^3$) sous $p_0 = 101{,}325\\text{ kPa}$ :',
      solutionSteps: [
        'Surpression hydrostatique : $\\Delta p = 998{,}2 \\times 9{,}81 \\times 12 = 117\\,508\\text{ Pa} \\approx 117{,}51\\text{ kPa}$.',
        'Pression absolue : $p = 101{,}325 + 117{,}508 = 218{,}83\\text{ kPa}$.',
      ],
      finalAnswer: '$p = 218{,}8\\text{ kPa}$ (absolue) ; $\\Delta p = 117{,}5\\text{ kPa}$ (relative)',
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
    summary: 'Relation entre débit volumique $Q$, section de passage $A$ et vitesse moyenne débitante $v$.',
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
      'Écoulement stationnaire et fluide incompressible ($\\rho = \\text{constante}$).',
      'Conduite fermée remplie en charge sans fuite ni apport latéral.',
    ],
    validityDomain: 'Liquides et gaz à faible nombre de Mach ($Ma < 0{,}3$).',
    signConvention: '$Q > 0$ dans le sens conventionnel de l’écoulement.',
    derivation:
      'Le flux massique $\\dot{m} = \\int \\rho (\\vec{v} \\cdot \\vec{n})\\,dA$ s’intègre en $\\dot{m} = \\rho A v$ lorsque $\\rho$ est uniforme, d’où $Q = \\frac{\\dot{m}}{\\rho} = A\\,v$.',
    solvedExample: {
      statement: 'Débit d’eau $Q = 4\\text{ L/s}$ dans $D = 50\\text{ mm}$ :',
      solutionSteps: [
        '$A = \\frac{\\pi \\times (0{,}05)^2}{4} = 1{,}9635 \\times 10^{-3}\\text{ m}^2$.',
        '$v = \\frac{0{,}004}{1{,}9635 \\times 10^{-3}} = 2{,}037\\text{ m/s}$.',
      ],
      finalAnswer: '$v = 2{,}04\\text{ m/s}$',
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
      'Exprimée en hauteur de fluide ($\\text{m}$), la charge hydraulique totale $H$ somme la hauteur piézométrique $\\frac{p}{\\rho g}$, la hauteur cinétique $\\frac{v^2}{2g}$ et la cote $z$.',
    formulaLatex: 'H = \\frac{p}{\\rho g} + \\frac{v^2}{2g} + z = \\text{constante} \\quad \\text{(sans pertes)}',
    symbols: [
      { symbol: 'H', meaning: 'Charge hydraulique totale', unit: 'm' },
      { symbol: 'p/(\\rho g)', meaning: 'Hauteur de pression', unit: 'm' },
      { symbol: 'v^2/(2g)', meaning: 'Hauteur cinétique', unit: 'm' },
      { symbol: 'z', meaning: 'Altitude géométrique', unit: 'm' },
      { symbol: '\\Delta H', meaning: 'Perte de charge entre $(1)$ et $(2)$', unit: 'm' },
    ],
    assumptions: [
      'Écoulement permanent, fluide incompressible.',
      'Sans machine hydraulique entre $(1)$ et $(2)$ ; pertes $\\Delta H$ intégrées au bilan généralisé $H_2 = H_1 - \\Delta H$.',
    ],
    validityDomain: '$Ma < 0{,}3$ pour les gaz, écoulement 1D permanent.',
    signConvention: '$z$ orienté vers le haut ; $\\Delta H \\ge 0$ dans le sens de l’écoulement.',
    derivation:
      'Intégration de l’équation d’Euler le long d’une ligne de courant stationnaire : $v\\,dv + \\frac{dp}{\\rho} + g\\,dz = 0$.',
    solvedExample: {
      statement: 'Eau à $Q = 10\\text{ L/s}$, $D_1 = 100\\text{ mm}$ ($p_1 = 200\\text{ kPa}$) vers $D_2 = 50\\text{ mm}$ horizontal sans pertes :',
      solutionSteps: [
        '$v_1 = 1{,}273\\text{ m/s}$ ; $v_2 = 5{,}093\\text{ m/s}$.',
        '$p_2 = 200\\,000 + 500 \\times (1{,}621 - 25{,}938) = 187\\,841\\text{ Pa}$.',
      ],
      finalAnswer: '$p_2 \\approx 187{,}8\\text{ kPa}$',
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
      'Le nombre de Reynolds $Re$ caractérise la transition entre un régime laminaire ordonné ($Re < 2\\,300$) et un régime turbulent agité ($Re > 4\\,000$).',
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
      'Conduite circulaire (pour une section quelconque, utiliser $D_h = \\frac{4A}{P_m}$).',
    ],
    validityDomain: 'Tout fluide newtonien incompressible.',
    signConvention: 'Grandeur positive.',
    derivation: 'Rapport des échelles inertie/viscosité : $\\frac{\\rho v^2 / D}{\\mu v / D^2} = \\frac{\\rho v D}{\\mu}$.',
    solvedExample: {
      statement: 'Glycérine ($\\rho = 1\\,261\\text{ kg/m}^3$, $\\mu = 1{,}41\\text{ Pa}\\cdot\\text{s}$), $v = 0{,}5\\text{ m/s}$, $D = 50\\text{ mm}$ :',
      solutionSteps: ['$Re = \\frac{1\\,261 \\times 0{,}5 \\times 0{,}05}{1{,}41} = 22{,}36$ ($< 2\\,300$ : laminaire).'],
      finalAnswer: '$Re \\approx 22{,}4$',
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
      'La formule de Darcy-Weisbach calcule la dissipation de charge mécanique par frottement pariétal. En régime turbulent, le facteur de frottement $f$ est résolu itérativement par l’équation implicite de Colebrook-White.',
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
      'Régime laminaire ($Re < 2\\,300$) : $f = \\frac{64}{Re}$ (Poiseuille).',
      'Régime turbulent ($Re > 4\\,000$) : Colebrook-White résolu à $10^{-10}$ près.',
      'Dans deux branches parallèles entre mêmes nœuds : $Q_{\\text{tot}} = Q_1 + Q_2$ et $\\Delta H_1(Q_1) = \\Delta H_2(Q_2)$.',
    ],
    validityDomain: 'Conduites circulaires en charge, $Re > 0$, $\\varepsilon/D \\le 0{,}05$.',
    signConvention: '$h_f \\ge 0$ et $h_s \\ge 0$ dans le sens de l’écoulement.',
    derivation: 'Bilan de quantité de mouvement sur tronçon cylindrique : $\\Delta p = 4\\tau_p\\frac{L}{D}$ et $f = \\frac{8\\tau_p}{\\rho v^2}$.',
    solvedExample: {
      statement: 'Eau $20\\,^\\circ\\text{C}$ à $Q = 15\\text{ L/s}$ dans $L = 50\\text{ m}$ acier ($D = 100\\text{ mm}$, $\\varepsilon = 0{,}045\\text{ mm}$) :',
      solutionSteps: [
        '$v = 1{,}910\\text{ m/s}$ ; $Re = 190\\,264$ ; $\\varepsilon/D = 0{,}00045$.',
        'Colebrook-White : $f \\approx 0{,}0187 \\implies h_f \\approx 1{,}74\\text{ m}$.',
      ],
      finalAnswer: '$f \\approx 0{,}0187$ ; $h_f \\approx 1{,}74\\text{ m}$',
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
      'Lorsque deux conduites relient les mêmes nœuds amont et aval, la différence de charge piézométrique est identique sur chaque branche. Le débit se répartit de sorte que $\\Delta H_1(Q_1) = \\Delta H_2(Q_2)$ avec $Q_1 + Q_2 = Q_{\\text{tot}}$.',
    formulaLatex: 'Q_{\\text{tot}} = Q_1 + Q_2, \\qquad \\left(f_1\\frac{L_1}{D_1} + K_1\\right)\\frac{v_1^2}{2g} = \\left(f_2\\frac{L_2}{D_2} + K_2\\right)\\frac{v_2^2}{2g}',
    symbols: [
      { symbol: 'Q_{\\text{tot}}', meaning: 'Débit total entrant au nœud amont', unit: 'm³/s' },
      { symbol: 'Q_1, Q_2', meaning: 'Débits respectifs des branches 1 et 2', unit: 'm³/s' },
      { symbol: '\\Delta H', meaning: 'Perte de charge commune entre les deux nœuds', unit: 'm' },
    ],
    assumptions: [
      'Régime permanent incompressible sans machine ni dérivation intermédiaire.',
      'Facteur $f_i$ recalculé à chaque itération de dichotomie via Colebrook-White.',
    ],
    validityDomain: 'Réseau à 2 branches parallèles (pour des boucles multi-mailles, utiliser l’onglet Réseaux / solveur Hardy–Cross).',
    signConvention: '$Q_1, Q_2 \\ge 0$ dans le sens amont $\\to$ aval.',
    derivation:
      'La perte de charge de chaque branche $\\Delta H_i(Q_i)$ étant strictement croissante avec $Q_i$, la fonction $g(Q_1) = \\Delta H_1(Q_1) - \\Delta H_2(Q_{\\text{tot}} - Q_1)$ est strictement croissante et possède une racine unique sur $[0,\\, Q_{\\text{tot}}]$.',
    solvedExample: {
      statement: 'Répartition de $Q_{\\text{tot}} = 32\\text{ L/s}$ entre $D_1 = 100\\text{ mm}$ ($L_1 = 80\\text{ m}$) et $D_2 = 80\\text{ mm}$ ($L_2 = 100\\text{ m}$) :',
      solutionSteps: [
        'La dichotomie sur $\\Delta H_1(Q_1) = \\Delta H_2(32 - Q_1)$ converge vers une perte de charge commune.',
        'La conduite de plus grand diamètre et plus courte capte environ $66\\text{–}68\\,\\%$ du débit total.',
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
      'Un appareil déprimogène crée une restriction locale de section. La dépression $\\Delta p = p_1 - p_2$ mesurée entre l’amont et la section contractée permet de remonter au débit volumique moyennant un coefficient de décharge $C_d$.',
    formulaLatex: 'Q = C_d \\frac{A_2}{\\sqrt{1 - \\beta^4}} \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}, \\quad \\beta = \\frac{d}{D}',
    symbols: [
      { symbol: 'Q', meaning: 'Débit volumique réel', unit: 'm³/s' },
      { symbol: 'C_d', meaning: 'Coefficient de décharge ($\\approx 0{,}98$ Venturi ; $\\approx 0{,}61$ diaphragme)', unit: '-' },
      { symbol: '\\beta', meaning: 'Rapport des diamètres $d / D$', unit: '-' },
      { symbol: '\\Delta p', meaning: 'Pression différentielle statique', unit: 'Pa' },
    ],
    assumptions: [
      'Fluide incompressible et écoulement établi en amont (longueurs droites respectées).',
      'Le diaphragme engendre une perte de charge résiduelle nettement plus élevée que le tube de Venturi.',
    ],
    validityDomain: 'ISO 5167-2 / 5167-4 : $0{,}20 \\le \\beta \\le 0{,}75$ recommandé.',
    signConvention: '$\\Delta p = p_{\\text{amont}} - p_{\\text{col}} \\ge 0$.',
    derivation: 'Combinaison de l’équation de Bernoulli entre $(1)$ et $(2)$ avec $Q = A_1 v_1 = A_2 v_2$.',
    solvedExample: {
      statement: 'Venturi $D_1 = 100\\text{ mm}$, $D_2 = 50\\text{ mm}$, $C_d = 0{,}98$, $\\Delta p = 12\\text{ kPa}$ sur eau :',
      solutionSteps: ['$\\beta = 0{,}5$ ; $1 - \\beta^4 = 0{,}9375$ ; $Q = 0{,}98 \\times 1{,}9635\\times 10^{-3} \\times \\sqrt{\\frac{24\\,000}{937{,}5}} = 9{,}74\\text{ L/s}$.'],
      finalAnswer: '$Q \\approx 9{,}74\\text{ L/s}$',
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
      'La sonde de Prandtl mesure simultanément la pression d’arrêt totale au nez de la sonde et la pression statique pariétale sur le fût. La différence $\\Delta p = \\frac{1}{2}\\rho v^2$ donne accès à la vitesse locale.',
    formulaLatex: 'v = C_p \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}',
    symbols: [
      { symbol: 'v', meaning: 'Vitesse locale au point d’exploration', unit: 'm/s' },
      { symbol: 'C_p', meaning: 'Coefficient d’étalonnage de la sonde (proche de $1$)', unit: '-' },
      { symbol: '\\Delta p', meaning: 'Pression dynamique $p_{\\text{arrêt}} - p_{\\text{statique}}$', unit: 'Pa' },
    ],
    assumptions: [
      'Écoulement incompressible ($Ma < 0{,}3$ pour les gaz).',
      'Sonde alignée dans l’axe de l’écoulement.',
    ],
    validityDomain: '$\\Delta p \\ge 0$, $Ma < 0{,}3$.',
    signConvention: '$p_{\\text{arrêt}} \\ge p_{\\text{statique}}$.',
    derivation: 'Application de Bernoulli jusqu’au point d’arrêt où la vitesse s’annule.',
    solvedExample: {
      statement: 'Air ($\\rho = 1{,}204\\text{ kg/m}^3$), $\\Delta p = 320\\text{ Pa}$, $C_p = 0{,}99$ :',
      solutionSteps: ['$v = 0{,}99 \\times \\sqrt{\\frac{2 \\times 320}{1{,}204}} = 22{,}82\\text{ m/s}$.'],
      finalAnswer: '$v \\approx 22{,}8\\text{ m/s}$',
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
    summary: 'Intersection entre la hauteur manométrique totale de la pompe $H_p(Q)$ et la courbe résistante du réseau $H_{\\text{res}}(Q)$.',
    definition:
      'Une pompe centrifuge est caractérisée expérimentalement (norme ISO 9906) par sa hauteur manométrique totale $H(Q)$, sa puissance absorbée $P_{\\text{abs}}(Q)$, son rendement global $\\eta(Q) = \\frac{\\rho g Q H}{P_{\\text{abs}}}$ et son $\\text{NPSH}_r(Q)$. En service, le débit réel s’établit à l’intersection avec la courbe du réseau $H_{\\text{res}}(Q) = H_{\\text{géo}} + \\frac{\\Delta p}{\\rho g} + \\Delta H(Q)$.',
    formulaLatex: 'H_p(Q_f) = H_{\\text{res}}(Q_f), \\qquad \\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}',
    symbols: [
      { symbol: 'H_p(Q)', meaning: 'Hauteur manométrique totale fournie par la pompe', unit: 'm' },
      { symbol: 'H_{\\text{res}}(Q)', meaning: 'Hauteur requise par le circuit (statique + pertes)', unit: 'm' },
      { symbol: 'P_{\\text{abs}}', meaning: 'Puissance absorbée à l’arbre ou électrique selon essai', unit: 'W' },
      { symbol: '\\eta', meaning: 'Rendement hydraulique / global de la pompe', unit: '-' },
    ],
    assumptions: [
      'Régime permanent incompressible sans phénomène transitoire (coup de bélier).',
      'Courbe pompe ajustée uniquement sur les points saisis/importés par l’utilisateur (sans extrapolation ou génération fictive).',
      'En parallèle, les pompes ajoutent leurs débits à hauteur égale ; les pompes coupées par clapet anti-retour au-dessus de leur $H_0$ sont exclues.',
    ],
    validityDomain: 'Plage de débit couverte par les données constructeur ou d’essai $[Q_{\\min},\\, Q_{\\max}]$.',
    signConvention: '$H \\ge 0$ ; $Q \\ge 0$.',
    derivation:
      'Le théorème de Bernoulli généralisé sur l’ensemble du circuit inclut l’énergie apportée par la pompe ($+H_p$) et les pertes ($+\\Delta H$). À l’équilibre permanent, $H_p(Q) = (z_2 - z_1) + \\frac{p_2 - p_1}{\\rho g} + \\Delta H(Q)$.',
    solvedExample: {
      statement: 'Une pompe fournit $H = 36{,}2\\text{ m}$ à $Q = 80\\text{ m}^3\\text{/h}$ (eau, $P_{\\text{abs}} = 10{,}9\\text{ kW}$). Calculer $\\eta$ :',
      solutionSteps: [
        '$Q = \\frac{80}{3\\,600} = 0{,}02222\\text{ m}^3\\text{/s}$ ; $P_{\\text{hyd}} = 998{,}2 \\times 9{,}81 \\times 0{,}02222 \\times 36{,}2 = 7\\,877\\text{ W} = 7{,}88\\text{ kW}$.',
        '$\\eta = \\frac{7{,}88}{10{,}9} = 72{,}3\\,\\%$.',
      ],
      finalAnswer: '$\\eta \\approx 72{,}3\\,\\%$',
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
    summary: 'Homothétie de fonctionnement ($N$, $D$) et condition de non-cavitation à l’aspiration.',
    definition:
      'À rendement supposé constant au point homologue, les lois d’affinité relient $Q$, $H$ et $P$ à la vitesse de rotation $N$ et au diamètre de roue $D$. Par ailleurs, la pression à l’aspiration doit rester supérieure à la pression de vapeur saturante $p_v(T)$ augmentée du $\\text{NPSH}_r$ constructeur.',
    formulaLatex:
      '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\left(\\frac{D_2}{D_1}\\right)^3, \\quad \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\quad \\text{NPSH}_a = \\frac{p_{\\text{atm}} + p_{\\text{rel}} - p_v}{\\rho g} + z_{\\text{asp}} - h_{f,\\text{asp}}',
    symbols: [
      { symbol: 'N', meaning: 'Vitesse de rotation', unit: 'tr/min' },
      { symbol: 'D', meaning: 'Diamètre extérieur de la roue', unit: 'mm' },
      { symbol: '\\text{NPSH}_a', meaning: 'Net Positive Suction Head disponible sur l’installation', unit: 'm' },
      { symbol: '\\text{NPSH}_r', meaning: 'NPSH requis (critère $3\\,\\%$ de chute de $H$ selon ISO 9906)', unit: 'm' },
    ],
    assumptions: [
      'Variation de vitesse $N$ : rendement approximativement conservé si $0{,}5 \\le \\frac{N_2}{N_1} \\le 1{,}5$ et si le réseau ne comporte pas une forte hauteur statique.',
      'Rognage de roue $D$ : la similitude géométrique est altérée ; l’exposant réel s’écarte du modèle dès que $|\\Delta D / D| > 10\\text{–}15\\,\\%$ (limite usuelle $15\\text{–}20\\,\\%$).',
      'Sécurité cavitation : $\\text{NPSH}_a \\ge \\text{NPSH}_r + 0{,}5\\text{ m}$ recommandé.',
    ],
    validityDomain: '$0{,}5 \\le \\frac{N_2}{N_1} \\le 1{,}5$ ; rognage de roue $\\le 15\\,\\%$ ; fluides peu visqueux.',
    signConvention: '$z_{\\text{asp}} > 0$ si le réservoir est au-dessus de l’axe pompe (en charge), $< 0$ s’il est en dessous (en aspiration).',
    derivation:
      'La conservation des triangles des vitesses en similitude cinématique impose $u \\propto N\\cdot D$ et $c_m \\propto \\frac{Q}{D^2 b}$, d’où $Q \\propto N\\cdot D^3$ (ou $Q \\propto N\\cdot D$ / $N\\cdot D^2$ selon modèle de rognage) et $H \\propto \\frac{u^2}{g} \\propto N^2\\cdot D^2$.',
    solvedExample: {
      statement: 'Une pompe à $1\\,450\\text{ tr/min}$ ($Q_1 = 80\\text{ m}^3\\text{/h}$, $H_1 = 36{,}2\\text{ m}$) passe à $1\\,750\\text{ tr/min}$ :',
      solutionSteps: [
        '$k_N = \\frac{1\\,750}{1\\,450} = 1{,}2069$.',
        '$Q_2 = 80 \\times 1{,}2069 = 96{,}6\\text{ m}^3\\text{/h}$ ; $H_2 = 36{,}2 \\times 1{,}2069^2 = 52{,}7\\text{ m}$ ; $P_2 = P_1 \\times 1{,}2069^3$.',
      ],
      finalAnswer: '$Q_2 \\approx 96{,}6\\text{ m}^3\\text{/h}$ ; $H_2 \\approx 52{,}7\\text{ m}$',
    },
    references: ['ISO 9906:2012', 'Karassik — Pump Handbook (Section 2)', 'Dr. R. Saker Ouargli — Diapos 39–46'],
    structuredSources: pickSources(['src_iso_9906', 'src_karassik', 'src_saker_pompes']),
    calculatorTool: 'npsha',
    opensPumpModule: true,
  },
  {
    id: 'lib_volumetric_pumps',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    title: 'Pompes volumétriques (rotatives & piston) et chaîne de rendement',
    summary: 'Calcul du débit par cylindrée $Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N$, géométrie piston ($d, L_c, k$) et rendement électromécanique global.',
    definition:
      'Une pompe volumétrique aspire puis refoule un volume géométrique défini (cylindrée $\\mathrm{Cyl}$) à chaque tour ou cycle. Contrairement aux pompes centrifuges, son débit est quasi indépendant de la pression aval $\\Delta P$, ce qui impose une soupape de sûreté au refoulement. La puissance électrique appelée suit la chaîne de rendement $\\eta_{\\text{global}} = \\eta_m \\cdot \\eta_p \\cdot \\eta_t$.',
    formulaLatex:
      'Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N, \\quad V_{0,\\text{piston}} = k\\frac{\\pi d^2}{4}L_c, \\quad \\eta_{\\text{global}} = \\eta_m \\cdot \\eta_p \\cdot \\eta_t',
    symbols: [
      { symbol: '\\mathrm{Cyl}', meaning: 'Cylindrée géométrique par tour ou cycle', unit: 'm³/tr' },
      { symbol: 'N', meaning: 'Vitesse de rotation ou cadence', unit: 'tr/s' },
      { symbol: '\\eta_v', meaning: 'Rendement volumétrique (fuites internes)', unit: '-' },
      { symbol: '\\Delta P', meaning: 'Différence de pression $P_{\\text{refoulement}} - P_{\\text{aspiration}}$', unit: 'Pa' },
      { symbol: '\\eta_{\\text{global}}', meaning: 'Rendement global moteur $\\times$ pompe $\\times$ transmission', unit: '-' },
    ],
    assumptions: [
      'Fluide peu compressible remplissant intégralement les chambres (pas de désamorçage ni cavitation).',
      'Fuites internes modélisées globalement par $\\eta_v$ (typiquement $0{,}85$ à $0{,}98$).',
      'Protection impérative du refoulement par soupape de décharge / sûreté.',
    ],
    validityDomain: '$\\mathrm{Cyl} > 0$, $N \\ge 0$, $\\Delta P \\ge 0$ ; fluides propres ou visqueux selon technologie.',
    signConvention: '$P_{\\text{hyd}} = \\Delta P \\cdot Q_v \\ge 0$ ; $P_{\\text{élec}} = \\frac{P_{\\text{hyd}}}{\\eta_{\\text{global}}} \\ge P_{\\text{arbre}} \\ge P_{\\text{hyd}}$.',
    derivation:
      'En négligeant la compressibilité, chaque rotation déplace le volume net $\\eta_v\\cdot\\mathrm{Cyl}$ ; multiplié par la fréquence de rotation $\\frac{N}{60}\\text{ (Hz)}$, on obtient $Q_v$. L’énergie mécanique fournie par l’arbre vaut $\\frac{P_{\\text{hyd}}}{\\eta_p \\eta_t}$ et la puissance électrique réseau vaut $\\frac{P_{\\text{hyd}}}{\\eta_m \\eta_p \\eta_t}$.',
    solvedExample: {
      statement:
        'Pompe volumétrique rotative de cylindrée $\\mathrm{Cyl} = 75\\text{ cm}^3\\text{/tr}$ tournant à $N = 1\\,500\\text{ tr/min}$ avec $\\eta_v = 100\\,\\%$ (Dr. R. Saker Ouargli, diapo 13) :',
      solutionSteps: [
        '$\\mathrm{Cyl} = 75 \\times 10^{-6}\\text{ m}^3\\text{/tr} = 0{,}075\\text{ L/tr}$.',
        '$Q_v = 0{,}075 \\times 1\\,500 = 112{,}5\\text{ L/min} = 6{,}75\\text{ m}^3\\text{/h}$.',
      ],
      finalAnswer: '$Q_v = 112{,}5\\text{ L/min}$ ($6{,}75\\text{ m}^3\\text{/h}$)',
    },
    references: ['Dr. R. Saker Ouargli — Cours Pompes (diapos 12–20 & 47–49)', 'Karassik — Pump Handbook'],
    structuredSources: pickSources(['src_saker_pompes', 'src_karassik']),
    calculatorTool: 'volumetric_pump',
    opensPumpModule: true,
  },
  {
    id: 'lib_turbines_hydrauliques',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    title: 'Turbines hydrauliques (Pelton, Francis, Kaplan) & Micro-centrales (Grévesse)',
    summary: 'Cascade des chutes ($H$, $H_n$, $H_u$), équation d’Euler, choix par vitesse spécifique $n_s$ (tableau Grévesse p. 182), diffuseur $W_{2-3}$ et micro-turbines Turgo / Michell–Banki.',
    definition:
      'Une turbine hydraulique transforme l’énergie potentielle et de pression d’une chute nette $H_n = H - \\frac{Y}{g}$ en puissance mécanique sur l’arbre $P_u = \\eta_g \\rho g Q_v H_n = \\frac{\\pi n M}{30}$ avec $\\eta_g = \\eta_h \\cdot \\eta_m$ et $H_u = \\eta_g H_n$. Le choix de la famille repose sur $n_s = \\frac{n\\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}$ selon le tableau de Grévesse (p. 182) : Pelton $[2 ; 62]$, Francis $[50 ; 800]$ et Kaplan $[500 ; 1000+]$.',
    formulaLatex:
      'H_n = H - \\frac{Y}{g}, \\quad P_u = \\eta_h \\eta_m \\rho g Q_v H_n, \\quad n_s = \\frac{n\\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}, \\quad W_{2-3} = g H_{\\text{AV}} + \\frac{v_2^2 - v_3^2}{2}',
    symbols: [
      { symbol: 'H, H_n, H_u', meaning: 'Chutes brute, nette et utile', unit: 'm' },
      { symbol: '\\eta_h, \\eta_m, \\eta_g', meaning: 'Rendements hydraulique, mécanique (~0,98) et global', unit: '-' },
      { symbol: 'n_s', meaning: 'Vitesse spécifique métrique en kW (tableau Grévesse p. 182)', unit: '-' },
      { symbol: 'v_3, U', meaning: 'Vitesse absolue du jet Pelton ($\\sqrt{2gH_n}$) et vitesse périphérique ($U_{\\text{opt}} = v_3/2$)', unit: 'm/s' },
      { symbol: 'W_{2-3}', meaning: 'Travail massique récupéré par le diffuseur Francis', unit: 'J/kg' },
    ],
    assumptions: [
      'Haute chute ($H > 300\\text{ m}$) : Pelton ($D/d \\ge 9$, angle de fuite $\\alpha = 5^\\circ\\text{–}10^\\circ$, déflecteur anti-coup de bélier).',
      'Moyenne chute ($20 < H < 300\\text{ m}$) : Francis avec diffuseur récupérant $W_{2-3}$ (risque de cavitation Thoma à l’entrée du diffuseur).',
      'Basse chute ($H < 20\\text{ m}$) : Kaplan à double réglage conjugué (directrices + pales) ou micro-centrales Turgo ($D/d \\ge 4$) / Michell–Banki ($1/3 + 2/3$).',
    ],
    validityDomain: 'Écoulement incompressible ; micro-centrales jusqu’à $1\\,000\\text{–}2\\,000\\text{ kW}$.',
    signConvention: '$H_{\\text{AV}} > 0$ lorsque la roue Francis est placée au-dessus du bief aval (engendre une dépression $\\frac{p_a - p_2}{\\rho}$).',
    derivation:
      'Pour Pelton, la déviation symétrique dans les augets ($U = v_3/2$) donne le travail spécifique $W = \\frac{v_3^2 - v_4^2}{2}$. Pour Francis, l’équation de Bernoulli appliquée entre la sortie de roue (2) et le bief aval (3) montre que le diffuseur crée une dépression $\\frac{p_a - p_2}{\\rho} = \\frac{v_2^2}{2} + g H_{\\text{AV}} - Y_{2-3}$ tout en réduisant la perte de sortie à $v_3^2/2$.',
    solvedExample: {
      statement:
        'Pelton (Grévesse p. 169) : $Q_v = 0{,}8\\text{ m}^3\\text{/s}$, chute brute $H = 640\\text{ m}$, pertes conduite $Y/g = 51{,}2\\text{ m}$, $g = 9{,}8\\text{ m/s}^2$, $\\eta_g = 0{,}80$ :',
      solutionSteps: [
        '$H_n = 640 - 51{,}2 = 588{,}8\\text{ m}$ ; $v_3 = \\sqrt{2 \\times 9{,}8 \\times 588{,}8} = 107{,}4\\text{ m/s}$ ; $U_{\\text{opt}} = 53{,}7\\text{ m/s}$.',
        'Section du jet : $S = \\frac{0{,}8}{107{,}4} = 7{,}45\\times 10^{-3}\\text{ m}^2 = 74{,}5\\text{ cm}^2$.',
        'Puissance utile : $P_u = 9\\,800 \\times 0{,}8 \\times 588{,}8 \\times 0{,}80 \\approx 3\\,693\\text{ kW}$.',
      ],
      finalAnswer: '$v_3 = 107{,}4\\text{ m/s}$ ; $S = 74{,}5\\text{ cm}^2$ ; $P_u \\approx 3\\,693\\text{ kW}$',
    },
    references: [
      'Grévesse — Mécanique Appliquée (pp. 146–191)',
      'White — Fluid Mechanics (Ch. 11)',
      'Comolet — Tome 2 (Turbomachines)',
    ],
    structuredSources: pickSources(['src_grevesse', 'src_white', 'src_comolet']),
  },
  {
    id: 'lib_stokes_poiseuille',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes d’écoulement',
    title: 'Écoulement de Hagen–Poiseuille (§ 17) et loi de Stokes (§ 20)',
    summary: 'Solutions analytiques exactes des équations de Navier–Stokes en régime laminaire et rampant.',
    definition:
      'Pour un fluide visqueux newtonien incompressible en conduite cylindrique laminaire ($Re < 2\\,300$), l’écoulement de Poiseuille présente un profil de vitesse parabolique avec $v_{\\max} = 2\\bar{v}$ et un débit proportionnel à $D^4$. Pour une sphère rigide en translation lente ($Re_p \\ll 1$), la loi de Stokes donne une traînée linéaire $F_S = 6\\pi\\mu R u$.',
    formulaLatex:
      'Q = \\frac{\\pi \\Delta p\\, D^4}{128\\,\\mu L} \\; (v_{\\max} = 2\\bar{v}), \\qquad F_S = 6\\pi\\mu R u, \\; u_s = \\frac{2 g R^2 (\\rho_s - \\rho)}{9\\mu}',
    symbols: [
      { symbol: 'D', meaning: 'Diamètre intérieur du tube circulaire', unit: 'm' },
      { symbol: '\\mu', meaning: 'Viscosité dynamique du fluide', unit: 'Pa·s' },
      { symbol: 'R', meaning: 'Rayon de la sphère en sédimentation', unit: 'm' },
      { symbol: 'u_s', meaning: 'Vitesse limite de chute (ou d’ascension)', unit: 'm/s' },
      { symbol: 'F_S', meaning: 'Force de traînée visqueuse de Stokes', unit: 'N' },
    ],
    assumptions: [
      'Fluide newtonien incompressible en régime stationnaire sans glissement aux parois.',
      'Poiseuille (§ 17) : conduite droite suffisamment longue (régime établi), $Re < 2\\,300$.',
      'Stokes (§ 20) : sphère isolée en milieu infini, écoulement rampant $Re_p = \\frac{\\rho |u| (2R)}{\\mu} < 1$.',
    ],
    validityDomain: 'Poiseuille : $Re < 2\\,300$ ; Stokes : $Re_p \\ll 1$ (correction d’Oseen au-delà de $0{,}3$).',
    signConvention: '$u_s > 0$ vers le bas lorsque $\\rho_s > \\rho$ (sédimentation).',
    derivation:
      'Landau & Lifchitz (§ 17) intègrent $\\mu\\,\\Delta_r v_z = -\\frac{\\Delta p}{L}$ avec $v_z(R)=0$ pour obtenir $v(r)=v_{\\max}\\left(1 - \\frac{r^2}{R^2}\\right)$. Au § 20, l’élimination du terme d’inertie $(\\vec{v}\\cdot\\nabla)\\vec{v}$ réduit Navier–Stokes à $\\mu\\Delta\\vec{v} = \\nabla p$, dont l’intégration sur la sphère donne $4\\pi\\mu R u\\text{ (pression)} + 2\\pi\\mu R u\\text{ (cisaillement)} = 6\\pi\\mu R u$.',
    solvedExample: {
      statement:
        'Bille de verre ($R = 0{,}05\\text{ mm}$, $\\rho_s = 2\\,500\\text{ kg/m}^3$) sédimentant dans l’eau à $20\\,^\\circ\\text{C}$ ($\\rho = 998{,}2\\text{ kg/m}^3$, $\\mu = 1{,}002\\text{ mPa}\\cdot\\text{s}$) :',
      solutionSteps: [
        '$u_s = \\frac{2 \\times 9{,}81 \\times (5 \\times 10^{-5})^2 \\times (2\\,500 - 998{,}2)}{9 \\times 1{,}002 \\times 10^{-3}} = 8{,}17 \\times 10^{-3}\\text{ m/s}$ ($8{,}17\\text{ mm/s}$).',
        '$Re_p = \\frac{998{,}2 \\times 8{,}17 \\times 10^{-3} \\times 10^{-4}}{1{,}002 \\times 10^{-3}} = 0{,}81$ ($< 1$ : régime de Stokes encore admissible).',
      ],
      finalAnswer: '$u_s \\approx 8{,}17\\text{ mm/s}$ ; $F_S \\approx 7{,}71 \\times 10^{-9}\\text{ N}$',
    },
    references: ['Landau & Lifchitz — Tome 6 : Mécanique des fluides (§ 17 & § 20)'],
    structuredSources: pickSources(['src_landau_lifchitz']),
    calculatorTool: 'stokes_poiseuille',
  },
  {
    id: 'lib_compressible_kolmogorov',
    chapterId: 'compressible',
    chapterTitle: 'Compressible & Turbulence',
    title: 'Gaz compressibles (Mach, Saint-Venant § 83) & Cascade de Kolmogorov (§ 31–33)',
    summary: 'Vitesse du son, relations d’arrêt isentropiques et échelles dissipatives de la turbulence développée.',
    definition:
      'Lorsque le nombre de Mach $M = \\frac{v}{c}$ dépasse $0{,}3$, la compressibilité du gaz impose de remplacer Bernoulli incompressible par les relations isentropiques de Saint-Venant entre grandeurs statiques $(T, p)$ et d’arrêt $(T_0, p_0)$. Par ailleurs, pour la turbulence à très grand $Re$ (Landau § 31–33), l’énergie injectée à grande échelle cascade vers l’échelle dissipative de Kolmogorov $\\eta_K = \\left(\\frac{\\nu^3}{\\varepsilon}\\right)^{1/4}$ avec un spectre $E(k) \\propto \\varepsilon^{2/3} k^{-5/3}$.',
    formulaLatex:
      'c = \\sqrt{\\gamma R_s T}, \\quad \\frac{T_0}{T} = 1 + \\frac{\\gamma - 1}{2}M^2, \\quad \\frac{p_0}{p} = \\left(\\frac{T_0}{T}\\right)^{\\frac{\\gamma}{\\gamma-1}}, \\quad \\eta_K = \\left(\\frac{\\nu^3}{\\varepsilon}\\right)^{1/4}',
    symbols: [
      { symbol: 'c', meaning: 'Célérité locale du son', unit: 'm/s' },
      { symbol: 'M', meaning: 'Nombre de Mach $\\frac{v}{c}$', unit: '-' },
      { symbol: 'T_0, p_0', meaning: 'Température et pression d’arrêt isentropiques', unit: 'K, Pa' },
      { symbol: '\\eta_K', meaning: 'Micro-échelle dissipative de Kolmogorov', unit: 'm' },
      { symbol: '\\varepsilon', meaning: 'Taux de dissipation turbulente par unité de masse', unit: 'm²/s³' },
    ],
    assumptions: [
      'Gaz parfait calorifiquement parfait ($\\gamma = \\frac{c_p}{c_v}$ constant) en évolution adiabatique réversible sans choc.',
      'Turbulence développée homogène et isotrope dans la zone inertielle ($L \\gg l \\gg \\eta_K$).',
    ],
    validityDomain: 'Isentropique sans onde de choc ; gaz parfait ($T > 0\\text{ K}$).',
    signConvention: '$T$ en kelvin dans $c = \\sqrt{\\gamma R_s T}$ ; $p_0 \\ge p$ et $T_0 \\ge T$.',
    derivation:
      'La conservation de l’enthalpie totale $h + \\frac{v^2}{2} = c_p T_0$ dans un gaz parfait donne immédiatement $\\frac{T_0}{T} = 1 + \\frac{\\gamma-1}{2}M^2$, puis la loi adiabatique $\\frac{p}{\\rho^\\gamma} = \\text{cte}$ donne $\\frac{p_0}{p} = \\left(\\frac{T_0}{T}\\right)^{\\frac{\\gamma}{\\gamma-1}}$.',
    solvedExample: {
      statement:
        'Air sec ($\\gamma = 1{,}4$, $R_s = 287{,}058\\text{ J/(kg}\\cdot\\text{K)}$) à $T = 20\\,^\\circ\\text{C}$ ($293{,}15\\text{ K}$), $p = 101{,}325\\text{ kPa}$ et $v = 240\\text{ m/s}$ :',
      solutionSteps: [
        '$c = \\sqrt{1{,}4 \\times 287{,}058 \\times 293{,}15} = 343{,}2\\text{ m/s} \\implies M = \\frac{240}{343{,}2} = 0{,}699$ (subsonique compressible).',
        '$T_0 = 293{,}15 \\times (1 + 0{,}2 \\times 0{,}699^2) = 321{,}8\\text{ K}$ ($48{,}7\\,^\\circ\\text{C}$) ; $p_0 = 101{,}325 \\times (1{,}0978)^{3{,}5} = 140{,}4\\text{ kPa}$.',
      ],
      finalAnswer: '$c = 343{,}2\\text{ m/s}$ ; $M = 0{,}699$ ; $p_0 \\approx 140{,}4\\text{ kPa}$',
    },
    references: ['Landau & Lifchitz — Tome 6 : Mécanique des fluides (§ 31–33 & § 83–90)'],
    structuredSources: pickSources(['src_landau_lifchitz']),
    calculatorTool: 'compressible',
  },
  {
    id: 'lib_compressors',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    title: 'Compresseurs volumétriques & centrifuges (P–V, T–s, espace mort & pompage)',
    summary: 'Compression isentropique et polytropique des gaz parfaits, rendement volumétrique à espace mort, étagement inter-refroidi et carte de pompage centrifuge.',
    definition:
      'Pour un gaz parfait de constante massique $r_s = R/M$ et rapport $\\gamma = c_p/c_v$, le travail massique idéal de compression vaut $w_s = c_p(T_{2s}-T_1)$ avec $T_{2s} = T_1\\,r^{(\\gamma-1)/\\gamma}$. Dans un compresseur à piston muni d’un espace mort $\\varepsilon_0 = V_0/V_{\\text{cyl}}$, la ré-expansion réduit le rendement volumétrique selon $\\eta_v = 1 - \\varepsilon_0(r^{1/n}-1)$, d’où l’intérêt d’un étagement optimal $r_{\\text{ét}} = r^{1/N}$ avec refroidissement intermédiaire.',
    formulaLatex:
      'T_{2s} = T_1 r^{\\frac{\\gamma-1}{\\gamma}}, \\quad w_n = \\frac{n}{n-1} r_s T_1\\!\\left(r^{\\frac{n-1}{n}}-1\\right), \\quad \\eta_{v,\\text{th}} = 1 - \\varepsilon_0\\!\\left(r_{\\text{ét}}^{1/n}-1\\right)',
    symbols: [
      { symbol: 'r', meaning: 'Rapport de pression total $p_2 / p_1$', unit: '-' },
      { symbol: '\\gamma, n', meaning: 'Exposants adiabatique et polytropique réel', unit: '-' },
      { symbol: '\\varepsilon_0', meaning: 'Fraction d’espace mort au PMH ($V_0 / V_{\\text{cyl}}$)', unit: '-' },
      { symbol: 'V_i', meaning: 'Rapport volumétrique interne (compresseur à vis)', unit: '-' },
      { symbol: 'Q_{\\text{corr}}', meaning: 'Débit réduit centrifuge borné entre pompage (surge) et blocage (choke)', unit: 'm³/h' },
    ],
    assumptions: [
      'Gaz parfait calorifiquement constant ($c_p$, $c_v$, $\\gamma$ constants sur la plage de température).',
      'Refroidissement intermédiaire idéal ramené à $T_1$ : le travail minimal est atteint à rapport égal par étage $r^{1/N}$.',
      'En centrifuge, le débit corrigé doit rester entre la limite de pompage ($Q_{\\text{surge}}$) et le blocage sonique ($Q_{\\text{choke}}$).',
    ],
    validityDomain: 'Gaz secs ou mélanges assimilables à des gaz parfaits ($Z \\approx 1$).',
    signConvention: '$w > 0$ fourni par l’arbre au gaz ; $r = p_2 / p_1 \\ge 1$.',
    derivation:
      'L’intégration du travail technique ouvert $\\int_1^2 v\\,dp$ le long d’une polytrope $p\\,v^n = \\text{cte}$ conduit à $w_n = \\frac{n}{n-1} r_s T_1 (r^{(n-1)/n} - 1)$, dont la limite $n \\to 1$ donne la compression isotherme minimale $r_s T_1 \\ln r$.',
    solvedExample: {
      statement:
        'Air sec ($\\gamma = 1{,}4$, $c_p = 1\\,004{,}5\\text{ J/(kg}\\cdot\\text{K)}$) comprimé de $p_1 = 1\\text{ bar}$, $T_1 = 293{,}15\\text{ K}$ ($20\\,^\\circ\\text{C}$) jusqu’à $p_2 = 6\\text{ bar}$ ($r = 6$) :',
      solutionSteps: [
        '$T_{2s} = 293{,}15 \\times 6^{0{,}4/1{,}4} = 489{,}1\\text{ K}$ ($216{,}0\\,^\\circ\\text{C}$).',
        '$w_s = 1\\,004{,}5 \\times (489{,}1 - 293{,}15) = 196{,}8\\text{ kJ/kg}$. En 2 étages refroidis ($r_{\\text{ét}} = \\sqrt{6} = 2{,}449$), $w_{s,2} = 171{,}1\\text{ kJ/kg}$ ($-13{,}1\\,\\%$).',
      ],
      finalAnswer: '$T_{2s} = 489{,}1\\text{ K}$ ; $w_s = 196{,}8\\text{ kJ/kg}$ (1 étage)',
    },
    references: ['Çengel & Boles — Thermodynamics', 'White, F. M. — Fluid Mechanics (Turbomachines)'],
    structuredSources: pickSources(['src_cengel', 'src_white']),
  },
];
