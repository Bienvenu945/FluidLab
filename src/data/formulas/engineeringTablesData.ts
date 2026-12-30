export type EngineeringTableId =
  | 'roughness'
  | 'singular_losses'
  | 'dimensionless'
  | 'fluids_si'
  | 'standards';

export interface EngineeringTableMeta {
  id: EngineeringTableId;
  title: string;
  subtitle: string;
  sourceSummary: string;
}

export interface PipeRoughnessRow {
  id: string;
  material: string;
  roughnessMmLabel: string;
  roughnessMmNumeric: number;
  roughnessMetersLabel: string;
  regimeNote: string;
  standardOrSource: string;
}

export interface SingularLossRow {
  id: string;
  component: string;
  geometryOrCondition: string;
  kNominal: number;
  kRange: string;
  formulaLatex: string;
  source: string;
}

export interface DimensionlessNumberRow {
  id: string;
  name: string;
  symbolLatex: string;
  formulaLatex: string;
  physicalRatio: string;
  criticalThreshold: string;
  domain: string;
}

export interface FluidThermophysicalRow {
  id: string;
  fluid: string;
  phase: 'Liquide' | 'Gaz';
  temperatureC: number;
  densityKgM3: number;
  dynamicViscosityLabel: string;
  dynamicViscosityNumeric: number;
  kinematicViscosityLabel: string;
  vaporOrSoundLabel: string;
  source: string;
}

export interface EngineeringStandardRow {
  id: string;
  code: string;
  organization: string;
  domain: string;
  scopeAndEquations: string;
  applicationInFluidLab: string;
}

export const ENGINEERING_TABLES_CATALOG: EngineeringTableMeta[] = [
  {
    id: 'roughness',
    title: 'Rugosité absolue des conduites ($\\varepsilon$)',
    subtitle: 'Valeurs de référence SI pour Darcy–Weisbach et Colebrook–White ($\\varepsilon/D$)',
    sourceSummary: 'Moody (1944), White (8e éd.), Idelchik, EN 805',
  },
  {
    id: 'singular_losses',
    title: 'Coefficients de pertes singulières ($K$ ou $\\zeta$)',
    subtitle: 'Singularités locales $\\Delta h_s = K\\,\\frac{v^2}{2g}$ — coudes, vannes, tés et élargissements',
    sourceSummary: 'Idelchik (Handbook of Hydraulic Resistance), Miller (Internal Flow Systems), Çengel',
  },
  {
    id: 'dimensionless',
    title: 'Nombres adimensionnels de la mécanique des fluides',
    subtitle: 'Critères de similitude dynamique, turbulence, compressibilité et cavitation',
    sourceSummary: 'Buckingham–Vaschy, White, Landau & Lifchitz (Tome 6), Cordier',
  },
  {
    id: 'fluids_si',
    title: 'Propriétés thermophysiques de référence (SI)',
    subtitle: 'Masse volumique $\\rho$, viscosités $\\mu$ et $\\nu$, tension de vapeur $p_v$ ou célérité $c$',
    sourceSummary: 'NIST Chemistry WebBook, IAPWS-95, ISO 1217',
  },
  {
    id: 'standards',
    title: 'Normes internationales & manuels d’ingénierie',
    subtitle: 'Référentiel normatif ISO / CEI / API / EN utilisé pour les essais et vérifications',
    sourceSummary: 'ISO/TC 30, ISO/TC 115, CEI 60193, API 610 / 617, EN 805',
  },
];

