export type PedagogicalLevel = 'Initiation' | 'Universitaire' | 'Avancé' | 'Professionnel';

export interface DisciplineReferenceSheet {
  id: string;
  title: string;
  description: string;
  discipline: string;
  category: string;
  level: PedagogicalLevel;
  language: 'fr';
  authorOrOrg: string;
  source: string;
  license: string;
  keywords: string[];
  offlineAvailable: true;
  formulaLatex: string;
  variables: string;
  validityNote: string;
}

/**
 * Fiches universitaires de synthèse couvrant les disciplines techniques connexes
 * demandées par la section 8.2 du cahier des charges (hors mécanique des fluides
 * déjà détaillée dans libraryData.ts).
 * Toutes les formules sont des lois fondamentales publiques ; aucun auteur ni ISBN inventé.
 */
export const UNIVERSITY_DISCIPLINE_SHEETS: DisciplineReferenceSheet[] = [
  {
    id: 'disc_thermo_first_law',
    title: 'Premier principe de la thermodynamique (système ouvert)',
    description: 'Bilan énergétique en régime permanent pour turbines, pompes, compresseurs et échangeurs.',
    discipline: 'Thermodynamique',
    category: 'Principes fondamentaux',
    level: 'Universitaire',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Loi fondamentale de conservation de l’énergie (thermodynamique classique)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['enthalpie', 'puissance', 'échangeur', 'régime permanent'],
    offlineAvailable: true,
    formulaLatex: '\\dot{Q} + \\dot{W}_u = \\dot{m}\\left[(h_2 - h_1) + \\frac{v_2^2 - v_1^2}{2} + g(z_2 - z_1)\\right]',
    variables: 'Q̇ puissance thermique (W), Ẇu puissance utile sur l’arbre (W), ṁ débit massique (kg/s), h enthalpie massique (J/kg)',
    validityNote: 'Régime stationnaire, une entrée et une sortie, propriétés uniformes sur chaque section.',
  },
  {
    id: 'disc_heat_conduction',
    title: 'Loi de Fourier (conduction thermique stationnaire)',
    description: 'Flux de chaleur traversant une paroi plane homogène en régime permanent.',
    discipline: 'Transfert thermique',
    category: 'Conduction',
    level: 'Initiation',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Loi de Fourier (transfert thermique classique)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['conduction', 'Fourier', 'flux thermique', 'résistance thermique'],
    offlineAvailable: true,
    formulaLatex: '\\dot{Q} = -\\lambda A \\frac{dT}{dx} = \\frac{\\lambda A (T_1 - T_2)}{e}',
    variables: 'λ conductivité thermique (W/(m·K)), A surface (m²), e épaisseur (m), T₁/T₂ températures de paroi (K)',
    validityNote: 'Milieu isotrope homogène, conductivité constante, régime permanent 1D sans génération interne.',
  },
  {
    id: 'disc_heat_convection',
    title: 'Loi de Newton (convection thermique)',
    description: 'Échange thermique entre une paroi solide et un fluide en mouvement.',
    discipline: 'Transfert thermique',
    category: 'Convection',
    level: 'Universitaire',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Loi de refroidissement de Newton (convection forcée ou naturelle)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['convection', 'Nusselt', 'coefficient h', 'échangeur'],
    offlineAvailable: true,
    formulaLatex: '\\dot{Q} = h\\,A\\,(T_p - T_\\infty), \\qquad Nu = \\frac{h\\,L_c}{\\lambda_f}',
    variables: 'h coefficient d’échange convectif (W/(m²·K)), Tp température de paroi (K), T∞ température du fluide (K), Nu nombre de Nusselt',
    validityNote: 'La valeur de h dépend du régime d’écoulement (Re), du fluide (Pr) et de la géométrie.',
  },
  {
    id: 'disc_rdm_hooke',
    title: 'Loi de Hooke et contrainte normale (traction / compression)',
    description: 'Relation élastique linéaire entre contrainte normale et déformation uniaxiale.',
    discipline: 'Résistance des matériaux',
    category: 'Élasticité linéaire',
    level: 'Initiation',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Mécanique des milieux continus / RDM classique',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['contrainte', 'déformation', 'module Young', 'traction'],
    offlineAvailable: true,
    formulaLatex: '\\sigma = \\frac{N}{S} = E\\,\\varepsilon = E\\,\\frac{\\Delta L}{L_0}',
    variables: 'σ contrainte normale (Pa), N effort normal (N), S section droite (m²), E module d’Young (Pa), ε allongement relatif (-)',
    validityNote: 'Domaine élastique linéaire homogène isotrope (σ < Re limite élastique).',
  },
  {
    id: 'disc_elec_three_phase',
    title: 'Puissance active d’un moteur asynchrone triphasé',
    description: 'Relation entre puissance électrique absorbée, tension composée, courant et facteur de puissance.',
    discipline: 'Électricité et électrotechnique',
    category: 'Machines électriques',
    level: 'Universitaire',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Électrotechnique triphasée équilibrée (régime sinusoïdal)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['triphasé', 'moteur', 'puissance', 'cos phi'],
    offlineAvailable: true,
    formulaLatex: 'P_{\\text{abs}} = \\sqrt{3}\\,U\\,I\\,\\cos\\varphi, \\qquad P_{\\text{arbre}} = \\eta_m\\,P_{\\text{abs}}',
    variables: 'U tension entre phases (V), I courant de ligne (A), cos φ facteur de puissance (-), ηm rendement moteur (-)',
    validityNote: 'Réseau triphasé équilibré en régime sinusoïdal permanent.',
  },
  {
    id: 'disc_control_pid',
    title: 'Correcteur PID (forme parallèle standard)',
    description: 'Loi de commande de régulation industrielle (débit, niveau, pression ou température).',
    discipline: 'Automatisme et régulation',
    category: 'Boucle fermée',
    level: 'Universitaire',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Automatique linéaire classique (boucle PID)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['PID', 'régulation', 'vanne', 'erreur'],
    offlineAvailable: true,
    formulaLatex: 'u(t) = K_p\\left[e(t) + \\frac{1}{T_i}\\int_0^t e(\\tau)\\,d\\tau + T_d\\frac{de(t)}{dt}\\right]',
    variables: 'u(t) signal de commande, e(t) = consigne − mesure, Kp gain proportionnel, Ti constante intégrale (s), Td constante dérivée (s)',
    validityNote: 'En pratique industrielle, prévoir un filtrage dérivé et un mécanisme anti-emballement (anti-windup).',
  },
  {
    id: 'disc_mech_power',
    title: 'Puissance mécanique en rotation',
    description: 'Relation couple–vitesse angulaire pour pompes, turbines, compresseurs et réducteurs.',
    discipline: 'Mécanique générale',
    category: 'Dynamique des solides',
    level: 'Initiation',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Mécanique du solide indéformable',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['couple', 'vitesse angulaire', 'tr/min', 'arbre'],
    offlineAvailable: true,
    formulaLatex: 'P = C\\,\\omega = C\\,\\frac{2\\pi N}{60}',
    variables: 'P puissance mécanique (W), C couple sur l’arbre (N·m), ω vitesse angulaire (rad/s), N vitesse de rotation (tr/min)',
    validityNote: 'Rotation autour d’un axe fixe en régime permanent.',
  },
  {
    id: 'disc_metrology_uncertainty',
    title: 'Propagation des incertitudes (combinaison quadratique)',
    description: 'Incertitude-type composée pour une grandeur indirecte mesurée à partir de grandeurs indépendantes.',
    discipline: 'Métrologie et instrumentation',
    category: 'Calcul d’incertitude',
    level: 'Avancé',
    language: 'fr',
    authorOrOrg: 'Équipe pédagogique FLUIDLAB',
    source: 'Méthode de propagation des incertitudes (type GUM)',
    license: 'Contenu pédagogique original FLUIDLAB',
    keywords: ['incertitude', 'GUM', 'capteur', 'mesure'],
    offlineAvailable: true,
    formulaLatex: 'u_c(y) = \\sqrt{\\sum_{i=1}^{n}\\left(\\frac{\\partial f}{\\partial x_i}\\,u(x_i)\\right)^2}',
    variables: 'y = f(x₁, …, xn) grandeur calculée, u(xi) incertitude-type sur chaque entrée, uc(y) incertitude-type composée',
    validityNote: 'Variables d’entrée supposées non corrélées et linéarisation valide autour du point de mesure.',
  },
];
