import type { NavSectionId } from '../../components/layout/AppShell';
import type { CalculatorToolId } from '../../physics/types';

export type EquipmentGalleryCategory =
  | 'all'
  | 'machines'
  | 'piping'
  | 'accessories';

export interface RealEquipmentPhoto {
  id: string;
  category: Exclude<EquipmentGalleryCategory, 'all'>;
  categoryLabelFr: string;
  categoryLabelEn: string;
  titleFr: string;
  titleEn: string;
  captionFr: string;
  captionEn: string;
  technicalSpecFr: string;
  technicalSpecEn: string;
  localPath: string;
  sourceName: string;
  sourcePageUrl: string;
  author: string;
  license: string;
  relatedSection?: NavSectionId;
  relatedToolId?: CalculatorToolId;
  relatedLabelFr?: string;
  relatedLabelEn?: string;
}

export function resolveGalleryAssetUrl(relativePath: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}

export const HERO_MACHINE_PHOTO: RealEquipmentPhoto = {
  id: 'hero-turbocompressor-cutaway',
  category: 'machines',
  categoryLabelFr: 'Machines & Turbomachines',
  categoryLabelEn: 'Machines & Turbomachinery',
  titleFr: 'Turbocompresseur industriel en coupe réelle',
  titleEn: 'Industrial Turbocompressor Cutaway',
  captionFr:
    'Vue en coupe réelle d’un turbocompresseur industriel : roue centrifuge radiale, volute de refoulement, arbre sur paliers et rotor de turbine.',
  captionEn:
    'Real cutaway view of an industrial turbocompressor showing the radial impeller, volute diffuser casing, shaft bearings and turbine wheel.',
  technicalSpecFr: 'Compression radiale | Volute & diffuseur | Rotor haute vitesse',
  technicalSpecEn: 'Radial compression | Volute diffuser | High-speed rotor',
  localPath: 'assets/gallery/turbo_compressor.jpg',
  sourceName: 'Wikimedia Commons',
  sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Turbocompressor.JPG',
  author: 'Piero',
  license: 'CC BY-SA 3.0',
  relatedSection: 'compressors',
  relatedLabelFr: 'Ouvrir Compresseurs 3D',
  relatedLabelEn: 'Open 3D Compressors',
};