export const PIPE_ROUGHNESS_TABLE: PipeRoughnessRow[] = [
  {
    id: 'rug_glass',
    material: 'Verre, cuivre, laiton étiré, acier inoxydable poli',
    roughnessMmLabel: '$0{,}0015\\text{ mm}$',
    roughnessMmNumeric: 0.0015,
    roughnessMetersLabel: '$1{,}5\\times 10^{-6}\\text{ m}$',
    regimeNote: 'Conduite hydrauliquement lisse sur large plage de $Re$',
    standardOrSource: 'Moody (1944) ; White Ch. 6',
  },
  {
    id: 'rug_pvc_pehd',
    material: 'PVC pression, PEHD extrudé, PEX',
    roughnessMmLabel: '$0{,}003\\text{–}0{,}010\\text{ mm}$',
    roughnessMmNumeric: 0.005,
    roughnessMetersLabel: '$5{,}0\\times 10^{-6}\\text{ m}$',
    regimeNote: 'Valeur de calcul courant : $\\varepsilon = 0{,}005\\text{ mm}$ (neuf)',
    standardOrSource: 'EN 805 ; Çengel Ch. 8',
  },
  {
    id: 'rug_steel_new',
    material: 'Acier commercial sans soudure (neuf)',
    roughnessMmLabel: '$0{,}045\\text{ mm}$',
    roughnessMmNumeric: 0.045,
    roughnessMetersLabel: '$4{,}5\\times 10^{-5}\\text{ m}$',
    regimeNote: 'Référence industrielle standard tuyauterie process',
    standardOrSource: 'Moody (1944) ; ASME B36.10',
  },
  {
    id: 'rug_steel_welded',
    material: 'Acier soudé en service modéré (légère oxydation)',
    roughnessMmLabel: '$0{,}10\\text{–}0{,}20\\text{ mm}$',
    roughnessMmNumeric: 0.15,
    roughnessMetersLabel: '$1{,}5\\times 10^{-4}\\text{ m}$',
    regimeNote: 'Inclut tolérance de joints soudés et vieillissement initial',
    standardOrSource: 'Idelchik § 2 ; Miller Ch. 8',
  },
  {
    id: 'rug_galv',
    material: 'Acier galvanisé',
    roughnessMmLabel: '$0{,}15\\text{ mm}$',
    roughnessMmNumeric: 0.15,
    roughnessMetersLabel: '$1{,}5\\times 10^{-4}\\text{ m}$',
    regimeNote: 'Réseaux incendie, eau sanitaire et air comprimé',
    standardOrSource: 'Moody (1944) ; White Ch. 6',
  },
  {
    id: 'rug_ductile_lined',
    material: 'Fonte ductile revêtue ciment / bitume (neuve)',
    roughnessMmLabel: '$0{,}03\\text{–}0{,}10\\text{ mm}$',
    roughnessMmNumeric: 0.05,
    roughnessMetersLabel: '$5{,}0\\times 10^{-5}\\text{ m}$',
    regimeNote: 'Adduction d’eau potable grand diamètre',
    standardOrSource: 'EN 805 ; EN 545',
  },
  {
    id: 'rug_cast_iron_new',
    material: 'Fonte grise brute non revêtue (neuve)',
    roughnessMmLabel: '$0{,}26\\text{ mm}$',
    roughnessMmNumeric: 0.26,
    roughnessMetersLabel: '$2{,}6\\times 10^{-4}\\text{ m}$',
    regimeNote: 'Transition rapide vers le régime pleinement rugueux',
    standardOrSource: 'Moody (1944) ; Comolet T.2',
  },
  {
    id: 'rug_cast_iron_old',
    material: 'Fonte ancienne entartrée / tuberculée',
    roughnessMmLabel: '$1{,}0\\text{–}3{,}0\\text{ mm}$',
    roughnessMmNumeric: 1.5,
    roughnessMetersLabel: '$1{,}5\\times 10^{-3}\\text{ m}$',
    regimeNote: 'Forte augmentation de $f$ dès $Re > 10^4$',
    standardOrSource: 'Idelchik ; Karassik Ch. 2',
  },
  {
    id: 'rug_concrete_smooth',
    material: 'Béton centrifugé lisse / coffrage métallique',
    roughnessMmLabel: '$0{,}30\\text{ mm}$',
    roughnessMmNumeric: 0.3,
    roughnessMetersLabel: '$3{,}0\\times 10^{-4}\\text{ m}$',
    regimeNote: 'Collecteurs gravitaires et galeries hydroélectriques',
    standardOrSource: 'White Ch. 6 ; Grévesse',
  },
  {
    id: 'rug_concrete_rough',
    material: 'Béton ordinaire brut / brossé',
    roughnessMmLabel: '$1{,}0\\text{–}3{,}0\\text{ mm}$',
    roughnessMmNumeric: 2.0,
    roughnessMetersLabel: '$2{,}0\\times 10^{-3}\\text{ m}$',
    regimeNote: 'Canaux ouverts et buses d’assainissement ($K_s \\approx 65\\text{–}75$)',
    standardOrSource: 'Chow (Open-Channel Hydraulics)',
  },
  {
    id: 'rug_riveted',
    material: 'Acier riveté (conduites forcées anciennes)',
    roughnessMmLabel: '$0{,}9\\text{–}9{,}0\\text{ mm}$',
    roughnessMmNumeric: 3.0,
    roughnessMetersLabel: '$3{,}0\\times 10^{-3}\\text{ m}$',
    regimeNote: 'Régime quadratique pur indépendant de $Re$',
    standardOrSource: 'Moody (1944)',
  },
  {
    id: 'rug_rock',
    material: 'Galerie excavée au rocher (non revêtue)',
    roughnessMmLabel: '$50\\text{–}300\\text{ mm}$',
    roughnessMmNumeric: 150,
    roughnessMetersLabel: '$1{,}5\\times 10^{-1}\\text{ m}$',
    regimeNote: 'Utiliser $D_h = 4A/P_m$ et vérifier $\\varepsilon/D_h < 0{,}05$',
    standardOrSource: 'Grévesse ; Idelchik',
  },
];

