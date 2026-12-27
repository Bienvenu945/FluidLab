import type { NavSectionId } from '../../components/layout/AppShell';
import type { CalculatorToolId } from '../../physics/types';

export type GlossaryCategory = 'all' | 'pumps' | 'regimes' | 'pressures' | 'units' | 'machinery';

export interface GlossaryItem {
  id: string;
  term: string;
  symbol?: string;
  category: Exclude<GlossaryCategory, 'all'>;
  categoryLabelFr: string;
  categoryLabelEn: string;
  fullNameFr: string;
  fullNameEn: string;
  shortDefinitionFr: string;
  shortDefinitionEn: string;
  plainAnalogyFr: string;
  plainAnalogyEn: string;
  goldenRuleFr: string;
  goldenRuleEn: string;
  relatedToolId?: CalculatorToolId;
  relatedSection?: NavSectionId;
}

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    id: 'npsha',
    term: 'NPSHa',
    symbol: 'NPSH_a',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur de charge nette absolue disponible (Net Positive Suction Head available)',
    fullNameEn: 'Net Positive Suction Head available',
    shortDefinitionFr:
      'C’est la marge de pression réelle disponible à l’entrée de la pompe. Si cette pression devient trop faible, le liquide se met à bouillir spontanément à température ambiante, formant des bulles de vapeur qui rongent le métal de la pompe.',
    shortDefinitionEn:
      'The actual margin of absolute pressure available at the pump suction nozzle. If pressure falls below vapor pressure, fluid boils and destructive cavitation occurs.',
    plainAnalogyFr:
      'Imaginez boire avec une paille : si vous aspirez trop brutalement dans une paille très fine, la paille s’écrase et le liquide n’arrive plus. C’est exactement ce que subit une pompe qui manque de NPSHa.',
    plainAnalogyEn:
      'Like drinking through a crushed straw: sucking too hard produces vapor pockets and no flow.',
    goldenRuleFr: 'Règle d’or : Toujours maintenir NPSHa ≥ NPSHr + 0,5 mètre pour protéger la pompe.',
    goldenRuleEn: 'Golden rule: Always keep NPSHa ≥ NPSHr + 0.5 m to prevent damage.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'npshr',
    term: 'NPSHr',
    symbol: 'NPSH_r',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur de charge nette requise par le fabricant (Net Positive Suction Head required)',
    fullNameEn: 'Net Positive Suction Head required',
    shortDefinitionFr:
      'C’est la pression minimale absolue qu’exige impérativement le constructeur de la pompe à son entrée pour fonctionner sans cavitation ni destruction prématurée.',
    shortDefinitionEn:
      'The minimum suction head specified by the manufacturer to operate without cavitation.',
    plainAnalogyFr:
      'C’est l’ordonnance minimale du médecin pour le moteur : si vous lui fournissez moins de pression que cette valeur, la pompe s’étouffe et s’abîme.',
    plainAnalogyEn:
      'The minimum pressure budget demanded by the pump manufacturer to keep its impellers safe.',
    goldenRuleFr: 'Cette valeur est fournie sur la fiche technique de la pompe et augmente avec le débit.',
    goldenRuleEn: 'Given in manufacturer data sheets; rises sharply with higher flow rates.',
    relatedSection: 'pumps',
  },
  {
    id: 'hmt',
    term: 'HMT',
    symbol: 'H',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur Manométrique Totale (Hauteur d’élévation nette)',
    fullNameEn: 'Total Dynamic Head (TDH)',
    shortDefinitionFr:
      'C’est l’effort total en mètres de colonne d’eau que la pompe doit fournir. Elle additionne la dénivellation réelle (hauteur à monter) et tous les frottements d’eau dans les tuyaux.',
    shortDefinitionEn:
      'The total mechanical head (in meters of liquid) that the pump must deliver to overcome elevation change and friction losses.',
    plainAnalogyFr:
      'C’est comme gravir une montagne en portant un sac à dos : la hauteur de la montagne est la dénivellation géométrique, et le poids du vent contraire représente les pertes de charge.',
    plainAnalogyEn:
      'Like climbing a hill: the height is static elevation, and the headwind represents pipe friction.',
    goldenRuleFr: 'HMT = Hauteur géométrique + Pertes de charge totales (conduites + coudes et vannes).',
    goldenRuleEn: 'TDH = Static elevation lift + Total pipe friction head losses.',
    relatedToolId: 'head_loss',
    relatedSection: 'pumps',
  },
  {
    id: 'reynolds',
    term: 'Re (Reynolds)',
    symbol: 'Re',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Reynolds (Indicateur de turbulence)',
    fullNameEn: 'Reynolds Number',
    shortDefinitionFr:
      'Nombre sans unité qui sert de thermomètre de l’écoulement : il indique si le liquide glisse de manière calme et ordonnée (laminaire) ou s’il tourbillonne dans tous les sens de manière agitée (turbulent).',
    shortDefinitionEn:
      'Dimensionless ratio of inertial to viscous forces indicating whether flow is calm and orderly (laminar) or chaotic and swirling (turbulent).',
    plainAnalogyFr:
      'Pensez à la fumée d’une bougie : au départ, elle monte bien droite et lisse (laminaire), puis soudainement elle s’évase en volutes tourbillonnantes (turbulent).',
    plainAnalogyEn:
      'Like candle smoke: smooth straight thread at first (laminar), then billowing chaotic swirls (turbulent).',
    goldenRuleFr: 'Re < 2 300 = laminaire (calme) ; Re > 4 000 = turbulent (brassé) ; entre les deux = zone de transition.',
    goldenRuleEn: 'Re < 2,300 = laminar; Re > 4,000 = turbulent; between 2,300 and 4,000 = transition zone.',
    relatedToolId: 'reynolds',
    relatedSection: 'lab',
  },
  {
    id: 'bep',
    term: 'BEP',
    symbol: 'Q_{\\text{BEP}}',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Point de Meilleur Rendement (Best Efficiency Point)',
    fullNameEn: 'Best Efficiency Point',
    shortDefinitionFr:
      'C’est le débit exact pour lequel la pompe consomme le moins d’électricité possible par rapport au volume d’eau pompé. À ce point, les vibrations et l’usure sont réduites au minimum.',
    shortDefinitionEn:
      'The exact operating flow rate where the pump converts electrical energy into hydraulic power with maximum efficiency and minimum vibration.',
    plainAnalogyFr:
      'C’est le régime de croisière optimal d’une voiture (ex: à 90 km/h en 5ème vitesse) où le moteur consomme le moins et tourne sans à-coups.',
    plainAnalogyEn:
      'The cruising sweet spot of a car engine where fuel economy peaks and mechanical stress is lowest.',
    goldenRuleFr: 'Toujours choisir une pompe dont le débit de fonctionnement normal se situe entre 80 % et 110 % du BEP.',
    goldenRuleEn: 'Select pumps operating within 80% to 110% of their BEP.',
    relatedSection: 'pumps',
  },
  {
    id: 'pertes-charge',
    term: 'Pertes de charge',
    symbol: 'h_f, \\Delta p',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pertes de charge linéaires et singulières (Frottements d’écoulement)',
    fullNameEn: 'Frictional and Singular Head Losses',
    shortDefinitionFr:
      'C’est l’énergie et la pression perdues par le fluide lors de son voyage dans les canalisations, causées par le frottement contre la paroi du tuyau et les turbulences dans les coudes, tés et vannes.',
    shortDefinitionEn:
      'The mechanical energy dissipating as heat due to internal fluid shear, pipe wall roughness, and fittings (valves, bends).',
    plainAnalogyFr:
      'Frottez rapidement vos mains l’une contre l’autre : cela chauffe et freine. L’eau subit exactement ce frottement contre l’intérieur des parois de tuyaux.',
    plainAnalogyEn:
      'Like rubbing your hands together: friction produces resistance and heat, draining fluid energy along the pipe.',
    goldenRuleFr: 'Doubler le diamètre d’un tuyau divise les pertes de charge par environ 32 ! La taille compte énormément.',
    goldenRuleEn: 'Doubling pipe diameter reduces head loss by approximately a factor of 32 (D^5 law).',
    relatedToolId: 'head_loss',
    relatedSection: 'calculator',
  },
  {
    id: 'cavitation',
    term: 'Cavitation',
    symbol: '\\sigma',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Phénomène de cavitation hydrodynamique',
    fullNameEn: 'Hydrodynamic Cavitation',
    shortDefinitionFr:
      'Formation subite de micro-bulles de vapeur lorsque la pression chute, suivie de leur implosion ultra-violente quelques millisecondes plus tard. Ces implosions créent des micro-jets capables de percer l’acier massif.',
    shortDefinitionEn:
      'Vapor bubble formation when local pressure drops below saturation vapor pressure, followed by destructive microjet collapse.',
    plainAnalogyFr:
      'Imaginez des millions de coups de marteau microscopiques qui frappent le métal des ailettes de la pompe plusieurs milliers de fois par seconde.',
    plainAnalogyEn:
      'Millions of microscopic hammer blows hitting metal surfaces every second, pitting and eroding the impeller.',
    goldenRuleFr: 'Si votre pompe fait un bruit de gravier ou de billes broyées, elle cavite : ouvrez la vanne d’aspiration ou abaissez la pompe.',
    goldenRuleEn: 'A gravel-like rattling sound indicates cavitation: increase suction pressure immediately.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'coup-de-belier',
    term: 'Coup de bélier',
    symbol: '\\Delta p_{\\text{Allievi}}',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Onde de surpression transitoire (Coup de bélier)',
    fullNameEn: 'Water Hammer (Hydraulic Shock)',
    shortDefinitionFr:
      'Onde de choc violente qui se produit lorsqu’on ferme brusquement une vanne ou lorsqu’une pompe s’arrête subitement. L’eau en mouvement percute l’obstacle et crée une surpression pouvant faire éclater les tuyaux.',
    shortDefinitionEn:
      'Pressure surge wave caused by rapid momentum change when a valve closes abruptly or a pump trips.',
    plainAnalogyFr:
      'Un train de marchandises lancé à 80 km/h qui s’arrête net contre un mur : tous les wagons se percutent avec fracas.',
    plainAnalogyEn:
      'A freight train hitting a solid barrier: momentum converts instantly into severe mechanical shock.',
    goldenRuleFr: 'Toujours fermer les vannes progressivement (au moins 5 à 10 secondes sur les grosses canalisations).',
    goldenRuleEn: 'Always close valves slowly to allow pressure waves to attenuate safely.',
    relatedToolId: 'compressible',
  },
  {
    id: 'froude',
    term: 'Fr (Froude)',
    symbol: 'Fr',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Froude (Régimes à surface libre : rivières et canaux)',
    fullNameEn: 'Froude Number',
    shortDefinitionFr:
      'Compare la vitesse de l’eau à la vitesse de propagation des petites vagues à la surface. Il indique si l’eau coule paisiblement (fluvial, Fr < 1) ou dévale comme un torrent (torrentiel, Fr > 1).',
    shortDefinitionEn:
      'Ratio of flow velocity to gravity wave velocity in open channels: tranquil subcritical (Fr < 1) vs rapid supercritical (Fr > 1).',
    plainAnalogyFr:
      'Lancez un caillou dans l’eau : si les ronds dans l’eau remontent vers l’amont, l’écoulement est fluvial (Fr < 1). Si le courant les emporte tous vers l’aval, l’eau va plus vite que ses propres vagues (Fr > 1).',
    plainAnalogyEn:
      'Toss a pebble: if ripples spread upstream, flow is tranquil (Fr < 1); if swept entirely downstream, flow is supercritical (Fr > 1).',
    goldenRuleFr: 'Quand l’eau passe de Fr > 1 à Fr < 1, elle forme un ressaut hydraulique qui dissipe l’énergie destructive.',
    goldenRuleEn: 'Transition from Fr > 1 to Fr < 1 creates a hydraulic jump that absorbs destructive energy.',
    relatedToolId: 'bernoulli',
    relatedSection: 'lab',
  },
  {
    id: 'strouhal',
    term: 'St (Strouhal)',
    symbol: 'St',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Strouhal (Fréquence d’échappement des tourbillons)',
    fullNameEn: 'Strouhal Number',
    shortDefinitionFr:
      'Mesure le rythme auquel les tourbillons se détachent alternativement derrière un obstacle immergé (tuyau, câble, cheminée). Ce phénomène est responsable des sifflements et des vibrations mécaniques.',
    shortDefinitionEn:
      'Dimensionless frequency characterizing periodic vortex shedding in wakes behind immersed bluff bodies.',
    plainAnalogyFr:
      'C’est le sifflement que vous entendez quand le vent souffle fort à travers les câbles électriques ou les barreaux d’une fenêtre.',
    plainAnalogyEn:
      'The whistling singing tone generated by wind blowing across telephone cables or antenna rods.',
    goldenRuleFr: 'Pour un cylindre, St ≈ 0,21 : la fréquence de vibration s’obtient par f = 0,21 × Vitesse / Diamètre.',
    goldenRuleEn: 'For circular cylinders, St ≈ 0.21: vibration frequency f = 0.21 × V / D.',
    relatedToolId: 'head_loss',
  },
  {
    id: 'mach',
    term: 'Mach (Ma)',
    symbol: 'Ma',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Mach (Vitesse par rapport au son dans un gaz)',
    fullNameEn: 'Mach Number',
    shortDefinitionFr:
      'Rapport entre la vitesse réelle d’un gaz et la vitesse du son dans ce même gaz. En dessous de Mach 0,3, l’air se comporte comme un liquide incompressible ; au-dessus de Mach 1, il devient supersonique avec des ondes de choc.',
    shortDefinitionEn:
      'Ratio of fluid velocity to local speed of sound. At Ma > 1, shock waves and supersonic expansion diamonds emerge.',
    plainAnalogyFr:
      'Comme une voiture qui roulerait plus vite que le klaxon qu’elle émet : personne ne l’entend arriver avant qu’elle ne soit déjà passée.',
    plainAnalogyEn:
      'Moving faster than the sound you emit: arrival before warning, followed by a sonic boom.',
    goldenRuleFr: 'Dans une tuyère de Laval (rétrécissement puis élargissement), le gaz atteint Mach 1 au col et devient supersonique dans le divergent.',
    goldenRuleEn: 'A converging-diverging de Laval nozzle reaches Mach 1 at throat and goes supersonic downstream.',
    relatedToolId: 'compressible',
  },
  {
    id: 'venturi',
    term: 'Venturi',
    symbol: '\\Delta p_v',
    category: 'machinery',
    categoryLabelFr: 'Accessoires & Métrologie',
    categoryLabelEn: 'Accessories & Metering',
    fullNameFr: 'Tube de Venturi (Mesure de débit par rétrécissement progressif)',
    fullNameEn: 'Venturi Tube Flowmeter',
    shortDefinitionFr:
      'Appareil sans pièce mobile constitué d’un cône convergent et divergent. En rétrécissant le passage, le liquide accélère, ce qui fait baisser la pression locale. En mesurant cette baisse de pression, on calcule exactement le débit.',
    shortDefinitionEn:
      'Constriction device that accelerates fluid to measure flow rate from the resulting static pressure drop (Bernoulli principle).',
    plainAnalogyFr:
      'Pincez légèrement le bout d’un tuyau d’arrosage : le jet sort beaucoup plus vite ! Le Venturi utilise exactement ce principe pour mesurer l’eau sans l’abîmer.',
    plainAnalogyEn:
      'Pinch the end of a garden hose: water spurts faster. Venturi measures this pressure drop to deduce flow rate.',
    goldenRuleFr: 'Le Venturi engendre beaucoup moins de pertes d’énergie permanente qu’un simple diaphragme percé.',
    goldenRuleEn: 'Venturi recovers most pressure, causing far less energy loss than an orifice plate.',
    relatedToolId: 'venturi',
    relatedSection: 'lab',
  },
  {
    id: 'viscosite',
    term: 'Viscosité (μ et ν)',
    symbol: '\\mu, \\nu',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Viscosité dynamique (μ en Pa·s) et cinématique (ν en m²/s ou cSt)',
    fullNameEn: 'Dynamic and Kinematic Viscosity',
    shortDefinitionFr:
      'Résistance interne d’un fluide au glissement et à l’écoulement. Un liquide peu visqueux (comme l’eau) coule immédiatement ; un liquide très visqueux (comme le miel ou l’huile froide) s’écoule très lentement.',
    shortDefinitionEn:
      'Internal resistance of fluid layers sliding against each other: dynamic (shear force) vs kinematic (shear divided by density).',
    plainAnalogyFr:
      'Versez un verre d’eau puis une cuillère de miel : l’eau s’étale instantanément, le miel coule avec lourdeur. Le miel a une viscosité 10 000 fois supérieure !',
    plainAnalogyEn:
      'Pouring water vs pouring honey: honey resists shear 10,000 times more stubbornly.',
    goldenRuleFr: 'La viscosité des liquides chute fortement quand la température monte (l’huile chaude est beaucoup plus fluide que l’huile froide).',
    goldenRuleEn: 'Liquid viscosity plummets when heated (hot engine oil flows much faster than cold oil).',
    relatedToolId: 'stokes_poiseuille',
    relatedSection: 'calculator',
  },
  {
    id: 'pascal-bar',
    term: 'Pression (Pa, bar, mCE)',
    symbol: 'P, \\text{bar}, \\text{mCE}',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Unités de pression : Pascal (Pa), bar et mètres de colonne d’eau (mCE)',
    fullNameEn: 'Pressure Units: Pascal, bar, and meters of liquid head',
    shortDefinitionFr:
      'Force exercée par le fluide sur chaque mètre carré de surface. 1 bar correspond à la pression atmosphérique habituelle ou au poids d’une colonne d’eau de 10 mètres de hauteur.',
    shortDefinitionEn:
      'Force per unit area: 1 bar = 100,000 Pascals = approximately 10.2 meters of water head.',
    plainAnalogyFr:
      'Plongez au fond d’une piscine à 10 mètres : la pression sur vos oreilles a doublé par rapport à la surface (2 bars au lieu de 1 bar).',
    plainAnalogyEn:
      'Diving 10 meters deep: pressure doubles to 2 bar due to the weight of the water column above you.',
    goldenRuleFr: '1 bar = 100 000 Pa ≈ 10,2 m de colonne d’eau. FLUIDLAB gère toutes ces conversions automatiquement.',
    goldenRuleEn: '1 bar = 100,000 Pa ≈ 10.2 m head. FLUIDLAB converts all units transparently.',
    relatedToolId: 'hydrostatics',
  },
  {
    id: 'hardy-cross',
    term: 'Hardy-Cross',
    symbol: '\\sum Q = 0',
    category: 'machinery',
    categoryLabelFr: 'Réseaux maillés',
    categoryLabelEn: 'Looped Networks',
    fullNameFr: 'Méthode d’équilibrage de réseaux maillés de Hardy-Cross',
    fullNameEn: 'Hardy-Cross Loop Balancing Method',
    shortDefinitionFr:
      'Méthode mathématique itérative qui calcule automatiquement le débit et la pression dans chaque tuyau d’un réseau complexe comportant plusieurs boucles fermées (comme l’eau potable d’un quartier urbain).',
    shortDefinitionEn:
      'Iterative method solving flow distribution and pressure in looped piping networks by balancing conservation of mass and loop energy.',
    plainAnalogyFr:
      'Comme des voitures qui cherchent le trajet le plus rapide dans les rues d’une ville : les flux s’équilibrent naturellement jusqu’à ce que la résistance soit égale partout.',
    plainAnalogyEn:
      'Like traffic finding the path of least resistance across a road grid until loop delays balance out.',
    goldenRuleFr: 'À chaque carrefour (nœud), ce qui entre est strictement égal à ce qui sort (bilan nul).',
    goldenRuleEn: 'At every junction node, inflow strictly equals outflow (mass conservation).',
    relatedSection: 'networks',
  },
  {
    id: 'dn',
    term: 'DN (Diamètre Nominal)',
    symbol: 'DN',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Diamètre Nominal standardisé des tuyauteries et vannes (en mm)',
    fullNameEn: 'Nominal Diameter (Standard pipe bore)',
    shortDefinitionFr:
      'Désignation standardisée de la taille interne d’un tuyau, d’une bride ou d’une vanne en millimètres (ex: DN 50 correspond à un passage intérieur d’environ 50 mm ou 2 pouces).',
    shortDefinitionEn:
      'Standardized numerical designation of pipe internal size in millimeters (e.g. DN 50 ≈ 50mm inner bore / 2 inches).',
    plainAnalogyFr:
      'C’est la taille de vêtement des tuyaux : elle garantit qu’un raccord DN 50 s’emboîtera parfaitement sur une vanne DN 50.',
    plainAnalogyEn:
      'The standardized sizing code of piping: ensures a DN 50 flange matches a DN 50 valve bolt circle.',
    goldenRuleFr: 'Attention : le diamètre extérieur réel dépend de l’épaisseur du métal ou du plastique.',
    goldenRuleEn: 'Outer diameter varies based on pipe wall thickness and schedule rating.',
    relatedToolId: 'head_loss',
    relatedSection: 'calculator',
  },
  {
    id: 'pn',
    term: 'PN (Pression Nominale)',
    symbol: 'PN',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pression Nominale admissible en service continu à 20°C (en bar)',
    fullNameEn: 'Nominal Pressure Rating (bar at 20°C)',
    shortDefinitionFr:
      'Pression maximale en bar qu’un tuyau, une bride ou un raccord peut supporter en toute sécurité en continu à température ambiante (ex: PN 16 = résiste jusqu’à 16 bars).',
    shortDefinitionEn:
      'Maximum allowable continuous working pressure in bar at 20°C reference temperature (e.g. PN 16 = rated up to 16 bar).',
    plainAnalogyFr:
      'C’est la charge maximale indiquée dans un ascenseur : dépasser cette pression risque d’éclater la bride ou le tuyau.',
    plainAnalogyEn:
      'The structural load limit of a bridge: exceeding PN rating risks mechanical rupture.',
    goldenRuleFr: 'Toujours choisir un matériel dont le PN est supérieur à la pression de pointe maximale (HMT + coups de bélier éventuels).',
    goldenRuleEn: 'Always pick a PN rating above maximum peak pressure (including potential water hammer).',
    relatedToolId: 'hydrostatics',
  },
  {
    id: 'ns',
    term: 'Ns (Vitesse spécifique)',
    symbol: 'N_s',
    category: 'machinery',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Vitesse spécifique adimensionnelle d’une turbomachine',
    fullNameEn: 'Specific Speed (Impeller Shape Factor)',
    shortDefinitionFr:
      'Nombre d’ingénierie qui définit la forme géométrique idéale de la roue de pompe ou de turbine en fonction du rapport entre le débit voulu et la hauteur de relevage.',
    shortDefinitionEn:
      'Shape factor classifying turbomachinery geometry based on the ratio of desired flow rate to head lift.',
    plainAnalogyFr:
      'C’est le profil athlétique : Ns faible = haltérophile (forte pression, peu de débit, roue centrifuge fermée) ; Ns élevé = sprinter (fort débit, faible dénivelé, hélice axiale).',
    plainAnalogyEn:
      'Low Ns = high pressure weightlifter (centrifugal impeller); High Ns = high flow sprinter (axial propeller).',
    goldenRuleFr: 'Ns < 30 : centrifuge radiale ; 30 < Ns < 80 : hélico-centrifuge ; Ns > 80 : axiale / hélice.',
    goldenRuleEn: 'Ns < 30: radial centrifugal; 30-80: mixed flow; > 80: axial propeller.',
    relatedSection: 'pumps',
  },
  {
    id: 'moody',
    term: 'Moody (Diagramme)',
    symbol: 'f(\\text{Re}, \\varepsilon/D)',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Diagramme universel de friction de Moody',
    fullNameEn: 'Moody Universal Friction Factor Chart',
    shortDefinitionFr:
      'Abaque universel de référence qui relie le coefficient de frottement f au nombre de Reynolds et à la rugosité relative du tuyau, pour le régime laminaire et turbulent.',
    shortDefinitionEn:
      'Universal chart plotting Darcy friction factor against Reynolds number and relative wall roughness.',
    plainAnalogyFr:
      'C’est la carte météo des frottements : elle vous dit instantanément à quel point votre tuyau va freiner le liquide selon sa vitesse et l’état de ses parois.',
    plainAnalogyEn:
      'The GPS road resistance map: tells you exact friction drag based on fluid speed and pipe roughness.',
    goldenRuleFr: 'En régime très turbulent rugueux, le frottement ne dépend plus du Reynolds mais uniquement de la rugosité de la paroi.',
    goldenRuleEn: 'In wholly rough turbulent flow, friction factor becomes independent of Reynolds number.',
    relatedToolId: 'head_loss',
    relatedSection: 'lab',
  },
  {
    id: 'cv-kv',
    term: 'Kv / Cv (Débit de vanne)',
    symbol: 'K_v, C_v',
    category: 'machinery',
    categoryLabelFr: 'Accessoires & Métrologie',
    categoryLabelEn: 'Accessories & Metering',
    fullNameFr: 'Coefficient de débit nominal d’une vanne ou d’un robinet (Kv en m³/h, Cv en GPM)',
    fullNameEn: 'Valve Flow Coefficient (Kv metric / Cv US)',
    shortDefinitionFr:
      'Indique exactement combien de m³/h d’eau traversent une vanne grande ouverte lorsqu’on lui applique une poussée de 1 bar. Plus le Kv est grand, plus la vanne laisse passer l’eau librement.',
    shortDefinitionEn:
      'Volume flow of water in m³/h (Kv) or US GPM (Cv) passing through a wide-open valve under a 1 bar (or 1 psi) pressure drop.',
    plainAnalogyFr:
      'C’est le "score de passage libre" d’une porte : une porte double battant a un grand Kv, une chatière a un tout petit Kv.',
    plainAnalogyEn:
      'The openness score of a doorway: a double door has a high Kv; a narrow slot has a tiny Kv.',
    goldenRuleFr: 'Conversion rapide : Cv ≈ 1,156 × Kv. Ne choisissez jamais une vanne sans vérifier son Kv pour éviter de bloquer votre débit.',
    goldenRuleEn: 'Quick conversion: Cv ≈ 1.156 × Kv. Always verify valve Kv before purchasing.',
    relatedToolId: 'head_loss',
  },
  {
    id: 'couche-limite',
    term: 'Couche limite (δ)',
    symbol: '\\delta(x)',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Couche limite visqueuse à la paroi (Prandtl)',
    fullNameEn: 'Viscous Boundary Layer',
    shortDefinitionFr:
      'Fine épaisseur de fluide collée directement contre la surface d’un tuyau ou d’une aile, où la vitesse passe progressivement de zéro (au contact du métal) jusqu’à la vitesse normale du courant.',
    shortDefinitionEn:
      'Thin fluid film adjacent to solid walls where velocity rises smoothly from zero (no-slip) up to free-stream speed.',
    plainAnalogyFr:
      'Regardez la poussière sur les pales d’un ventilateur qui tourne : elle reste collée car l’air exactement à la surface du plastique ne bouge pas à cause de la couche limite.',
    plainAnalogyEn:
      'Why dust clings to spinning fan blades: air molecules touching the solid blade remain stationary inside the boundary layer.',
    goldenRuleFr: 'Plus un tuyau est rugueux, plus la couche limite devient agitée et augmente la facture énergétique du pompage.',
    goldenRuleEn: 'Rough walls thicken and agitate the boundary layer, driving up pumping energy demand.',
    relatedToolId: 'head_loss',
    relatedSection: 'lab',
  },
  {
    id: 'tension-vapeur',
    term: 'Pression de vapeur (Pv)',
    symbol: 'p_v(T)',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pression de vapeur saturante d’un liquide en fonction de sa température',
    fullNameEn: 'Saturation Vapor Pressure',
    shortDefinitionFr:
      'Seuil de pression minimal en dessous duquel un liquide se transforme instantanément en gaz (ébullition), même s’il est froid. Plus le liquide est chaud, plus ce seuil est élevé et dangereux pour les pompes.',
    shortDefinitionEn:
      'Pressure threshold below which a liquid spontaneously boils into vapor bubbles. Increases steeply with fluid temperature.',
    plainAnalogyFr:
      'En haut du Mont-Blanc, la pression de l’air est faible et l’eau bout à 85 °C au lieu de 100 °C. À 20 °C dans une pompe qui aspire trop fort, elle peut bouillir dès 0,023 bar !',
    plainAnalogyEn:
      'High on a mountain, lower air pressure lets water boil at 85°C. Inside a starving suction pipe, cold 20°C water boils if pressure dips below 0.023 bar!',
    goldenRuleFr: 'Pomper de l’eau très chaude (80-95 °C) demande une pression d’entrée beaucoup plus forte pour éviter l’ébullition dans la pompe.',
    goldenRuleEn: 'Pumping hot water (80-95°C) requires much higher static suction head to suppress boiling.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'weber',
    term: 'We (Weber)',
    symbol: 'We',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Weber (Équilibre entre inertie et tension superficielle)',
    fullNameEn: 'Weber Number',
    shortDefinitionFr:
      'Compare la force d’impact d’un liquide à l’effet "peau élastique" de sa surface. Il permet de savoir si une goutte d’eau va rester ronde ou éclater en fines gouttelettes (atomisation).',
    shortDefinitionEn:
      'Ratio of fluid inertia to surface tension forces, governing droplet breakup, sprays, and splash crown formation.',
    plainAnalogyFr:
      'C’est grâce à la tension de surface (faible Weber) que les insectes marchent sur l’eau ou que la rosée forme de petites perles rondes sur les feuilles.',
    plainAnalogyEn:
      'Low Weber surface tension lets water striders walk on ponds and shapes morning dew into spheres.',
    goldenRuleFr: 'Au-delà de We ≈ 12, une goutte pulvérisée par un injecteur éclate en micro-brouillard.',
    goldenRuleEn: 'Above We ≈ 12, droplets shatter into fine atomized spray mist.',
    relatedToolId: 'bernoulli',
  },
  {
    id: 'auto-amorcage',
    term: 'Amorçage de pompe',
    symbol: 'H_{\\text{asp}}',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Remplissage initial et chasse d’air du corps de pompe (Amorçage)',
    fullNameEn: 'Pump Priming (Air Evacuation)',
    shortDefinitionFr:
      'Une pompe centrifuge normale est incapable de pomper de l’air ! Si son tuyau d’aspiration est vide, elle tourne dans le vide. L’amorçage consiste à remplir complètement la pompe et le tuyau d’eau avant de démarrer.',
    shortDefinitionEn:
      'Standard centrifugal pumps cannot pump air. Priming fills the suction pipe and pump volute with liquid prior to startup.',
    plainAnalogyFr:
      'Si vous faites tourner une hélice de bateau hors de l’eau, elle brasse du vent et n’avance pas. Il lui faut de l’eau dense pour accrocher.',
    plainAnalogyEn:
      'Spinning a boat propeller in dry air moves nothing—the blades need dense liquid to generate thrust.',
    goldenRuleFr: 'Toujours installer un clapet anti-retour (crépine) au fond du puits pour que le tuyau reste plein d’eau entre deux démarrages.',
    goldenRuleEn: 'Always fit a foot check valve at the bottom of suction lines to hold prime between cycles.',
    relatedSection: 'pumps',
  },
  {
    id: 'coupure-pompe',
    term: 'Hauteur de coupure',
    symbol: 'H_0 \\text{ (à } Q=0\\text{)}',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur manométrique à débit nul / vanne fermée (Shut-off Head)',
    fullNameEn: 'Shut-off Head (Zero Flow Head)',
    shortDefinitionFr:
      'Hauteur maximale absolue jusqu’à laquelle une pompe centrifuge peut pousser l’eau lorsque la vanne de sortie est complètement fermée. La colonne d’eau s’arrête à ce plafond.',
    shortDefinitionEn:
      'Maximum static head a centrifugal pump produces against a closed discharge valve at zero flow.',
    plainAnalogyFr:
      'C’est l’altitude maximale qu’une fusée à eau peut atteindre à la verticale avant de faire du sur-place.',
    plainAnalogyEn:
      'The absolute ceiling height water climbs in a vertical standpipe before balancing out at zero flow.',
    goldenRuleFr: 'Si la hauteur de votre bâtiment dépasse la hauteur de coupure H0 de la pompe, l’eau n’atteindra jamais le dernier étage !',
    goldenRuleEn: 'If static lift exceeds pump shut-off head H0, zero water will reach the outlet.',
    relatedSection: 'pumps',
  },
];

