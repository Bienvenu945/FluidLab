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
    identifierOrUrl: 'Référence académique — Cours Turbomachines I.1 (R. Saker Ouargli)',
    classification: 'textbook',
    verificationNote: 'Support pédagogique de référence utilisé pour la classification des pompes, la HMT d’installation, le NPSH_disp/Q_max et la chaîne η_global = η_m·η_p·η_t.',
  },
  {
    id: 'src_landau_lifchitz',
    title: 'Physique Théorique — Tome 6 : Mécanique des fluides',
    authorsOrBody: 'Landau, L. D. & Lifchitz, E. M.',
    editionOrYear: 'Éditions Mir, Moscou, 1971',
    sectionOrPage: '§ 17 (Poiseuille), § 20 (Stokes), § 31–33 (Turbulence de Kolmogorov), Ch. IX–X § 83–90 (Gaz compressibles & ondes de choc)',
    identifierOrUrl: 'Éditions Mir (Moscou, 1971) — Tome 6 (ISBN 978-2-7298-9423-8)',
    classification: 'textbook',
    verificationNote: 'Traité théorique de référence pour les écoulements visqueux analytiques, la cascade de Kolmogorov et la dynamique des gaz.',
  },
  {
    id: 'src_grevesse',
    title: 'Mécanique Appliquée — Turbines hydrauliques & Micro-centrales hydro-électriques',
    authorsOrBody: 'Grévesse',
    editionOrYear: 'Imprimerie Saint-Paul, Dépôt légal n° 046/85, 1985',
    sectionOrPage: 'pp. 146–191 (Hauteurs H/Hn/Hu, Pelton, Francis, Diffuseur, Kaplan, Tableau ns p. 182, Turgo & Michell-Banki) ; QCM pp. 276–283',
    identifierOrUrl: 'Dépôt légal n° 046/85 — Imprimerie Saint-Paul (Grévesse, 1985)',
    classification: 'textbook',
    verificationNote: 'Ouvrage de référence francophone pilotant le module Turbines hydrauliques : tableau exact ns (p. 182), critères D/d ≥ 9 (Pelton) et D/d ≥ 4 (Turgo), diffuseur W_{2-3} et micro-centrales.',
  },
  {
    id: 'src_schlichting',
    title: 'Boundary-Layer Theory',
    authorsOrBody: 'Schlichting, H. & Gersten, K.',
    editionOrYear: '9e édition, Springer, 2017',
    sectionOrPage: 'Ch. 7 (Équations de Prandtl & solution de Blasius), Ch. 17 (Loi logarithmique de paroi turbulente)',
    identifierOrUrl: 'ISBN 978-3-662-52917-1',
    classification: 'textbook',
    verificationNote: 'Traité fondateur sur la couche limite laminaire et turbulente et le frottement pariétal.',
  },
  {
    id: 'src_idelchik',
    title: 'Handbook of Hydraulic Resistance',
    authorsOrBody: 'Idelchik, I. E.',
    editionOrYear: '4e édition, Begell House, 2007',
    sectionOrPage: 'Sections 2–9 (Coefficients de pertes singulières K/ζ pour coudes, vannes, tés et élargissements)',
    identifierOrUrl: 'ISBN 978-1-56700-251-5',
    classification: 'manufacturer_manual',
    verificationNote: 'Catalogue expérimental de référence des coefficients de résistance hydraulique en conduite.',
  },
  {
    id: 'src_batchelor',
    title: 'An Introduction to Fluid Dynamics',
    authorsOrBody: 'Batchelor, G. K.',
    editionOrYear: 'Cambridge University Press, 2000 (réimp. 1967)',
    sectionOrPage: 'Ch. 1–3 (Cinématique et équations de Navier–Stokes), Ch. 5 (Écoulements à grand Reynolds)',
    identifierOrUrl: 'ISBN 978-0-521-66396-0',
    classification: 'textbook',
    verificationNote: 'Référence théorique rigoureuse pour la mécanique des milieux continus fluides et la vorticité.',
  },
  {
    id: 'src_pope',
    title: 'Turbulent Flows',
    authorsOrBody: 'Pope, S. B.',
    editionOrYear: 'Cambridge University Press, 2000',
    sectionOrPage: 'Ch. 6 (Hypothèses de Kolmogorov et spectre inertiel k^{-5/3}), Ch. 7 (Couches limites pariétales)',
    identifierOrUrl: 'ISBN 978-0-521-59886-6',
    classification: 'textbook',
    verificationNote: 'Ouvrage moderne de référence sur les échelles de turbulence et la modélisation statistique.',
  },
  {
    id: 'src_chow',
    title: 'Open-Channel Hydraulics',
    authorsOrBody: 'Chow, V. T.',
    editionOrYear: 'McGraw-Hill, 1959 (réimp. Blackburn Press)',
    sectionOrPage: 'Ch. 3–5 (Énergie spécifique, Froude, formule de Manning–Strickler) & Ch. 15 (Ressaut de Bélanger)',
    identifierOrUrl: 'ISBN 978-1-932846-18-8',
    classification: 'textbook',
    verificationNote: 'Texte classique de référence pour les écoulements à surface libre, canaux et ressauts hydrauliques.',
  },
  {
    id: 'src_chaudhry',
    title: 'Applied Hydraulic Transients',
    authorsOrBody: 'Chaudhry, M. H.',
    editionOrYear: '3e édition, Springer, 2014',
    sectionOrPage: 'Ch. 2–3 (Équations d’Allievi–Joukowsky, célérité d’onde élastique et coup de bélier)',
    identifierOrUrl: 'ISBN 978-1-4614-8537-7',
    classification: 'textbook',
    verificationNote: 'Référence d’ingénierie pour l’analyse des régimes transitoires et la protection contre le coup de bélier.',
  },
  {
    id: 'src_chhabra',
    title: 'Non-Newtonian Flow and Applied Rheology',
    authorsOrBody: 'Chhabra, R. P. & Richardson, J. F.',
    editionOrYear: '2e édition, Butterworth-Heinemann, 2008',
    sectionOrPage: 'Ch. 1–3 (Ostwald–de Waele, Bingham, Herschel–Bulkley et perte de charge laminaire)',
    identifierOrUrl: 'ISBN 978-0-7506-8532-0',
    classification: 'textbook',
    verificationNote: 'Référence appliquée pour la rhéologie des fluides complexes et le calcul en conduite.',
  },
  {
    id: 'src_miller',
    title: 'Internal Flow Systems',
    authorsOrBody: 'Miller, D. S.',
    editionOrYear: '2e édition, BHR Group (BHRA), 1990',
    sectionOrPage: 'Ch. 8–14 (Interactions de coudes, diffuseurs et coefficients Kv/Cv des vannes)',
    identifierOrUrl: 'ISBN 978-0-947711-77-1',
    classification: 'manufacturer_manual',
    verificationNote: 'Manuel britannique de référence pour les réseaux industriels et la cavitation des vannes.',
  },
  {
    id: 'src_iec_60193',
    title: 'CEI 60193 — Turbines hydrauliques, pompes d’accumulation et pompes-turbines : Essais de réception sur modèle',
    authorsOrBody: 'Commission électrotechnique internationale (CEI / IEC)',
    editionOrYear: 'CEI 60193:2019 (3e édition)',
    sectionOrPage: 'Similitude hydraulique, vitesse spécifique n_q, rendement garanti et essai de cavitation Thoma σ',
    identifierOrUrl: 'https://webstore.iec.ch/publication/31444',
    classification: 'standard',
    verificationNote: 'Norme internationale régissant la qualification des turbines Pelton, Francis et Kaplan.',
  },
  {
    id: 'src_api_610',
    title: 'API 610 / ISO 13709 — Centrifugal Pumps for Petroleum, Petrochemical and Natural Gas Industries',
    authorsOrBody: 'American Petroleum Institute (API) & ISO',
    editionOrYear: 'API 610 12e édition / ISO 13709',
    sectionOrPage: 'Marges NPSHa/NPSHr, stabilité des courbes H(Q), vitesses d’arbre et limites de rognage',
    identifierOrUrl: 'https://www.api.org/',
    classification: 'standard',
    verificationNote: 'Référentiel mécanique et hydraulique sévère pour pompes centrifuges de procédé.',
  },
  {
    id: 'src_iso_1217',
    title: 'ISO 1217 — Compresseurs volumétriques : Essais de réception',
    authorsOrBody: 'Organisation internationale de normalisation (ISO / TC 118)',
    editionOrYear: 'ISO 1217:2009',
    sectionOrPage: 'Mesure du débit d’air libre (FAD), rendement volumétrique et puissance spécifique',
    identifierOrUrl: 'https://www.iso.org/standard/41292.html',
    classification: 'standard',
    verificationNote: 'Norme de référence pour la réception des compresseurs à piston et à vis lubrifiés ou secs.',
  },
  {
    id: 'src_iapws_95',
    title: 'IAPWS-95 — Formulation thermodynamique internationale des propriétés de l’eau et de la vapeur',
    authorsOrBody: 'International Association for the Properties of Water and Steam (IAPWS)',
    editionOrYear: 'Révision 2018 (Wagner & Pruß)',
    sectionOrPage: 'Équation d’état de Helmholtz, pression de vapeur saturante p_v(T) et viscosité dynamique μ(T,p)',
    identifierOrUrl: 'http://www.iapws.org/',
    classification: 'institutional',
    verificationNote: 'Équation de référence mondiale alimentant les propriétés de l’eau dans FLUIDLAB.',
  },
];

