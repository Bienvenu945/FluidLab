import { MachinePartGroup } from '../types';

export interface MachinePhysicsFormulaSpec {
  id: string;
  titleFr: string;
  formulaLatex: string;
  variablesFr: string;
  unitSi: string;
}

export const MACHINE_PART_GROUP_LABELS: Record<MachinePartGroup, string> = {
  rotor: 'Rotor & mobile tournant',
  casing: 'Corps & statique',
  stator: 'Stator & guidage',
  seal: 'Étanchéité',
  bearing: 'Paliers & guidage arbre',
  fastener: 'Assemblage & boulonnerie',
  auxiliary: 'Auxiliaires & châssis',
};

export const MACHINE_PART_GROUP_ORDER: MachinePartGroup[] = [
  'casing',
  'rotor',
  'seal',
  'bearing',
  'fastener',
  'stator',
  'auxiliary',
];

export const MACHINE_PHYSICS_FORMULAS: Record<string, MachinePhysicsFormulaSpec> = {
  euler_pump_head: {
    id: 'euler_pump_head',
    titleFr: 'Hauteur théorique d’Euler (roue centrifuge)',
    formulaLatex: 'H_{\\text{th}} = \\frac{u_2 c_{u2} - u_1 c_{u1}}{g}, \\quad u = \\frac{\\pi D N}{60}',
    variablesFr: 'u : vitesse périphérique, c_u : composante tangentielle absolue, N : vitesse (tr/min)',
    unitSi: 'mCE',
  },
  volute_diffusion: {
    id: 'volute_diffusion',
    titleFr: 'Conversion d’énergie cinétique en pression (volute)',
    formulaLatex: '\\frac{p_{\\text{ref}} - p_2}{\\rho g} \\approx \\eta_{\\text{dif}} \\frac{c_2^2 - c_{\\text{ref}}^2}{2g}',
    variablesFr: 'c_2 : vitesse en sortie de roue, c_ref : vitesse au refoulement, \\eta_dif : rendement du diffuseur',
    unitSi: 'mCE',
  },
  wear_ring_leakage: {
    id: 'wear_ring_leakage',
    titleFr: 'Fuites internes aux bagues d’usure & rendement volumétrique',
    formulaLatex: '\\eta_v = \\frac{Q}{Q + Q_{\\text{fuite}}}, \\quad Q_{\\text{fuite}} \\propto j_{\\text{jeu}} \\sqrt{2 g \\Delta H_{\\text{roue}}}',
    variablesFr: 'j_jeu : jeu radial bague/roue, Q_fuite : débit de recirculation',
    unitSi: '-',
  },
  shaft_torque: {
    id: 'shaft_torque',
    titleFr: 'Couple mécanique transmis sur l’arbre',
    formulaLatex: 'C = \\frac{P_{\\text{arbre}}}{\\omega} = \\frac{\\rho g Q H}{\\eta \\cdot \\frac{2\\pi N}{60}}',
    variablesFr: 'P_arbre : puissance mécanique, \\omega : vitesse angulaire (rad/s)',
    unitSi: 'N·m',
  },
  npsha_suction: {
    id: 'npsha_suction',
    titleFr: 'NPSH disponible et seuil de cavitation à l’œil d’aspiration',
    formulaLatex: '\\mathrm{NPSH}_a = \\frac{p_{\\text{atm}} + p_{\\text{rel}} - p_v(T)}{\\rho g} + z_{\\text{asp}} - h_{f,\\text{asp}} \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}',
    variablesFr: 'p_v(T) : pression de vapeur saturante, z_asp : cote d’aspiration',
    unitSi: 'mCE',
  },
  mech_seal_friction: {
    id: 'mech_seal_friction',
    titleFr: 'Étanchéité dynamique & pertes mécaniques',
    formulaLatex: '\\eta_m = \\frac{P_{\\text{hyd}} / (\\eta_h \\eta_v)}{P_{\\text{arbre}}}, \\quad P_f \\approx f_g F_n r_m \\omega',
    variablesFr: 'F_n : effort axial sur faces de friction, r_m : rayon moyen du grain',
    unitSi: 'W',
  },
  bearing_life: {
    id: 'bearing_life',
    titleFr: 'Poussée radiale/axiale & durée de vie L10h des roulements',
    formulaLatex: 'L_{10h} = \\frac{10^6}{60 N} \\left(\\frac{C_{\\text{dyn}}}{P_{\\text{eq}}}\\right)^p, \\quad p = 3\\text{ (billes)}',
    variablesFr: 'C_dyn : charge dynamique de base, P_eq : charge équivalente radiale + axiale',
    unitSi: 'h',
  },
  affinity_n: {
    id: 'affinity_n',
    titleFr: 'Lois de similitude (vitesse de rotation N)',
    formulaLatex: '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}, \\quad \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2, \\quad \\frac{P_2}{P_1} = \\left(\\frac{N_2}{N_1}\\right)^3',
    variablesFr: 'Valable à rendement hydraulique quasi constant (R_e élevé)',
    unitSi: '-',
  },
  affinity_d: {
    id: 'affinity_d',
    titleFr: 'Rognage de roue centrifuge (diamètre D)',
    formulaLatex: '\\frac{Q_2}{Q_1} \\approx \\frac{D_2}{D_1}, \\quad \\frac{H_2}{H_1} \\approx \\left(\\frac{D_2}{D_1}\\right)^2, \\quad \\frac{P_2}{P_1} \\approx \\left(\\frac{D_2}{D_1}\\right)^3',
    variablesFr: 'Rognage à largeur de canal constante b_2 = cte',
    unitSi: '-',
  },
  flange_continuity: {
    id: 'flange_continuity',
    titleFr: 'Continuité du débit aux brides d’aspiration et de refoulement',
    formulaLatex: 'Q = S_{\\text{asp}} v_{\\text{asp}} = S_{\\text{ref}} v_{\\text{ref}}, \\quad S = \\frac{\\pi D^2}{4}',
    variablesFr: 'D_asp ≥ D_ref pour limiter v_asp et préserver le NPSHa',
    unitSi: 'm³/s',
  },
  gear_displacement_flow: {
    id: 'gear_displacement_flow',
    titleFr: 'Débit volumétrique d’une pompe à engrenages',
    formulaLatex: 'Q = \\mathrm{Cyl} \\cdot \\frac{N}{60} \\cdot \\eta_v = Q_{\\text{th}} - Q_{\\text{fuite}}',
    variablesFr: 'Cyl : cylindrée géométrique (m³/tr), N : vitesse (tr/min), \\eta_v : rendement volumétrique',
    unitSi: 'm³/s',
  },
  gear_slip_leakage: {
    id: 'gear_slip_leakage',
    titleFr: 'Fuites internes laminaires & couple sur pompe volumétrique',
    formulaLatex: 'Q_{\\text{fuite}} = k_{\\text{jeu}} \\frac{\\Delta P}{\\mu}, \\quad \\eta_v = 1 - \\frac{Q_{\\text{fuite}}}{Q_{\\text{th}}}, \\quad C = \\frac{\\Delta P \\cdot \\mathrm{Cyl}}{2\\pi \\, \\eta_m}',
    variablesFr: 'k_jeu : conductance de fuite géométrique, \\Delta P : refoulement (Pa), \\mu : viscosité dynamique (Pa·s)',
    unitSi: 'N·m',
  },
  piston_kinematics: {
    id: 'piston_kinematics',
    titleFr: 'Cinématique bielle-manivelle & débit d’une pompe à piston',
    formulaLatex: 'Q_{\\text{moy}} = k_{\\text{effet}} \\, z \\cdot \\frac{\\pi d^2}{4} L_c \\frac{N}{60} \\eta_v, \\quad v_p(\\theta) = \\omega r \\left(\\sin\\theta + \\frac{\\lambda}{2}\\sin 2\\theta\\right)',
    variablesFr: 'd : alésage, L_c : course, z : nombre de cylindres, k_effet : 1 (simple) ou 2 (double effet)',
    unitSi: 'm³/s',
  },
  axial_euler_pitch: {
    id: 'axial_euler_pitch',
    titleFr: 'Pompe axiale (hélice) : triangle des vitesses & calage des pales',
    formulaLatex: 'H_{\\text{BEP}} = \\psi \\frac{u_m^2}{g}, \\quad Q_{\\text{BEP}} = u_m \\, A_{\\text{ann}} \\tan\\beta_2 \\cdot k_\\phi',
    variablesFr: 'u_m : vitesse périphérique au rayon moyen, \\beta_2 : angle de calage pale, A_ann : section annulaire',
    unitSi: 'mCE',
  },
  turbine_heads_cascade: {
    id: 'turbine_heads_cascade',
    titleFr: 'Cascade des chutes & rendements (Grévesse, pp. 157–158)',
    formulaLatex:
      'H_n = H - \\frac{Y}{g}, \\quad H_u = \\eta_g H_n, \\quad \\eta_g = \\eta_h \\eta_m, \\quad \\eta_{\\text{inst}} = \\frac{P_u}{\\rho g Q_v H}',
    variablesFr:
      'H : chute brute, Y/g : pertes conduite, H_n : chute nette, H_u : chute utile, \\eta_h : rdt hydraulique, \\eta_m : rdt mécanique (~0,98)',
    unitSi: 'm',
  },
  turbine_euler: {
    id: 'turbine_euler',
    titleFr: 'Équation d’Euler des turbines & bilan de puissance',
    formulaLatex:
      'H_{\\text{Euler}} = \\frac{u_1 c_{u1} - u_2 c_{u2}}{g}, \\quad P_{\\text{th}} = \\rho g Q_v H_n, \\quad P_u = \\eta_g P_{\\text{th}} = \\frac{\\pi n M}{30}',
    variablesFr:
      'H_n : chute nette, P_th : puissance hydraulique nette, P_u : puissance utile sur l’arbre, M : couple (N·m)',
    unitSi: 'W',
  },
  turbine_pelton_jet: {
    id: 'turbine_pelton_jet',
    titleFr: 'Jet libre Pelton, travail spécifique & critère D/d ≥ 9 (Grévesse, pp. 163–169, 185)',
    formulaLatex:
      'v_3 = C_v \\sqrt{2 g H_n}, \\quad U_{\\text{opt}} = \\frac{v_3}{2}, \\quad W = \\frac{v_3^2 - v_4^2}{2}, \\quad \\frac{D}{d_{\\text{jet}}} \\ge 9',
    variablesFr:
      'v_3 : vitesse absolue du jet, U_opt : vitesse périphérique, \\alpha = 180^\\circ - \\beta_2 \\in [5^\\circ ; 10^\\circ], M=3d, N=2{,}5d, P=d',
    unitSi: 'm/s',
  },
  turbine_specific_speed: {
    id: 'turbine_specific_speed',
    titleFr: 'Vitesse spécifique n_s & tableau de choix (Grévesse, p. 182)',
    formulaLatex:
      'n_s = \\frac{n}{H_n} \\sqrt{\\frac{P_{\\text{kW}}}{\\sqrt{H_n}}} = \\frac{n \\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}, \\qquad n_q = \\frac{n \\sqrt{Q_v}}{H_n^{3/4}}',
    variablesFr:
      'Pelton [2 ; 62] (1r1j ≤ 31 ; 2r1j/1r2j ≤ 44 ; 2r2j ≤ 62) · Francis [50 ; 800] · Kaplan [500 ; 1000+]',
    unitSi: '-',
  },
  turbine_thoma: {
    id: 'turbine_thoma',
    titleFr: 'Coefficient de cavitation de Thoma σ',
    formulaLatex:
      '\\sigma_{\\text{inst}} = \\frac{\\frac{p_{\\text{atm}} - p_v(T)}{\\rho g} - H_s}{H_n} \\ge \\sigma_{\\text{crit}}(n_q)',
    variablesFr: 'H_s (H_AV) : hauteur de calage au-dessus du bief aval (< 0 si noyée), p_v : pression de vapeur',
    unitSi: '-',
  },
  turbine_draft_tube: {
    id: 'turbine_draft_tube',
    titleFr: 'Diffuseur–aspirateur Francis & dépression d’aspiration (Grévesse, pp. 172–174)',
    formulaLatex:
      'W_{2-3} = g H_{\\text{AV}} + \\frac{v_2^2 - v_3^2}{2}, \\quad \\frac{p_a - p_2}{\\rho} = \\frac{v_2^2}{2} + g H_{\\text{AV}} - Y_{2-3}',
    variablesFr:
      'v_2 : vitesse sortie roue, v_3 = v_2 (S_2/S_3) : vitesse sortie diffuseur, Y_{2-3} \\approx v_3^2/2 : perte cinétique résiduelle',
    unitSi: 'J/kg',
  },
  turbine_kaplan_double: {
    id: 'turbine_kaplan_double',
    titleFr: 'Double réglage conjugué Kaplan & groupe bulbe (Grévesse, pp. 178–182)',
    formulaLatex:
      'Q_v \\propto A_{\\text{ann}}(\\alpha_1), \\quad \\beta_{p,\\text{opt}} = f(\\alpha_1, Q_v, H_n)',
    variablesFr: 'Maintient la pale tangente à w⃗ quand Q_v varie à U = cte (double réglage directrices + pales)',
    unitSi: '°',
  },
  turbine_micro_impulse: {
    id: 'turbine_micro_impulse',
    titleFr: 'Micro-centrales : Turgo (D/d ≥ 4) & Michell–Banki (Grévesse, pp. 184–189)',
    formulaLatex:
      '\\left(\\frac{D}{d}\\right)_{\\text{Turgo}} \\ge 4 \\implies N_{\\text{Turgo}} \\approx 2 N_{\\text{Pelton}}, \\quad \\eta_{\\text{Banki}} \\in [80\\,\\% ; 88\\,\\%]',
    variablesFr:
      'Turgo : jet oblique latéral ; Michell–Banki : tambour à double impulsion radiale et distributeur compartimenté 1/3 + 2/3',
    unitSi: '-',
  },
  comp_isentropic: {
    id: 'comp_isentropic',
    titleFr: 'Compression isentropique d’un gaz parfait',
    formulaLatex:
      'r = \\frac{p_2}{p_1}, \\quad T_{2s} = T_1 \\, r^{\\frac{\\gamma - 1}{\\gamma}}, \\quad w_s = c_p (T_{2s} - T_1), \\quad \\eta_s = \\frac{w_s}{w_{\\text{gaz}}}',
    variablesFr:
      'r : taux de compression, \\gamma = c_p / c_v : exposant adiabatique (1,40 air), w_s : travail spécifique isentropique (J/kg)',
    unitSi: 'J/kg',
  },
  comp_polytropic: {
    id: 'comp_polytropic',
    titleFr: 'Évolution polytropique réelle & bilan thermique cylindre',
    formulaLatex:
      'p v^n = \\text{cte}, \\quad T_2 = T_1 \\, r^{\\frac{n - 1}{n}}, \\quad w_n = \\frac{n}{n - 1} r_s T_1 \\left(r^{\\frac{n - 1}{n}} - 1\\right)',
    variablesFr:
      'n : exposant polytropique (n < \\gamma avec refroidissement, n > \\gamma avec irréversibilités), r_s = R / M : constante massique du gaz',
    unitSi: 'J/kg',
  },
  comp_clearance_volumetric: {
    id: 'comp_clearance_volumetric',
    titleFr: 'Rendement volumétrique & espace mort d’un compresseur à piston',
    formulaLatex:
      '\\varepsilon_0 = \\frac{V_0}{V_{\\text{cyl}}}, \\qquad \\eta_{v,\\text{th}} = 1 - \\varepsilon_0 \\left(r_{\\text{étage}}^{1/n} - 1\\right)',
    variablesFr:
      'V_0 : volume mort résiduel au PMH, V_cyl : cylindrée unitaire (\\pi D^2 L_c / 4), \\eta_v : chute dès que r croît',
    unitSi: '-',
  },
  comp_multistage: {
    id: 'comp_multistage',
    titleFr: 'Compression étagée & refroidissement intermédiaire optimal',
    formulaLatex:
      'r_{\\text{étage, opt}} = r^{\\frac{1}{N_{\\text{ét}}}}, \\qquad P_{s,\\text{tot}} = N_{\\text{ét}} \\, \\dot{m} \\, c_p T_1 \\left(r^{\\frac{\\gamma - 1}{\\gamma N_{\\text{ét}}}} - 1\\right)',
    variablesFr:
      'N_ét : nombre d’étages, refroidissement parfait ramené à T_1 entre étages pour minimiser le travail absorbé',
    unitSi: 'W',
  },
  comp_screw_volume_ratio: {
    id: 'comp_screw_volume_ratio',
    titleFr: 'Compresseur à vis : rapport volumétrique interne V_i & tiroir',
    formulaLatex:
      'r_i = V_i^n, \\qquad w_{V_i} = r_s T_1 \\left(\\frac{V_i^{n-1} - 1}{n - 1} + \\frac{r}{V_i} - 1\\right)',
    variablesFr:
      'V_i : rapport géométrique des volumes aspiration/refoulement ; pertes de sur/sous-compression nulles lorsque r = V_i^n',
    unitSi: 'J/kg',
  },
  comp_centrifugal_surge_choke: {
    id: 'comp_centrifugal_surge_choke',
    titleFr: 'Compresseur centrifuge : débit réduit, pompage (surge) & blocage (choke)',
    formulaLatex:
      'Q_{\\text{corr}} = Q \\sqrt{\\frac{T_{\\text{réf}}}{T_1}} \\frac{p_{\\text{réf}}}{p_1}, \\quad \\Delta h_s \\propto N^2, \\quad Q_{\\text{surge}} \\le Q_{\\text{corr}} \\le Q_{\\text{choke}}',
    variablesFr:
      'Q_surge : limite instable de pompage (retour de flux), Q_choke : blocage sonique (Ma → 1) à fort débit',
    unitSi: '-',
  },
  comp_piston_faults: {
    id: 'comp_piston_faults',
    titleFr: 'Défauts d’étanchéité (segments & clapets)',
    formulaLatex:
      '\\eta_{v,\\text{réel}} = \\eta_{v,\\text{th}} (1 - \\delta_{\\text{seg}} - \\delta_{\\text{clapet}}), \\quad \\dot{m}_{\\text{réel}} = \\rho_1 \\, Q_{\\text{bal}} \\, \\eta_{v,\\text{réel}}',
    variablesFr:
      '\\delta_seg : fuite aux segments vers le carter ; \\delta_clapet : défaut de fermeture clapet aspiration/refoulement',
    unitSi: 'kg/s',
  },
};

export function computeAffinityRatios(
  nFrom: number,
  nTo: number,
  dFrom = 1,
  dTo = 1
): { qRatio: number; hRatio: number; pRatio: number } {
  if (nFrom <= 0 || nTo < 0 || dFrom <= 0 || dTo < 0) {
    return { qRatio: 1, hRatio: 1, pRatio: 1 };
  }
  const kn = nTo / nFrom;
  const kd = dTo / dFrom;
  return {
    qRatio: kn * kd,
    hRatio: kn * kn * kd * kd,
    pRatio: Math.pow(kn, 3) * Math.pow(kd, 3),
  };
}