export interface PracticalCaseStudy {
  id: string;
  badgeFr: string;
  badgeEn: string;
  titleFr: string;
  titleEn: string;
  situationFr: string;
  situationEn: string;
  difficultyFr: 'Débutant' | 'Intermédiaire' | 'Avancé';
  difficultyEn: 'Beginner' | 'Intermediate' | 'Advanced';
  steps: Array<{
    num: string;
    actionFr: string;
    actionEn: string;
    explanationFr: string;
    explanationEn: string;
    resultFr: string;
    resultEn: string;
  }>;
  takeawayFr: string;
  takeawayEn: string;
  toolId: CalculatorToolId;
  targetSection: NavSectionId;
  presetButtonLabelFr: string;
  presetButtonLabelEn: string;
}

export const PRACTICAL_CASE_STUDIES: PracticalCaseStudy[] = [
  {
    id: 'puits-maison',
    badgeFr: 'Application Maison & Forage',
    badgeEn: 'Home & Well Water Supply',
    titleFr: 'Alimenter une maison depuis un puits de 15 mètres sans griller sa pompe',
    titleEn: 'Supplying a home from a 15m well without destroying the pump',
    situationFr:
      'Vous voulez puiser de l’eau au fond d’un puits à 15 m de profondeur pour alimenter les robinets d’une maison avec un débit de confort de 2,5 m³/h (environ 40 L/min) et une pression au robinet de 3 bars.',
    situationEn:
      'Draw water from a 15m deep well to supply a household at 2.5 m³/h with 3 bar tap pressure.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Calculer la hauteur géométrique pure',
        actionEn: 'Calculate pure static lift',
        explanationFr:
          'La distance verticale entre le niveau d’eau dans le puits et le robinet le plus haut est de 15 mètres.',
        explanationEn: 'Vertical distance between well water table and upper tap is 15 meters.',
        resultFr: 'Hauteur statique = 15 m',
        resultEn: 'Static lift = 15 m',
      },
      {
        num: '2',
        actionFr: 'Convertir la pression voulue au robinet en mètres d’eau',
        actionEn: 'Convert desired tap pressure into meters of water',
        explanationFr:
          '3 bars de pression utile correspondent à 30 mètres de colonne d’eau (car 1 bar ≈ 10 m d’eau).',
        explanationEn: '3 bar tap pressure translates to ~30 meters of liquid head.',
        resultFr: 'Pression terminale = 30 m',
        resultEn: 'Terminal head = 30 m',
      },
      {
        num: '3',
        actionFr: 'Estimer les frottements (pertes de charge)',
        actionEn: 'Estimate pipe friction losses',
        explanationFr:
          'Dans un tuyau en polyéthylène de diamètre 32 mm sur 40 mètres de long, l’eau qui coule à 2,5 m³/h perd environ 5 mètres de charge en frottement.',
        explanationEn: 'In a 32mm PE pipe over 40m length, friction consumes ~5 meters of head.',
        resultFr: 'Pertes de charge = 5 m',
        resultEn: 'Friction head = 5 m',
      },
      {
        num: '4',
        actionFr: 'Additionner pour trouver la HMT indispensable',
        actionEn: 'Sum all terms to determine required TDH',
        explanationFr:
          'La pompe doit fournir : 15 m (montée) + 30 m (pression au robinet) + 5 m (frottement) = 50 m.',
        explanationEn: 'Total head: 15m (lift) + 30m (pressure) + 5m (friction) = 50m.',
        resultFr: 'HMT totale = 50 mètres de colonne d’eau (5 bars)',
        resultEn: 'Total TDH = 50 meters (5 bar)',
      },
      {
        num: '5',
        actionFr: 'Vérifier la cavitation (NPSHa)',
        actionEn: 'Verify cavitation margin (NPSHa)',
        explanationFr:
          'Comme le puits est à 15 m, une pompe de surface ne peut PAS aspirer l’eau (la physique limite l’aspiration à 7-8 m maximum !). Il FAUT obligatoirement une pompe immergée au fond du puits.',
        explanationEn: 'Surface pumps cannot suck water from 15m depth (physics limit is 7-8m). A submersible pump is mandatory.',
        resultFr: 'Solution : Pompe immergée 50 m de HMT à 2,5 m³/h',
        resultEn: 'Solution: Submersible pump delivering 50m head at 2.5 m³/h',
      },
    ],
    takeawayFr:
      'Une pompe de surface ne peut jamais aspirer à plus de 7 ou 8 mètres de profondeur sous peine de cavitation immédiate. Au-delà, placez la pompe directement au fond de l’eau.',
    takeawayEn:
      'Surface pumps physically cannot lift water beyond 7-8m. Install a submersible pump down in the well.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Ouvrir l’atelier Pompes pour simuler ce cas',
    presetButtonLabelEn: 'Open Pump workbench to simulate this case',
  },
  {
    id: 'tuyau-diametre',
    badgeFr: 'Plomberie & Réseaux Industriels',
    badgeEn: 'Piping & Plumbing Engineering',
    titleFr: 'Pourquoi un tuyau trop fin étouffe complètement votre installation',
    titleEn: 'Why an undersized pipe severely chokes flow and destroys pressure',
    situationFr:
      'Un atelier veut transporter un débit de 10 m³/h d’eau sur 100 mètres. Deux options s’affrontent : un tuyau de 25 mm (pas cher à l’achat) ou un tuyau de 50 mm.',
    situationEn:
      'An industrial workshop needs to convey 10 m³/h over 100 meters: 25mm pipe vs 50mm pipe.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Tester avec le petit tuyau de 25 mm',
        actionEn: 'Test with 25mm small pipe',
        explanationFr:
          'L’eau doit circuler à 5,6 m/s (très grande vitesse). La perte de charge calculée par Darcy-Weisbach atteint 85 mètres de colonne d’eau (8,5 bars perdus uniquement en frottements !).',
        explanationEn: 'Flow velocity surges to 5.6 m/s. Head loss reaches a staggering 85 meters of water!',
        resultFr: 'Vitesse = 5,6 m/s | Perte = 85 mCE (Catastrophique)',
        resultEn: 'Velocity = 5.6 m/s | Head loss = 85 m (Unusable)',
      },
      {
        num: '2',
        actionFr: 'Tester avec le tuyau normalisé de 50 mm (diamètre doublé)',
        actionEn: 'Test with 50mm diameter (doubled)',
        explanationFr:
          'La section est multipliée par 4. L’eau s’écoule désormais calmement à 1,4 m/s. La perte de charge s’effondre à seulement 2,6 mètres d’eau !',
        explanationEn: 'Area quadruples; velocity drops to 1.4 m/s. Head loss plummets to just 2.6 meters!',
        resultFr: 'Vitesse = 1,4 m/s | Perte = 2,6 mCE (Parfait)',
        resultEn: 'Velocity = 1.4 m/s | Head loss = 2.6 m (Optimal)',
      },
    ],
    takeawayFr:
      'En doublant simplement le diamètre (de 25 à 50 mm), les frottements ont été divisés par 32 ! L’économie d’électricité sur le moteur rembourse le tuyau plus large dès les premiers mois.',
    takeawayEn:
      'Doubling pipe diameter cuts friction by a factor of 32! Electrical energy savings repay the larger pipe in months.',
    toolId: 'head_loss',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Calculer les pertes dans le solveur de tuyaux',
    presetButtonLabelEn: 'Calculate friction loss in pipe solver',
  },
  {
    id: 'bruit-cavitation',
    badgeFr: 'Diagnostic Atelier & Dépannage',
    badgeEn: 'Workshop Diagnostics & Troubleshooting',
    titleFr: 'Identifier et éliminer un bruit de gravier assourdissant dans une pompe',
    titleEn: 'Diagnose and cure loud gravel rattling noise inside a pump',
    situationFr:
      'Une pompe centrifuge industrielle fonctionne depuis 2 jours mais émet un bruit régulier de cailloux broyés et chauffe anormalement.',
    situationEn:
      'A centrifugal pump makes a loud gravel rattling noise and overheats after 2 days of operation.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Diagnostiquer la cause du bruit',
        actionEn: 'Identify root cause of the noise',
        explanationFr:
          'Il n’y a aucun caillou dans l’eau : ce sont des micro-bulles de vapeur qui implosent à 1 000 m/s contre la roue en métal. C’est la cavitation hydrodynamique.',
        explanationEn: 'No real stones are present: microscopic vapor bubbles collapse violently, pitting the metal.',
        resultFr: 'Diagnostic : Manque de pression à l’aspiration (NPSHa < NPSHr)',
        resultEn: 'Diagnosis: Insufficient suction head (NPSHa < NPSHr)',
      },
      {
        num: '2',
        actionFr: 'Inspecter les 3 coupables classiques',
        actionEn: 'Inspect the 3 usual culprits',
        explanationFr:
          '1. Le filtre d’aspiration est-il colmaté ? 2. Le tuyau d’aspiration est-il trop long ou trop étroit ? 3. La vanne d’aspiration est-elle partiellement fermée ?',
        explanationEn: '1. Clogged suction strainer? 2. Suction line too long or narrow? 3. Suction valve partially closed?',
        resultFr: 'Résultat : La vanne d’aspiration avait été étranglée pour limiter le débit !',
        resultEn: 'Finding: Suction valve was choked to throttle flow rate!',
      },
      {
        num: '3',
        actionFr: 'Appliquer le remède immédiat',
        actionEn: 'Apply the engineering fix',
        explanationFr:
          'Règle d’or en hydraulique : On n’étrangle JAMAIS une vanne à l’aspiration d’une pompe ! Ouvrez la vanne d’aspiration en grand, et réglez le débit UNIQUEMENT avec la vanne de refoulement (après la pompe).',
        explanationEn: 'Never throttle flow on the suction side! Fully open suction valve and throttle exclusively at discharge.',
        resultFr: 'Remède : Vanne aspiration ouverte à 100 %, vanne refoulement réglée',
        resultEn: 'Fix: Suction valve 100% open, discharge valve adjusted',
      },
    ],
    takeawayFr:
      'Le bruit de gravier disparaît instantanément dès que la pression à l’aspiration remonte au-dessus du seuil de cavitation (NPSHa ≥ NPSHr + 0,5 m).',
    takeawayEn:
      'The gravel noise vanishes as soon as suction head clears the cavitation threshold (NPSHa ≥ NPSHr + 0.5 m).',
    toolId: 'npsha',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Calculer la marge de sécurité NPSH',
    presetButtonLabelEn: 'Calculate NPSH safety margin',
  },
  {
    id: 'station-relevage',
    badgeFr: 'Assainissement & Travaux Publics',
    badgeEn: 'Wastewater & Civil Engineering',
    titleFr: 'Dimensionner une station de relevage d’eaux usées pour éviter tout bouchage',
    titleEn: 'Size a wastewater lift pump station ensuring self-cleaning velocity',
    situationFr:
      'Une petite résidence doit évacuer ses eaux usées vers le collecteur municipal situé à 7 mètres de hauteur et 45 mètres de distance. Le débit de pointe calculé est de 15 m³/h.',
    situationEn:
      'A residential building discharges wastewater to a city sewer 7 meters higher and 45 meters away with a 15 m³/h peak flow.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Choisir le diamètre pour garantir l’autocurage',
        actionEn: 'Select pipe diameter for self-cleaning velocity',
        explanationFr:
          'En eaux chargées, la vitesse doit impérativement être comprise entre 0,8 m/s et 1,5 m/s. En dessous de 0,8 m/s, les matières solides se déposent et bouchent le tuyau. Pour 15 m³/h, le diamètre intérieur optimal est 65 mm (DN 65, vitesse = 1,26 m/s).',
        explanationEn: 'Wastewater requires 0.8-1.5 m/s velocity to prevent settling. 15 m³/h in DN 65 yields 1.26 m/s (ideal).',
        resultFr: 'Diamètre retenu = DN 65 (V = 1,26 m/s, autocurage assuré)',
        resultEn: 'Chosen diameter = DN 65 (V = 1.26 m/s, self-cleaning achieved)',
      },
      {
        num: '2',
        actionFr: 'Calculer les pertes de charge totales',
        actionEn: 'Calculate total friction and fitting losses',
        explanationFr:
          'Sur 45 mètres de tuyau PVC (frottement linéaire = 1,8 m) + 1 clapet à boule anti-retour + 2 coudes à 90° (frottement singulier = 1,2 m), la perte de charge totale vaut 3,0 mCE.',
        explanationEn: '45m PVC line (1.8m friction) + check valve and bends (1.2m singular) = 3.0 meters head loss.',
        resultFr: 'Pertes totales hf = 3,0 mCE',
        resultEn: 'Total head loss = 3.0 m',
      },
      {
        num: '3',
        actionFr: 'Calculer la HMT totale requise',
        actionEn: 'Determine total required dynamic head',
        explanationFr:
          'HMT = Dénivelé géométrique (7 m) + Pertes de charge (3 m) = 10 mètres de colonne d’eau.',
        explanationEn: 'Total TDH = 7m static lift + 3m losses = 10 meters water head.',
        resultFr: 'HMT = 10,0 mCE (1,0 bar)',
        resultEn: 'TDH = 10.0 m (1.0 bar)',
      },
      {
        num: '4',
        actionFr: 'Calculer la puissance moteur à installer',
        actionEn: 'Compute required electric motor power',
        explanationFr:
          'Puissance hydraulique P_hyd = ρ·g·Q·H = 1000 × 9,81 × (15/3600) × 10 = 409 W. Avec un rendement de pompe vortex de 55 %, la puissance absorbée est de 745 W. On installe un moteur normalisé de 1,1 kW avec marge de sécurité.',
        explanationEn: 'P_hyd = 409 W. With 55% vortex impeller efficiency, P_shaft = 745 W. Standard motor installed = 1.1 kW.',
        resultFr: 'Moteur électrique conseillé = 1,1 kW triphasé',
        resultEn: 'Recommended motor = 1.1 kW',
      },
    ],
    takeawayFr:
      'Dans les conduites d’assainissement, ne surdimensionnez pas trop le diamètre sous peine de ralentir l’eau en dessous de 0,8 m/s et de provoquer un engorgement par dépôt de graisses et sables.',
    takeawayEn:
      'Never oversize wastewater pipe diameter: dropping below 0.8 m/s causes sediment settlement and severe pipe blockage.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Simuler cette station de relevage',
    presetButtonLabelEn: 'Simulate lift station pump',
  },
  {
    id: 'conduite-forcee-hydro',
    badgeFr: 'Énergie Renouvelable & Hydroélectricité',
    badgeEn: 'Renewable Hydroelectric Power',
    titleFr: 'Concevoir la conduite forcée et estimer la puissance d’une turbine Pelton',
    titleEn: 'Size a hydropower penstock and estimate Pelton turbine electrical output',
    situationFr:
      'Un ruisseau de montagne offre une hauteur de chute brute de 80 mètres et un débit disponible de 35 L/s (0,035 m³/s) sur une pente de 200 mètres de longueur.',
    situationEn:
      'A mountain stream provides 80 meters gross head and 35 L/s flow rate along a 200m penstock slope.',
    difficultyFr: 'Avancé',
    difficultyEn: 'Advanced',
    steps: [
      {
        num: '1',
        actionFr: 'Dimensionner la conduite forcée en acier',
        actionEn: 'Size steel penstock diameter',
        explanationFr:
          'La règle d’or en hydroélectricité est de maintenir les pertes de charge sous 5 % de la chute brute (ici < 4 m). Avec un tuyau acier DN 150 (diamètre 150 mm), la vitesse est de 1,98 m/s et les pertes valent seulement 2,2 m (2,7 % de la chute).',
        explanationEn: 'Keep friction below 5% of gross head (< 4m). A DN 150 steel penstock yields 1.98 m/s with just 2.2m loss (2.7%).',
        resultFr: 'Diamètre = DN 150 | Chute nette = 80 - 2,2 = 77,8 m',
        resultEn: 'Diameter = DN 150 | Net head = 77.8 m',
      },
      {
        num: '2',
        actionFr: 'Calculer la vitesse du jet à la sortie de l’injecteur',
        actionEn: 'Calculate jet velocity from nozzle',
        explanationFr:
          'D’après le théorème de Torricelli : V_jet = √(2 · g · H_nette) = √(2 × 9,81 × 77,8) = 39,1 m/s (soit 140 km/h !).',
        explanationEn: 'Torricelli law: V_jet = √(2·g·H_net) = 39.1 m/s (140 km/h!).',
        resultFr: 'Vitesse d’impact du jet = 39,1 m/s',
        resultEn: 'Jet velocity = 39.1 m/s',
      },
      {
        num: '3',
        actionFr: 'Calculer la puissance électrique produite',
        actionEn: 'Compute net generated electrical power',
        explanationFr:
          'Puissance brute P = ρ·g·Q·H_nette = 1000 × 9,81 × 0,035 × 77,8 = 26,7 kW. Avec un rendement de turbine Pelton de 88 % et de génératrice de 92 % (rendement global 81 %), la puissance électrique injectée est de 21,6 kW.',
        explanationEn: 'Gross power = 26.7 kW. With Pelton (88%) and generator (92%) efficiency (overall 81%), electric output = 21.6 kW.',
        resultFr: 'Puissance électrique utile = 21,6 kW (alimente 15 foyers)',
        resultEn: 'Electric output = 21.6 kW (powers 15 homes)',
      },
    ],
    takeawayFr:
      'Dans une turbine Pelton, la vitesse périphérique de la roue doit être exactement égale à la moitié de la vitesse du jet (u ≈ 0,46 · V_jet) pour capter le maximum absolu d’énergie cinétique.',
    takeawayEn:
      'In a Pelton runner, pitch-line bucket speed must equal approximately half the water jet speed (u ≈ 0.46·c1) for peak energy extraction.',
    toolId: 'bernoulli',
    targetSection: 'turbines',
    presetButtonLabelFr: 'Ouvrir l’atelier Turbines Pelton',
    presetButtonLabelEn: 'Open Pelton turbine solver',
  },
  {
    id: 'ventilation-pitot',
    badgeFr: 'Aéraulique & Chauffage / Climatisation',
    badgeEn: 'HVAC & Duct Flow Measurement',
    titleFr: 'Mesurer le débit d’une gaine de ventilation avec un tube de Pitot',
    titleEn: 'Measure air duct flow rate using a Pitot tube differential pressure gauge',
    situationFr:
      'Un technicien doit contrôler le débit d’air extrait dans une gaine circulaire de 400 mm de diamètre. Son micromanomètre raccordé au tube de Pitot mesure une pression dynamique de 145 Pascals.',
    situationEn:
      'A technician measures 145 Pa dynamic pressure with a Pitot tube inside a 400mm circular ventilation duct.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Calculer la masse volumique réelle de l’air',
        actionEn: 'Determine actual air density',
        explanationFr:
          'À 20°C et à la pression atmosphérique normale (1013 hPa), la masse volumique de l’air sec est de ρ = 1,204 kg/m³.',
        explanationEn: 'At 20°C and 1013 hPa, dry air density is ρ = 1.204 kg/m³.',
        resultFr: 'Densité air ρ = 1,20 kg/m³',
        resultEn: 'Air density = 1.20 kg/m³',
      },
      {
        num: '2',
        actionFr: 'Convertir la pression dynamique en vitesse d’air',
        actionEn: 'Convert dynamic pressure to air velocity',
        explanationFr:
          'L’équation de Bernoulli donne : V = √(2 · Δp / ρ) = √(2 × 145 / 1,204) = 15,52 m/s.',
        explanationEn: 'Bernoulli relation: V = √(2·Δp / ρ) = √(2 × 145 / 1.204) = 15.52 m/s.',
        resultFr: 'Vitesse de l’air V = 15,5 m/s',
        resultEn: 'Air velocity = 15.5 m/s',
      },
      {
        num: '3',
        actionFr: 'Intégrer sur la section de gaine pour obtenir le débit',
        actionEn: 'Integrate across duct area for volume flow',
        explanationFr:
          'Section de gaine S = π · (0,40)² / 4 = 0,1257 m². Le débit volumique vaut Q = S · V = 0,1257 × 15,52 = 1,95 m³/s, soit 7 020 m³/h.',
        explanationEn: 'Duct area S = 0.1257 m². Flow rate Q = S × V = 1.95 m³/s = 7,020 m³/h.',
        resultFr: 'Débit volumique Q = 7 020 m³/h',
        resultEn: 'Volume flow = 7,020 m³/h',
      },
    ],
    takeawayFr:
      'Le tube de Pitot mesure la pression totale au nez et la pression statique sur les côtés : leur différence (pression dynamique) permet de déduire la vitesse exacte sans aucune pièce mobile.',
    takeawayEn:
      'Pitot tube subtracts static pressure from total stagnation pressure: the dynamic difference provides exact flow speed with zero moving parts.',
    toolId: 'pitot',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Calculer dans le solveur Tube de Pitot',
    presetButtonLabelEn: 'Open Pitot solver',
  },
  {
    id: 'echangeur-boucle-fermee',
    badgeFr: 'Génie Climatique & Industrie',
    badgeEn: 'HVAC & Industrial Cooling Loops',
    titleFr: 'Calculer une boucle fermée de refroidissement sans erreur de hauteur géométrique',
    titleEn: 'Size a closed-loop chilled water cooling circuit without static head confusion',
    situationFr:
      'Une usine possède un circuit fermé d’eau glacée qui monte au 4e étage (15 mètres de haut) pour traverser des climatiseurs puis redescend au sous-sol à la pompe. Débit : 20 m³/h.',
    situationEn:
      'A closed chilled-water loop climbs 15m to rooftop air handlers and returns down to the basement pump at 20 m³/h.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Comprendre la règle des circuits fermés (H_g = 0)',
        actionEn: 'Apply closed-loop balance (Static lift = 0)',
        explanationFr:
          'Piège classique de débutant ! Dans un circuit fermé plein d’eau, le poids de la colonne d’eau qui redescend pousse exactement autant que la colonne qui monte. La hauteur géométrique à vaincre est donc STRICTEMENT NULLE (0 m) !',
        explanationEn: 'Classic trap: in a full closed loop, falling return water balances rising supply water. Net static elevation lift is ZERO (0 m)!',
        resultFr: 'Hauteur statique Hg = 0 m (même à 15 m de haut !)',
        resultEn: 'Static lift = 0 m (even at 15m building height!)',
      },
      {
        num: '2',
        actionFr: 'Additionner uniquement les frottements du réseau et des échangeurs',
        actionEn: 'Sum pipe friction and heat exchanger pressure drops',
        explanationFr:
          'La pompe doit uniquement vaincre les frottements : 120 m de tuyau DN 65 (3,2 mCE) + pertes de l’échangeur à plaques (4,5 mCE) + vannes d’équilibrage (2,3 mCE) = 10 mCE.',
        explanationEn: 'Pump only fights friction: 120m DN 65 pipe (3.2 m) + plate heat exchanger (4.5 m) + balancing valves (2.3 m) = 10 m.',
        resultFr: 'HMT requise = 10,0 mCE (1,0 bar)',
        resultEn: 'Required TDH = 10.0 m (1.0 bar)',
      },
      {
        num: '3',
        actionFr: 'Vérifier la pression de gonflage du vase d’expansion',
        actionEn: 'Check expansion vessel static fill pressure',
        explanationFr:
          'Même si la pompe n’a pas à monter l’eau statiquement, il faut maintenir au moins 0,5 bar au point le plus haut (15 m) pour éviter les bulles d’air. On gonfle donc le circuit au repos à 1,5 + 0,5 = 2,0 bars au sous-sol.',
        explanationEn: 'Pressurize static cold fill at basement to 2.0 bar so rooftop pressure remains positive (+0.5 bar).',
        resultFr: 'Pression de remplissage à froid = 2,0 bars',
        resultEn: 'Cold static fill pressure = 2.0 bar',
      },
    ],
    takeawayFr:
      'En boucle fermée (chauffage, climatisation, refroidissement de machine), n’ajoutez JAMAIS la hauteur du bâtiment à la HMT de la pompe : l’eau qui redescend aide celle qui monte !',
    takeawayEn:
      'Never add building elevation to pump head in a sealed closed-loop system—gravity on the return side cancels supply lift completely.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Calculer une boucle fermée',
    presetButtonLabelEn: 'Calculate closed loop',
  },
  {
    id: 'air-comprime-atelier',
    badgeFr: 'Pneumatique & Gaz Compressibles',
    badgeEn: 'Industrial Compressed Air Networks',
    titleFr: 'Éviter la chute de pression sur un réseau d’air comprimé en atelier',
    titleEn: 'Prevent pressure starvation across a factory compressed air header',
    situationFr:
      'Un atelier alimente des outils pneumatiques sous 7 bars avec un compresseur débitant 120 Nm³/h d’air. Une conduite en acier de 60 mètres relie le compresseur aux postes de travail.',
    situationEn:
      'A workshop supplies pneumatic tools at 7 bar with 120 Nm³/h compressed air across a 60m steel header.',
    difficultyFr: 'Avancé',
    difficultyEn: 'Advanced',
    steps: [
      {
        num: '1',
        actionFr: 'Convertir le débit normé (Nm³/h) en débit réel comprimé',
        actionEn: 'Convert normal flow (Nm³/h) to pressurized actual flow',
        explanationFr:
          'L’air à 7 bars relatifs (8 bars absolus) occupe 8 fois moins de volume qu’à l’air libre ! Le débit réel qui circule dans le tuyau est donc de 120 / 8 = 15 m³/h.',
        explanationEn: 'Air at 7 barg (8 bara) compresses into 1/8th volume: actual pipe flow = 120 / 8 = 15 m³/h.',
        resultFr: 'Débit réel comprimé = 15 m³/h (ρ ≈ 9,6 kg/m³)',
        resultEn: 'Actual compressed flow = 15 m³/h (ρ ≈ 9.6 kg/m³)',
      },
      {
        num: '2',
        actionFr: 'Respecter la limite de vitesse de l’air (V < 10 m/s)',
        actionEn: 'Keep compressed air velocity under 10 m/s',
        explanationFr:
          'Dans l’air comprimé, au-delà de 10-12 m/s les frottements et le bruit augmentent fortement. Avec un tube DN 25 (diamètre intérieur 27 mm), la vitesse vaut 7,3 m/s : parfait.',
        explanationEn: 'In DN 25 tubing (27mm ID), air velocity is 7.3 m/s—comfortably below the 10 m/s acoustic/loss threshold.',
        resultFr: 'Diamètre conseillé = DN 25 (V = 7,3 m/s)',
        resultEn: 'Recommended pipe = DN 25 (V = 7.3 m/s)',
      },
      {
        num: '3',
        actionFr: 'Vérifier la chute de pression maximale (Δp < 0,1 bar)',
        actionEn: 'Verify allowable pressure drop (Δp < 0.1 bar)',
        explanationFr:
          'Le calcul donne une perte de charge linéaire de 0,06 bar sur 60 m. En bouclant la conduite en anneau fermé tout autour de l’atelier (principe Hardy-Cross !), l’air arrive des deux côtés et la perte est divisée par 4 (0,015 bar).',
        explanationEn: 'Straight run drops 0.06 bar. Closing the loop into an industrial ring main feeds tools from both sides, cutting pressure drop by 4x!',
        resultFr: 'Chute en anneau bouclé = 0,015 bar (Optimal)',
        resultEn: 'Ring-main pressure drop = 0.015 bar (Optimal)',
      },
    ],
    takeawayFr:
      'Toujours boucler les tuyaux d’air comprimé en anneau tout autour de l’atelier : cela divise les pertes de pression par 4 et garantit la même pression à toutes les machines.',
    takeawayEn:
      'Always pipe workshop compressed air in a closed ring loop—it feeds outlets from both directions and slashes pressure drop by 75%.',
    toolId: 'compressible',
    targetSection: 'networks',
    presetButtonLabelFr: 'Calculer réseau ou gaz compressible',
    presetButtonLabelEn: 'Open compressible / network solver',
  },
  {
    id: 'irrigation-goutte',
    badgeFr: 'Hydraulique Agricole & Solaire',
    badgeEn: 'Agricultural Drip Irrigation',
    titleFr: 'Alimenter un champ en goutte-à-goutte depuis une réserve surélevée',
    titleEn: 'Design a gravity-plus-pump agricultural drip irrigation network',
    situationFr:
      'Une cuve de 20 000 L située au niveau du sol doit arroser un verger via 200 mètres de rampe polyéthylène (PE) nécessitant un débit total de 4 m³/h et une pression régulière de 1,5 bar aux goutteurs.',
    situationEn:
      'A ground-level 20,000 L tank supplies an orchard through 200m of PE line requiring 4 m³/h at 1.5 bar emitter pressure.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Estimer la perte du filtre à tamis + tuyau PE 40 mm',
        actionEn: 'Estimate screen filter and 40mm PE pipe loss',
        explanationFr:
          'Un tuyau PE de 40 mm (ID ≈ 35 mm) sur 200 m à 4 m³/h engendre 6,5 mCE de pertes de charge. Ajoutez 3 mCE pour le filtre à disques anti-colmatage (indispensable en goutte-à-goutte) : total frottements = 9,5 mCE.',
        explanationEn: '200m of 35mm ID PE pipe loses 6.5m; disk filter adds 3.0m when partially soiled = 9.5m total friction.',
        resultFr: 'Pertes tuyau + filtre = 9,5 mCE',
        resultEn: 'Pipe + filter head loss = 9.5 m',
      },
      {
        num: '2',
        actionFr: 'Ajouter la pression minimale de fonctionnement des goutteurs',
        actionEn: 'Add emitter operating pressure requirement',
        explanationFr:
          'Les goutteurs autorégulants demandent 1,5 bar (soit 15 mètres d’eau). Total HMT à fournir = 9,5 m + 15 m = 24,5 mCE.',
        explanationEn: 'Pressure-compensating drippers require 1.5 bar (15m). Total pump head = 9.5m + 15m = 24.5m.',
        resultFr: 'HMT pompe requise = 25 mCE (2,5 bars)',
        resultEn: 'Required pump head = 25 m (2.5 bar)',
      },
      {
        num: '3',
        actionFr: 'Calculer la puissance électrique solaire nécessaire',
        actionEn: 'Calculate required solar pump wattage',
        explanationFr:
          'Puissance hydraulique = 1000 × 9,81 × (4/3600) × 25 = 272 W. Avec un rendement pompe de 50 %, il faut seulement un groupe moto-pompe solaire de 550 W (2 panneaux solaires).',
        explanationEn: 'Hydraulic power = 272 W. At 50% small pump efficiency, a 550 W solar pump handles the entire orchard.',
        resultFr: 'Puissance pompe = 550 W (2 panneaux solaires)',
        resultEn: 'Pump power = 550 W (2 solar panels)',
      },
    ],
    takeawayFr:
      'En irrigation agricole, prévoyez toujours 3 à 5 mCE de marge dans vos calculs pour compenser l’encrassement progressif des filtres entre deux nettoyages.',
    takeawayEn:
      'Always budget 3-5 meters of extra head in irrigation designs to accommodate gradual screen filter fouling between cleanings.',
    toolId: 'head_loss',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Simuler cette conduite d’irrigation',
    presetButtonLabelEn: 'Simulate irrigation pipe',
  },
  {
    id: 'siphon-vidange',
    badgeFr: 'Gravité & Génie des Procédés',
    badgeEn: 'Gravity Siphoning & Tank Draining',
    titleFr: 'Vidanger un bassin par siphon gravitaire sans jamais désamorcer au sommet',
    titleEn: 'Drain an upper basin via gravity siphon without losing prime at the crest',
    situationFr:
      'On veut vider un grand bassin par-dessus une digue de 3,5 mètres de hauteur à l’aide d’un simple tuyau en siphon descendant jusqu’à 6 mètres plus bas dans un canal de rejet, sans aucune pompe.',
    situationEn:
      'Drain a basin over a 3.5m embankment crest down to an outlet 6m lower using a passive gravity siphon.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Vérifier la hauteur maximale de franchissement (règle du vide)',
        actionEn: 'Check maximum crest elevation (vacuum limit)',
        explanationFr:
          'Tout comme une pompe d’aspiration, l’atmosphère ne peut pas pousser l’eau à plus de 10,3 mètres théoriques (et ~7 mètres en pratique avant cavitation). Ici le sommet est à 3,5 m : le siphon passe sans difficulté !',
        explanationEn: 'Atmospheric pressure supports max ~7m practical crest height before vacuum boiling. At 3.5m crest, the siphon works safely.',
        resultFr: 'Sommet 3,5 m < 7 m limite : Siphon réalisable',
        resultEn: '3.5m crest < 7m limit: Feasible siphon',
      },
      {
        num: '2',
        actionFr: 'Vérifier la pression absolue au point haut du tuyau',
        actionEn: 'Verify absolute pressure at siphon apex',
        explanationFr:
          'Au sommet (+3,5 m au-dessus du bassin), la pression chute de 0,35 bar sous la pression atmosphérique, soit 0,65 bar absolu. C’est bien au-dessus de la pression de vapeur de l’eau froide (0,023 bar) : aucune cavitation.',
        explanationEn: 'Apex pressure drops to 0.65 bar absolute—comfortably above cold water vapor pressure (0.023 bar), avoiding vapor lock.',
        resultFr: 'Pression absolue au sommet = 0,65 bar (Sûr)',
        resultEn: 'Apex pressure = 0.65 bara (Safe)',
      },
      {
        num: '3',
        actionFr: 'Calculer la vitesse de vidange par Bernoulli',
        actionEn: 'Compute siphon discharge speed via Bernoulli',
        explanationFr:
          'La force motrice est uniquement le dénivelé entre la surface du bassin et la sortie du tuyau (Δz = 6 m). Avec 30 % de pertes de charge dans le tuyau, l’eau sort à environ 8,2 m/s selon Torricelli modifié.',
        explanationEn: 'Driving head is vertical drop from basin surface to outlet (Δz = 6m). Accounting for 30% pipe friction yields ~8.2 m/s outlet flow.',
        resultFr: 'Écoulement autonome continu sans électricité !',
        resultEn: 'Continuous passive drain with zero electricity!',
      },
    ],
    takeawayFr:
      'Pour qu’un siphon fonctionne, il faut le remplir d’eau au départ (amorçage), que sa sortie soit PLUS BASSE que le niveau d’eau du bassin, et que la bosse ne dépasse jamais 7 mètres de hauteur.',
    takeawayEn:
      'A passive siphon requires initial priming, an outlet lower than the source surface, and a crest height strictly under 7 meters.',
    toolId: 'bernoulli',
    targetSection: 'lab',
    presetButtonLabelFr: 'Tester Bernoulli sur le Banc 1D',
    presetButtonLabelEn: 'Test Bernoulli in 1D Lab',
  },
];