export const SINGULAR_LOSSES_TABLE: SingularLossRow[] = [
  {
    id: 'sing_inlet_reentrant',
    component: 'Entrée de réservoir saillante (Borda)',
    geometryOrCondition: 'Tube pénétrant dans la paroi ($L/D > 0{,}5$)',
    kNominal: 0.8,
    kRange: '$0{,}78\\text{–}1{,}0$',
    formulaLatex: 'K \\approx 0{,}8\\text{ (arête vive)}',
    source: 'White Ch. 6 ; Idelchik § 3',
  },
  {
    id: 'sing_inlet_sharp',
    component: 'Entrée affleurante à arête vive',
    geometryOrCondition: 'Raccordement plan perpendiculaire ($r/D = 0$)',
    kNominal: 0.5,
    kRange: '$0{,}50$',
    formulaLatex: 'K = 0{,}50',
    source: 'Çengel Ch. 8 ; Comolet',
  },
  {
    id: 'sing_inlet_bellmouth',
    component: 'Entrée profilée en pavillon (convergent)',
    geometryOrCondition: 'Rayon de raccordement $r/D \\ge 0{,}15$',
    kNominal: 0.04,
    kRange: '$0{,}03\\text{–}0{,}05$',
    formulaLatex: 'K \\approx 0{,}04\\text{ pour }r/D \\ge 0{,}15',
    source: 'Miller Ch. 9 ; White Ch. 6',
  },
  {
    id: 'sing_exit',
    component: 'Sortie noyée dans un grand réservoir',
    geometryOrCondition: 'Perte totale d’énergie cinétique ($v_2 \\to 0$)',
    kNominal: 1.0,
    kRange: '$1{,}00$',
    formulaLatex: 'K = \\alpha \\approx 1{,}0\\text{ (turbulent)}',
    source: 'Comolet T.2 ; Çengel Ch. 8',
  },
  {
    id: 'sing_elbow_90_miter',
    component: 'Coude brusque à $90^\\circ$ (sans aubes)',
    geometryOrCondition: 'Changement de direction à angle vif',
    kNominal: 1.1,
    kRange: '$1{,}05\\text{–}1{,}20$',
    formulaLatex: 'K \\approx 1{,}10',
    source: 'Idelchik § 6 ; White Ch. 6',
  },
  {
    id: 'sing_elbow_90_smooth',
    component: 'Coude lisse à $90^\\circ$ ($R/D = 1{,}5$)',
    geometryOrCondition: 'Coude soudé ou bridé grand rayon',
    kNominal: 0.25,
    kRange: '$0{,}20\\text{–}0{,}30$',
    formulaLatex: 'K_{90} \\approx 0{,}25\\text{ (brides)}',
    source: 'Miller Ch. 9 ; Çengel Ch. 8',
  },
  {
    id: 'sing_elbow_45',
    component: 'Coude lisse à $45^\\circ$ ($R/D = 1{,}5$)',
    geometryOrCondition: 'Déviation modérée à brides',
    kNominal: 0.16,
    kRange: '$0{,}14\\text{–}0{,}20$',
    formulaLatex: 'K_{45} \\approx 0{,}16',
    source: 'Çengel Ch. 8 ; Idelchik',
  },
  {
    id: 'sing_tee_run',
    component: 'Té de dérivation — passage direct',
    geometryOrCondition: 'Flux principal aligné ($Q_{\\text{dér}} / Q \\approx 0{,}3$)',
    kNominal: 0.2,
    kRange: '$0{,}15\\text{–}0{,}40$',
    formulaLatex: 'K_{\\text{direct}} \\approx 0{,}20',
    source: 'Idelchik § 7 ; Miller Ch. 13',
  },
  {
    id: 'sing_tee_branch',
    component: 'Té de dérivation — branche latérale à $90^\\circ$',
    geometryOrCondition: 'Division symétrique vers piquage',
    kNominal: 1.0,
    kRange: '$0{,}90\\text{–}1{,}50$',
    formulaLatex: 'K_{\\text{branche}} \\approx 1{,}0\\text{–}1{,}5',
    source: 'Idelchik § 7 ; Çengel Ch. 8',
  },
  {
    id: 'sing_valve_gate',
    component: 'Vanne à opercule (ouverte $100\\,\\%$)',
    geometryOrCondition: 'Passage intégral sans rétrécissement notable',
    kNominal: 0.17,
    kRange: '$0{,}15\\text{–}0{,}25$',
    formulaLatex: 'K_{\\text{opercule}} \\approx 0{,}17\\text{ (}50\\,\\%\\text{ : }K \\approx 2{,}1\\text{)}',
    source: 'Karassik ; Çengel Ch. 8',
  },
  {
    id: 'sing_valve_butterfly',
    component: 'Vanne papillon (ouverte $100\\,\\%$)',
    geometryOrCondition: 'Disque centré parallèle au flux ($\\theta = 0^\\circ$)',
    kNominal: 0.45,
    kRange: '$0{,}30\\text{–}0{,}60$',
    formulaLatex: 'K_{\\text{papillon}} \\approx 0{,}45',
    source: 'Miller Ch. 14 ; Idelchik § 9',
  },
  {
    id: 'sing_valve_globe',
    component: 'Vanne à soupape / globe (ouverte $100\\,\\%$)',
    geometryOrCondition: 'Double changement de direction interne',
    kNominal: 9.0,
    kRange: '$6{,}0\\text{–}10{,}0$',
    formulaLatex: 'K_{\\text{soupape}} \\approx 9{,}0',
    source: 'Çengel Ch. 8 ; White Ch. 6',
  },
  {
    id: 'sing_check_swing',
    component: 'Clapet anti-retour à battant',
    geometryOrCondition: 'Ouverture complète à vitesse nominale',
    kNominal: 2.0,
    kRange: '$1{,}8\\text{–}2{,}5$',
    formulaLatex: 'K_{\\text{clapet}} \\approx 2{,}0',
    source: 'Karassik Ch. 2 ; Çengel Ch. 8',
  },
  {
    id: 'sing_borda_carnot',
    component: 'Élargissement brusque (Borda–Carnot)',
    geometryOrCondition: 'Rapport des sections $\\beta^2 = A_1 / A_2 = (d/D)^2$',
    kNominal: 0.56,
    kRange: '$\\left(1 - A_1/A_2\\right)^2$',
    formulaLatex: 'K_1 = \\left(1 - \\frac{A_1}{A_2}\\right)^2',
    source: 'Comolet T.2 ; White Ch. 6',
  },
];