export const REAL_EQUIPMENT_GALLERY: RealEquipmentPhoto[] = [
  HERO_MACHINE_PHOTO,
  {
    id: 'centrifugal-pump-twin',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Groupe motopompe centrifuge en ligne',
    titleEn: 'Twin Vertical-Inline Centrifugal Pump Unit',
    captionFr:
      'Deux pompes centrifuges industrielles montées en parallèle avec brides boulonnées, thermomètres d’entrée/sortie et manomètre de refoulement.',
    captionEn:
      'Twin industrial centrifugal pumps piped with bolted flanges, inline thermometers and a discharge pressure gauge.',
    technicalSpecFr: 'Pompe centrifuge | Aspiration/refoulement à brides | Mesure ΔP',
    technicalSpecEn: 'Centrifugal pump | Bolted suction/discharge flanges | ΔP gauge',
    localPath: 'assets/gallery/centrifugal_pump.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Centrifugal_Pump.jpg',
    author: 'Saud',
    license: 'CC BY-SA 4.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Atelier Pompes & H(Q)',
    relatedLabelEn: 'Open Pump Workbench',
  },
  {
    id: 'gilkes-impellers-board',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roues de pompes : axiale, hélico-centrifuge et radiale',
    titleEn: 'Axial, Mixed-Flow and Centrifugal Pump Impellers',
    captionFr:
      'Panneau comparatif Gilkes présentant les géométries de roues en fonction de la vitesse spécifique Ns (axiale 9000, mixte 4430, centrifuge 1900 et 1020 tr/min).',
    captionEn:
      'Gilkes comparative impeller panel illustrating hydraulic geometry across specific speeds Ns (axial, mixed-flow and radial impellers).',
    technicalSpecFr: 'Classification Ns | Triangles d’Euler | Roues fermées et hélices',
    technicalSpecEn: 'Specific speed Ns | Euler triangles | Closed & axial impellers',
    localPath: 'assets/gallery/pump_impellers.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Pump_Impellers-1.jpg',
    author: 'Meisam',
    license: 'CC BY-SA 3.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Comparer dans Pompes 3D',
    relatedLabelEn: 'Compare in 3D Pumps',
  },
  {
    id: 'francis-turbine-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roue hydraulique de turbine Francis',
    titleEn: 'Francis Hydraulic Turbine Runner',
    captionFr:
      'Roue à réaction mixte Francis exposée grandeur nature : aubes courbes profilées reliant la couronne supérieure à la ceinture inférieure.',
    captionEn:
      'Full-scale Francis mixed-flow reaction turbine runner showing sculpted guide vanes joining crown and shroud.',
    technicalSpecFr: 'Turbine à réaction | Chute moyenne | Écoulement radial-axial',
    technicalSpecEn: 'Reaction turbine | Medium head | Radial-to-axial flow',
    localPath: 'assets/gallery/francis_runner.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Turbine_Runner,_Francis_Type.JPG',
    author: 'Wasrts',
    license: 'CC BY-SA 3.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Francis',
    relatedLabelEn: 'Inspect Francis Turbine',
  },
  {
    id: 'pelton-wheel-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roue à augets de turbine Pelton',
    titleEn: 'Pelton Impulse Turbine Bucket Wheel',
    captionFr:
      'Roue Pelton équipée d’augets doubles à arête médiane séparant le jet haute pression en deux nappes symétriques sans poussée axiale.',
    captionEn:
      'Pelton impulse runner fitted with dual hemispherical buckets splitting the high-velocity water jet symmetrically.',
    technicalSpecFr: 'Turbine à action | Haute chute | Jet libre atmosphérique',
    technicalSpecEn: 'Impulse turbine | High head | Atmospheric free jet',
    localPath: 'assets/gallery/pelton_wheel.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Karlsruhe,_Laufrad_einer_Pelton-Turbine_--_2013_--_5251.jpg',
    author: 'Dietmar Rabich',
    license: 'CC BY-SA 4.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Pelton',
    relatedLabelEn: 'Inspect Pelton Turbine',
  },
  {
    id: 'kaplan-turbine-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Rotor axial de turbine Kaplan',
    titleEn: 'Kaplan Axial Adjustable-Blade Runner',
    captionFr:
      'Hélice hydraulique Kaplan à pales orientables pour basses chutes et grands débits, avec ogive hydrodynamique limitant les pertes de sillage.',
    captionEn:
      'Kaplan axial propeller turbine hub with adjustable-pitch blades for low-head, high-discharge hydroelectric installations.',
    technicalSpecFr: 'Turbine axiale | Basse chute | Pales à calage variable',
    technicalSpecEn: 'Axial reaction turbine | Low head | Variable-pitch blades',
    localPath: 'assets/gallery/kaplan_turbine.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Kaplan_Turbine.JPG',
    author: 'Reinraum',
    license: 'CC0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Kaplan',
    relatedLabelEn: 'Inspect Kaplan Turbine',
  },
  {
    id: 'hydro-turbine-hall',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Salle des machines de centrale hydroélectrique',
    titleEn: 'Hydroelectric Pumped-Storage Turbine Hall',
    captionFr:
      'Hall souterrain de la centrale de pompage-turbinage de Coo-Trois-Ponts regroupant plusieurs groupes réversibles pompe-turbine.',
    captionEn:
      'Underground machine hall at Coo-Trois-Ponts pumped-storage power station housing reversible Francis pump-turbine units.',
    technicalSpecFr: 'Centrale réversible | Groupes verticaux | Pompage-turbinage',
    technicalSpecEn: 'Pumped-storage station | Vertical shafts | Reversible units',
    localPath: 'assets/gallery/turbine_hall.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Coo-Trois-Ponts,_Turbine_hall_02.jpg',
    author: 'Olivier Cleynen',
    license: 'CC BY 4.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Ouvrir Atelier Turbines',
    relatedLabelEn: 'Open Turbine Workbench',
  },
  {
    id: 'screw-piston-compressor',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Rotors hélicoïdaux à vis et cylindre à piston en coupe',
    titleEn: 'Twin-Screw Rotors and Cutaway Piston Compressor',
    captionFr:
      'Comparaison mécanique entre un compresseur volumétrique à double vis hélicoïdale (mâle/femelle) et un cylindre à piston alternatif en coupe.',
    captionEn:
      'Side-by-side cutaway showing helical twin-screw compressor rotors alongside a finned reciprocating piston cylinder.',
    technicalSpecFr: 'Volumétrique | Taux de compression π | Cinématique bielle-manivelle',
    technicalSpecEn: 'Positive displacement | Pressure ratio π | Crank-piston assembly',
    localPath: 'assets/gallery/screw_compressor.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Air_compressor_screw_and_piston.JPG',
    author: 'Toshinori baba',
    license: 'CC BY-SA 3.0',
    relatedSection: 'compressors',
    relatedLabelFr: 'Ouvrir Compresseurs 3D',
    relatedLabelEn: 'Open 3D Compressors',
  },
  {
    id: 'industrial-recip-compressor',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Compresseur alternatif industriel accouplé',
    titleEn: 'Industrial Coupled Reciprocating Compressor Skid',
    captionFr:
      'Groupe compresseur alternatif industriel sur châssis rigide avec carter boulonné, accouplement protégé et moteur électrique asynchrone.',
    captionEn:
      'Heavy-duty industrial reciprocating compressor skid directly coupled to a Baldor electric drive motor.',
    technicalSpecFr: 'Compresseur à pistons | Réfrigération process | Châssis mécano-soudé',
    technicalSpecEn: 'Reciprocating skid | Process refrigeration | Rigid baseplate',
    localPath: 'assets/gallery/recip_compressor.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Reciprocating_Compressor_from_an_Industrial_Refrigeration_System.jpg',
    author: 'Endora6398',
    license: 'CC BY-SA 4.0',
    relatedSection: 'compressors',
    relatedLabelFr: 'Calculer Puissance Compresseur',
    relatedLabelEn: 'Open Compressor Analysis',
  },
  {
    id: 'steel-piping-flanges',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Conduites en acier et assemblages à brides boulonnées',
    titleEn: 'Twin Steel Pipelines with Bolted Flanges',
    captionFr:
      'Deux lignes parallèles de tuyauterie industrielle en acier assemblées par brides normalisées à boulonnerie hexagonale classe 8.8.',
    captionEn:
      'Parallel steel process pipelines joined with multi-bolt circular flanges for high-pressure watertight sealing.',
    technicalSpecFr: 'Acier carbone | Brides EN 1092-1 | Pertes de charge Darcy–Weisbach',
    technicalSpecEn: 'Carbon steel | EN 1092-1 bolted flanges | Darcy–Weisbach loss',
    localPath: 'assets/gallery/piping_flanges.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Haltern_am_See,_Silbersee_III,_Rohre_--_2025_--_8549.jpg',
    author: 'Dietmar Rabich',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes de charge',
    relatedLabelEn: 'Open Head Loss Solver',
  },
  {
    id: 'hydro-penstock-conduits',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Conduites forcées hydroélectriques jumelées',
    titleEn: 'Twin Hydroelectric Steel Penstock Conduits',
    captionFr:
      'Conduites forcées de grand diamètre frettées et ancrées sur versant montagneux alimentant des turbines hydrauliques sous haute pression.',
    captionEn:
      'Large-diameter reinforced steel hydroelectric penstocks anchored down a mountain slope toward the powerhouse.',
    technicalSpecFr: 'Conduite forcée | Énergie hydraulique | Pression statique ρgH',
    technicalSpecEn: 'High-head penstock | Hydraulic head | Static pressure ρgH',
    localPath: 'assets/gallery/penstock_conduit.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:EDF_Pipes_5632.JPG',
    author: 'Clem Rutter',
    license: 'CC BY 3.0',
    relatedToolId: 'bernoulli',
    relatedLabelFr: 'Calculer Bernoulli & Chute',
    relatedLabelEn: 'Open Bernoulli Solver',
  },
  {
    id: 'industrial-manifold-pipework',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Collecteur industriel avec coudes, tés et robinetterie',
    titleEn: 'Industrial Manifold Pipework, Elbows and Valves',
    captionFr:
      'Réseau de distribution extérieur combinant collecteurs cylindriques, coudes à grand rayon, dérivations en té et vannes à volant sur massifs béton.',
    captionEn:
      'Outdoor steel manifold combining bends, tee junctions, flange transitions and handwheel isolation valves on concrete piers.',
    technicalSpecFr: 'Maillage hydraulique | Pertes singulières ζ | Coudes & tés',
    technicalSpecEn: 'Pipe network | Minor loss coefficients ζ | Bends & tees',
    localPath: 'assets/gallery/industrial_pipework.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Industrial_pipework_-_geograph.org.uk_-_2073021.jpg',
    author: 'Christine Johnstone',
    license: 'CC BY-SA 2.0',
    relatedSection: 'networks',
    relatedLabelFr: 'Ouvrir Réseaux Hardy–Cross',
    relatedLabelEn: 'Open Hardy–Cross Networks',
  },
  {
    id: 'stainless-ball-valve',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Vanne à boisseau sphérique inox F316 à brides',
    titleEn: 'F316 Stainless Steel Flanged Ball Valve',
    captionFr:
      'Robinet à tournant sphérique en acier inoxydable F316 (classe 150 LB, DN 3/4") pour sectionnement quart de tour à faible perte de charge en pleine ouverture.',
    captionEn:
      'Precision-machined F316 stainless steel 150 LB flanged ball valve engineered for quarter-turn low-loss shutoff.',
    technicalSpecFr: 'Inox F316 | Classe 150 LB | Coefficient Cv / Kv',
    technicalSpecEn: 'F316 stainless | 150 LB raised-face | Flow coefficient Kv',
    localPath: 'assets/gallery/ball_valve.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Ball_valve--The-Alloy-Valve-Stockist.JPG',
    author: 'Heather Smith',
    license: 'CC BY 3.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes de charge',
    relatedLabelEn: 'Open Head Loss Solver',
  },
  {
    id: 'flanged-f316l-valve',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Vanne / clapet haute pression inox F316L à chapeau boulonné',
    titleEn: 'High-Pressure F316L Flanged Bolted-Bonnet Valve',
    captionFr:
      'Corps forgé en inox F316L classe 600 LB avec flèche de sens d’écoulement gravée et brides usinées haute étanchéité.',
    captionEn:
      'Forged F316L stainless 600 LB flanged process valve with directional flow marking and bolted pressure bonnet.',
    technicalSpecFr: 'Inox F316L | Classe 600 LB | Pertes singulières ζ',
    technicalSpecEn: 'F316L forged steel | 600 LB rating | Minor head loss ζ',
    localPath: 'assets/gallery/gate_valve.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Gate_valve.JPG',
    author: 'Heather Smith',
    license: 'CC BY 3.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes singulières',
    relatedLabelEn: 'Open Minor Losses Solver',
  },
  {
    id: 'bourdon-pressure-gauge',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Manomètre industriel haute pression à tube de Bourdon',
    titleEn: 'High-Pressure Stainless Bourdon Tube Pressure Gauge',
    captionFr:
      'Manomètre industriel Maximator EN 837-1 classe 1,0 en acier inoxydable gradué jusqu’à 2500 bar / 36 000 psi pour bancs d’essai et circuits hydrauliques.',
    captionEn:
      'EN 837-1 Class 1.0 stainless Bourdon pressure gauge calibrated to 2500 bar / 36,000 psi for hydraulic test benches.',
    technicalSpecFr: 'Norme EN 837-1 | Classe 1,0 | Double échelle bar / psi',
    technicalSpecEn: 'EN 837-1 standard | Class 1.0 | Dual bar / psi scale',
    localPath: 'assets/gallery/pressure_gauge.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:MAXIMATOR-High-Pressure-Manometer-01.jpg',
    author: 'CEphoto, Uwe Aranas',
    license: 'CC BY-SA 3.0',
    relatedToolId: 'hydrostatics',
    relatedLabelFr: 'Convertir Pression & Statique',
    relatedLabelEn: 'Open Hydrostatics Solver',
  },
  {
    id: 'venturi-differential-tube',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Tube de Venturi convergent-divergent à prise de dépression',
    titleEn: 'Converging-Diverging Venturi Differential Tube',
    captionFr:
      'Tube de Venturi réel exploitant l’accélération au col selon le théorème de Bernoulli pour générer une dépression mesurable proportionnelle au débit.',
    captionEn:
      'Real converging-diverging Venturi tube converting throat acceleration into measurable static pressure drop via Bernoulli’s principle.',
    technicalSpecFr: 'Effet Venturi | Dépression au col ΔP | Métrologie débit',
    technicalSpecEn: 'Venturi effect | Throat ΔP depression | Flow metering',
    localPath: 'assets/gallery/venturi_tube.jpg',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Venturi_tube_on_C140.jpg',
    author: 'Designism',
    license: 'CC0',
    relatedToolId: 'venturi',
    relatedLabelFr: 'Calculer Débitmètre Venturi',
    relatedLabelEn: 'Open Venturi Flow Solver',
  },
];
