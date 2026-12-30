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
    symbol: '\\mathrm{NPSH}_a',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur de charge nette absolue disponible à l’aspiration ($\\mathrm{NPSH}_a$)',
    fullNameEn: 'Net Positive Suction Head Available ($\\mathrm{NPSH}_a$)',
    shortDefinitionFr:
      'Marge de pression réelle disponible à l’entrée de la pompe au-dessus de la pression de vapeur saturante $p_v(T)$. Si cette pression devient trop faible, le liquide se met à bouillir spontanément à température ambiante, formant des bulles de vapeur destructrices.',
    shortDefinitionEn:
      'The actual absolute pressure head margin above vapor pressure $p_v(T)$ at the pump suction flange. If pressure falls too low, the liquid boils into destructive vapor cavities.',
    plainAnalogyFr:
      'Imaginez boire avec une paille : si vous aspirez trop brutalement dans une paille très fine, la paille s’écrase et le liquide n’arrive plus. C’est exactement ce que subit une pompe qui manque de $\\mathrm{NPSH}_a$.',
    plainAnalogyEn:
      'Like drinking through a narrow straw: sucking too hard collapses the straw and chokes flow. A pump lacking $\\mathrm{NPSH}_a$ suffers the same starvation.',
    goldenRuleFr:
      'Règle d’or : toujours maintenir $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ pour protéger la roue.',
    goldenRuleEn:
      'Golden rule: always keep $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ to protect the impeller.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'npshr',
    term: 'NPSHr',
    symbol: '\\mathrm{NPSH}_r',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur de charge nette requise par le constructeur ($\\mathrm{NPSH}_r$)',
    fullNameEn: 'Net Positive Suction Head Required ($\\mathrm{NPSH}_r$)',
    shortDefinitionFr:
      'Hauteur de charge minimale absolue exigée par le constructeur à l’entrée de la pompe pour assurer son fonctionnement sans chute de hauteur ni cavitation destructrice (critère usuel à $3\\,\\%$ de perte de charge ISO 9906).',
    shortDefinitionEn:
      'Minimum suction head demanded by the pump manufacturer at the inlet flange to run without cavitation or head drop ($3\\,\\%$ head drop criterion per ISO 9906).',
    plainAnalogyFr:
      'C’est le minimum vital demandé par le moteur hydraulique : si le circuit lui fournit moins de pression que $\\mathrm{NPSH}_r$, la pompe s’étouffe et s’abîme.',
    plainAnalogyEn:
      'The minimum pressure budget required by the pump impeller: supplying less than $\\mathrm{NPSH}_r$ starves and damages the rotor.',
    goldenRuleFr:
      'Valeur fournie sur la courbe constructeur ; $\\mathrm{NPSH}_r(Q)$ augmente rapidement avec le débit $Q$.',
    goldenRuleEn:
      'Provided on manufacturer pump curves; $\\mathrm{NPSH}_r(Q)$ rises steeply as flow rate $Q$ increases.',
    relatedSection: 'pumps',
  },
  {
    id: 'hmt',
    term: 'HMT',
    symbol: 'H_{\\text{MT}}',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur manométrique totale ($H_{\\text{MT}}$ ou $H$)',
    fullNameEn: 'Total Dynamic Head ($\\mathrm{TDH}$ or $H$)',
    shortDefinitionFr:
      'Énergie mécanique par unité de poids (exprimée en mètres de colonne de fluide) que la pompe communique au liquide pour vaincre le dénivelé géométrique $H_g$, l’écart de pression des réservoirs et toutes les pertes de charge $\\Delta H$.',
    shortDefinitionEn:
      'Mechanical energy per unit weight (in meters of fluid head) delivered by a pump to overcome static elevation lift $H_g$, vessel pressure differences, and total friction losses $\\Delta H$.',
    plainAnalogyFr:
      'C’est comme gravir une côte en portant un sac à dos : la hauteur de la colline représente le dénivelé $H_g$, et le vent contraire représente les frottements $\\Delta H$ dans les tuyaux.',
    plainAnalogyEn:
      'Like climbing a hill against headwind: hill height is static lift $H_g$, and wind resistance represents pipe friction losses $\\Delta H$.',
    goldenRuleFr:
      '$H_{\\text{MT}} = H_g + \\frac{p_2 - p_1}{\\rho g} + \\Delta H_{\\text{totale}}$.',
    goldenRuleEn:
      '$\\mathrm{TDH} = H_g + \\frac{p_2 - p_1}{\\rho g} + \\Delta H_{\\text{total}}$.',
    relatedToolId: 'head_loss',
    relatedSection: 'pumps',
  },
  {
    id: 'reynolds',
    term: 'Re',
    symbol: 'Re',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Reynolds ($Re = \\rho v D / \\mu$)',
    fullNameEn: 'Reynolds Number ($Re = \\rho v D / \\mu$)',
    shortDefinitionFr:
      'Nombre sans dimension qui compare les forces d’inertie aux forces de viscosité. Il indique si le fluide s’écoule en couches calmes et parallèles (laminaire) ou en tourbillons brassés (turbulent).',
    shortDefinitionEn:
      'Dimensionless ratio of inertial to viscous forces indicating whether flow glides in orderly layers (laminar) or swirls chaotically (turbulent).',
    plainAnalogyFr:
      'Observez la fumée d’une bougie : elle monte d’abord bien droite et lisse (régime laminaire), puis se brise soudainement en volutes tourbillonnantes (régime turbulent).',
    plainAnalogyEn:
      'Watch candle smoke: it rises in a smooth straight thread at first (laminar), then abruptly breaks into billowing swirls (turbulent).',
    goldenRuleFr:
      '$Re < 2\\,300$ : laminaire ; $2\\,300 \\le Re \\le 4\\,000$ : transition ; $Re > 4\\,000$ : turbulent.',
    goldenRuleEn:
      '$Re < 2\\,300$: laminar; $2\\,300 \\le Re \\le 4\\,000$: transitional; $Re > 4\\,000$: turbulent.',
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
    fullNameFr: 'Point de meilleur rendement ($Q_{\\text{BEP}}$)',
    fullNameEn: 'Best Efficiency Point ($Q_{\\text{BEP}}$)',
    shortDefinitionFr:
      'Débit exact $Q_{\\text{BEP}}$ pour lequel la pompe convertit la puissance mécanique en puissance hydraulique avec le rendement maximal $\\eta_{\\max}$, tout en minimisant les vibrations radiales et l’usure des paliers.',
    shortDefinitionEn:
      'Exact flow rate $Q_{\\text{BEP}}$ where a pump converts shaft power into hydraulic power at peak efficiency $\\eta_{\\max}$ with minimal radial shaft loads.',
    plainAnalogyFr:
      'C’est le régime de croisière idéal d’un véhicule où le moteur consomme le moins de carburant et tourne sans aucune vibration.',
    plainAnalogyEn:
      'The optimal highway cruising speed of an engine where fuel economy peaks and mechanical stress is lowest.',
    goldenRuleFr:
      'Maintenir le point de fonctionnement normal entre $0{,}8\\,Q_{\\text{BEP}}$ et $1{,}1\\,Q_{\\text{BEP}}$.',
    goldenRuleEn:
      'Select pumps operating reliably within $0{,}8\\,Q_{\\text{BEP}}$ to $1{,}1\\,Q_{\\text{BEP}}$.',
    relatedSection: 'pumps',
  },
  {
    id: 'pertes-charge',
    term: 'ΔH',
    symbol: 'h_f, \\Delta p',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pertes de charge linéaires et singulières ($h_f + h_s$)',
    fullNameEn: 'Frictional and Singular Head Losses ($h_f + h_s$)',
    shortDefinitionFr:
      'Énergie mécanique irréversiblement dissipée en chaleur par frottement du fluide contre la paroi ($h_f$) et par décollement dans les accessoires comme les coudes, tés et vannes ($h_s$).',
    shortDefinitionEn:
      'Irreversible mechanical energy dissipated into heat by pipe wall shear ($h_f$) and local turbulence across bends, valves, and tees ($h_s$).',
    plainAnalogyFr:
      'Frottez rapidement vos mains l’une contre l’autre : cela chauffe et freine le mouvement. Le fluide subit le même frottement le long des parois.',
    plainAnalogyEn:
      'Rubbing your hands together creates drag and heat; flowing liquid experiences the exact same wall shear along pipes.',
    goldenRuleFr:
      'Selon Darcy–Weisbach ($\\Delta H \\propto Q^2 / D^5$), doubler le diamètre $D$ divise les pertes par $2^5 = 32$.',
    goldenRuleEn:
      'By Darcy–Weisbach ($\\Delta H \\propto Q^2 / D^5$), doubling diameter $D$ slashes friction losses by $2^5 = 32$.',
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
    fullNameFr: 'Cavitation hydrodynamique et nombre de Thoma ($\\sigma$)',
    fullNameEn: 'Hydrodynamic Cavitation & Thoma Number ($\\sigma$)',
    shortDefinitionFr:
      'Formation brutale de poches de vapeur lorsque la pression locale $p$ descend sous $p_v(T)$, suivie de leur implosion violente dans les zones haute pression. Ces ondes de choc érodent rapidement l’acier et le bronze.',
    shortDefinitionEn:
      'Rapid vapor bubble formation when local pressure $p$ falls below vapor pressure $p_v(T)$, followed by violent microjet collapse in high-pressure regions that pits metal surfaces.',
    plainAnalogyFr:
      'Des millions de micro-coups de marteau frappent les pales de la roue plusieurs milliers de fois par seconde.',
    plainAnalogyEn:
      'Millions of microscopic hammer blows striking metal impeller blades every second, eroding away alloy.',
    goldenRuleFr:
      'Un bruit de gravier signale une cavitation active : ouvrez la vanne d’aspiration et vérifiez $\\mathrm{NPSH}_a > \\mathrm{NPSH}_r$.',
    goldenRuleEn:
      'A gravel-rattling noise signals cavitation: raise suction pressure so $\\mathrm{NPSH}_a > \\mathrm{NPSH}_r$.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'coup-de-belier',
    term: 'Δp (Allievi)',
    symbol: '\\Delta p_{\\text{Allievi}}',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Coup de bélier — Onde de surpression transitoire d’Allievi–Joukowsky',
    fullNameEn: 'Water Hammer — Allievi–Joukowsky Pressure Surge Wave',
    shortDefinitionFr:
      'Onde de surpression violente générée par l’arrêt brusque d’une colonne de fluide (fermeture rapide de vanne ou déclenchement de pompe). L’amplitude maximale suit $\\Delta p = \\rho\\,a\\,\\Delta v$.',
    shortDefinitionEn:
      'Destructive pressure shock wave triggered by sudden fluid deceleration (abrupt valve closure or pump trip), bounded by $\\Delta p = \\rho\\,a\\,\\Delta v$.',
    plainAnalogyFr:
      'Un convoi lancé à pleine vitesse qui heurte un mur rigide : toute l’énergie du mouvement se convertit instantanément en choc mécanique.',
    plainAnalogyEn:
      'A heavy freight train hitting a concrete stop: momentum converts instantaneously into a severe shock wave.',
    goldenRuleFr:
      'Manœuvrer les vannes en temps long ($t_f > \\frac{2L}{a}$, souvent $5$ à $10\\text{ s}$) pour amortir l’onde d’Allievi.',
    goldenRuleEn:
      'Close valves gradually ($t_c > \\frac{2L}{a}$, typically $5$ to $10\\text{ s}$) to suppress the Joukowsky pressure peak.',
    relatedToolId: 'compressible',
  },
  {
    id: 'froude',
    term: 'Fr',
    symbol: 'Fr',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Froude ($Fr = v / \\sqrt{g y_h}$)',
    fullNameEn: 'Froude Number ($Fr = v / \\sqrt{g y_h}$)',
    shortDefinitionFr:
      'Compare la vitesse d’écoulement $v$ à la célérité des ondes de gravité $\\sqrt{g y_h}$ dans les canaux à surface libre : distingue le régime fluvial ($Fr < 1$) du régime torrentiel ($Fr > 1$).',
    shortDefinitionEn:
      'Ratio of flow velocity $v$ to surface gravity wave speed $\\sqrt{g y_h}$ in open channels: subcritical tranquil ($Fr < 1$) versus supercritical rapid ($Fr > 1$).',
    plainAnalogyFr:
      'Jetez un caillou dans un canal : si les ronds remontent vers l’amont, l’eau est calme ($Fr < 1$) ; s’ils sont emportés vers l’aval, l’écoulement est torrentiel ($Fr > 1$).',
    plainAnalogyEn:
      'Drop a pebble into a channel: if ripples travel upstream, flow is tranquil ($Fr < 1$); if swept entirely downstream, flow is supercritical ($Fr > 1$).',
    goldenRuleFr:
      'Le passage brutal de $Fr > 1$ à $Fr < 1$ forme un ressaut hydraulique dissipant l’énergie excédentaire.',
    goldenRuleEn:
      'Transitioning from $Fr > 1$ to $Fr < 1$ forms a hydraulic jump that dissipates excess kinetic energy.',
    relatedToolId: 'bernoulli',
    relatedSection: 'lab',
  },
  {
    id: 'strouhal',
    term: 'St',
    symbol: 'St',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Strouhal ($St = f_{\\text{vortex}} D / v$)',
    fullNameEn: 'Strouhal Number ($St = f_{\\text{vortex}} D / v$)',
    shortDefinitionFr:
      'Fréquence adimensionnelle caractérisant le détachement alterné des tourbillons de Bénard–von Kármán dans le sillage d’un obstacle cylindrique ou d’un doigt de gant.',
    shortDefinitionEn:
      'Dimensionless frequency characterizing periodic Bénard–von Kármán vortex shedding behind bluff cylinders or thermowells.',
    plainAnalogyFr:
      'C’est le sifflement rythmique produit par le vent fort qui frappe les câbles électriques ou les antennes.',
    plainAnalogyEn:
      'The whistling singing tone caused by strong wind blowing across power lines or antenna masts.',
    goldenRuleFr:
      'Pour un cylindre en régime sous-critique, $St \\approx 0{,}21$, d’où $f_{\\text{vortex}} \\approx 0{,}21\\frac{v}{D}$.',
    goldenRuleEn:
      'For circular cylinders, $St \\approx 0{,}21$, giving shedding frequency $f_{\\text{vortex}} \\approx 0{,}21\\frac{v}{D}$.',
    relatedToolId: 'head_loss',
  },
  {
    id: 'mach',
    term: 'Ma',
    symbol: 'Ma',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Mach ($Ma = v / c$)',
    fullNameEn: 'Mach Number ($Ma = v / c$)',
    shortDefinitionFr:
      'Rapport entre la vitesse d’écoulement $v$ et la vitesse locale du son $c = \\sqrt{\\gamma R_s T}$. Au-delà de $Ma = 0{,}3$, les effets de compressibilité deviennent sensibles ; pour $Ma > 1$, des ondes de choc apparaissent.',
    shortDefinitionEn:
      'Ratio of local flow speed $v$ to speed of sound $c = \\sqrt{\\gamma R_s T}$. Compressibility matters above $Ma = 0{,}3$, and shock waves occur for $Ma > 1$.',
    plainAnalogyFr:
      'Voyager plus vite que son propre son : l’onde sonore s’accumule en cône de choc derrière l’avion ou dans la tuyère.',
    plainAnalogyEn:
      'Moving faster than the sound you emit: acoustic waves coalesce into a shock cone.',
    goldenRuleFr:
      'Si $Ma < 0{,}3$, la variation de $\\rho$ reste inférieure à $5\\,\\%$ et Bernoulli incompressible s’applique.',
    goldenRuleEn:
      'When $Ma < 0{,}3$, density variation stays under $5\\,\\%$ and incompressible Bernoulli holds.',
    relatedToolId: 'compressible',
  },
  {
    id: 'venturi',
    term: 'Venturi',
    symbol: '\\Delta p_v',
    category: 'machinery',
    categoryLabelFr: 'Accessoires & Métrologie',
    categoryLabelEn: 'Accessories & Metering',
    fullNameFr: 'Tube de Venturi normalisé (norme ISO 5167-4)',
    fullNameEn: 'Standardized Venturi Flowmeter (ISO 5167-4)',
    shortDefinitionFr:
      'Débitmètre statique à convergent puis divergent progressif. L’accélération au col crée une dépression $\\Delta p = p_1 - p_2$ proportionnelle au carré du débit $Q^2$, avec faible perte résiduelle.',
    shortDefinitionEn:
      'Differential pressure flowmeter featuring a smooth converging cone and recovery diffuser. Throat acceleration creates a pressure drop $\\Delta p \\propto Q^2$ with minimal permanent loss.',
    plainAnalogyFr:
      'Pincez doucement un tuyau souple : l’eau accélère au rétrécissement et la pression baisse localement.',
    plainAnalogyEn:
      'Pinching a hose speeds up the stream locally while dropping static wall pressure at the throat.',
    goldenRuleFr:
      'Utiliser un rapport de diamètres $\\beta = D_2/D_1 \\in [0{,}3 ; 0{,}75]$ ($C_d \\approx 0{,}985$).',
    goldenRuleEn:
      'Keep diameter ratio within $\\beta = D_2/D_1 \\in [0{,}3 ; 0{,}75]$ ($C_d \\approx 0{,}985$).',
    relatedToolId: 'venturi',
    relatedSection: 'lab',
  },
  {
    id: 'viscosite',
    term: 'μ / ν',
    symbol: '\\mu, \\nu',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Viscosité dynamique ($\\mu$) et viscosité cinématique ($\\nu = \\mu / \\rho$)',
    fullNameEn: 'Dynamic ($\\mu$) & Kinematic ($\\nu = \\mu / \\rho$) Viscosity',
    shortDefinitionFr:
      'Résistance interne d’un fluide au cisaillement entre couches voisines. La viscosité dynamique $\\mu$ s’exprime en $\\text{Pa}\\cdot\\text{s}$ et la viscosité cinématique $\\nu = \\mu/\\rho$ en $\\text{m}^2/\\text{s}$ (ou $\\text{cSt}$).',
    shortDefinitionEn:
      'Internal resistance of fluid layers to relative shear: dynamic viscosity $\\mu$ in $\\text{Pa}\\cdot\\text{s}$ and kinematic viscosity $\\nu = \\mu/\\rho$ in $\\text{m}^2/\\text{s}$.',
    plainAnalogyFr:
      'Versez un verre d’eau puis une cuillère de miel : le miel oppose une résistance visqueuse $10\\,000$ fois plus forte que l’eau.',
    plainAnalogyEn:
      'Compare pouring water against honey: honey resists internal shear roughly $10\\,000$ times more strongly.',
    goldenRuleFr:
      'Pour les liquides, $\\mu(T)$ chute fortement quand $T$ augmente ; pour les gaz, $\\mu(T)$ augmente légèrement avec $T$.',
    goldenRuleEn:
      'Liquid viscosity $\\mu(T)$ drops sharply upon heating, whereas gas viscosity rises mildly with $T$.',
    relatedToolId: 'stokes_poiseuille',
    relatedSection: 'calculator',
  },
  {
    id: 'pascal-bar',
    term: 'Pa / bar / mCE',
    symbol: 'p, \\text{bar}, \\text{mCE}',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Unités de pression : pascal ($\\text{Pa}$), bar et mètre de colonne d’eau ($\\text{mCE}$)',
    fullNameEn: 'Pressure Units: Pascal ($\\text{Pa}$), bar, and Meters of Water Head',
    shortDefinitionFr:
      'Force normale par unité de surface ($1\\text{ Pa} = 1\\text{ N/m}^2$). En hydraulique industrielle : $1\\text{ bar} = 10^5\\text{ Pa} \\approx 10{,}2\\text{ mCE}$ pour l’eau à $20\\,^\\circ\\text{C}$.',
    shortDefinitionEn:
      'Normal force per unit area ($1\\text{ Pa} = 1\\text{ N/m}^2$): $1\\text{ bar} = 10^5\\text{ Pa} \\approx 10{,}2\\text{ m}$ of $20\\,^\\circ\\text{C}$ water head.',
    plainAnalogyFr:
      'À $10\\text{ m}$ sous la surface d’un bassin, le poids de l’eau ajoute environ $1\\text{ bar}$ aux $1\\text{ bar}$ atmosphériques.',
    plainAnalogyEn:
      'Diving $10\\text{ m}$ deep adds roughly $1\\text{ bar}$ of hydrostatic water column weight to surface pressure.',
    goldenRuleFr:
      '$p_{\\text{abs}} = p_{\\text{atm}} + p_{\\text{rel}}$ et $\\Delta H = \\frac{\\Delta p}{\\rho g}$. FLUIDLAB convertit toutes les unités en SI.',
    goldenRuleEn:
      '$p_{\\text{abs}} = p_{\\text{atm}} + p_{\\text{gauge}}$ and $\\Delta H = \\frac{\\Delta p}{\\rho g}$. FLUIDLAB converts all units into SI automatically.',
    relatedToolId: 'hydrostatics',
  },
  {
    id: 'hardy-cross',
    term: 'Hardy-Cross',
    symbol: '\\sum Q = 0',
    category: 'machinery',
    categoryLabelFr: 'Réseaux maillés',
    categoryLabelEn: 'Looped Networks',
    fullNameFr: 'Méthode d’équilibrage des réseaux maillés de Hardy-Cross',
    fullNameEn: 'Hardy-Cross Looped Pipe Network Balancing',
    shortDefinitionFr:
      'Algorithme itératif résolvant simultanément la conservation des débits aux nœuds ($\\sum Q = 0$) et l’équilibre d’énergie sur chaque boucle fermée ($\\sum \\Delta H = 0$) par correction successive $\\Delta Q$.',
    shortDefinitionEn:
      'Iterative relaxation method solving nodal continuity ($\\sum Q = 0$) and loop energy balance ($\\sum \\Delta H = 0$) via successive loop flow corrections $\\Delta Q$.',
    plainAnalogyFr:
      'Comme la circulation urbaine : les flux se répartissent naturellement entre les rues parallèles jusqu’à égaliser le temps de parcours.',
    plainAnalogyEn:
      'Like traffic across parallel city streets: flow splits naturally until resistance matches along alternative paths.',
    goldenRuleFr:
      'À chaque nœud $\\sum Q_{\\text{entrant}} = \\sum Q_{\\text{sortant}}$ et sur chaque maille fermée $\\sum \\Delta H_i = 0$.',
    goldenRuleEn:
      'At every junction $\\sum Q_{\\text{in}} = \\sum Q_{\\text{out}}$, and around each closed loop $\\sum \\Delta H_i = 0$.',
    relatedSection: 'networks',
  },
  {
    id: 'dn',
    term: 'DN',
    symbol: 'DN',
    category: 'units',
    categoryLabelFr: 'Unités & Propriétés',
    categoryLabelEn: 'Units & Properties',
    fullNameFr: 'Diamètre nominal des tuyauteries et robinetteries ($\\mathrm{DN}$)',
    fullNameEn: 'Nominal Pipe Diameter ($\\mathrm{DN}$)',
    shortDefinitionFr:
      'Désignation normalisée sans unité indiquant l’ordre de grandeur du diamètre de passage en millimètres (exemple : $\\mathrm{DN}\\,50 \\approx 2\\text{ pouces}$), utilisée pour apparier brides, raccords et vannes.',
    shortDefinitionEn:
      'Standardized dimensionless sizing index approximating inner pipe bore in millimeters (e.g. $\\mathrm{DN}\\,50 \\approx 2\\text{ in}$) for matching flanges and valves.',
    plainAnalogyFr:
      'C’est la pointure normalisée des canalisations : une bride $\\mathrm{DN}\\,80$ s’assemble exactement sur une vanne $\\mathrm{DN}\\,80$.',
    plainAnalogyEn:
      'Standardized pipe sizing code ensuring a $\\mathrm{DN}\\,80$ flange bolts cleanly to a $\\mathrm{DN}\\,80$ valve.',
    goldenRuleFr:
      'Dans les solveurs hydrauliques, toujours saisir le diamètre intérieur exact $D_{\\text{int}}$ (qui dépend de l’épaisseur de paroi).',
    goldenRuleEn:
      'Always enter exact inner diameter $D_{\\text{in}}$ in flow solvers since wall thickness varies by pipe schedule.',
    relatedToolId: 'head_loss',
    relatedSection: 'calculator',
  },
  {
    id: 'pn',
    term: 'PN',
    symbol: 'PN',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pression nominale admissible en service continu ($\\mathrm{PN}$)',
    fullNameEn: 'Nominal Continuous Pressure Rating ($\\mathrm{PN}$)',
    shortDefinitionFr:
      'Classe de tenue mécanique exprimant la pression maximale relative admissible en $\\text{bar}$ à $20\\,^\\circ\\text{C}$ (exemple : $\\mathrm{PN}\\,16$ résiste à $16\\text{ bar}$ en régime permanent).',
    shortDefinitionEn:
      'Mechanical rating specifying maximum continuous allowable gauge working pressure in $\\text{bar}$ at $20\\,^\\circ\\text{C}$ (e.g. $\\mathrm{PN}\\,16 = 16\\text{ bar}$).',
    plainAnalogyFr:
      'C’est la charge maximale inscrite dans un ascenseur : dépasser la pression $\\mathrm{PN}$ expose les joints et brides à la rupture.',
    plainAnalogyEn:
      'Like an elevator load limit: exceeding the $\\mathrm{PN}$ pressure class risks flange blowout or pipe burst.',
    goldenRuleFr:
      'Choisir $\\mathrm{PN} > p_{\\text{service}} + \\Delta p_{\\text{coup de bélier}}$ avec facteur de température si $T > 20\\,^\\circ\\text{C}$.',
    goldenRuleEn:
      'Select $\\mathrm{PN} > p_{\\text{work}} + \\Delta p_{\\text{surge}}$ with temperature derating above $20\\,^\\circ\\text{C}$.',
    relatedToolId: 'hydrostatics',
  },
  {
    id: 'ns',
    term: 'ns / Nq',
    symbol: 'n_s, n_q',
    category: 'machinery',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Vitesse spécifique d’une turbomachine ($n_s$ et $n_q$)',
    fullNameEn: 'Turbomachinery Specific Speed ($n_s$ and $n_q$)',
    shortDefinitionFr:
      'Critère de similitude définissant la géométrie optimale de roue : $n_q = \\frac{N\\sqrt{Q}}{H^{3/4}}$ pour les pompes, ou $n_s = \\frac{n\\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}$ pour les turbines hydrauliques.',
    shortDefinitionEn:
      'Similarity shape index classifying optimal rotor geometry: $n_q = \\frac{N\\sqrt{Q}}{H^{3/4}}$ for pumps, and $n_s = \\frac{n\\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}$ for hydro turbines.',
    plainAnalogyFr:
      'Faible $n_q$ : roue centrifuge étroite pour forte pression. Fort $n_q$ : roue axiale à pales d’hélice pour grand débit sous faible hauteur.',
    plainAnalogyEn:
      'Low $n_q$: narrow radial impeller for high head; high $n_q$: wide axial propeller for huge flow at low head.',
    goldenRuleFr:
      'Pompes : $n_q < 40$ radial ; $40 \\le n_q \\le 120$ hélico-centrifuge ; $n_q > 120$ axial. Turbines : Pelton ($2\\text{–}62$), Francis ($50\\text{–}800$), Kaplan ($> 500$).',
    goldenRuleEn:
      'Pumps: $n_q < 40$ radial; $40\\text{–}120$ mixed-flow; $> 120$ axial. Turbines: Pelton ($2\\text{–}62$), Francis ($50\\text{–}800$), Kaplan ($> 500$).',
    relatedSection: 'pumps',
  },
  {
    id: 'moody',
    term: 'Moody',
    symbol: 'f(Re, \\varepsilon/D)',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Diagramme universel de frottement de Moody',
    fullNameEn: 'Moody Universal Friction Chart',
    shortDefinitionFr:
      'Abaque logarithmique donnant le facteur de frottement de Darcy $f$ en fonction du nombre de Reynolds $Re$ et de la rugosité relative $\\varepsilon/D$, synthétisant Poiseuille et Colebrook–White.',
    shortDefinitionEn:
      'Log-log chart mapping the Darcy friction factor $f$ versus Reynolds number $Re$ and relative roughness $\\varepsilon/D$ across laminar and turbulent zones.',
    plainAnalogyFr:
      'C’est la carte universelle de résistance des conduites selon la vitesse d’écoulement et l’état de surface interne.',
    plainAnalogyEn:
      'The universal resistance map predicting pipe friction from flow speed and internal wall roughness.',
    goldenRuleFr:
      'En régime turbulent pleinement rugueux, $f$ devient indépendant de $Re$ et ne dépend plus que de $\\varepsilon/D$.',
    goldenRuleEn:
      'In fully rough turbulence, $f$ becomes independent of $Re$ and depends strictly on $\\varepsilon/D$.',
    relatedToolId: 'head_loss',
    relatedSection: 'lab',
  },
  {
    id: 'cv-kv',
    term: 'Kv / Cv',
    symbol: 'K_v, C_v',
    category: 'machinery',
    categoryLabelFr: 'Accessoires & Métrologie',
    categoryLabelEn: 'Accessories & Metering',
    fullNameFr: 'Coefficient de débit d’une vanne ($K_v$ en $\\text{m}^3/\\text{h}$)',
    fullNameEn: 'Valve Flow Coefficient ($K_v$ metric / $C_v$ imperial)',
    shortDefinitionFr:
      'Débit d’eau en $\\text{m}^3/\\text{h}$ traversant une vanne à une ouverture donnée sous une perte de charge de $\\Delta p = 1\\text{ bar}$ ($K_v = Q\\sqrt{\\frac{\\rho}{1\\,000\\,\\Delta p_{\\text{bar}}}}$).',
    shortDefinitionEn:
      'Water flow rate in $\\text{m}^3/\\text{h}$ passing through a valve under a $1\\text{ bar}$ pressure drop ($K_v = Q\\sqrt{\\frac{\\rho}{1\\,000\\,\\Delta p_{\\text{bar}}}}$).',
    plainAnalogyFr:
      'C’est l’indice de perméabilité de la vanne : plus $K_v$ est élevé, plus la vanne laisse passer le débit sans freiner l’installation.',
    plainAnalogyEn:
      'The openness score of a control valve: higher $K_v$ passes larger flow for the same pressure drop.',
    goldenRuleFr:
      'Conversion exacte : $C_v \\approx 1{,}156\\,K_v$ et $K = \\left(\\frac{1{,}6\\times 10^{-3}\\,D_{\\text{mm}}^2}{K_v}\\right)^2$ approximativement.',
    goldenRuleEn:
      'Standard conversion: $C_v \\approx 1{,}156\\,K_v$. Always size control valves around $50\\text{–}80\\,\\%$ travel.',
    relatedToolId: 'head_loss',
  },
  {
    id: 'couche-limite',
    term: 'δ (Prandtl)',
    symbol: '\\delta(x)',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Couche limite visqueuse à la paroi de Prandtl ($\\delta$)',
    fullNameEn: 'Prandtl Viscous Wall Boundary Layer ($\\delta$)',
    shortDefinitionFr:
      'Mince zone adjacente à toute paroi solide où les forces visqueuses freinent le fluide depuis une vitesse nulle au contact du mur (condition de non-glissement) jusqu’à $99\\,\\%$ de la vitesse libre $U_\\infty$.',
    shortDefinitionEn:
      'Thin fluid layer adjacent to any solid surface where viscosity slows velocity from zero at the wall (no-slip) up to $99\\,\\%$ of free-stream speed $U_\\infty$.',
    plainAnalogyFr:
      'Explique pourquoi une fine couche de poussière adhère aux pales d’un ventilateur en rotation : la vitesse de l’air exactement sur la pale est nulle.',
    plainAnalogyEn:
      'Explains why dust clings to spinning fan blades: air velocity right at the blade surface is strictly zero.',
    goldenRuleFr:
      'En régime laminaire sur plaque plane : $\\delta(x) \\approx \\frac{5{,}0\\,x}{\\sqrt{Re_x}}$ ; en turbulent : $\\delta(x) \\approx \\frac{0{,}37\\,x}{Re_x^{1/5}}$.',
    goldenRuleEn:
      'On a flat plate: laminar $\\delta(x) \\approx \\frac{5{,}0\\,x}{\\sqrt{Re_x}}$, turbulent $\\delta(x) \\approx \\frac{0{,}37\\,x}{Re_x^{1/5}}$.',
    relatedToolId: 'head_loss',
    relatedSection: 'lab',
  },
  {
    id: 'tension-vapeur',
    term: 'pv(T)',
    symbol: 'p_v(T)',
    category: 'pressures',
    categoryLabelFr: 'Pression & Pertes',
    categoryLabelEn: 'Pressure & Losses',
    fullNameFr: 'Pression de vapeur saturante d’un liquide ($p_v(T)$)',
    fullNameEn: 'Saturation Vapor Pressure ($p_v(T)$)',
    shortDefinitionFr:
      'Pression d’équilibre liquide–vapeur à la température $T$. Si la pression statique descend sous $p_v(T)$, le liquide se vaporise instantanément même sans chauffage supplémentaire.',
    shortDefinitionEn:
      'Liquid–vapor equilibrium pressure at temperature $T$. Whenever local static pressure drops below $p_v(T)$, flashing or cavitation begins.',
    plainAnalogyFr:
      'À $20\\,^\\circ\\text{C}$, l’eau bout dès que sa pression absolue tombe sous $2{,}34\\text{ kPa}$ ($0{,}023\\text{ bar}$) ; à $90\\,^\\circ\\text{C}$, elle bout dès $70{,}1\\text{ kPa}$.',
    plainAnalogyEn:
      'At $20\\,^\\circ\\text{C}$ water boils at $2{,}34\\text{ kPa}$, whereas hot $90\\,^\\circ\\text{C}$ water boils as soon as pressure drops under $70{,}1\\text{ kPa}$.',
    goldenRuleFr:
      'Toujours vérifier $p_v(T)$ à la température maximale de service : un fluide chaud réduit fortement le $\\mathrm{NPSH}_a$.',
    goldenRuleEn:
      'Always evaluate $p_v(T)$ at maximum operating fluid temperature since hot liquids severely shrink $\\mathrm{NPSH}_a$.',
    relatedToolId: 'npsha',
    relatedSection: 'pumps',
  },
  {
    id: 'weber',
    term: 'We',
    symbol: 'We',
    category: 'regimes',
    categoryLabelFr: 'Régimes d’écoulement',
    categoryLabelEn: 'Flow Regimes',
    fullNameFr: 'Nombre de Weber ($We = \\rho v^2 L / \\sigma_s$)',
    fullNameEn: 'Weber Number ($We = \\rho v^2 L / \\sigma_s$)',
    shortDefinitionFr:
      'Rapport sans dimension entre forces d’inertie $\\rho v^2$ et forces de tension superficielle $\\sigma_s/L$. Gouverne la fragmentation des gouttes, des jets pulvérisés et des bulles.',
    shortDefinitionEn:
      'Dimensionless ratio of inertial force $\\rho v^2$ to surface tension force $\\sigma_s/L$, governing droplet atomization, sprays, and bubble breakup.',
    plainAnalogyFr:
      'Lorsque $We$ est faible, la tension de surface maintient la goutte sphérique ; à grand $We$, le jet éclate en brouillard.',
    plainAnalogyEn:
      'Low $We$ keeps droplets round under surface tension; high $We$ shatters liquid sheets into fine mist.',
    goldenRuleFr:
      'L’atomisation d’une goutte survient typiquement lorsque $We > We_{\\text{crit}} \\approx 12$.',
    goldenRuleEn:
      'Secondary droplet breakup typically occurs beyond critical Weber number $We_{\\text{crit}} \\approx 12$.',
    relatedToolId: 'bernoulli',
  },
  {
    id: 'auto-amorcage',
    term: 'Amorçage',
    symbol: 'H_{\\text{asp}}',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Amorçage et hauteur géométrique d’aspiration ($H_{\\text{asp}}$)',
    fullNameEn: 'Pump Priming & Static Suction Lift ($H_{\\text{suc}}$)',
    shortDefinitionFr:
      'Évacuation complète de l’air contenu dans la volute et la conduite d’aspiration avant démarrage. Une pompe centrifuge non auto-amorçante développe une pression $\\rho g H$ trop faible avec l’air ($\\rho_{\\text{air}} \\approx 1{,}2\\text{ kg/m}^3$) pour aspirer le liquide.',
    shortDefinitionEn:
      'Replacing trapped air with liquid inside the suction line and volute prior to startup. Air density ($1{,}2\\text{ kg/m}^3$) produces negligible head $\\rho g H$ compared to water.',
    plainAnalogyFr:
      'Une hélice marine brassant uniquement de l’air ne déplace aucune colonne d’eau : le corps de pompe doit être noyé au préalable.',
    plainAnalogyEn:
      'Spinning a boat propeller in air pulls zero water: the casing must stay flooded with dense liquid.',
    goldenRuleFr:
      'Installer un clapet de pied avec crépine en fond de puisard et maintenir la hauteur d’aspiration pratique sous $6\\text{–}7\\text{ m}$ pour l’eau froide.',
    goldenRuleEn:
      'Fit a submerged foot check valve and keep practical static suction lift under $6\\text{–}7\\text{ m}$ for cold water.',
    relatedSection: 'pumps',
  },
  {
    id: 'coupure-pompe',
    term: 'H0 (Coupure)',
    symbol: 'H_0',
    category: 'pumps',
    categoryLabelFr: 'Pompes & Moteurs',
    categoryLabelEn: 'Pumps & Motors',
    fullNameFr: 'Hauteur manométrique à débit nul ($H_0$ vanne fermée)',
    fullNameEn: 'Shut-off Head ($H_0$ at $Q = 0$)',
    shortDefinitionFr:
      'Hauteur maximale générée par une pompe centrifuge lorsque la vanne de refoulement est fermée ($Q = 0$). Toute la puissance d’entraînement $P_0$ se dissipe en échauffement interne du liquide emprisonné.',
    shortDefinitionEn:
      'Maximum static head generated by a centrifugal pump against a closed discharge valve ($Q = 0$). Zero useful hydraulic work exits; shaft power heats trapped liquid.',
    plainAnalogyFr:
      'C’est l’altitude limite que la colonne d’eau atteint verticalement avant de rester immobile.',
    plainAnalogyEn:
      'The static ceiling elevation a water column climbs vertically before stalling at zero discharge.',
    goldenRuleFr:
      'Vérifier $H_0 > H_{\\text{géo}}$ pour amorcer l’écoulement, sans jamais maintenir une pompe vanne fermée plus de $30\\text{–}60\\text{ s}$.',
    goldenRuleEn:
      'Ensure $H_0 > H_{\\text{static}}$ to establish flow, and never run deadheaded ($Q = 0$) longer than $30\\text{–}60\\text{ s}$.',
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
    badgeFr: 'Hydraulique domestique & Forage',
    badgeEn: 'Domestic & Borehole Pumping',
    titleFr: 'Alimenter un réseau domestique depuis un puits de $15\\text{ m}$ sans cavitation',
    titleEn: 'Supplying a domestic line from a $15\\text{ m}$ well without cavitation',
    situationFr:
      'Puiser de l’eau au fond d’un puits à $z_{\\text{asp}} = -15\\text{ m}$ pour alimenter une installation à $Q = 2{,}5\\text{ m}^3\\text{/h}$ sous une pression utile finale de $p_2 = 3\\text{ bar}$.',
    situationEn:
      'Draw water from a $15\\text{ m}$ deep well to supply fixtures at $Q = 2{,}5\\text{ m}^3\\text{/h}$ with $p_2 = 3\\text{ bar}$ residual pressure.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Calculer la hauteur géométrique pure $H_g$',
        actionEn: 'Calculate pure static elevation lift $H_g$',
        explanationFr:
          'Distance verticale entre le niveau dynamique dans le puits et le point de puisage le plus haut : $H_g = 15\\text{ m}$.',
        explanationEn: 'Vertical lift from dynamic well water level to upper tap: $H_g = 15\\text{ m}$.',
        resultFr: '$H_g = 15\\text{ m}$',
        resultEn: '$H_g = 15\\text{ m}$',
      },
      {
        num: '2',
        actionFr: 'Convertir la pression résiduelle en hauteur d’eau',
        actionEn: 'Convert terminal pressure into meters of head',
        explanationFr:
          '$\\frac{p_2}{\\rho g} = \\frac{3\\times 10^5}{998{,}2 \\times 9{,}81} \\approx 30{,}6\\text{ m}$ (ordre de grandeur pratique : $1\\text{ bar} \\approx 10\\text{ mCE}$).',
        explanationEn:
          '$\\frac{p_2}{\\rho g} = \\frac{3\\times 10^5}{998{,}2 \\times 9{,}81} \\approx 30{,}6\\text{ m}$ (rule of thumb: $1\\text{ bar} \\approx 10\\text{ m}$).',
        resultFr: '$h_{\\text{utile}} \\approx 30\\text{ m}$',
        resultEn: '$h_{\\text{req}} \\approx 30\\text{ m}$',
      },
      {
        num: '3',
        actionFr: 'Estimer les pertes de charge $\\Delta H$',
        actionEn: 'Estimate pipe friction head losses $\\Delta H$',
        explanationFr:
          'Dans une conduite polyéthylène de diamètre intérieur $D = 32\\text{ mm}$ sur $L = 40\\text{ m}$ à $Q = 2{,}5\\text{ m}^3\\text{/h}$, la formule de Darcy–Weisbach donne $\\Delta H \\approx 5\\text{ m}$.',
        explanationEn:
          'Through $40\\text{ m}$ of $32\\text{ mm}$ bore PE tubing at $Q = 2{,}5\\text{ m}^3\\text{/h}$, Darcy–Weisbach gives $\\Delta H \\approx 5\\text{ m}$.',
        resultFr: '$\\Delta H \\approx 5\\text{ m}$',
        resultEn: '$\\Delta H \\approx 5\\text{ m}$',
      },
      {
        num: '4',
        actionFr: 'Additionner la hauteur manométrique totale $H_{\\text{MT}}$',
        actionEn: 'Sum all terms for required $\\mathrm{TDH}$',
        explanationFr:
          '$H_{\\text{MT}} = H_g + h_{\\text{utile}} + \\Delta H = 15 + 30 + 5 = 50\\text{ m}$.',
        explanationEn: '$\\mathrm{TDH} = H_g + h_{\\text{req}} + \\Delta H = 15 + 30 + 5 = 50\\text{ m}$.',
        resultFr: '$H_{\\text{MT}} = 50\\text{ m}$ ($5\\text{ bar}$)',
        resultEn: '$\\mathrm{TDH} = 50\\text{ m}$ ($5\\text{ bar}$)',
      },
      {
        num: '5',
        actionFr: 'Vérifier la limite physique d’aspiration ($\\mathrm{NPSH}_a$)',
        actionEn: 'Check physical suction limit ($\\mathrm{NPSH}_a$)',
        explanationFr:
          'La pression atmosphérique vaut $\\frac{p_{\\text{atm}}}{\\rho g} \\approx 10{,}33\\text{ m}$. À $-15\\text{ m}$, $\\mathrm{NPSH}_a < 0\\text{ m}$ : une pompe de surface ne peut jamais aspirer à cette profondeur. Une pompe immergée en fond de forage ($z_{\\text{asp}} > 0$) est obligatoire.',
        explanationEn:
          'Atmospheric pressure supports at most $\\frac{p_{\\text{atm}}}{\\rho g} \\approx 10{,}33\\text{ m}$. At $-15\\text{ m}$, $\\mathrm{NPSH}_a < 0\\text{ m}$: a submerged borehole pump is mandatory.',
        resultFr: 'Pompe immergée $H = 50\\text{ m}$ à $Q = 2{,}5\\text{ m}^3\\text{/h}$',
        resultEn: 'Submersible pump $H = 50\\text{ m}$ at $Q = 2{,}5\\text{ m}^3\\text{/h}$',
      },
    ],
    takeawayFr:
      'Une pompe de surface ne peut jamais aspirer à plus de $7\\text{–}8\\text{ m}$ de dénivelé vertical sans cavitation immédiate ($\mathrm{NPSH}_a < 0$). Au-delà, installez une pompe immergée.',
    takeawayEn:
      'Surface pumps physically cannot lift water deeper than $7\\text{–}8\\text{ m}$ without immediate cavitation. Install a submerged pump below water level.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Ouvrir l’atelier Pompes',
    presetButtonLabelEn: 'Open Pump Workbench',
  },
  {
    id: 'tuyau-diametre',
    badgeFr: 'Plomberie & Réseaux Industriels',
    badgeEn: 'Piping & Process Hydraulics',
    titleFr: 'Impact de la loi en $1/D^5$ sur le dimensionnement d’une conduite',
    titleEn: 'Impact of the $1/D^5$ friction scaling law on pipe sizing',
    situationFr:
      'Transporter $Q = 10\\text{ m}^3\\text{/h}$ d’eau sur $L = 100\\text{ m}$ : comparer une conduite de diamètre $D = 25\\text{ mm}$ et une conduite de $D = 50\\text{ mm}$.',
    situationEn:
      'Convey $Q = 10\\text{ m}^3\\text{/h}$ of water over $L = 100\\text{ m}$: compare $D = 25\\text{ mm}$ versus $D = 50\\text{ mm}$.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Tester le diamètre sous-dimensionné $D = 25\\text{ mm}$',
        actionEn: 'Evaluate undersized $D = 25\\text{ mm}$ pipe',
        explanationFr:
          'Vitesse $v = \\frac{4Q}{\\pi D^2} = 5{,}66\\text{ m/s}$ (excessive). Darcy–Weisbach donne $\\Delta H \\approx 85\\text{ m}$ ($8{,}5\\text{ bar}$ perdus uniquement en frottements).',
        explanationEn:
          'Velocity surges to $v = 5{,}66\\text{ m/s}$. Darcy–Weisbach yields $\\Delta H \\approx 85\\text{ m}$ ($8{,}5\\text{ bar}$ wasted purely in wall friction).',
        resultFr: '$v = 5{,}66\\text{ m/s}$ | $\\Delta H \\approx 85\\text{ m}$',
        resultEn: '$v = 5{,}66\\text{ m/s}$ | $\\Delta H \\approx 85\\text{ m}$',
      },
      {
        num: '2',
        actionFr: 'Doubler le diamètre à $D = 50\\text{ mm}$',
        actionEn: 'Double pipe diameter to $D = 50\\text{ mm}$',
        explanationFr:
          'La section quadruple, divisant la vitesse par $4$ ($v = 1{,}41\\text{ m/s}$). La perte de charge chute à $\\Delta H \\approx 2{,}6\\text{ m}$ ($0{,}26\\text{ bar}$).',
        explanationEn:
          'Cross-sectional area quadruples, lowering velocity by $4\\times$ ($v = 1{,}41\\text{ m/s}$). Friction head collapses to $\\Delta H \\approx 2{,}6\\text{ m}$.',
        resultFr: '$v = 1{,}41\\text{ m/s}$ | $\\Delta H \\approx 2{,}6\\text{ m}$',
        resultEn: '$v = 1{,}41\\text{ m/s}$ | $\\Delta H \\approx 2{,}6\\text{ m}$',
      },
    ],
    takeawayFr:
      'Doubler le diamètre ($25 \\to 50\\text{ mm}$) divise les pertes par $2^5 \\approx 32$. L’économie de puissance électrique $\\Delta P = \\rho g Q \\Delta H$ amortit rapidement le surcoût de tuyauterie.',
    takeawayEn:
      'Doubling diameter cuts head loss by roughly $2^5 \\approx 32$. Electrical pumping savings $\\Delta P = \\rho g Q \\Delta H$ rapidly pay back the larger pipe.',
    toolId: 'head_loss',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Calculer dans Pertes de charge',
    presetButtonLabelEn: 'Open Head Loss Solver',
  },
  {
    id: 'bruit-cavitation',
    badgeFr: 'Diagnostic Atelier & Exploitation',
    badgeEn: 'Workshop Diagnostics',
    titleFr: 'Éliminer une cavitation bruyante sur une pompe centrifuge',
    titleEn: 'Cure severe gravel-noise cavitation in a centrifugal pump',
    situationFr:
      'Une pompe centrifuge émet un bruit de gravier métallique et subit une chute de débit accompagnée d’échauffement du corps de pompe.',
    situationEn:
      'An industrial centrifugal pump produces gravel-like noise, loses discharge head, and overheats.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Identifier la signature acoustique',
        actionEn: 'Identify acoustic cavitation signature',
        explanationFr:
          'Des micro-poches de vapeur formées sous $p < p_v(T)$ implosent violemment à l’entrée des aubes ($\mathrm{NPSH}_a < \mathrm{NPSH}_r$).',
        explanationEn:
          'Vapor pockets formed where $p < p_v(T)$ implode violently against impeller vanes ($\mathrm{NPSH}_a < \mathrm{NPSH}_r$).',
        resultFr: '$\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$',
        resultEn: '$\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$',
      },
      {
        num: '2',
        actionFr: 'Contrôler la ligne d’aspiration',
        actionEn: 'Inspect suction line resistance',
        explanationFr:
          'Vérifier : $1)$ crépine colmatée, $2)$ conduite d’aspiration trop longue ou étroite ($h_{f,\\text{asp}}$ élevé), $3)$ vanne d’aspiration partiellement fermée.',
        explanationEn:
          'Check: $1)$ fouled strainer, $2)$ high suction friction $h_{f,\\text{suc}}$, $3)$ partially closed suction isolation valve.',
        resultFr: 'Vanne d’aspiration étranglée détectée',
        resultEn: 'Choked suction valve detected',
      },
      {
        num: '3',
        actionFr: 'Appliquer le réglage au refoulement',
        actionEn: 'Throttle exclusively at discharge',
        explanationFr:
          'Ouvrir la vanne d’aspiration à $100\\,\\%$ et réguler le débit uniquement par la vanne de refoulement aval pour restaurer $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$.',
        explanationEn:
          'Open the suction valve $100\\,\\%$ and throttle exclusively on the discharge valve to restore $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$.',
        resultFr: '$\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$',
        resultEn: '$\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$',
      },
    ],
    takeawayFr:
      'On ne vanne jamais à l’aspiration d’une pompe : toute restriction amont réduit directement $\\mathrm{NPSH}_a$ et déclenche la cavitation.',
    takeawayEn:
      'Never throttle on the suction side of a pump: upstream losses subtract directly from $\\mathrm{NPSH}_a$ and induce cavitation.',
    toolId: 'npsha',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Calculer la marge NPSHa',
    presetButtonLabelEn: 'Verify NPSHa Margin',
  },
  {
    id: 'station-relevage',
    badgeFr: 'Assainissement & Génie Civil',
    badgeEn: 'Wastewater & Civil Hydraulics',
    titleFr: 'Dimensionner un poste de relevage à vitesse d’autocurage ($v \\ge 0{,}8\\text{ m/s}$)',
    titleEn: 'Size a wastewater lift station maintaining self-cleaning velocity ($v \\ge 0{,}8\\text{ m/s}$)',
    situationFr:
      'Refouler $Q = 15\\text{ m}^3\\text{/h}$ d’eaux chargées sur $L = 45\\text{ m}$ avec une hauteur géométrique $H_g = 7\\text{ m}$ sans provoquer d’ensablement.',
    situationEn:
      'Pump $Q = 15\\text{ m}^3\\text{/h}$ of wastewater over $L = 45\\text{ m}$ with $H_g = 7\\text{ m}$ static lift without solids settling.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Choisir le diamètre vérifiant $0{,}8 \\le v \\le 1{,}5\\text{ m/s}$',
        actionEn: 'Select bore satisfying $0{,}8 \\le v \\le 1{,}5\\text{ m/s}$',
        explanationFr:
          'Avec $D = 65\\text{ mm}$ ($\\mathrm{DN}\\,65$), la vitesse vaut $v = \\frac{4\\,(15/3\\,600)}{\\pi\\,(0{,}065)^2} = 1{,}26\\text{ m/s}$, assurant l’autocurage des sables.',
        explanationEn:
          'With $D = 65\\text{ mm}$ ($\\mathrm{DN}\\,65$), velocity is $v = 1{,}26\\text{ m/s}$, safely preventing sediment deposition.',
        resultFr: '$\\mathrm{DN}\\,65$ ($v = 1{,}26\\text{ m/s}$)',
        resultEn: '$\\mathrm{DN}\\,65$ ($v = 1{,}26\\text{ m/s}$)',
      },
      {
        num: '2',
        actionFr: 'Sommer les pertes linéaires et singulières $\\Delta H$',
        actionEn: 'Sum frictional and fitting losses $\\Delta H$',
        explanationFr:
          'Conduite PVC ($h_f = 1{,}8\\text{ m}$) + clapet à boule et coudes ($h_s = 1{,}2\\text{ m}$) donnent $\\Delta H = 3{,}0\\text{ m}$.',
        explanationEn: 'PVC friction ($h_f = 1{,}8\\text{ m}$) plus ball check valve and bends ($h_s = 1{,}2\\text{ m}$) give $\\Delta H = 3{,}0\\text{ m}$.',
        resultFr: '$\\Delta H = 3{,}0\\text{ m}$',
        resultEn: '$\\Delta H = 3{,}0\\text{ m}$',
      },
      {
        num: '3',
        actionFr: 'Calculer $H_{\\text{MT}}$ et la puissance moteur',
        actionEn: 'Compute $\\mathrm{TDH}$ and motor power',
        explanationFr:
          '$H_{\\text{MT}} = 7 + 3 = 10\\text{ m}$ ; $P_{\\text{hyd}} = \\rho g Q H = 409\\text{ W}$. Avec un rendement de roue vortex $\\eta = 55\\,\\%$, $P_{\\text{arbre}} = 745\\text{ W}$ : choisir un moteur normalisé de $1{,}1\\text{ kW}$.',
        explanationEn:
          '$\\mathrm{TDH} = 10\\text{ m}$; $P_{\\text{hyd}} = 409\\text{ W}$. With $55\\,\\%$ vortex efficiency, $P_{\\text{shaft}} = 745\\text{ W}$, requiring a standard $1{,}1\\text{ kW}$ motor.',
        resultFr: '$H_{\\text{MT}} = 10\\text{ m}$ | $P_{\\text{mot}} = 1{,}1\\text{ kW}$',
        resultEn: '$\\mathrm{TDH} = 10\\text{ m}$ | $P_{\\text{motor}} = 1{,}1\\text{ kW}$',
      },
    ],
    takeawayFr:
      'En eaux chargées, un tuyau surdimensionné réduit $v < 0{,}8\\text{ m/s}$ et favorise les bouchages par décantation.',
    takeawayEn:
      'Oversizing slurry or wastewater piping lowers velocity below $0{,}8\\text{ m/s}$ and triggers solids settling.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Simuler dans le module Pompes',
    presetButtonLabelEn: 'Simulate in Pumps',
  },
  {
    id: 'conduite-forcee-hydro',
    badgeFr: 'Hydroélectricité & Turbines',
    badgeEn: 'Hydropower & Pelton Turbines',
    titleFr: 'Dimensionner une conduite forcée et une micro-turbine Pelton',
    titleEn: 'Size a hydropower penstock and Pelton micro-turbine',
    situationFr:
      'Un cours d’eau offre une chute brute $H = 80\\text{ m}$ et un débit $Q = 35\\text{ L/s}$ ($0{,}035\\text{ m}^3\\text{/s}$) le long d’une conduite de longueur $L = 200\\text{ m}$.',
    situationEn:
      'A stream provides $H = 80\\text{ m}$ gross head and $Q = 35\\text{ L/s}$ ($0{,}035\\text{ m}^3\\text{/s}$) over a $L = 200\\text{ m}$ penstock.',
    difficultyFr: 'Avancé',
    difficultyEn: 'Advanced',
    steps: [
      {
        num: '1',
        actionFr: 'Limiter les pertes en conduite à $< 5\\,\\%$ de $H$',
        actionEn: 'Keep penstock head loss $< 5\\,\\%$ of $H$',
        explanationFr:
          'Une conduite acier $\\mathrm{DN}\\,150$ donne $v = 1{,}98\\text{ m/s}$ et $Y/g = 2{,}2\\text{ m}$ ($2{,}75\\,\\%$ de perte), soit une chute nette $H_n = 80 - 2{,}2 = 77{,}8\\text{ m}$.',
        explanationEn:
          'A $\\mathrm{DN}\\,150$ steel penstock gives $v = 1{,}98\\text{ m/s}$ and $2{,}2\\text{ m}$ loss ($2{,}75\\,\\%$), yielding net head $H_n = 77{,}8\\text{ m}$.',
        resultFr: '$\\mathrm{DN}\\,150$ | $H_n = 77{,}8\\text{ m}$',
        resultEn: '$\\mathrm{DN}\\,150$ | $H_n = 77{,}8\\text{ m}$',
      },
      {
        num: '2',
        actionFr: 'Calculer la vitesse du jet libre $c_1$',
        actionEn: 'Compute free jet speed $c_1$',
        explanationFr:
          'Selon Torricelli ($C_v \\approx 0{,}98$) : $c_1 = C_v\\sqrt{2gH_n} \\approx 38{,}3\\text{ m/s}$, et vitesse périphérique optimale $U_{\\text{opt}} \\approx 0{,}47\\,c_1$.',
        explanationEn:
          'From Torricelli ($C_v \\approx 0{,}98$): $c_1 = C_v\\sqrt{2gH_n} \\approx 38{,}3\\text{ m/s}$, with optimal bucket rim speed $U_{\\text{opt}} \\approx 0{,}47\\,c_1$.',
        resultFr: '$c_1 \\approx 38{,}3\\text{ m/s}$',
        resultEn: '$c_1 \\approx 38{,}3\\text{ m/s}$',
      },
      {
        num: '3',
        actionFr: 'Évaluer la puissance électrique nette $P_{\\text{élec}}$',
        actionEn: 'Compute net electrical output $P_{\\text{elec}}$',
        explanationFr:
          '$P_{\\text{hyd}} = \\rho g Q H_n = 26{,}7\\text{ kW}$. Avec $\\eta_{\\text{turb}} = 88\\,\\%$ et $\\eta_{\\text{gén}} = 92\\,\\%$ ($\\eta_g = 81\\,\\%$), on obtient $P_{\\text{élec}} = 21{,}6\\text{ kW}$.',
        explanationEn:
          '$P_{\\text{hyd}} = 26{,}7\\text{ kW}$. With $\\eta_{\\text{turb}} = 88\\,\\%$ and $\\eta_{\\text{gen}} = 92\\,\\%$ ($\\eta_g = 81\\,\\%$), net electric output is $21{,}6\\text{ kW}$.',
        resultFr: '$P_{\\text{élec}} \\approx 21{,}6\\text{ kW}$',
        resultEn: '$P_{\\text{elec}} \\approx 21{,}6\\text{ kW}$',
      },
    ],
    takeawayFr:
      'Pour une turbine Pelton, maintenir $U/c_1 \\in [0{,}44 ; 0{,}50]$ et $D/d \\ge 9$ afin de maximiser le rendement de déviation dans les augets.',
    takeawayEn:
      'Keep $U/c_1 \\in [0{,}44 ; 0{,}50]$ and wheel-to-jet ratio $D/d \\ge 9$ on Pelton wheels for peak bucket energy transfer.',
    toolId: 'bernoulli',
    targetSection: 'turbines',
    presetButtonLabelFr: 'Ouvrir l’atelier Turbines',
    presetButtonLabelEn: 'Open Turbines Workbench',
  },
  {
    id: 'ventilation-pitot',
    badgeFr: 'Aéraulique & Métrologie',
    badgeEn: 'HVAC & Flow Metering',
    titleFr: 'Mesurer le débit d’air en gaine par sonde de Pitot–Prandtl',
    titleEn: 'Measure air duct flow rate via Pitot–Prandtl tube',
    situationFr:
      'Contrôler le débit d’air dans une gaine circulaire de diamètre $D = 400\\text{ mm}$ où une sonde de Pitot mesure une pression dynamique moyenne $\\Delta p = 145\\text{ Pa}$.',
    situationEn:
      'Measure air flow inside a $D = 400\\text{ mm}$ circular duct with a Pitot–Prandtl probe reading $\\Delta p = 145\\text{ Pa}$.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Retenir la masse volumique de l’air sec à $20\\,^\\circ\\text{C}$',
        actionEn: 'Set dry air density at $20\\,^\\circ\\text{C}$',
        explanationFr:
          'Sous $p = 101{,}325\\text{ kPa}$ et $T = 20\\,^\\circ\\text{C}$, $\\rho = 1{,}204\\text{ kg/m}^3$.',
        explanationEn: 'At $p = 101{,}325\\text{ kPa}$ and $20\\,^\\circ\\text{C}$, $\\rho = 1{,}204\\text{ kg/m}^3$.',
        resultFr: '$\\rho = 1{,}204\\text{ kg/m}^3$',
        resultEn: '$\\rho = 1{,}204\\text{ kg/m}^3$',
      },
      {
        num: '2',
        actionFr: 'Convertir $\\Delta p$ en vitesse d’air $v$',
        actionEn: 'Convert dynamic pressure $\\Delta p$ to velocity $v$',
        explanationFr:
          '$v = C_p\\sqrt{\\frac{2\\Delta p}{\\rho}} = 1{,}0\\sqrt{\\frac{2\\times 145}{1{,}204}} = 15{,}52\\text{ m/s}$.',
        explanationEn: '$v = C_p\\sqrt{\\frac{2\\Delta p}{\\rho}} = \\sqrt{\\frac{290}{1{,}204}} = 15{,}52\\text{ m/s}$.',
        resultFr: '$v = 15{,}5\\text{ m/s}$',
        resultEn: '$v = 15{,}5\\text{ m/s}$',
      },
      {
        num: '3',
        actionFr: 'Calculer le débit volumique $Q = A\\cdot v$',
        actionEn: 'Compute volumetric flow rate $Q = A\\cdot v$',
        explanationFr:
          '$A = \\frac{\\pi\\,(0{,}40)^2}{4} = 0{,}1257\\text{ m}^2 \\implies Q = 0{,}1257 \\times 15{,}52 = 1{,}95\\text{ m}^3\\text{/s} = 7\\,020\\text{ m}^3\\text{/h}$.',
        explanationEn: '$A = 0{,}1257\\text{ m}^2 \\implies Q = 1{,}95\\text{ m}^3\\text{/s} = 7\\,020\\text{ m}^3\\text{/h}$.',
        resultFr: '$Q = 7\\,020\\text{ m}^3\\text{/h}$',
        resultEn: '$Q = 7\\,020\\text{ m}^3\\text{/h}$',
      },
    ],
    takeawayFr:
      'La sonde de Pitot–Prandtl soustrait directement $p_{\\text{stat}}$ à $p_{\\text{totale}}$ (norme ISO 3966) sans pièce mobile.',
    takeawayEn:
      'A Pitot–Prandtl probe measures $p_{\\text{total}} - p_{\\text{static}} = \\frac{1}{2}\\rho v^2$ (ISO 3966) with zero moving parts.',
    toolId: 'pitot',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Ouvrir le solveur Tube de Pitot',
    presetButtonLabelEn: 'Open Pitot Solver',
  },
  {
    id: 'echangeur-boucle-fermee',
    badgeFr: 'Génie Climatique & Boucles Fermées',
    badgeEn: 'HVAC Closed Cooling Loops',
    titleFr: 'Calculer la $H_{\\text{MT}}$ d’une boucle fermée d’eau glacée ($H_g = 0$)',
    titleEn: 'Size a closed-loop chilled water circuit ($H_{\\text{static}} = 0$)',
    situationFr:
      'Un circuit fermé d’eau glacée alimente des ventilo-convecteurs à $15\\text{ m}$ de hauteur puis redescend au circulateur au sous-sol à $Q = 20\\text{ m}^3\\text{/h}$.',
    situationEn:
      'A sealed chilled-water loop climbs $15\\text{ m}$ to rooftop coils and returns to the basement circulator at $Q = 20\\text{ m}^3\\text{/h}$.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Appliquer l’équilibre hydrostatique de boucle fermée',
        actionEn: 'Apply closed-loop static balance',
        explanationFr:
          'Dans une boucle étanche pleine d’eau, la colonne descendante équilibre exactement la colonne montante : $H_g = 0\\text{ m}$.',
        explanationEn:
          'In a sealed water-filled loop, the returning column balances the rising column completely: $H_{\\text{static}} = 0\\text{ m}$.',
        resultFr: '$H_g = 0\\text{ m}$',
        resultEn: '$H_{\\text{static}} = 0\\text{ m}$',
      },
      {
        num: '2',
        actionFr: 'Sommer uniquement les pertes de charge $\\Delta H$',
        actionEn: 'Sum pipe and equipment friction drops $\\Delta H$',
        explanationFr:
          'Tuyauterie $\\mathrm{DN}\\,65$ ($3{,}2\\text{ m}$) + échangeur à plaques ($4{,}5\\text{ m}$) + vannes ($2{,}3\\text{ m}$) donnent $H_{\\text{MT}} = 10{,}0\\text{ m}$.',
        explanationEn:
          '$\\mathrm{DN}\\,65$ pipe ($3{,}2\\text{ m}$) + plate exchanger ($4{,}5\\text{ m}$) + control valves ($2{,}3\\text{ m}$) yield $\\mathrm{TDH} = 10{,}0\\text{ m}$.',
        resultFr: '$H_{\\text{MT}} = 10{,}0\\text{ m}$ ($1{,}0\\text{ bar}$)',
        resultEn: '$\\mathrm{TDH} = 10{,}0\\text{ m}$ ($1{,}0\\text{ bar}$)',
      },
      {
        num: '3',
        actionFr: 'Régler la pression statique à froid',
        actionEn: 'Set cold expansion vessel pressure',
        explanationFr:
          'Pour conserver $+0{,}5\\text{ bar}$ au point haut ($+15\\text{ m}$), la pression statique au sous-sol est réglée à $1{,}5 + 0{,}5 = 2{,}0\\text{ bar}$.',
        explanationEn:
          'To keep $+0{,}5\\text{ bar}$ gauge pressure at the $+15\\text{ m}$ roof coil, set basement fill pressure to $2{,}0\\text{ bar}$.',
        resultFr: '$p_{\\text{stat, sol}} = 2{,}0\\text{ bar}$',
        resultEn: '$p_{\\text{fill, base}} = 2{,}0\\text{ bar}$',
      },
    ],
    takeawayFr:
      'En boucle fermée (chauffage ou eau glacée), la hauteur du bâtiment n’entre jamais dans le calcul de $H_{\\text{MT}}$ : seules comptent les pertes de charge.',
    takeawayEn:
      'Never include building height in closed-loop pump $\\mathrm{TDH}$: only friction losses along the loop determine pump head.',
    toolId: 'head_loss',
    targetSection: 'pumps',
    presetButtonLabelFr: 'Calculer une boucle fermée',
    presetButtonLabelEn: 'Calculate Closed Loop',
  },
  {
    id: 'air-comprime-atelier',
    badgeFr: 'Pneumatique & Réseaux d’Air',
    badgeEn: 'Industrial Compressed Air',
    titleFr: 'Limiter $\\Delta p$ sur un anneau d’air comprimé sous $7\\text{ bar}$',
    titleEn: 'Minimize $\\Delta p$ across a $7\\text{ bar}$ compressed air ring main',
    situationFr:
      'Distribuer $120\\text{ Nm}^3\\text{/h}$ d’air comprimé à $7\\text{ bar}$ relatifs ($8\\text{ bar}$ absolus) sur une boucle d’atelier de $L = 60\\text{ m}$.',
    situationEn:
      'Distribute $120\\text{ Nm}^3\\text{/h}$ of compressed air at $7\\text{ barg}$ ($8\\text{ bara}$) along a $60\\text{ m}$ workshop header.',
    difficultyFr: 'Avancé',
    difficultyEn: 'Advanced',
    steps: [
      {
        num: '1',
        actionFr: 'Convertir $\\text{Nm}^3\\text{/h}$ en débit réel sous pression',
        actionEn: 'Convert $\\text{Nm}^3\\text{/h}$ to actual pressurized flow',
        explanationFr:
          'Sous $8\\text{ bar}$ absolus, le volume est divisé par $8$ : $Q_{\\text{réel}} = 120 / 8 = 15\\text{ m}^3\\text{/h}$ ($\\rho \\approx 9{,}6\\text{ kg/m}^3$).',
        explanationEn: 'At $8\\text{ bara}$, gas compresses $8\\times$: $Q_{\\text{act}} = 120/8 = 15\\text{ m}^3\\text{/h}$ ($\\rho \\approx 9{,}6\\text{ kg/m}^3$).',
        resultFr: '$Q_{\\text{réel}} = 15\\text{ m}^3\\text{/h}$',
        resultEn: '$Q_{\\text{act}} = 15\\text{ m}^3\\text{/h}$',
      },
      {
        num: '2',
        actionFr: 'Vérifier la vitesse $v < 10\\text{ m/s}$',
        actionEn: 'Verify velocity $v < 10\\text{ m/s}$',
        explanationFr:
          'Avec un tube $\\mathrm{DN}\\,25$ ($D = 27\\text{ mm}$), la vitesse vaut $v = 7{,}3\\text{ m/s}$, sous le seuil acoustique de $10\\text{ m/s}$.',
        explanationEn: 'In $\\mathrm{DN}\\,25$ ($27\\text{ mm}$ ID), air speed is $v = 7{,}3\\text{ m/s}$, well under $10\\text{ m/s}$.',
        resultFr: '$\\mathrm{DN}\\,25$ ($v = 7{,}3\\text{ m/s}$)',
        resultEn: '$\\mathrm{DN}\\,25$ ($v = 7{,}3\\text{ m/s}$)',
      },
      {
        num: '3',
        actionFr: 'Comparer antenne simple vs boucle fermée',
        actionEn: 'Compare dead-end header vs closed ring loop',
        explanationFr:
          'En antenne droite : $\\Delta p = 0{,}06\\text{ bar}$. En fermant la boucle en anneau (deux chemins parallèles à mi-débit), $\\Delta p \\propto Q^2$ est divisé par $4$ : $\\Delta p = 0{,}015\\text{ bar}$.',
        explanationEn:
          'Dead-end drops $0{,}06\\text{ bar}$; closing the loop splits flow symmetrically and quarters $\\Delta p \\propto Q^2$ to $0{,}015\\text{ bar}$.',
        resultFr: '$\\Delta p_{\\text{boucle}} = 0{,}015\\text{ bar}$',
        resultEn: '$\\Delta p_{\\text{ring}} = 0{,}015\\text{ bar}$',
      },
    ],
    takeawayFr:
      'Boucler une distribution d’air comprimé divise la chute de pression par $4$ tout en stabilisant la pression aux postes d’extrémité.',
    takeawayEn:
      'Ring-main distribution divides pressure drop by $4$ and keeps tool supply pressure uniform.',
    toolId: 'compressible',
    targetSection: 'networks',
    presetButtonLabelFr: 'Ouvrir Solveur Réseaux / Gaz',
    presetButtonLabelEn: 'Open Network / Gas Solver',
  },
  {
    id: 'irrigation-goutte',
    badgeFr: 'Hydraulique Agricole & Solaire',
    badgeEn: 'Agricultural Drip Irrigation',
    titleFr: 'Dimensionner un pompage solaire pour irrigation goutte-à-goutte',
    titleEn: 'Size a solar drip-irrigation pumping line',
    situationFr:
      'Alimenter une rampe polyéthylène de $L = 200\\text{ m}$ à $Q = 4\\text{ m}^3\\text{/h}$ avec une pression de service aux goutteurs de $p_2 = 1{,}5\\text{ bar}$.',
    situationEn:
      'Feed a $200\\text{ m}$ PE irrigation manifold at $Q = 4\\text{ m}^3\\text{/h}$ with $p_2 = 1{,}5\\text{ bar}$ emitter pressure.',
    difficultyFr: 'Débutant',
    difficultyEn: 'Beginner',
    steps: [
      {
        num: '1',
        actionFr: 'Calculer pertes de charge conduite + filtration',
        actionEn: 'Sum pipe and filter losses',
        explanationFr:
          'Conduite PE $D_{\\text{int}} = 35\\text{ mm}$ ($6{,}5\\text{ m}$) + filtre à disques partiellement encrassé ($3{,}0\\text{ m}$) = $9{,}5\\text{ m}$.',
        explanationEn: 'PE tube $D_{\\text{in}} = 35\\text{ mm}$ ($6{,}5\\text{ m}$) + soiled disk filter ($3{,}0\\text{ m}$) = $9{,}5\\text{ m}$.',
        resultFr: '$\\Delta H = 9{,}5\\text{ m}$',
        resultEn: '$\\Delta H = 9{,}5\\text{ m}$',
      },
      {
        num: '2',
        actionFr: 'Ajouter la pression des goutteurs ($1{,}5\\text{ bar}$)',
        actionEn: 'Add emitter head ($1{,}5\\text{ bar}$)',
        explanationFr:
          '$H_{\\text{MT}} = 9{,}5 + 15{,}3 \\approx 25\\text{ m}$ ($2{,}5\\text{ bar}$).',
        explanationEn: '$\\mathrm{TDH} = 9{,}5 + 15{,}3 \\approx 25\\text{ m}$ ($2{,}5\\text{ bar}$).',
        resultFr: '$H_{\\text{MT}} \\approx 25\\text{ m}$',
        resultEn: '$\\mathrm{TDH} \\approx 25\\text{ m}$',
      },
      {
        num: '3',
        actionFr: 'Déterminer la puissance électrique requise',
        actionEn: 'Compute required electrical wattage',
        explanationFr:
          '$P_{\\text{hyd}} = 272\\text{ W}$ ; avec un rendement global $\\eta_g = 50\\,\\%$, il faut $P_{\\text{élec}} \\approx 550\\text{ W}$.',
        explanationEn: '$P_{\\text{hyd}} = 272\\text{ W}$; at $50\\,\\%$ overall efficiency, $P_{\\text{elec}} \\approx 550\\text{ W}$.',
        resultFr: '$P_{\\text{élec}} \\approx 550\\text{ W}$',
        resultEn: '$P_{\\text{elec}} \\approx 550\\text{ W}$',
      },
    ],
    takeawayFr:
      'Toujours intégrer $3$ à $5\\text{ m}$ de marge pour l’encrassement des filtres entre deux lavages.',
    takeawayEn:
      'Always reserve $3\\text{–}5\\text{ m}$ of extra head margin for gradual filter fouling.',
    toolId: 'head_loss',
    targetSection: 'calculator',
    presetButtonLabelFr: 'Simuler dans Pertes de charge',
    presetButtonLabelEn: 'Simulate Head Loss',
  },
  {
    id: 'siphon-vidange',
    badgeFr: 'Écoulements Gravitaires',
    badgeEn: 'Gravity Siphoning',
    titleFr: 'Vérifier la tenue au vide au sommet d’un siphon de vidange',
    titleEn: 'Verify apex vacuum safety of a gravity drain siphon',
    situationFr:
      'Vidanger un bassin par-dessus un merlon de $z_{\\text{sommet}} = +3{,}5\\text{ m}$ vers un rejet situé $6\\text{ m}$ sous le plan d’eau ($\\Delta z = 6\\text{ m}$).',
    situationEn:
      'Siphon-drain a basin over a $z_{\\text{crest}} = +3{,}5\\text{ m}$ embankment to an outlet $6\\text{ m}$ below source surface.',
    difficultyFr: 'Intermédiaire',
    difficultyEn: 'Intermediate',
    steps: [
      {
        num: '1',
        actionFr: 'Vérifier la hauteur maximale admissible au sommet',
        actionEn: 'Check crest height against vacuum limit',
        explanationFr:
          'Avec $z_{\\text{sommet}} = 3{,}5\\text{ m} < 7\\text{ m}$ limite pratique, la colonne d’eau reste continue sans désamorçage.',
        explanationEn: 'At $z_{\\text{crest}} = 3{,}5\\text{ m} < 7\\text{ m}$ practical limit, water remains cohesive.',
        resultFr: '$3{,}5\\text{ m} < 7\\text{ m}$ (sûr)',
        resultEn: '$3{,}5\\text{ m} < 7\\text{ m}$ (safe)',
      },
      {
        num: '2',
        actionFr: 'Calculer la pression absolue au point haut',
        actionEn: 'Compute absolute apex pressure',
        explanationFr:
          '$p_{\\text{sommet}} \\approx p_{\\text{atm}} - \\rho g z_{\\text{sommet}} - \\rho g h_{f,\\text{amont}} \\approx 0{,}65\\text{ bar} \\gg p_v = 0{,}023\\text{ bar}$.',
        explanationEn:
          '$p_{\\text{apex}} \\approx p_{\\text{atm}} - \\rho g z_{\\text{crest}} - \\rho g h_{f,\\text{up}} \\approx 0{,}65\\text{ bar} \\gg p_v = 0{,}023\\text{ bar}$.',
        resultFr: '$p_{\\text{sommet}} \\approx 0{,}65\\text{ bar}$',
        resultEn: '$p_{\\text{apex}} \\approx 0{,}65\\text{ bara}$',
      },
      {
        num: '3',
        actionFr: 'Calculer le débit de vidange par Bernoulli généralisé',
        actionEn: 'Compute drain velocity via generalized Bernoulli',
        explanationFr:
          'La hauteur motrice vaut $\\Delta z = 6\\text{ m}$ ; en comptant $30\\,\\%$ de pertes dans la conduite, $v \\approx \\sqrt{2g(6 - \\Delta H)} \\approx 8{,}2\\text{ m/s}$.',
        explanationEn:
          'Driving drop is $\\Delta z = 6\\text{ m}$; with $30\\,\\%$ pipe losses, discharge velocity is $v \\approx 8{,}2\\text{ m/s}$.',
        resultFr: '$v \\approx 8{,}2\\text{ m/s}$',
        resultEn: '$v \\approx 8{,}2\\text{ m/s}$',
      },
    ],
    takeawayFr:
      'Un siphon requiert un amorçage initial complet, une sortie plus basse que le bassin amont ($\Delta z > 0$) et un sommet sous $+7\\text{ m}$.',
    takeawayEn:
      'A siphon requires full initial priming, an outlet below source water surface, and an apex strictly under $+7\\text{ m}$.',
    toolId: 'bernoulli',
    targetSection: 'lab',
    presetButtonLabelFr: 'Tester Bernoulli au Banc 1D',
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
    questionFr:
      'Si vous doublez le diamètre intérieur $D$ d’une conduite pour un même débit $Q$, les pertes de charge linéaires $h_f$ sont :',
    questionEn:
      'If you double pipe inner diameter $D$ for the same flow rate $Q$, friction head loss $h_f$ is:',
    optionsFr: [
      'Divisées par $2$ seulement',
      'Divisées par environ $32$ (loi en $1/D^5$)',
      'Multipliées par $2$',
    ],
    optionsEn: [
      'Halved (divided by $2$)',
      'Divided by roughly $32$ ($1/D^5$ scaling law)',
      'Doubled',
    ],
    correctIdx: 1,
    explanationFr:
      'Exact : selon Darcy–Weisbach, $h_f \\propto \\frac{Q^2}{D^5}$, donc doubler $D$ divise les pertes par $2^5 = 32$.',
    explanationEn:
      'Correct: by Darcy–Weisbach, $h_f \\propto \\frac{Q^2}{D^5}$, so doubling $D$ reduces losses by $2^5 = 32$.',
  },
  {
    id: 'quiz-suction-valve',
    questionFr:
      'Votre pompe centrifuge débite trop et vous souhaitez ajuster le débit par vannage. Quelle vanne devez-vous manœuvrer ?',
    questionEn:
      'Your centrifugal pump delivers excess flow and you need to throttle it with a valve. Which valve should you close?',
    optionsFr: [
      'La vanne d’aspiration en amont de la pompe',
      'La vanne de refoulement en aval de la pompe',
      'L’une ou l’autre donne un résultat identique',
    ],
    optionsEn: [
      'The suction valve upstream of the pump inlet',
      'The discharge valve downstream of the pump outlet',
      'Both give the exact same hydraulic behavior',
    ],
    correctIdx: 1,
    explanationFr:
      'Exact : fermer à l’aspiration augmente $h_{f,\\text{asp}}$, effondre $\\mathrm{NPSH}_a$ et déclenche la cavitation. Le vannage se fait uniquement au refoulement.',
    explanationEn:
      'Correct: throttling suction raises $h_{f,\\text{suc}}$, collapses $\\mathrm{NPSH}_a$, and induces cavitation. Always throttle on the discharge side.',
  },
  {
    id: 'quiz-closed-loop',
    questionFr:
      'Dans une boucle fermée étanche montant à $20\\text{ m}$ d’altitude, quelle hauteur statique $H_g$ la pompe doit-elle vaincre ?',
    questionEn:
      'In a sealed closed-loop circuit climbing $20\\text{ m}$ up a building, what static elevation lift $H_g$ must the pump overcome?',
    optionsFr: [
      '$H_g = 20\\text{ m}$ ($2\\text{ bar}$)',
      '$H_g = 40\\text{ m}$ (aller et retour)',
      '$H_g = 0\\text{ m}$ : la colonne descendante équilibre la colonne montante',
    ],
    optionsEn: [
      '$H_g = 20\\text{ m}$ ($2\\text{ bar}$)',
      '$H_g = 40\\text{ m}$ (supply plus return)',
      '$H_g = 0\\text{ m}$: the return leg balances the supply leg',
    ],
    correctIdx: 2,
    explanationFr:
      'Exact : en circuit fermé plein, la gravité sur l’aller et le retour s’annule ($H_g = 0\\text{ m}$). La pompe ne fournit que les pertes de charge $\\Delta H$.',
    explanationEn:
      'Correct: in a filled closed loop, static elevation cancels out ($H_g = 0\\text{ m}$); the pump fights pipe and component friction $\\Delta H$ only.',
  },
  {
    id: 'quiz-gravel-noise',
    questionFr:
      'Une pompe émet un claquement de gravier alors que le fluide est parfaitement propre. Quel est le diagnostic ?',
    questionEn:
      'A pump emits a sharp gravel-rattling noise even though the liquid is clean. What is happening?',
    optionsFr: [
      'Une cavitation active ($\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$)',
      'Un excès de graissage des paliers',
      'Un écoulement laminaire ($Re < 2\\,300$)',
    ],
    optionsEn: [
      'Active cavitation ($\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$)',
      'Excess bearing grease',
      'Laminar flow regime ($Re < 2\\,300$)',
    ],
    correctIdx: 0,
    explanationFr:
      'Exact : l’implosion de bulles de vapeur sous $\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$ produit ce bruit caractéristique et attaque la roue.',
    explanationEn:
      'Correct: vapor bubble implosion when $\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$ produces this signature rattling noise.',
  },
  {
    id: 'quiz-reynolds',
    questionFr:
      'Lorsque le nombre de Reynolds vérifie $Re < 2\\,300$ en conduite circulaire, quel est le régime d’écoulement ?',
    questionEn:
      'When the Reynolds number satisfies $Re < 2\\,300$ in a circular pipe, what is the flow regime?',
    optionsFr: [
      'Régime laminaire (couches parallèles, $f = 64/Re$)',
      'Régime supersonique ($Ma > 1$)',
      'Régime turbulent pleinement rugueux',
    ],
    optionsEn: [
      'Laminar flow (parallel layers, $f = 64/Re$)',
      'Supersonic shock flow ($Ma > 1$)',
      'Fully rough turbulent flow',
    ],
    correctIdx: 0,
    explanationFr:
      'Exact : sous $Re = 2\\,300$, la viscosité amortit les perturbations et impose un profil parabolique avec $f = \\frac{64}{Re}$.',
    explanationEn:
      'Correct: below $Re = 2\\,300$, viscosity damps disturbances into a parabolic Poiseuille profile with $f = \\frac{64}{Re}$.',
  },
];
