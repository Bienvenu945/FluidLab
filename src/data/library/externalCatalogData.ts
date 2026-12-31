export type ExternalResourceAvailability = 'online_only';

export interface ExternalResourceEntry {
  id: string;
  title: string;
  authorOrOrg: string;
  discipline: string;
  language: 'fr' | 'en' | 'fr/en';
  level: 'Initiation' | 'Universitaire' | 'Avancé' | 'Professionnel';
  url: string;
  resourceType: 'Manuel libre' | 'Cours universitaire' | 'Base de données' | 'Médiathèque libre' | 'Documentation publique';
  license: string;
  availability: ExternalResourceAvailability;
  description: string;
}

/**
 * Catalogue de ressources externes en libre accès (section 9 du cahier des charges).
 * Ces liens ne sont PAS intégrés hors ligne dans FLUIDLAB et nécessitent une connexion Internet.
 * Aucune URL, licence ni source n'est inventée ; seules des plateformes institutionnelles établies sont listées.
 */
export const EXTERNAL_RESOURCES_CATALOG: ExternalResourceEntry[] = [
  {
    id: 'ext_openstax_phys1',
    title: 'University Physics Volume 1 (Fluid Mechanics)',
    authorOrOrg: 'OpenStax — Rice University',
    discipline: 'Mécanique des fluides & Physique générale',
    language: 'en',
    level: 'Universitaire',
    url: 'https://openstax.org/details/books/university-physics-volume-1',
    resourceType: 'Manuel libre',
    license: 'CC BY 4.0',
    availability: 'online_only',
    description:
      'Manuel universitaire couvrant la statique des fluides, la poussée d’Archimède, la continuité, Bernoulli et la viscosité.',
  },
  {
    id: 'ext_openstax_phys2',
    title: 'University Physics Volume 2 (Thermodynamics & Electricity)',
    authorOrOrg: 'OpenStax — Rice University',
    discipline: 'Thermodynamique & Électrotechnique',
    language: 'en',
    level: 'Universitaire',
    url: 'https://openstax.org/details/books/university-physics-volume-2',
    resourceType: 'Manuel libre',
    license: 'CC BY 4.0',
    availability: 'online_only',
    description:
      'Fondements de thermodynamique, gaz parfaits, premier et second principes, machines thermiques et électromagnétisme.',
  },
  {
    id: 'ext_mit_ocw_fluids',
    title: '2.06 Fluid Dynamics',
    authorOrOrg: 'MIT OpenCourseWare',
    discipline: 'Mécanique des fluides',
    language: 'en',
    level: 'Universitaire',
    url: 'https://ocw.mit.edu/courses/2-06-fluid-dynamics-spring-2013/',
    resourceType: 'Cours universitaire',
    license: 'CC BY-NC-SA 4.0',
    availability: 'online_only',
    description:
      'Cours complet du MIT avec notes de lecture, exercices et applications en dynamique des fluides incompressibles et visqueux.',
  },
  {
    id: 'ext_mit_ocw_thermo',
    title: '2.005 Thermal-Fluids Engineering I',
    authorOrOrg: 'MIT OpenCourseWare',
    discipline: 'Thermodynamique & Transfert thermique',
    language: 'en',
    level: 'Universitaire',
    url: 'https://ocw.mit.edu/courses/2-005-thermal-fluids-engineering-i-fall-2008/',
    resourceType: 'Cours universitaire',
    license: 'CC BY-NC-SA 4.0',
    availability: 'online_only',
    description:
      'Introduction intégrée à la thermodynamique, à la mécanique des fluides et au transfert de chaleur pour ingénieurs.',
  },
  {
    id: 'ext_wikibooks_mecaflu',
    title: 'Mécanique des fluides',
    authorOrOrg: 'Wikilivres (Wikibooks FR)',
    discipline: 'Mécanique des fluides',
    language: 'fr',
    level: 'Universitaire',
    url: 'https://fr.wikibooks.org/wiki/M%C3%A9canique_des_fluides',
    resourceType: 'Manuel libre',
    license: 'CC BY-SA 4.0',
    availability: 'online_only',
    description:
      'Synthèse collaborative en français sur la statique, la cinématique, la dynamique des fluides parfaits et réels.',
  },
  {
    id: 'ext_wikibooks_thermo',
    title: 'Thermodynamique',
    authorOrOrg: 'Wikilivres (Wikibooks FR)',
    discipline: 'Thermodynamique',
    language: 'fr',
    level: 'Universitaire',
    url: 'https://fr.wikibooks.org/wiki/Thermodynamique',
    resourceType: 'Manuel libre',
    license: 'CC BY-SA 4.0',
    availability: 'online_only',
    description:
      'Ouvrage libre francophone sur les principes thermodynamiques, les transformations et les cycles moteurs/récepteurs.',
  },
  {
    id: 'ext_nist_webbook',
    title: 'NIST Chemistry WebBook (Thermophysical Properties of Fluid Systems)',
    authorOrOrg: 'National Institute of Standards and Technology (NIST)',
    discipline: 'Thermodynamique & Métrologie',
    language: 'en',
    level: 'Professionnel',
    url: 'https://webbook.nist.gov/chemistry/fluid/',
    resourceType: 'Base de données',
    license: 'Domaine public (gouvernement US — vérifier conditions d’usage NIST)',
    availability: 'online_only',
    description:
      'Données thermophysiques de référence (masse volumique, viscosité, enthalpie, entropie, pression de vapeur) pour fluides purs.',
  },
  {
    id: 'ext_wikimedia_hydraulics',
    title: 'Wikimedia Commons — Hydraulic Machinery & Fluid Mechanics',
    authorOrOrg: 'Wikimedia Foundation',
    discipline: 'Machines hydrauliques & Galerie technique',
    language: 'fr/en',
    level: 'Initiation',
    url: 'https://commons.wikimedia.org/wiki/Category:Fluid_mechanics',
    resourceType: 'Médiathèque libre',
    license: 'Licences libres variables (CC / Domaine public — vérifier par fichier)',
    availability: 'online_only',
    description:
      'Photographies et schémas techniques sous licences libres ; vérifier l’attribution et la licence propres à chaque média.',
  },
  {
    id: 'ext_engineering_toolbox',
    title: 'The Engineering ToolBox',
    authorOrOrg: 'The Engineering ToolBox',
    discipline: 'Hydraulique générale & Mécanique industrielle',
    language: 'en',
    level: 'Professionnel',
    url: 'https://www.engineeringtoolbox.com/',
    resourceType: 'Documentation publique',
    license: 'Consultation en ligne (droits réservés — ne pas redistribuer)',
    availability: 'online_only',
    description:
      'Abaques, tableaux de pertes de charge, rugosités et propriétés physiques pour le dimensionnement rapide en ingénierie.',
  },
];