export const DIMENSIONLESS_NUMBERS_TABLE: DimensionlessNumberRow[] = [
  {
    id: 'dim_re',
    name: 'Nombre de Reynolds',
    symbolLatex: '$Re$',
    formulaLatex: '$Re = \\frac{\\rho v D}{\\mu} = \\frac{v D}{\\nu}$',
    physicalRatio: 'Inertie / Viscosité',
    criticalThreshold: '$Re < 2\\,300$ (laminaire) ; $Re > 4\\,000$ (turbulent)',
    domain: 'Conduites, couches limites, aérodynamique',
  },
  {
    id: 'dim_fr',
    name: 'Nombre de Froude',
    symbolLatex: '$Fr$',
    formulaLatex: '$Fr = \\frac{v}{\\sqrt{g L_c}}$',
    physicalRatio: 'Inertie / Gravité',
    criticalThreshold: '$Fr < 1$ (fluvial) ; $Fr = 1$ (critique) ; $Fr > 1$ (torrentiel)',
    domain: 'Surface libre, déversoirs, ressaut hydraulique',
  },
  {
    id: 'dim_ma',
    name: 'Nombre de Mach',
    symbolLatex: '$M$',
    formulaLatex: '$M = \\frac{v}{c} = \\frac{v}{\\sqrt{\\gamma R_s T}}$',
    physicalRatio: 'Vitesse fluide / Célérité du son',
    criticalThreshold: '$M < 0{,}3$ (incompressible) ; $M = 1$ (blocage sonique)',
    domain: 'Gaz compressibles, tuyères, compresseurs',
  },
  {
    id: 'dim_eu',
    name: 'Nombre d’Euler',
    symbolLatex: '$Eu$',
    formulaLatex: '$Eu = \\frac{\\Delta p}{\\rho v^2}$',
    physicalRatio: 'Pression / Inertie',
    criticalThreshold: '$K = 2\\,Eu$ pour les pertes de charge singulières',
    domain: 'Écoulements en conduite, échangeurs, vannes',
  },
  {
    id: 'dim_we',
    name: 'Nombre de Weber',
    symbolLatex: '$We$',
    formulaLatex: '$We = \\frac{\\rho v^2 L}{\\sigma_{\\text{tens}}}$',
    physicalRatio: 'Inertie / Tension superficielle',
    criticalThreshold: '$We \\gg 1$ : forces capillaires négligeables',
    domain: 'Atomisation de jets, gouttes, bulles, maquettes',
  },
  {
    id: 'dim_st',
    name: 'Nombre de Strouhal',
    symbolLatex: '$St$',
    formulaLatex: '$St = \\frac{f_v D}{v}$',
    physicalRatio: 'Fréquence tourbillonnaire / Temps convectif',
    criticalThreshold: '$St \\approx 0{,}20$ pour cylindre ($10^2 < Re < 10^5$)',
    domain: 'Allées de von Kármán, vibrations d’obstacles',
  },
  {
    id: 'dim_thoma',
    name: 'Coefficient de cavitation de Thoma',
    symbolLatex: '$\\sigma$',
    formulaLatex: '$\\sigma = \\frac{\\mathrm{NPSH}_a}{H}$',
    physicalRatio: 'Marge au-dessus de $p_v$ / Hauteur manométrique',
    criticalThreshold: '$\\sigma > \\sigma_c(n_s)$ obligatoire (Grévesse / CEI 60193)',
    domain: 'Pompes centrifuges, turbines Francis et Kaplan',
  },
  {
    id: 'dim_nq',
    name: 'Vitesse spécifique métrique',
    symbolLatex: '$n_q$',
    formulaLatex: '$n_q = \\frac{n\\sqrt{Q}}{H^{3/4}}$',
    physicalRatio: 'Morphologie hydraulique de la roue',
    criticalThreshold: '$< 40$ (centrifuge) ; $40\\text{–}120$ (hélico-centrifuge) ; $> 120$ (axiale)',
    domain: 'Classification des pompes et turbines',
  },
  {
    id: 'dim_cordier_omega',
    name: 'Vitesse spécifique adimensionnelle (Cordier)',
    symbolLatex: '$\\Omega_s$',
    formulaLatex: '$\\Omega_s = \\frac{\\omega \\sqrt{Q}}{(g H)^{3/4}}$',
    physicalRatio: 'Régime angulaire adimensionnel optimal',
    criticalThreshold: 'Courbe de rendement maximal $D_s(\\Omega_s)$',
    domain: 'Pré-dimensionnement optimal des turbomachines',
  },
  {
    id: 'dim_cordier_ds',
    name: 'Diamètre spécifique adimensionnel (Cordier)',
    symbolLatex: '$D_s$',
    formulaLatex: '$D_s = \\frac{D (g H)^{1/4}}{\\sqrt{Q}}$',
    physicalRatio: 'Encombrement diamétral rapporté au débit et à l’énergie',
    criticalThreshold: 'Produit $\\Omega_s D_s = 2\\sqrt{2}\\,\\frac{U}{\\sqrt{2gH}}$',
    domain: 'Choix diamètre roue pompe / turbine / ventilateur',
  },
  {
    id: 'dim_pr',
    name: 'Nombre de Prandtl',
    symbolLatex: '$Pr$',
    formulaLatex: '$Pr = \\frac{\\nu}{\\alpha} = \\frac{\\mu c_p}{\\lambda_{\\text{th}}}$',
    physicalRatio: 'Diffusivité de quantité de mouvement / Diffusivité thermique',
    criticalThreshold: 'Air : $Pr \\approx 0{,}71$ ; Eau ($20\\,^\\circ\\text{C}$) : $Pr \\approx 7{,}0$',
    domain: 'Couches limites thermiques, compresseurs refroidis',
  },
  {
    id: 'dim_bingham',
    name: 'Nombre de Bingham (ou Hedström)',
    symbolLatex: '$Bi$',
    formulaLatex: '$Bi = \\frac{\\tau_0 D}{\\mu_p v}$',
    physicalRatio: 'Contrainte seuil plastique / Contrainte visqueuse',
    criticalThreshold: 'Bouchon rigide central tant que $\\tau(r) < \\tau_0$',
    domain: 'Fluides à seuil, boues de forage, pâtes industrielles',
  },
];