export interface TutorialQuizQuestion {
  id: string;
  questionFr: string;
  questionEn: string;
  optionsFr: string[];
  optionsEn: string[];
  correctIdx: number;
  explanationFr: string;
  explanationEn: string;
}

export const TUTORIAL_SELF_CHECK_QUIZ: TutorialQuizQuestion[] = [
  {
    id: 'quiz-diameter',
    questionFr: 'Si vous doublez le diamètre d’un tuyau pour un même débit d’eau, les pertes de charge (frottements) sont :',
    questionEn: 'If you double a pipe diameter for the same flow rate, friction head losses are:',
    optionsFr: [
      'Divisées par 2 seulement',
      'Divisées par environ 32 (gain énorme !)',
      'Multipliées par 2',
    ],
    optionsEn: [
      'Halved (divided by 2)',
      'Divided by roughly 32 (massive energy saving!)',
      'Doubled',
    ],
    correctIdx: 1,
    explanationFr: 'Exact ! Selon la loi de Darcy-Weisbach, la perte varie selon 1 / D⁵ : doubler le diamètre divise les pertes par 2⁵ = 32.',
    explanationEn: 'Correct! Friction loss scales inversely with D^5, so doubling pipe size slashes losses by a factor of 32.',
  },
  {
    id: 'quiz-suction-valve',
    questionFr: 'Votre pompe débite trop et vous voulez réduire le débit avec une vanne. Laquelle devez-vous fermer partiellement ?',
    questionEn: 'Your pump delivers too much flow and you want to throttle it with a valve. Which valve do you adjust?',
    optionsFr: [
      'La vanne d’entrée (aspiration avant la pompe)',
      'La vanne de sortie (refoulement après la pompe)',
      'Peu importe, c’est identique',
    ],
    optionsEn: [
      'The suction valve before the pump inlet',
      'The discharge valve after the pump outlet',
      'Either one gives the exact same result',
    ],
    correctIdx: 1,
    explanationFr: 'Bravo ! On ne ferme JAMAIS la vanne à l’aspiration sous peine de faire chuter le NPSHa et de détruire la pompe par cavitation. Réglez toujours au refoulement.',
    explanationEn: 'Spot on! Never throttle suction lines or NPSHa drops and cavitation destroys the rotor. Always throttle on the discharge side.',
  },
  {
    id: 'quiz-closed-loop',
    questionFr: 'Dans un circuit de chauffage fermé (boucle étanche montant à 20 m d’altitude), quelle hauteur statique la pompe doit-elle vaincre ?',
    questionEn: 'In a sealed closed-loop heating circuit rising 20m up a building, what static elevation lift must the pump overcome?',
    optionsFr: [
      '20 mètres (2 bars)',
      '40 mètres (aller + retour)',
      '0 mètre : l’eau qui redescend équilibre celle qui monte !',
    ],
    optionsEn: [
      '20 meters (2 bar)',
      '40 meters (supply + return)',
      '0 meters: falling return water completely balances rising water!',
    ],
    correctIdx: 2,
    explanationFr: 'Parfait ! En boucle fermée pleine, la gravité sur la colonne descendante compense la colonne montante. La pompe ne combat que les frottements.',
    explanationEn: 'Exactly right! Gravity balances both sides of a filled closed loop, so the pump fights pipe and radiator friction only.',
  },
  {
    id: 'quiz-gravel-noise',
    questionFr: 'Une pompe émet un bruit de gravier ou de cailloux broyés alors qu’il n’y a aucune pierre dans l’eau. De quoi s’agit-il ?',
    questionEn: 'A pump rattles loudly like grinding gravel even though the water is perfectly clean. What is happening?',
    optionsFr: [
      'De la cavitation : des bulles de vapeur implosent sur la roue',
      'Un roulement trop huilé',
      'Un régime laminaire trop calme',
    ],
    optionsEn: [
      'Cavitation: vapor bubbles boiling and violently imploding on the impeller',
      'Excess bearing grease',
      'Smooth laminar flow',
    ],
    correctIdx: 0,
    explanationFr: 'Tout juste ! C’est la signature sonore typique de la cavitation (NPSHa insuffisant). Il faut augmenter la pression à l’entrée de la pompe.',
    explanationEn: 'Correct! That unmistakable rattling sound is cavitation vapor bubble implosion eroding the impeller.',
  },
  {
    id: 'quiz-reynolds',
    questionFr: 'Lorsque le nombre de Reynolds (Re) est inférieur à 2 300, comment s’écoule le fluide ?',
    questionEn: 'When the Reynolds number (Re) is below 2,300, how does fluid behave?',
    optionsFr: [
      'En régime laminaire : calme, fluide et en couches parallèles sans mélange',
      'En régime supersonique avec ondes de choc',
      'En régime turbulent très agité',
    ],
    optionsEn: [
      'Laminar flow: calm, orderly parallel fluid layers with zero cross-mixing',
      'Supersonic shock flow',
      'Highly agitated turbulent swirling flow',
    ],
    correctIdx: 0,
    explanationFr: 'Bien vu ! Sous Re = 2 300, les forces de viscosité stabilisent l’écoulement en filets réguliers et parallèles (comme l’huile ou un mince filet d’eau calme).',
    explanationEn: 'Well done! Below Re = 2,300, viscosity keeps fluid layers gliding smoothly parallel to one another.',
  },
];