export const LIBRARY_CHAPTERS = [
  { id: 'all', label: 'Tous les domaines' },
  { id: 'hydrostatics', label: 'Hydrostatique' },
  { id: 'kinematics', label: 'Cinématique' },
  { id: 'dynamics', label: 'Dynamique & Bernoulli' },
  { id: 'reynolds', label: 'Régimes & Couche limite' },
  { id: 'head_loss', label: 'Pertes de charge & Réseaux' },
  { id: 'open_channel', label: 'Surface libre & Transitoires' },
  { id: 'instruments', label: 'Instrumentation & Vannes' },
  { id: 'pumps', label: 'Turbomachines' },
  { id: 'compressible', label: 'Compressible & Turbulence' },
  { id: 'rheology', label: 'Rhéologie & Similitude' },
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
    structuredSources: pickSources(['src_cengel', 'src_white', 'src_iso_1217']),
  },
  {
    id: 'lib_hydrostatic_forces',
    chapterId: 'hydrostatics',
    chapterTitle: 'Hydrostatique',
    title: 'Poussée hydrostatique sur paroi plane immergée & centre de poussée',
    summary: 'Force résultante sur une vanne ou un barrage incliné et position exacte du centre de poussée $y_P$.',
    definition:
      'La résultante des forces de pression sur une surface plane immergée d’aire $S$ est égale au produit de la pression au centre de gravité $G$ par l’aire $S$. Comme la pression croît avec la profondeur, le point d’application réel (centre de poussée $P$) est toujours situé en dessous de $G$.',
    formulaLatex:
      'F_R = (p_0 + \\rho g h_G)\\,S, \\qquad y_P = y_G + \\frac{I_{Gx}}{\\left(y_G + \\frac{p_0}{\\rho g \\sin\\theta}\\right) S}',
    symbols: [
      { symbol: 'F_R', meaning: 'Norme de la résultante des forces de pression', unit: 'N' },
      { symbol: 'h_G', meaning: 'Profondeur verticale du centre géométrique $G$', unit: 'm' },
      { symbol: 'y_G, y_P', meaning: 'Abscisses inclinées de $G$ et du centre de poussée $P$ depuis la surface libre', unit: 'm' },
      { symbol: 'I_{Gx}', meaning: 'Moment quadratique central de la surface par rapport à l’axe horizontal passant par $G$', unit: 'm⁴' },
      { symbol: '\\theta', meaning: 'Angle d’inclinaison du plan par rapport à l’horizontale', unit: 'rad' },
    ],
    assumptions: [
      'Fluide incompressible au repos soumis au champ de pesanteur uniforme $g$.',
      'Paroi plane rigide d’aire $S$ et pression uniforme $p_0$ sur la face opposée (résultante relative si $p_{\\text{ext}} = p_0$).',
    ],
    validityDomain: 'Vannes de barrage, hublots, parois de cuves sous liquide homogène.',
    signConvention: '$y$ orienté vers le bas le long du plan incliné ; $y_P > y_G$ systématiquement.',
    derivation:
      'En pression relative ($p_{\\text{ext}} = p_0$), $dF = \\rho g y \\sin\\theta\\,dS$. L’intégration donne $F = \\rho g \\sin\\theta\\,y_G S$, et le théorème des moments $y_P F = \\int y\\,dF = \\rho g \\sin\\theta (I_{Gx} + y_G^2 S)$ fournit directement $y_P - y_G = \\frac{I_{Gx}}{y_G S}$.',
    solvedExample: {
      statement:
        'Vanne rectangulaire verticale ($b = 2\\text{ m}$, hauteur $a = 1{,}5\\text{ m}$) dont le sommet est à $h_{\\text{top}} = 3\\text{ m}$ sous la surface de l’eau ($\\rho = 1\\,000\\text{ kg/m}^3$) :',
      solutionSteps: [
        '$S = 2 \\times 1{,}5 = 3\\text{ m}^2$ ; $h_G = y_G = 3 + 0{,}75 = 3{,}75\\text{ m}$ ; $I_{Gx} = \\frac{b a^3}{12} = \\frac{2 \\times 1{,}5^3}{12} = 0{,}5625\\text{ m}^4$.',
        '$F_R = 1\\,000 \\times 9{,}81 \\times 3{,}75 \\times 3 = 110\\,363\\text{ N} \\approx 110{,}4\\text{ kN}$.',
        '$y_P = 3{,}75 + \\frac{0{,}5625}{3{,}75 \\times 3} = 3{,}80\\text{ m}$ (soit $5\\text{ cm}$ sous $G$).',
      ],
      finalAnswer: '$F_R = 110{,}4\\text{ kN}$ appliquée à $h_P = 3{,}80\\text{ m}$',
    },
    references: ['Çengel & Cimbala — Chap. 3', 'Comolet, R. — Tome 1'],
    structuredSources: pickSources(['src_cengel', 'src_comolet']),
    calculatorTool: 'hydrostatics',
  },
  {
    id: 'lib_navier_stokes',
    chapterId: 'dynamics',
    chapterTitle: 'Dynamique & Bernoulli',
    title: 'Équations locales d’Euler et de Navier–Stokes (fluide newtonien)',
    summary: 'Forme différentielle exacte de la conservation de la masse et de la quantité de mouvement.',
    definition:
      'Les équations de Navier–Stokes traduisent la deuxième loi de Newton appliquée à une particule fluide newtonienne soumise à la pression, à la gravité et aux contraintes visqueuses. Lorsque la viscosité est négligée ($\\mu = 0$), elles se réduisent aux équations d’Euler.',
    formulaLatex:
      '\\nabla \\cdot \\vec{v} = 0, \\qquad \\rho\\left(\\frac{\\partial \\vec{v}}{\\partial t} + (\\vec{v}\\cdot\\nabla)\\vec{v}\\right) = -\\nabla p + \\rho\\vec{g} + \\mu\\,\\Delta\\vec{v}',
    symbols: [
      { symbol: '\\vec{v}', meaning: 'Champ de vitesse eulérien $(u, v, w)$', unit: 'm/s' },
      { symbol: 'p', meaning: 'Champ de pression statique thermodynamique', unit: 'Pa' },
      { symbol: '\\mu', meaning: 'Viscosité dynamique newtonienne', unit: 'Pa·s' },
      { symbol: '\\frac{D\\vec{v}}{Dt}', meaning: 'Dérivée particulaire (accélération locale + convective)', unit: 'm/s²' },
    ],
    assumptions: [
      'Milieu continu ($Kn \\ll 0{,}01$), fluide incompressible ($\\rho = \\text{cte}$).',
      'Fluide newtonien isotrope à viscosité $\\mu$ uniforme ; tenseur des contraintes visqueuses linéaire $\\overline{\\overline{\\tau}} = 2\\mu\\,\\overline{\\overline{D}}$.',
    ],
    validityDomain: 'Tout écoulement incompressible isotherme (laminaire, transitionnel ou turbulent instantané).',
    signConvention: 'Condition d’adhérence à une paroi immobile : $\\vec{v}_{\\text{paroi}} = \\vec{0}$.',
    derivation:
      'La dérivée particulaire de la quantité de mouvement d’un volume élémentaire égale la somme des forces volumiques ($\\rho\\vec{g}$) et surfaciques ($\\nabla\\cdot\\overline{\\overline{\\sigma}} = -\\nabla p + \\mu\\Delta\\vec{v}$ lorsque $\\nabla\\cdot\\vec{v} = 0$).',
    solvedExample: {
      statement:
        'Adimensionnement pour $L, U_0$ caractéristiques : quel paramètre contrôle le poids relatif de l’inertie devant la diffusion visqueuse ?',
      solutionSteps: [
        'En posant $\\vec{v}^* = \\vec{v}/U_0$, $\\nabla^* = L\\nabla$ et $p^* = p / (\\rho U_0^2)$, on obtient $\\frac{D\\vec{v}^*}{Dt^*} = -\\nabla^* p^* + \\frac{1}{Fr^2}\\vec{e}_g + \\frac{1}{Re}\\Delta^*\\vec{v}^*$.',
        'Pour $Re \\gg 1$, le terme visqueux $\\frac{1}{Re}\\Delta^*\\vec{v}^*$ reste confiné à la couche limite près des parois.',
      ],
      finalAnswer: 'Le nombre de Reynolds $Re = \\frac{\\rho U_0 L}{\\mu}$ gouverne la transition vers l’approximation d’Euler hors couche limite',
    },
    references: ['Batchelor — An Introduction to Fluid Dynamics', 'Landau & Lifchitz — Tome 6 (§ 15)'],
    structuredSources: pickSources(['src_batchelor', 'src_landau_lifchitz']),
  },
  {
    id: 'lib_momentum_theorem',
    chapterId: 'dynamics',
    chapterTitle: 'Dynamique & Bernoulli',
    title: 'Théorème d’Euler (bilan de quantité de mouvement sur volume de contrôle)',
    summary: 'Calcul global des efforts hydrodynamiques sur un coude, une buse ou un aubage sans résoudre le champ interne.',
    definition:
      'En régime permanent, la résultante de toutes les forces extérieures (pression, pesanteur, réaction de paroi) appliquées au fluide contenu dans un volume de contrôle $V_c$ est égale au flux net sortant de quantité de mouvement.',
    formulaLatex:
      '\\sum \\vec{F}_{\\text{ext}\\to\\text{fluide}} = \\iint_{S_c} \\rho\\,\\vec{v}\\,(\\vec{v}\\cdot\\vec{n})\\,dS = \\dot{m}\\left(\\beta_2\\vec{v}_2 - \\beta_1\\vec{v}_1\\right)',
    symbols: [
      { symbol: '\\vec{R}_{\\text{fluide}\\to\\text{paroi}}', meaning: 'Effort exercé par le fluide sur l’ouvrage (opposé à $\\vec{F}_{\\text{paroi}\\to\\text{fluide}}$)', unit: 'N' },
      { symbol: '\\dot{m}', meaning: 'Débit massique traversant le volume de contrôle ($\\rho Q$)', unit: 'kg/s' },
      { symbol: '\\beta', meaning: 'Coefficient de quantité de mouvement ($\\beta \\approx 1{,}02$ turbulent, $4/3$ laminaire)', unit: '-' },
      { symbol: '\\vec{n}', meaning: 'Vecteur normal unitaire sortant de la surface de contrôle $S_c$', unit: '-' },
    ],
    assumptions: [
      'Régime stationnaire (terme $\\frac{\\partial}{\\partial t}\\iiint \\rho\\vec{v}\\,dV = \\vec{0}$).',
      'Profils de vitesse uniformes par section ($\\beta \\approx 1$) aux sections d’entrée et de sortie.',
    ],
    validityDomain: 'Dimensionnement de massifs de butée de coudes, tuyères, vannes et aubes de turbines.',
    signConvention: 'Pression relative $p_{\\text{rel}} = p - p_{\\text{atm}}$ si l’extérieur du conduit est à $p_{\\text{atm}}$.',
    derivation:
      'Application du théorème de transport de Reynolds à la grandeur extensive $\\vec{P} = \\iiint \\rho\\vec{v}\\,dV$, égale à la somme des forces de pression aux sections ouvertes, du poids du fluide et de la réaction de l’enveloppe.',
    solvedExample: {
      statement:
        'Coude horizontal à $90^\\circ$ ($D = 150\\text{ mm}$, $S = 0{,}01767\\text{ m}^2$) parcouru par $Q = 60\\text{ L/s}$ d’eau ($v = 3{,}40\\text{ m/s}$) sous pression relative $p_1 \\approx p_2 = 150\\text{ kPa}$ :',
      solutionSteps: [
        'Débit massique : $\\dot{m} = 1\\,000 \\times 0{,}060 = 60\\text{ kg/s}$. Force de pression sur chaque section : $p S = 150\\,000 \\times 0{,}01767 = 2\\,651\\text{ N}$.',
        'Selon $x$ (entrée) : $F_{p1} - R_x = -\\dot{m} v \\implies R_x = p_1 S + \\dot{m} v = 2\\,651 + 204 = 2\\,855\\text{ N}$.',
        'Selon $y$ (sortie à $90^\\circ$) : $R_y = p_2 S + \\dot{m} v = 2\\,855\\text{ N}$ ; résultante $R = \\sqrt{R_x^2 + R_y^2} = 4\\,038\\text{ N}$.',
      ],
      finalAnswer: 'Effort sur le massif de butée : $R \\approx 4{,}04\\text{ kN}$ à $45^\\circ$',
    },
    references: ['White, F. M. — Chap. 3', 'Comolet, R. — Tome 1 & 2'],
    structuredSources: pickSources(['src_white', 'src_comolet']),
  },
  {
    id: 'lib_buckingham_pi',
    chapterId: 'rheology',
    chapterTitle: 'Rhéologie & Similitude',
    title: 'Théorème $\\Pi$ de Buckingham–Vaschy & similitude sur maquette',
    summary: 'Réduction d’un problème physique à $n - k$ groupements sans dimension pour transposer essais maquette $\\leftrightarrow$ prototype.',
    definition:
      'Si une relation physique relie $n$ grandeurs dimensionnelles impliquant $k$ dimensions fondamentales indépendantes ($M, L, T$), elle peut être récrite de façon équivalente comme une loi entre $n - k$ nombres adimensionnels indépendants $\\Pi_1 = f(\\Pi_2, \\dots, \\Pi_{n-k})$.',
    formulaLatex:
      'f(q_1, q_2, \\dots, q_n) = 0 \\iff \\Phi(\\Pi_1, \\Pi_2, \\dots, \\Pi_{n-k}) = 0, \\qquad \\text{Similitude : } \\Pi_{i,\\text{maquette}} = \\Pi_{i,\\text{prototype}}',
    symbols: [
      { symbol: 'n', meaning: 'Nombre total de grandeurs physiques pertinentes', unit: '-' },
      { symbol: 'k', meaning: 'Rang de la matrice dimensionnelle (souvent $k = 3$ : $M, L, T$)', unit: '-' },
      { symbol: '\\Pi_i', meaning: 'Groupement adimensionnel ($Re, Fr, Ma, Eu, \\varepsilon/D\\dots$)', unit: '-' },
    ],
    assumptions: [
      'Homogénéité dimensionnelle stricte de toutes les équations physiques.',
      'Similitude géométrique ($L_m / L_p = \\lambda_L$), cinématique et dynamique respectée.',
    ],
    validityDomain: 'Essais en soufflerie, bassins de carène, modèles réduits de turbines (CEI 60193).',
    signConvention: 'Choisir $k$ grandeurs de base ne formant pas de produit sans dimension entre elles (ex. $\\rho, v, D$).',
    derivation:
      'Chaque grandeur $q_i$ s’exprime dans la base logarithmique des $k$ dimensions fondamentales ; le théorème du rang garantit l’existence d’un noyau de dimension $n - k$ générant les invariants $\\Pi_i$.',
    solvedExample: {
      statement:
        'Essai sur maquette hydraulique à échelle $\\lambda_L = D_m/D_p = 1/10$ d’un ouvrage à surface libre gouverné par la gravité ($Fr_m = Fr_p$) :',
      solutionSteps: [
        '$\\frac{v_m}{\\sqrt{g D_m}} = \\frac{v_p}{\\sqrt{g D_p}} \\implies \\frac{v_m}{v_p} = \\sqrt{\\lambda_L} = \\frac{1}{\\sqrt{10}} \\approx 0{,}316$.',
        'Échelle des débits : $\\frac{Q_m}{Q_p} = \\lambda_L^2 \\sqrt{\\lambda_L} = \\lambda_L^{5/2} = 10^{-2{,}5} \\approx 3{,}16\\times 10^{-3}$.',
      ],
      finalAnswer: '$v_m = 0{,}316\\,v_p$ et $Q_m = 3{,}16\\times 10^{-3}\\,Q_p$ (similitude de Froude)',
    },
    references: ['White, F. M. — Chap. 5', 'CEI 60193 (Similitude)'],
    structuredSources: pickSources(['src_white', 'src_iec_60193']),
  },
  {
    id: 'lib_boundary_layer',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes & Couche limite',
    title: 'Couche limite de Prandtl–Blasius & loi logarithmique de paroi',
    summary: 'Croissance de l’épaisseur visqueuse le long d’une plaque plane et profil universel $u^+(y^+)$ en paroi turbulente.',
    definition:
      'À grand nombre de Reynolds, les effets visqueux sont concentrés dans une mince couche limite d’épaisseur $\\delta_{99}(x)$ adjacente à la paroi. En régime laminaire ($Re_x < 5\\times 10^5$), la solution exacte de Blasius donne $\\delta \\propto x/\\sqrt{Re_x}$ ; en régime turbulent, le profil obéit à la loi logarithmique universelle avec constante de von Kármán $\\kappa \\approx 0{,}41$.',
    formulaLatex:
      '\\delta_{99,\\text{lam}} \\approx \\frac{5{,}0\\,x}{\\sqrt{Re_x}}, \\quad C_{f,\\text{lam}} = \\frac{0{,}664}{\\sqrt{Re_x}}, \\qquad u^+ = \\frac{1}{\\kappa}\\ln y^+ + B \\; (y^+ > 30)',
    symbols: [
      { symbol: '\\delta_{99}', meaning: 'Épaisseur où $u(y) = 0{,}99\\,U_\\infty$', unit: 'm' },
      { symbol: 'Re_x', meaning: 'Nombre de Reynolds local $\\frac{\\rho U_\\infty x}{\\mu}$', unit: '-' },
      { symbol: 'u_\\tau', meaning: 'Vitesse de frottement $\\sqrt{\\tau_p / \\rho}$ ($u^+ = u/u_\\tau$, $y^+ = y u_\\tau / \\nu$)', unit: 'm/s' },
      { symbol: '\\kappa, B', meaning: 'Constante de von Kármán ($\\kappa \\approx 0{,}41$) et constante paroi lisse ($B \\approx 5{,}2$)', unit: '-' },
    ],
    assumptions: [
      'Gradient de pression longitudinal nul ($dP/dx = 0$) sur plaque plane mince lisse.',
      'Sous-couche visqueuse linéaire $u^+ = y^+$ pour $y^+ < 5$ ; zone logarithmique établie pour $y^+ > 30$.',
    ],
    validityDomain: 'Transition sur plaque plane typique autour de $Re_{x,c} \\approx 5\\times 10^5$.',
    signConvention: '$y$ normal à la paroi ($y = 0$) ; $\\tau_p = \\mu\\left.\\frac{\\partial u}{\\partial y}\\right|_0 > 0$.',
    derivation:
      'Prandtl simplifie Navier–Stokes pour $\\delta/L \\ll 1$ ; Blasius introduit la variable auto-similaire $\\eta = y\\sqrt{U_\\infty / (\\nu x)}$ réduisant l’EDP à $2 f\'\'\' + f f\'\' = 0$. En turbulent, le mélange de Prandtl $\\tau_p \\approx \\rho \\kappa^2 y^2 (du/dy)^2$ s’intègre en $u^+ = \\frac{1}{\\kappa}\\ln y^+ + B$.',
    solvedExample: {
      statement:
        'Plaque plane lisse dans l’air ($U_\\infty = 12\\text{ m/s}$, $\\nu = 1{,}516\\times 10^{-5}\\text{ m}^2\\text{/s}$) à l’abscisse $x = 0{,}40\\text{ m}$ :',
      solutionSteps: [
        '$Re_x = \\frac{12 \\times 0{,}40}{1{,}516\\times 10^{-5}} = 3{,}166\\times 10^5 < 5\\times 10^5$ (couche limite laminaire).',
        '$\\delta_{99} = \\frac{5{,}0 \\times 0{,}40}{\\sqrt{3{,}166\\times 10^5}} = 3{,}55\\times 10^{-3}\\text{ m} = 3{,}55\\text{ mm}$.',
      ],
      finalAnswer: '$Re_x = 3{,}17\\times 10^5$ ; $\\delta_{99} \\approx 3{,}55\\text{ mm}$',
    },
    references: ['Schlichting & Gersten — Boundary-Layer Theory', 'Pope — Turbulent Flows (Ch. 7)'],
    structuredSources: pickSources(['src_schlichting', 'src_pope']),
  },
  {
    id: 'lib_haaland_idelchik',
    chapterId: 'head_loss',
    chapterTitle: 'Pertes de charge & Réseaux',
    title: 'Corrélations explicites de friction (Haaland) & pertes singulières (Borda–Idelchik)',
    summary: 'Approximation explicite précise à $\\pm 1{,}5\\,\\%$ de Colebrook–White et dissipation exacte d’élargissement brusque.',
    definition:
      'Pour éviter les itérations de Colebrook–White dans les pré-calculs manuels, la formule explicite de Haaland fournit $f(Re, \\varepsilon/D)$ directement. Aux changements de géométrie (coudes, vannes, élargissements), les pertes singulières suivent $\\Delta h_s = K\\frac{v^2}{2g}$, avec la formule exacte de Borda–Carnot pour un élargissement brusque.',
    formulaLatex:
      '\\frac{1}{\\sqrt{f}} = -1{,}8\\log_{10}\\!\\left[\\left(\\frac{\\varepsilon/D}{3{,}7}\\right)^{1{,}11} + \\frac{6{,}9}{Re}\\right], \\qquad \\Delta h_{\\text{Borda}} = \\frac{(v_1 - v_2)^2}{2g} = \\left(1 - \\frac{A_1}{A_2}\\right)^2\\frac{v_1^2}{2g}',
    symbols: [
      { symbol: 'f', meaning: 'Facteur de friction de Darcy–Weisbach (calculé numériquement par Newton sur Colebrook dans le solveur)', unit: '-' },
      { symbol: 'K', meaning: 'Coefficient de perte singulière (Idelchik / Miller)', unit: '-' },
      { symbol: 'A_1, A_2', meaning: 'Aires amont et aval d’un élargissement brusque', unit: 'm²' },
    ],
    assumptions: [
      'Haaland : régime turbulent $4\\times 10^3 \\le Re \\le 10^8$ et $10^{-6} \\le \\varepsilon/D \\le 5\\times 10^{-2}$.',
      'Borda–Carnot : pression uniforme sur la couronne annulaire d’élargissement ($p \\approx p_1$).',
    ],
    validityDomain: 'Écart de Haaland vs Colebrook–White inférieur à $1{,}5\\,\\%$ sur tout le diagramme de Moody.',
    signConvention: 'Toutes les pertes $\\Delta h \\ge 0$ sont comptées positivement en dissipation de charge.',
    derivation:
      'Pour Borda–Carnot, la combinaison du bilan de masse ($A_1 v_1 = A_2 v_2$), du théorème d’Euler ($p_1 A_2 - p_2 A_2 = \\rho Q (v_2 - v_1)$) et de Bernoulli entre 1 et 2 conduit immédiatement à $\\Delta h = \\frac{(v_1 - v_2)^2}{2g}$.',
    solvedExample: {
      statement:
        'Eau passant d’une conduite $D_1 = 80\\text{ mm}$ ($v_1 = 3{,}0\\text{ m/s}$) à $D_2 = 160\\text{ mm}$ par élargissement brusque :',
      solutionSteps: [
        'Rapport de sections : $\\frac{A_1}{A_2} = \\left(\\frac{80}{160}\\right)^2 = 0{,}25 \\implies K_1 = (1 - 0{,}25)^2 = 0{,}5625$.',
        'Perte de charge : $\\Delta h_s = 0{,}5625 \\times \\frac{3{,}0^2}{2 \\times 9{,}81} = 0{,}258\\text{ m}$ ($\\Delta p_s \\approx 2{,}53\\text{ kPa}$).',
      ],
      finalAnswer: '$K_1 = 0{,}5625$ ; $\\Delta h_s = 0{,}258\\text{ m}$',
    },
    references: ['Idelchik — Handbook of Hydraulic Resistance', 'Miller — Internal Flow Systems', 'White — Chap. 6'],
    structuredSources: pickSources(['src_idelchik', 'src_miller', 'src_white']),
    calculatorTool: 'head_loss',
  },
  {
    id: 'lib_manning_froude',
    chapterId: 'open_channel',
    chapterTitle: 'Surface libre & Transitoires',
    title: 'Écoulements à surface libre : Manning–Strickler, Froude & ressaut de Bélanger',
    summary: 'Calcul de débit en canal découvert, distinction fluvial/torrentiel et hauteurs conjuguées du ressaut hydraulique.',
    definition:
      'En écoulement uniforme à surface libre de pente $I_0$, la vitesse moyenne est gouvernée par la rugosité de Manning $n_M$ (ou Strickler $K_s = 1/n_M$) et le rayon hydraulique $R_h = A / P_m$. Le régime (fluvial $Fr < 1$ ou torrentiel $Fr > 1$) dicte la possibilité d’un ressaut hydraulique dissipatif.',
    formulaLatex:
      'v = K_s\\,R_h^{2/3}\\,I_0^{1/2} = \\frac{1}{n_M} R_h^{2/3} I_0^{1/2}, \\quad Fr = \\frac{v}{\\sqrt{g D_h}}, \\quad \\frac{y_2}{y_1} = \\frac{1}{2}\\left(\\sqrt{1 + 8\\,Fr_1^2} - 1\\right)',
    symbols: [
      { symbol: 'R_h', meaning: 'Rayon hydraulique $A / P_m$ (aire mouillée / périmètre mouillé)', unit: 'm' },
      { symbol: 'K_s, n_M', meaning: 'Coefficient de Strickler ($K_s = 1/n_M$, ex. béton $K_s \\approx 70\\text{–}85$)', unit: 'm^{1/3}/s' },
      { symbol: 'I_0', meaning: 'Pente longitudinale du radier ($\\sin\\alpha \\approx \\tan\\alpha$)', unit: '-' },
      { symbol: 'D_h', meaning: 'Profondeur hydraulique $A / B$ ($= y$ en canal rectangulaire)', unit: 'm' },
    ],
    assumptions: [
      'Écoulement uniforme et turbulent pleinement rugueux pour Manning–Strickler.',
      'Équation de Bélanger : canal rectangulaire horizontal sans frottement sur la longueur du ressaut ($Fr_1 > 1$).',
    ],
    validityDomain: 'Canaux d’irrigation, collecteurs non pleins, évacuateurs de crues et bassins de dissipation.',
    signConvention: 'Pente descendante $I_0 > 0$ dans le sens de l’écoulement.',
    derivation:
      'La formule empirique de Chézy $v = C\\sqrt{R_h I_0}$ couplée à $C = K_s R_h^{1/6}$ donne Manning–Strickler. La conservation de la quantité de mouvement spécifique $M = \\frac{q^2}{g y} + \\frac{y^2}{2}$ entre l’amont torrentiel ($y_1$) et l’aval fluvial ($y_2$) livre la relation de Bélanger.',
    solvedExample: {
      statement:
        'Canal rectangulaire en béton ($b = 2{,}5\\text{ m}$, tirant d’eau $y = 0{,}8\\text{ m}$, $K_s = 75\\text{ m}^{1/3}/\\text{s}$, pente $I_0 = 0{,}0015$) :',
      solutionSteps: [
        '$A = 2{,}5 \\times 0{,}8 = 2{,}0\\text{ m}^2$ ; périmètre mouillé $P_m = 2{,}5 + 2\\times 0{,}8 = 4{,}1\\text{ m}$ ; $R_h = \\frac{2{,}0}{4{,}1} = 0{,}4878\\text{ m}$.',
        '$v = 75 \\times (0{,}4878)^{2/3} \\times \\sqrt{0{,}0015} = 1{,}80\\text{ m/s} \\implies Q = 2{,}0 \\times 1{,}80 = 3{,}60\\text{ m}^3\\text{/s}$.',
        '$Fr = \\frac{1{,}80}{\\sqrt{9{,}81 \\times 0{,}8}} = 0{,}643 < 1$ (régime fluvial).',
      ],
      finalAnswer: '$Q = 3{,}60\\text{ m}^3\\text{/s}$ ; $Fr = 0{,}643$ (fluvial)',
    },
    references: ['Chow — Open-Channel Hydraulics', 'Çengel & Cimbala — Chap. 13'],
    structuredSources: pickSources(['src_chow', 'src_cengel']),
  },
  {
    id: 'lib_water_hammer',
    chapterId: 'open_channel',
    chapterTitle: 'Surface libre & Transitoires',
    title: 'Coup de bélier (Allievi–Joukowsky) & célérité d’onde élastique',
    summary: 'Surpression maximale lors d’une fermeture rapide de vanne ou d’un arrêt de pompe et dimensionnement anti-bélier.',
    definition:
      'Lorsqu’une variation brutale de vitesse $\\Delta v$ survient plus vite que l’aller-retour de l’onde de pression ($t_f < T_c = 2L/c$), la compressibilité du liquide et l’élasticité de la paroi convertissent l’énergie cinétique en surpression $\\Delta p = \\rho c \\Delta v$ selon la loi d’Allievi–Joukowsky.',
    formulaLatex:
      '\\Delta p_{\\max} = \\rho\\,c\\,\\Delta v, \\qquad \\Delta H_{\\max} = \\frac{c\\,\\Delta v}{g}, \\qquad c = \\frac{\\sqrt{K_f / \\rho}}{\\sqrt{1 + \\frac{K_f D}{E e}}}',
    symbols: [
      { symbol: 'c', meaning: 'Célérité de l’onde de pression dans la conduite élastique', unit: 'm/s' },
      { symbol: 'K_f', meaning: 'Module d’élasticité volumique du liquide (eau : $K_f \\approx 2{,}15\\times 10^9\\text{ Pa}$)', unit: 'Pa' },
      { symbol: 'E, e', meaning: 'Module d’Young et épaisseur de paroi de la conduite', unit: 'Pa, m' },
      { symbol: 'T_c', meaning: 'Temps critique d’Allievi $2L / c$ (fermeture brusque si $t_f \\le T_c$)', unit: 's' },
    ],
    assumptions: [
      'Conduite circulaire mince ($D/e \\ge 10$) solidement ancrée contre le flambage axial.',
      'Fluide homogène sans poche d’air libre ; fermeture instantanée ou rapide ($t_f < 2L/c$).',
    ],
    validityDomain: 'Adductions d’eau (EN 805), conduites forcées hydroélectriques, réseaux de pompage.',
    signConvention: 'La fermeture de vanne génère une surpression en amont ($+\\Delta p$) et une dépression en aval ($-\\Delta p$, risque de cavitation transitoire).',
    derivation:
      'Le bilan d’Euler sur un front d’onde se propageant à la vitesse $c$ donne $\\Delta p = \\rho c \\Delta v$, tandis que la conservation de la masse tenant compte de la dilatation radiale $\\Delta S / S = \\frac{D\\Delta p}{E e}$ et de $\\Delta\\rho / \\rho = \\Delta p / K_f$ fixe la célérité $c$.',
    solvedExample: {
      statement:
        'Conduite en acier ($D = 300\\text{ mm}$, $e = 6\\text{ mm}$, $E = 210\\text{ GPa}$, $L = 600\\text{ m}$) véhiculant de l’eau ($K_f = 2{,}15\\text{ GPa}$, $v = 2{,}2\\text{ m/s}$), fermeture en $0{,}8\\text{ s}$ :',
      solutionSteps: [
        'Célérité : $c = \\frac{\\sqrt{2{,}15\\times 10^9 / 1\\,000}}{\\sqrt{1 + \\frac{2{,}15\\times 0{,}30}{210\\times 0{,}006}}} = \\frac{1\\,466}{\\sqrt{1{,}512}} = 1\\,192\\text{ m/s}$.',
        'Temps critique : $T_c = \\frac{2 \\times 600}{1\\,192} = 1{,}01\\text{ s} > 0{,}8\\text{ s}$ (fermeture brusque !).',
        '$\\Delta p_{\\max} = 1\\,000 \\times 1\\,192 \\times 2{,}2 = 2{,}62\\text{ MPa} \\approx 26{,}2\\text{ bar}$ ($\\Delta H = 267\\text{ m}$).',
      ],
      finalAnswer: '$c = 1\\,192\\text{ m/s}$ ; surpression de Joukowsky $\\Delta p = 26{,}2\\text{ bar}$',
    },
    references: ['Chaudhry — Applied Hydraulic Transients', 'EN 805', 'Grévesse'],
    structuredSources: pickSources(['src_chaudhry', 'src_grevesse']),
  },
  {
    id: 'lib_control_valves_kv',
    chapterId: 'instruments',
    chapterTitle: 'Instrumentation & Vannes',
    title: 'Dimensionnement des vannes de régulation ($K_v / C_v$) & cavitation',
    summary: 'Relation débit–perte de pression d’une vanne de contrôle et prévention du régime bloqué.',
    definition:
      'Le coefficient métrique $K_v$ représente le débit d’eau froide en $\\text{m}^3\\text{/h}$ traversant la vanne sous une perte de pression $\\Delta p = 1\\text{ bar}$ (soit $K_v = 0{,}865\\,C_v$). Il relie directement le choix d’une vanne au réseau et permet de vérifier l’absence de cavitation via l’indice $\\sigma_v$.',
    formulaLatex:
      'Q = K_v\\sqrt{\\frac{\\Delta p_{\\text{bar}}}{G_f}}, \\qquad K_v = 0{,}865\\,C_v, \\qquad \\sigma_v = \\frac{p_1 - p_v}{p_1 - p_2} > \\sigma_{\\text{cav}}',
    symbols: [
      { symbol: 'K_v', meaning: 'Coefficient de débit métrique ($\\text{m}^3\\text{/h}$ à $1\\text{ bar}$, eau)', unit: 'm³/h' },
      { symbol: 'C_v', meaning: 'Coefficient impérial ($\\text{US gal/min}$ à $1\\text{ psi}$)', unit: 'gpm' },
      { symbol: 'G_f', meaning: 'Densité relative du liquide par rapport à l’eau à $15{,}6\\,^\\circ\\text{C}$ ($\\rho / 1\\,000$)', unit: '-' },
      { symbol: '\\sigma_v', meaning: 'Indice de cavitation de la vanne ($p_1$ amont, $p_2$ aval absolus)', unit: '-' },
    ],
    assumptions: [
      'Liquide incompressible non vaporisant ($\\Delta p < \\Delta p_{\\text{choked}} = F_L^2(p_1 - F_F p_v)$).',
      'Écoulement turbulent dans l’obturateur (correction visqueuse nécessaire si fluide très visqueux).',
    ],
    validityDomain: 'Vannes de régulation industrielles (norme CEI 60534) ; ouverture optimale entre $25\\,\\%$ et $80\\,\\%$ de course.',
    signConvention: 'Pressions $p_1, p_2, p_v$ absolues dans $\\sigma_v$ ; $\\Delta p = p_1 - p_2 > 0$ en bar.',
    derivation:
      'L’équation de perte singulière $\\Delta p = \\zeta \\frac{1}{2}\\rho v^2$ s’inverse en $Q \\propto A\\sqrt{\\Delta p / \\rho}$, d’où la normalisation à $1\\text{ bar}$ et densité $G_f = 1$ donnant $Q = K_v\\sqrt{\\Delta p_{\\text{bar}}/G_f}$.',
    solvedExample: {
      statement:
        'Réguler $Q = 45\\text{ m}^3\\text{/h}$ d’une saumure ($\\rho = 1\\,120\\text{ kg/m}^3 \\implies G_f = 1{,}12$) sous $\\Delta p = 0{,}64\\text{ bar}$ :',
      solutionSteps: [
        '$K_v = Q\\sqrt{\\frac{G_f}{\\Delta p_{\\text{bar}}}} = 45 \\times \\sqrt{\\frac{1{,}12}{0{,}64}} = 45 \\times 1{,}3229 = 59{,}5\\text{ m}^3\\text{/h}$.',
        'Équivalent impérial : $C_v = K_v / 0{,}865 = 68{,}8\\text{ gpm}$.',
      ],
      finalAnswer: '$K_{v,\\text{requis}} = 59{,}5\\text{ m}^3\\text{/h}$ ($C_v = 68{,}8$)',
    },
    references: ['Miller — Internal Flow Systems (Ch. 14)', 'CEI 60534-2-1'],
    structuredSources: pickSources(['src_miller', 'src_idelchik']),
  },
  {
    id: 'lib_non_newtonian',
    chapterId: 'rheology',
    chapterTitle: 'Rhéologie & Similitude',
    title: 'Fluides non newtoniens : loi puissance, Bingham & Herschel–Bulkley',
    summary: 'Comportements rhéofluidifiants, rhéoépaississants et à seuil plastique avec extension de Poiseuille–Rabinowitsch.',
    definition:
      'Contrairement aux fluides newtoniens ($\\tau = \\mu\\dot{\\gamma}$), de nombreux fluides industriels ou biologiques possèdent une viscosité apparente dépendant du taux de cisaillement $\\dot{\\gamma}$ (loi d’Ostwald–de Waele) et parfois une contrainte seuil $\\tau_0$ en deçà de laquelle l’écoulement ne démarre pas (Bingham et Herschel–Bulkley).',
    formulaLatex:
      '\\tau = \\tau_0 + K\\,\\dot{\\gamma}^n, \\qquad \\mu_{\\text{app}}(\\dot{\\gamma}) = \\frac{\\tau_0}{\\dot{\\gamma}} + K\\,\\dot{\\gamma}^{n-1}, \\qquad Q_{\\text{loi puiss.}} = \\frac{\\pi R^3 n}{3n+1}\\left(\\frac{\\Delta p\\,R}{2 K L}\\right)^{1/n}',
    symbols: [
      { symbol: '\\tau', meaning: 'Contrainte tangentielle de cisaillement', unit: 'Pa' },
      { symbol: '\\tau_0', meaning: 'Contrainte seuil d’écoulement ($\\tau_0 = 0$ pour Ostwald)', unit: 'Pa' },
      { symbol: 'K', meaning: 'Indice de consistance ($K = \\mu$ si $n = 1, \\tau_0 = 0$)', unit: 'Pa·sⁿ' },
      { symbol: 'n', meaning: 'Indice d’écoulement ($n < 1$ rhéofluidifiant ; $n = 1$ Bingham/newtonien ; $n > 1$ dilatant)', unit: '-' },
    ],
    assumptions: [
      'Fluide incompressible purement visqueux sans thixotropie ni élasticité notable.',
      'Écoulement laminaire établi en conduite circulaire sans glissement pariétal.',
    ],
    validityDomain: 'Polymères fondus, boues minérales, peintures, sang, pâtes agroalimentaires.',
    signConvention: 'Pour un fluide de Bingham ($n = 1, \\tau_0 > 0$), une zone bouchon non cisaillée apparaît au centre si $r < \\frac{2 L \\tau_0}{\\Delta p}$.',
    derivation:
      'L’équilibre axial en tube donne $\\tau(r) = \\frac{\\Delta p}{2L}r$. L’inversion de la loi rhéologique donne $-\\frac{dv}{dr} = (\\tau/K)^{1/n}$ dont l’intégration avec $v(R) = 0$ puis intégration sur la section fournit la formule de Rabinowitsch–Mooney.',
    solvedExample: {
      statement:
        'Solution polymère rhéofluidifiante ($K = 1{,}8\\text{ Pa}\\cdot\\text{s}^n$, $n = 0{,}50$) dans un tube ($R = 10\\text{ mm}$, $L = 4\\text{ m}$) sous $\\Delta p = 80\\text{ kPa}$ :',
      solutionSteps: [
        'Contrainte à la paroi : $\\tau_w = \\frac{\\Delta p\\,R}{2L} = \\frac{80\\,000 \\times 0{,}01}{8} = 100\\text{ Pa}$.',
        '$\\left(\\frac{\\tau_w}{K}\\right)^{1/n} = \\left(\\frac{100}{1{,}8}\\right)^2 = 3\\,086\\text{ s}^{-1}$.',
        '$Q = \\frac{\\pi (0{,}01)^3 \\times 0{,}5}{3(0{,}5)+1} \\times 3\\,086 = 1{,}94\\times 10^{-3}\\text{ m}^3\\text{/s} = 1{,}94\\text{ L/s}$.',
      ],
      finalAnswer: '$\\tau_w = 100\\text{ Pa}$ ; débit laminaire $Q = 1{,}94\\text{ L/s}$',
    },
    references: ['Chhabra & Richardson — Non-Newtonian Flow', 'Comolet — Tome 2'],
    structuredSources: pickSources(['src_chhabra', 'src_comolet']),
  },
  {
    id: 'lib_cordier_cavitation',
    chapterId: 'pumps',
    chapterTitle: 'Turbomachines',
    title: 'Diagramme de Cordier ($\\Omega_s, D_s$) & dynamique de cavitation (Rayleigh–Plesset)',
    summary: 'Pré-dimensionnement optimal des roues par invariants adimensionnels et physique de l’implosion de bulle.',
    definition:
      'La corrélation empirique de Cordier établit que toutes les turbomachines à haut rendement (pompes, ventilateurs, turbines) se concentrent sur une courbe unique reliant la vitesse spécifique $\\Omega_s$ au diamètre spécifique $D_s$. Parallèlement, la cavitation détruit les roues par implosion violente des bulles de vapeur modélisée par Rayleigh–Plesset.',
    formulaLatex:
      '\\Omega_s = \\frac{\\omega\\sqrt{Q}}{(g H)^{3/4}}, \\quad D_s = \\frac{D (g H)^{1/4}}{\\sqrt{Q}}, \\qquad R\\ddot{R} + \\frac{3}{2}\\dot{R}^2 = \\frac{p_B(t) - p_\\infty(t)}{\\rho} - \\frac{2\\sigma_{\\text{tens}}}{\\rho R} - \\frac{4\\nu\\dot{R}}{R}',
    symbols: [
      { symbol: '\\Omega_s, D_s', meaning: 'Invariants adimensionnels de Cordier ($\\omega = 2\\pi N / 60$ en $\\text{rad/s}$)', unit: '-' },
      { symbol: 'R(t)', meaning: 'Rayon instantané de la bulle de cavitation', unit: 'm' },
      { symbol: 'p_B, p_\\infty', meaning: 'Pression interne dans la bulle et pression statique locale lointaine', unit: 'Pa' },
      { symbol: '\\sigma_{\\text{tens}}', meaning: 'Tension superficielle liquide–vapeur (eau $20\\,^\\circ\\text{C}$ : $0{,}0728\\text{ N/m}$)', unit: 'N/m' },
    ],
    assumptions: [
      'Cordier : fluide incompressible au point de rendement maximal (BEP), sans obstruction critique.',
      'Rayleigh–Plesset : bulle sphérique isolée dans un liquide incompressible infini.',
    ],
    validityDomain: 'Pré-dimensionnement rapide ($\\Omega_s \\in [0{,}15 ; 10]$) et analyse d’érosion par cavitation.',
    signConvention: 'Lorsque $p_\\infty$ remonte en sortie de zone basse pression ($p_\\infty > p_v$), $\\ddot{R} < 0$ provoque l’effondrement supersonique local.',
    derivation:
      'En éliminant $\\omega$ et $D$ par le théorème $\\Pi$, $\\Omega_s$ et $D_s$ caractérisent la géométrie sans dimension. Pour la bulle, l’intégration radiale de l’équation d’Euler incompressible de $R$ à $\\infty$ produit le terme inertiel $R\\ddot{R} + \\frac{3}{2}\\dot{R}^2$.',
    solvedExample: {
      statement:
        'Pompe devant fournir $Q = 120\\text{ m}^3\\text{/h}$ ($0{,}0333\\text{ m}^3\\text{/s}$) à $H = 32\\text{ m}$ entraînée à $N = 1\\,450\\text{ tr/min}$ ($\\omega = 151{,}8\\text{ rad/s}$) :',
      solutionSteps: [
        '$gH = 9{,}81 \\times 32 = 313{,}9\\text{ m}^2\\text{/s}^2 \\implies (gH)^{3/4} = 74{,}63$.',
        '$\\Omega_s = \\frac{151{,}8 \\times \\sqrt{0{,}0333}}{74{,}63} = 0{,}371$ (domaine centrifuge pur ; sur courbe de Cordier $D_s \\approx 6{,}2$).',
        'Diamètre optimal estimé : $D \\approx D_s\\frac{\\sqrt{Q}}{(gH)^{1/4}} = 6{,}2 \\times \\frac{0{,}1826}{4{,}209} = 0{,}269\\text{ m} \\approx 270\\text{ mm}$.',
      ],
      finalAnswer: '$\\Omega_s = 0{,}371$ (roue centrifuge radiale) ; $D_{\\text{opt}} \\approx 270\\text{ mm}$',
    },
    references: ['White — Chap. 11', 'Karassik — Pump Handbook', 'API 610'],
    structuredSources: pickSources(['src_white', 'src_karassik', 'src_api_610']),
    opensPumpModule: true,
  },
];