export const FLUID_THERMOPHYSICAL_TABLE: FluidThermophysicalRow[] = [
  {
    id: 'fl_water_0',
    fluid: 'Eau pure ($0{,}01\\,^\\circ\\text{C}$, $101{,}3\\text{ kPa}$)',
    phase: 'Liquide',
    temperatureC: 0.01,
    densityKgM3: 999.8,
    dynamicViscosityLabel: '$1{,}792\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.001792,
    kinematicViscosityLabel: '$1{,}792\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v = 0{,}611\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_10',
    fluid: 'Eau pure ($10\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 10,
    densityKgM3: 999.7,
    dynamicViscosityLabel: '$1{,}307\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.001307,
    kinematicViscosityLabel: '$1{,}307\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v = 1{,}228\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_20',
    fluid: 'Eau pure ($20\\,^\\circ\\text{C}$ — référence)',
    phase: 'Liquide',
    temperatureC: 20,
    densityKgM3: 998.2,
    dynamicViscosityLabel: '$1{,}002\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.001002,
    kinematicViscosityLabel: '$1{,}004\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v = 2{,}339\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_40',
    fluid: 'Eau pure ($40\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 40,
    densityKgM3: 992.2,
    dynamicViscosityLabel: '$6{,}530\\times 10^{-4}$',
    dynamicViscosityNumeric: 0.000653,
    kinematicViscosityLabel: '$6{,}581\\times 10^{-7}$',
    vaporOrSoundLabel: '$p_v = 7{,}385\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_60',
    fluid: 'Eau pure ($60\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 60,
    densityKgM3: 983.2,
    dynamicViscosityLabel: '$4{,}664\\times 10^{-4}$',
    dynamicViscosityNumeric: 0.0004664,
    kinematicViscosityLabel: '$4{,}744\\times 10^{-7}$',
    vaporOrSoundLabel: '$p_v = 19{,}946\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_80',
    fluid: 'Eau pure ($80\\,^\\circ\\text{C}$ — risque NPSH)',
    phase: 'Liquide',
    temperatureC: 80,
    densityKgM3: 971.8,
    dynamicViscosityLabel: '$3{,}543\\times 10^{-4}$',
    dynamicViscosityNumeric: 0.0003543,
    kinematicViscosityLabel: '$3{,}646\\times 10^{-7}$',
    vaporOrSoundLabel: '$p_v = 47{,}41\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_water_100',
    fluid: 'Eau saturée ($100\\,^\\circ\\text{C}$, $101{,}3\\text{ kPa}$)',
    phase: 'Liquide',
    temperatureC: 100,
    densityKgM3: 958.4,
    dynamicViscosityLabel: '$2{,}817\\times 10^{-4}$',
    dynamicViscosityNumeric: 0.0002817,
    kinematicViscosityLabel: '$2{,}939\\times 10^{-7}$',
    vaporOrSoundLabel: '$p_v = 101{,}42\\text{ kPa}$',
    source: 'IAPWS-95 / NIST',
  },
  {
    id: 'fl_seawater_20',
    fluid: 'Eau de mer ($S = 35\\text{ g/kg}$, $20\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 20,
    densityKgM3: 1025,
    dynamicViscosityLabel: '$1{,}08\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.00108,
    kinematicViscosityLabel: '$1{,}05\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v = 2{,}29\\text{ kPa}$',
    source: 'ITTC / Sharqawy',
  },
  {
    id: 'fl_ethanol_20',
    fluid: 'Éthanol ($20\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 20,
    densityKgM3: 789,
    dynamicViscosityLabel: '$1{,}20\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.0012,
    kinematicViscosityLabel: '$1{,}52\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v = 5{,}85\\text{ kPa}$',
    source: 'NIST / White',
  },
  {
    id: 'fl_diesel_20',
    fluid: 'Gazole routier ($20\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 20,
    densityKgM3: 835,
    dynamicViscosityLabel: '$3{,}00\\times 10^{-3}$',
    dynamicViscosityNumeric: 0.003,
    kinematicViscosityLabel: '$3{,}59\\times 10^{-6}$',
    vaporOrSoundLabel: '$p_v < 0{,}5\\text{ kPa}$',
    source: 'EN 590 / Karassik',
  },
  {
    id: 'fl_oil_vg46',
    fluid: 'Huile hydraulique ISO VG 46 ($40\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 40,
    densityKgM3: 870,
    dynamicViscosityLabel: '$4{,}00\\times 10^{-2}$',
    dynamicViscosityNumeric: 0.04,
    kinematicViscosityLabel: '$4{,}60\\times 10^{-5}$',
    vaporOrSoundLabel: '$p_v \\approx 10^{-3}\\text{ kPa}$',
    source: 'ISO 3448',
  },
  {
    id: 'fl_glycerin_20',
    fluid: 'Glycérine pure ($20\\,^\\circ\\text{C}$)',
    phase: 'Liquide',
    temperatureC: 20,
    densityKgM3: 1261,
    dynamicViscosityLabel: '$1{,}412$',
    dynamicViscosityNumeric: 1.412,
    kinematicViscosityLabel: '$1{,}12\\times 10^{-3}$',
    vaporOrSoundLabel: '$p_v < 10^{-4}\\text{ kPa}$',
    source: 'NIST / Çengel',
  },
  {
    id: 'fl_air_20',
    fluid: 'Air sec ($20\\,^\\circ\\text{C}$, $101{,}325\\text{ kPa}$)',
    phase: 'Gaz',
    temperatureC: 20,
    densityKgM3: 1.204,
    dynamicViscosityLabel: '$1{,}825\\times 10^{-5}$',
    dynamicViscosityNumeric: 0.00001825,
    kinematicViscosityLabel: '$1{,}516\\times 10^{-5}$',
    vaporOrSoundLabel: '$c = 343{,}2\\text{ m/s}$ ($\\gamma = 1{,}40$)',
    source: 'NIST / ISO 2533',
  },
  {
    id: 'fl_ch4_20',
    fluid: 'Méthane $\\mathrm{CH}_4$ ($20\\,^\\circ\\text{C}$, $101{,}3\\text{ kPa}$)',
    phase: 'Gaz',
    temperatureC: 20,
    densityKgM3: 0.668,
    dynamicViscosityLabel: '$1{,}10\\times 10^{-5}$',
    dynamicViscosityNumeric: 0.000011,
    kinematicViscosityLabel: '$1{,}65\\times 10^{-5}$',
    vaporOrSoundLabel: '$c = 445{,}4\\text{ m/s}$ ($\\gamma = 1{,}304$)',
    source: 'NIST / ISO 1217',
  },
];

export const STANDARDS_NORMS_TABLE: EngineeringStandardRow[] = [
  {
    id: 'std_iso_5167',
    code: 'ISO 5167-1/2/4',
    organization: 'ISO / TC 30',
    domain: 'Débitmétrie déprimogène',
    scopeAndEquations: 'Diaphragmes, tuyères et Venturi : $Q_m = \\frac{C}{\\sqrt{1 - \\beta^4}}\\,\\varepsilon\\,\\frac{\\pi d^2}{4}\\,\\sqrt{2\\rho\\Delta p}$',
    applicationInFluidLab: 'Calculateurs Venturi & Diaphragme, TP banc de mesure',
  },
  {
    id: 'std_iso_3966',
    code: 'ISO 3966',
    organization: 'ISO / TC 30',
    domain: 'Sondes de Pitot doubles',
    scopeAndEquations: 'Pression dynamique $p_{\\text{dyn}} = \\frac{1}{2}\\rho v^2$ et exploration de section Log-Tchebycheff',
    applicationInFluidLab: 'Calculateur Tube de Pitot–Prandtl',
  },
  {
    id: 'std_iso_9906',
    code: 'ISO 9906:2012',
    organization: 'ISO / TC 115',
    domain: 'Pompes rotodynamiques',
    scopeAndEquations: 'Essais hydrauliques $H(Q)$, $\\eta(Q)$, $P_{\\text{abs}}(Q)$, classes d’acceptation 1–3 et critère $\\mathrm{NPSH}_3$',
    applicationInFluidLab: 'Module Pompes (courbes, point de fonctionnement, NPSH)',
  },
  {
    id: 'std_iso_5198',
    code: 'ISO 5198',
    organization: 'ISO / TC 115',
    domain: 'Essais de précision pompes',
    scopeAndEquations: 'Protocoles métrologiques de laboratoire pour pompes centrifuges et axiales (classe de précision)',
    applicationInFluidLab: 'Analyse d’incertitude des courbes constructeur',
  },
  {
    id: 'std_api_610',
    code: 'API 610 / ISO 13709',
    organization: 'API / ISO',
    domain: 'Pompes centrifuges industrielles',
    scopeAndEquations: 'Limites mécaniques de rognage ($D_2/D_1 \\ge 0{,}85$), marge $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$ et étanchéité',
    applicationInFluidLab: 'Onglet Affinité & rognage, marge de sécurité cavitation',
  },
  {
    id: 'std_iec_60193',
    code: 'CEI 60193',
    organization: 'IEC / CEI',
    domain: 'Turbines hydrauliques',
    scopeAndEquations: 'Essais de réception sur modèle réduit (Pelton, Francis, Kaplan), rendement garanti et Thoma $\\sigma$',
    applicationInFluidLab: 'Module Turbines hydrauliques & triangle des vitesses',
  },
  {
    id: 'std_iso_1217',
    code: 'ISO 1217',
    organization: 'ISO / TC 118',
    domain: 'Compresseurs volumétriques',
    scopeAndEquations: 'Essais de réception débit aspiré normalisé (FAD), puissance spécifique et tolérances',
    applicationInFluidLab: 'Module Compresseurs (piston, vis) & bilan thermodynamique',
  },
  {
    id: 'std_api_617',
    code: 'API 617 / ASME PTC 10',
    organization: 'API / ASME',
    domain: 'Compresseurs centrifuges',
    scopeAndEquations: 'Polytrope de Schultz, débit corrigé, marges de pompage ($Q_{\\text{surge}}$) et blocage ($Q_{\\text{choke}}$)',
    applicationInFluidLab: 'Onglet Compresseur centrifuge & carte de pompage',
  },
  {
    id: 'std_en_805',
    code: 'EN 805',
    organization: 'CEN',
    domain: 'Réseaux d’adduction d’eau',
    scopeAndEquations: 'Dimensionnement des réseaux maillés, vitesses admissibles ($0{,}5\\text{–}2{,}5\\text{ m/s}$) et surpressions Allievi',
    applicationInFluidLab: 'Solveur Hardy–Cross & fiche Coup de bélier',
  },
  {
    id: 'std_iapws_95',
    code: 'IAPWS-95 / NIST',
    organization: 'IAPWS / NIST',
    domain: 'Propriétés de l’eau',
    scopeAndEquations: 'Formulation thermodynamique de référence $\\rho(T,p)$, $\\mu(T)$ et tension de vapeur $p_v(T)$',
    applicationInFluidLab: 'Sélecteur fluide $f(T)$ et table thermophysique',
  },
  {
    id: 'std_idelchik',
    code: 'Idelchik (4e éd.)',
    organization: 'Begell House',
    domain: 'Résistances hydrauliques',
    scopeAndEquations: 'Catalogue complet des coefficients $\\zeta = K$ de singularités selon $Re$ et géométrie exacte',
    applicationInFluidLab: 'Abaque pertes singulières & réseaux',
  },
  {
    id: 'std_miller',
    code: 'Miller (Internal Flow Systems)',
    organization: 'BHRA / BHR Group',
    domain: 'Écoulements internes & interactions',
    scopeAndEquations: 'Interaction entre coudes rapprochés, diffuseurs, vannes de régulation et coefficients de perte',
    applicationInFluidLab: 'Pertes singulières et dimensionnement de tuyauterie',
  },
  {
    id: 'std_saker',
    code: 'Cours Saker Ouargli (I.1)',
    organization: 'Référence académique',
    domain: 'Pompes volumétriques & centrifuges',
    scopeAndEquations: 'Classification, cylindrée $Q_v = V_0 N\\eta_v$, HMT, $Q_{\\max}$ cavitation et chaîne $\\eta_{\\text{global}} = \\eta_m\\eta_p\\eta_t$',
    applicationInFluidLab: 'Calculateur pompes volumétriques & module pompes',
  },
  {
    id: 'std_grevesse',
    code: 'Grévesse (1985)',
    organization: 'Imprimerie Saint-Paul',
    domain: 'Turbines & micro-centrales',
    scopeAndEquations: 'Cascade $H \\to H_n \\to H_u$, tableau $n_s$ (p. 182), $D/d \\ge 9$ (Pelton), $D/d \\ge 4$ (Turgo), Banki $1/3+2/3$',
    applicationInFluidLab: 'Module Turbines & onglet Micro-centrales',
  },
];
