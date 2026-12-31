export type ExerciseDifficulty = 'Fondamental' | 'Intermédiaire' | 'Avancé';

export interface BaseExercise {
  id: string;
  chapterId: string;
  chapterTitle: string;
  difficulty: ExerciseDifficulty;
  title: string;
  statement: string;
  hint: string;
  correctionSteps: string[];
}

export interface McqExercise extends BaseExercise {
  type: 'qcm';
  options: string[];
  correctOptionIndex: number;
}

export interface NumericExercise extends BaseExercise {
  type: 'numeric';
  expectedValue: number;
  unit: string;
  relativeTolerancePercent: number; // e.g., 2 means ±2%
  formulaHintLatex?: string;
}

export type ExerciseItem = McqExercise | NumericExercise;

export const EXERCISES_BANK: ExerciseItem[] = [
  {
    id: 'ex_hydro_1',
    type: 'numeric',
    chapterId: 'hydrostatics',
    chapterTitle: 'Hydrostatique',
    difficulty: 'Fondamental',
    title: 'Pression relative au fond d’un bassin',
    statement:
      'Un bassin d’essai est rempli d’eau pure ($\\rho = 1\\,000\\text{ kg/m}^3$) sur une hauteur de $4{,}5\\text{ m}$. Calculez la pression relative (manométrique) $\\Delta p$ au fond du bassin en $\\text{kPa}$ (avec $g = 9{,}81\\text{ m/s}^2$).',
    hint: 'La pression relative ne dépend pas de la pression atmosphérique : $\\Delta p = \\rho g h$. Pensez à diviser par $1\\,000$ pour passer des $\\text{Pa}$ aux $\\text{kPa}$.',
    expectedValue: 44.145,
    unit: 'kPa',
    relativeTolerancePercent: 2,
    formulaHintLatex: '\\Delta p = \\rho g h',
    correctionSteps: [
      'Application directe : $\\Delta p = \\rho \\cdot g \\cdot h = 1\\,000 \\times 9{,}81 \\times 4{,}5 = 44\\,145\\text{ Pa}$.',
      'Conversion en kilopascals : $\\Delta p = 44{,}145\\text{ kPa}$.',
    ],
  },
  {
    id: 'ex_hydro_qcm_1',
    type: 'qcm',
    chapterId: 'hydrostatics',
    chapterTitle: 'Hydrostatique',
    difficulty: 'Fondamental',
    title: 'Paradoxe hydrostatique',
    statement:
      'Trois récipients de formes différentes (cylindrique, évasée, conique) contiennent de l’eau à la même hauteur $h = 1{,}2\\text{ m}$ et ont la même aire de fond. Comment se comparent les pressions au fond ?',
    hint: 'Examinez les variables présentes dans la loi $p = p_0 + \\rho g h$.',
    options: [
      'La pression est plus grande au fond du récipient évasé car le volume d’eau est supérieur.',
      'La pression au fond est identique dans les trois récipients.',
      'La pression est plus grande dans le récipient conique étroit.',
      'La pression dépend de la masse totale du fluide divisée par l’aire du fond.',
    ],
    correctOptionIndex: 1,
    correctionSteps: [
      'Selon la loi fondamentale de l’hydrostatique $p = p_0 + \\rho g h$, la pression statique ne dépend que de $p_0$, $\\rho$, $g$ et de la profondeur $h$.',
      'La forme des parois latérales n’intervient pas dans la pression au fond (paradoxe hydrostatique de Pascal).',
    ],
  },
  {
    id: 'ex_kin_1',
    type: 'numeric',
    chapterId: 'kinematics',
    chapterTitle: 'Cinématique',
    difficulty: 'Fondamental',
    title: 'Vitesse dans une canalisation circulaire',
    statement:
      'De l’eau s’écoule à un débit volumique de $6\\text{ L/s}$ dans une conduite circulaire de diamètre intérieur $D = 80\\text{ mm}$. Calculez la vitesse moyenne débitante $v$ en $\\text{m/s}$.',
    hint: 'Convertissez $Q$ en $\\text{m}^3\\text{/s}$ ($1\\text{ L/s} = 0{,}001\\text{ m}^3\\text{/s}$) et $D$ en mètres ($0{,}08\\text{ m}$), puis calculez $A = \\frac{\\pi D^2}{4}$ et $v = \\frac{Q}{A}$.',
    expectedValue: 1.1937,
    unit: 'm/s',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'v = \\frac{4Q}{\\pi D^2}',
    correctionSteps: [
      '$Q = 6 \\times 10^{-3}\\text{ m}^3\\text{/s}$ et $D = 0{,}08\\text{ m}$.',
      'Section : $A = \\frac{\\pi \\times (0{,}08)^2}{4} = 5{,}0265 \\times 10^{-3}\\text{ m}^2$.',
      'Vitesse : $v = \\frac{0{,}006}{5{,}0265 \\times 10^{-3}} \\approx 1{,}194\\text{ m/s}$.',
    ],
  },
  {
    id: 'ex_re_1',
    type: 'numeric',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes d’écoulement',
    difficulty: 'Intermédiaire',
    title: 'Nombre de Reynolds d’une huile industrielle',
    statement:
      'Une huile ($\\rho = 890\\text{ kg/m}^3$, $\\mu = 0{,}25\\text{ Pa}\\cdot\\text{s}$) circule à $v = 1{,}4\\text{ m/s}$ dans un tube de diamètre $D = 40\\text{ mm}$. Calculez le nombre de Reynolds $Re$.',
    hint: 'Utilisez les unités SI : $Re = \\frac{\\rho v D}{\\mu}$ avec $D = 0{,}04\\text{ m}$.',
    expectedValue: 199.36,
    unit: '-',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'Re = \\frac{\\rho v D}{\\mu}',
    correctionSteps: [
      '$Re = \\frac{890 \\times 1{,}4 \\times 0{,}04}{0{,}25} = \\frac{49{,}84}{0{,}25} = 199{,}36$.',
      'Comme $Re \\approx 199 < 2\\,300$, l’écoulement est nettement laminaire.',
    ],
  },
  {
    id: 'ex_re_qcm_2',
    type: 'qcm',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes d’écoulement',
    difficulty: 'Intermédiaire',
    title: 'Influence de la température sur le régime d’écoulement',
    statement:
      'Dans une canalisation d’eau à débit constant, la température de l’eau augmente de $10\\,^\\circ\\text{C}$ à $50\\,^\\circ\\text{C}$. Comment évolue le nombre de Reynolds ?',
    hint: 'La viscosité dynamique de l’eau diminue fortement lorsque la température augmente.',
    options: [
      '$Re$ diminue car l’eau devient plus fluide.',
      '$Re$ reste strictement constant car le débit ne change pas.',
      '$Re$ augmente nettement car la viscosité $\\mu$ diminue de plus de moitié.',
      '$Re$ devient nul.',
    ],
    correctOptionIndex: 2,
    correctionSteps: [
      'Pour les liquides, une hausse de température réduit fortement la viscosité dynamique $\\mu$ (de $1{,}31\\text{ mPa}\\cdot\\text{s}$ à $10\\,^\\circ\\text{C}$ vers $0{,}55\\text{ mPa}\\cdot\\text{s}$ à $50\\,^\\circ\\text{C}$).',
      'Puisque $\\mu$ est au dénominateur de $Re = \\frac{\\rho v D}{\\mu}$, le nombre de Reynolds augmente nettement.',
    ],
  },
  {
    id: 'ex_bern_1',
    type: 'numeric',
    chapterId: 'dynamics',
    chapterTitle: 'Dynamique & Bernoulli',
    difficulty: 'Intermédiaire',
    title: 'Chute de pression dans un convergent horizontal',
    statement:
      'De l’eau ($\\rho = 1\\,000\\text{ kg/m}^3$) s’écoule horizontalement sans pertes d’une section $1$ ($v_1 = 1{,}5\\text{ m/s}$, $p_1 = 180\\text{ kPa}$) vers une section $2$ où la vitesse atteint $v_2 = 6{,}0\\text{ m/s}$. Calculez la pression $p_2$ en $\\text{kPa}$.',
    hint: 'Utilisez Bernoulli horizontal sans pertes : $p_2 = p_1 + \\frac{1}{2}\\rho(v_1^2 - v_2^2)$.',
    expectedValue: 163.125,
    unit: 'kPa',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'p_2 = p_1 + \\frac{1}{2}\\rho(v_1^2 - v_2^2)',
    correctionSteps: [
      'Variation d’énergie cinétique volumique : $\\frac{1}{2} \\times 1\\,000 \\times (1{,}5^2 - 6{,}0^2) = 500 \\times (2{,}25 - 36) = -16\\,875\\text{ Pa} \\approx -16{,}875\\text{ kPa}$.',
      '$p_2 = 180 - 16{,}875 = 163{,}125\\text{ kPa}$.',
    ],
  },
  {
    id: 'ex_loss_1',
    type: 'numeric',
    chapterId: 'head_loss',
    chapterTitle: 'Pertes de charge',
    difficulty: 'Avancé',
    title: 'Perte de charge en régime laminaire (Hagen-Poiseuille)',
    statement:
      'Un écoulement laminaire ($Re = 1\\,600$) à $v = 0{,}8\\text{ m/s}$ traverse une conduite horizontale de diamètre $D = 25\\text{ mm}$ et de longueur $L = 20\\text{ m}$. Calculez la perte de charge régulière $h_f$ en mètres ($g = 9{,}81\\text{ m/s}^2$).',
    hint: 'En régime laminaire, $f = \\frac{64}{Re} = 0{,}04$. Appliquez ensuite $h_f = f \\frac{L}{D} \\frac{v^2}{2g}$.',
    expectedValue: 1.0438,
    unit: 'm',
    relativeTolerancePercent: 2.5,
    formulaHintLatex: 'f = \\frac{64}{Re}, \\quad h_f = f \\frac{L}{D} \\frac{v^2}{2g}',
    correctionSteps: [
      'Facteur de frottement laminaire : $f = \\frac{64}{1\\,600} = 0{,}04$.',
      'Rapport géométrique : $\\frac{L}{D} = \\frac{20}{0{,}025} = 800$.',
      'Hauteur cinétique : $\\frac{v^2}{2g} = \\frac{0{,}8^2}{2 \\times 9{,}81} = 0{,}03262\\text{ m}$.',
      'Perte de charge : $h_f = 0{,}04 \\times 800 \\times 0{,}03262 = 1{,}044\\text{ m}$.',
    ],
  },
  {
    id: 'ex_venturi_qcm_1',
    type: 'qcm',
    chapterId: 'instruments',
    chapterTitle: 'Instruments de mesure',
    difficulty: 'Avancé',
    title: 'Rôle du divergent dans un tube de Venturi',
    statement:
      'Pourquoi un tube de Venturi comporte-t-il un divergent progressif (angle faible d’environ $5^\\circ$ à $7^\\circ$) après le col, plutôt qu’un élargissement brusque comme un diaphragme ?',
    hint: 'Pensez à la récupération de pression statique et au décollement de couche limite.',
    options: [
      'Pour augmenter artificiellement la vitesse au col.',
      'Pour limiter le décollement de l’écoulement et récupérer l’essentiel de la pression statique avec peu de pertes de charge permanentes.',
      'Pour rendre le fluide compressible.',
      'Pour inverser le sens de l’écoulement.',
    ],
    correctOptionIndex: 1,
    correctionSteps: [
      'Un divergent progressif permet de ralentir le fluide en convertissant l’énergie cinétique en pression avec un minimum de tourbillons de décollement.',
      'Cela réduit fortement la perte de charge permanente par rapport à une plaque à orifice (diaphragme).',
    ],
  },
  {
    id: 'ex_pump_vol_saker_1',
    type: 'numeric',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Fondamental',
    title: 'Débit d’une pompe volumétrique rotative (Saker Ouargli, diapo 13)',
    statement:
      'Une pompe volumétrique rotative possède une cylindrée de $75\\text{ cm}^3\\text{/tour}$ et tourne à $N = 1\\,500\\text{ tr/min}$ avec un rendement volumétrique $\\eta_v = 100\\,\\%$. Calculez le débit volumique $Q_v$ en $\\text{L/min}$.',
    hint: 'Convertissez $75\\text{ cm}^3$ en litres ($1\\,000\\text{ cm}^3 = 1\\text{ L}$), puis multipliez par la fréquence de rotation en $\\text{tr/min}$ : $Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N$.',
    expectedValue: 112.5,
    unit: 'L/min',
    relativeTolerancePercent: 1.5,
    formulaHintLatex: 'Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N',
    correctionSteps: [
      'Cylindrée en litres par tour : $\\mathrm{Cyl} = 75\\text{ cm}^3\\text{/tr} = 0{,}075\\text{ L/tr}$.',
      'Débit volumique : $Q_v = 1{,}00 \\times 0{,}075 \\times 1\\,500 = 112{,}5\\text{ L/min}$ (soit $6{,}75\\text{ m}^3\\text{/h}$).',
    ],
  },
  {
    id: 'ex_pump_hmt_saker_2',
    type: 'numeric',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Intermédiaire',
    title: 'Hauteur manométrique totale d’une installation (Saker Ouargli, diapo 38)',
    statement:
      'Une pompe élève de l’eau ($\\rho = 1\\,000\\text{ kg/m}^3$, $g = 9{,}81\\text{ m/s}^2$) d’une hauteur d’aspiration $h_a = 5\\text{ m}$ ($L_a = 15\\text{ m}$) à une hauteur de refoulement $h_r = 10\\text{ m}$ ($L_r = 25\\text{ m}$), avec une perte de charge linéaire de $J = 4\\,\\%$ ($0{,}04\\text{ m/m}$) et une pression résiduelle utile au refoulement de $2\\text{ bar}$. Calculez la $\\text{HMT}$ requise en mètres.',
    hint: '$\\text{HMT} = h_a + h_r + J(L_a + L_r) + \\frac{\\Delta p_{\\text{rés}}}{\\rho g}$, avec $2\\text{ bar} = 200\\,000\\text{ Pa}$.',
    expectedValue: 36.99,
    unit: 'm',
    relativeTolerancePercent: 2,
    formulaHintLatex: '\\text{HMT} = h_a + h_r + J(L_a + L_r) + \\frac{P_{\\text{rés}}}{\\rho g}',
    correctionSteps: [
      'Hauteur géométrique totale : $H_g = h_a + h_r = 5 + 10 = 15\\text{ m}$.',
      'Pertes de charge totales sur $15 + 25 = 40\\text{ m}$ à $4\\,\\%$ : $\\Delta h = 0{,}04 \\times 40 = 1{,}6\\text{ m}$.',
      'Équivalent hauteur de pression résiduelle : $\\frac{200\\,000}{1\\,000 \\times 9{,}81} = 20{,}387\\text{ mCE}$.',
      '$\\text{HMT} = 15 + 1{,}6 + 20{,}387 \\approx 36{,}99\\text{ mCE}$.',
    ],
  },
  {
    id: 'ex_pump_npsh_saker_3',
    type: 'numeric',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Avancé',
    title: 'Calcul du NPSH disponible et vérification cavitation (Saker Ouargli, diapo 44)',
    statement:
      'Une pompe aspire de l’eau ($\\rho = 1\\,000\\text{ kg/m}^3$, $p_{vs} = 1\\,700\\text{ Pa}$, $g = 9{,}81\\text{ m/s}^2$) depuis un bassin à l’air libre ($p_{\\text{atm}} = 101\\,325\\text{ Pa}$) situé à $h_{\\text{asp}} = 6\\text{ m}$ en dessous de l’axe de la pompe ($z_{\\text{asp}} = -6\\text{ m}$), via une conduite de longueur $L_{\\text{asp}} = 10\\text{ m}$ ayant une perte de charge linéaire de $J = 5\\,\\%$ ($0{,}05\\text{ m/m}$). Calculez $\\text{NPSH}_{\\text{disp}}$ en mètres.',
    hint: '$\\text{NPSH}_{\\text{disp}} = \\frac{p_{\\text{atm}} - p_{vs}}{\\rho g} - h_{\\text{asp}} - J\\,L_{\\text{asp}}$.',
    expectedValue: 3.655,
    unit: 'm',
    relativeTolerancePercent: 2,
    formulaHintLatex: '\\text{NPSH}_{\\text{disp}} = \\frac{p_{\\text{atm}} - p_{vs}}{\\rho g} - h_{\\text{asp}} - h_{f,\\text{asp}}',
    correctionSteps: [
      'Terme de pression nette : $\\frac{101\\,325 - 1\\,700}{1\\,000 \\times 9{,}81} = \\frac{99\\,625}{9\\,810} = 10{,}155\\text{ mCE}$.',
      'Pertes de charge à l’aspiration : $h_{f,\\text{asp}} = 0{,}05 \\times 10 = 0{,}5\\text{ mCE}$.',
      '$\\text{NPSH}_{\\text{disp}} = 10{,}155 - 6 - 0{,}5 = 3{,}655\\text{ mCE}$ (soit $> \\text{NPSH}_r + 0{,}5 = 3{,}5\\text{ m}$ pour $\\text{NPSH}_r = 3\\text{ m}$).',
    ],
  },
  {
    id: 'ex_pump_valve_qcm_4',
    type: 'qcm',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Intermédiaire',
    title: 'Positionnement des vannes vis-à-vis de la cavitation (Saker Ouargli, diapo 46)',
    statement:
      'Pour réguler le débit d’une pompe centrifuge sans déclencher de cavitation à l’aspiration, quelle règle impérative s’applique aux vannes de réglage ?',
    hint: 'Pensez à l’expression de $\\text{NPSH}_a = \\frac{p_{\\text{atm}} - p_{vs}}{\\rho g} + z_{\\text{asp}} - h_{f,\\text{asp}}$.',
    options: [
      'Installer la vanne de réglage à l’aspiration pour réduire la vitesse d’entrée dans la roue.',
      'Ne jamais placer de vanne de réglage ou d’isolement partiellement fermée à l’aspiration ; toujours laminer au refoulement.',
      'Fermer simultanément la vanne d’aspiration et celle de refoulement.',
      'La position de la vanne n’a aucun effet sur le $\\text{NPSH}_a$.',
    ],
    correctOptionIndex: 1,
    correctionSteps: [
      'Une vanne partiellement fermée à l’aspiration augmente fortement $h_{f,\\text{asp}}$, ce qui fait chuter $\\text{NPSH}_a$ en dessous de $\\text{NPSH}_r$ et provoque la cavitation.',
      'Le réglage par vannage s’effectue toujours au refoulement (ce qui réduit le débit $Q$ et donc diminue au contraire $\\text{NPSH}_r$ et $h_{f,\\text{asp}}$).',
    ],
  },
  {
    id: 'ex_landau_stokes_1',
    type: 'numeric',
    chapterId: 'reynolds',
    chapterTitle: 'Régimes d’écoulement',
    difficulty: 'Avancé',
    title: 'Vitesse de sédimentation de Stokes (Landau & Lifchitz § 20)',
    statement:
      'Une microbille de verre ($R = 0{,}05\\text{ mm}$, $\\rho_s = 2\\,500\\text{ kg/m}^3$) chute dans de l’eau à $20\\,^\\circ\\text{C}$ ($\\rho = 998{,}2\\text{ kg/m}^3$, $\\mu = 1{,}002\\text{ mPa}\\cdot\\text{s}$, $g = 9{,}81\\text{ m/s}^2$). Calculez sa vitesse limite de sédimentation $u_s$ en $\\text{mm/s}$ selon la loi de Stokes.',
    hint: 'En SI : $u_s = \\frac{2\\,g\\,R^2(\\rho_s - \\rho)}{9\\mu}$ avec $R = 5 \\times 10^{-5}\\text{ m}$ et $\\mu = 1{,}002 \\times 10^{-3}\\text{ Pa}\\cdot\\text{s}$, puis multipliez par $1\\,000$ pour obtenir des $\\text{mm/s}$.',
    expectedValue: 8.168,
    unit: 'mm/s',
    relativeTolerancePercent: 2.5,
    formulaHintLatex: 'u_s = \\frac{2\\,g\\,R^2(\\rho_s - \\rho)}{9\\mu}',
    correctionSteps: [
      '$u_s = \\frac{2 \\times 9{,}81 \\times (5 \\times 10^{-5})^2 \\times (2\\,500 - 998{,}2)}{9 \\times 1{,}002 \\times 10^{-3}} = 0{,}008168\\text{ m/s}$.',
      'Conversion en $\\text{mm/s}$ : $u_s \\approx 8{,}17\\text{ mm/s}$ (avec $Re_p \\approx 0{,}81 < 1$).',
    ],
  },
  {
    id: 'ex_landau_comp_1',
    type: 'numeric',
    chapterId: 'compressible',
    chapterTitle: 'Compressible & Turbulence',
    difficulty: 'Intermédiaire',
    title: 'Pression d’arrêt isentropique d’un écoulement d’air (Landau & Lifchitz § 83)',
    statement:
      'De l’air sec ($\\gamma = 1{,}4$) s’écoule à un nombre de Mach $M = 0{,}80$ sous une pression statique $p = 100\\text{ kPa}$. Calculez la pression d’arrêt isentropique $p_0$ (relation de Saint-Venant) en $\\text{kPa}$.',
    hint: 'Appliquez $\\frac{p_0}{p} = \\left[1 + \\frac{\\gamma - 1}{2}M^2\\right]^{\\frac{\\gamma}{\\gamma - 1}}$, soit $(1 + 0{,}2 \\times 0{,}64)^{3{,}5}$.',
    expectedValue: 152.43,
    unit: 'kPa',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'p_0 = p\\left(1 + \\frac{\\gamma - 1}{2}M^2\\right)^{\\frac{\\gamma}{\\gamma - 1}}',
    correctionSteps: [
      'Rapport des températures : $\\frac{T_0}{T} = 1 + 0{,}2 \\times 0{,}80^2 = 1{,}128$.',
      'Exposant isentropique : $\\frac{\\gamma}{\\gamma - 1} = \\frac{1{,}4}{0{,}4} = 3{,}5$.',
      'Pression d’arrêt : $p_0 = 100 \\times (1{,}128)^{3{,}5} \\approx 152{,}43\\text{ kPa}$.',
    ],
  },
  {
    id: 'ex_pump_affinity_1',
    type: 'numeric',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Intermédiaire',
    title: 'Lois de similitude — Variation de vitesse d’une pompe',
    statement:
      'Une pompe centrifuge fournit un débit $Q_1 = 80\\text{ m}^3\\text{/h}$ et une hauteur manométrique $H_1 = 25\\text{ m}$ à la vitesse $N_1 = 1\\,450\\text{ tr/min}$. Si sa vitesse est portée à $N_2 = 1\\,740\\text{ tr/min}$ (rapport $1{,}2$), quelle est la nouvelle hauteur $H_2$ en $\\text{m}$ ?',
    hint: 'Appliquez la loi d’affinité sur la hauteur : $\\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2$.',
    expectedValue: 36,
    unit: 'm',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'H_2 = H_1\\left(\\frac{N_2}{N_1}\\right)^2',
    correctionSteps: [
      'Rapport des vitesses : $\\frac{N_2}{N_1} = \\frac{1\\,740}{1\\,450} = 1{,}2$.',
      'Hauteur à $N_2$ : $H_2 = 25 \\times (1{,}2)^2 = 25 \\times 1{,}44 = 36\\text{ m}$.',
    ],
  },
  {
    id: 'ex_water_hammer_1',
    type: 'numeric',
    chapterId: 'dynamics',
    chapterTitle: 'Dynamique & Bernoulli',
    difficulty: 'Avancé',
    title: 'Surpression de coup de bélier (Joukowsky / Allievi)',
    statement:
      'De l’eau ($\\rho = 1\\,000\\text{ kg/m}^3$) s’écoule à $v_0 = 2{,}0\\text{ m/s}$ dans une conduite où la célérité de l’onde de pression vaut $a = 1\\,000\\text{ m/s}$. Calculez la surpression maximale $\\Delta p$ en $\\text{bar}$ lors d’une fermeture instantanée.',
    hint: 'Utilisez la formule de Joukowsky : $\\Delta p = \\rho\\,a\\,v_0$, puis convertissez en $\\text{bar}$ ($1\\text{ bar} = 10^5\\text{ Pa}$).',
    expectedValue: 20,
    unit: 'bar',
    relativeTolerancePercent: 2,
    formulaHintLatex: '\\Delta p = \\rho\\,a\\,v_0',
    correctionSteps: [
      'Surpression en pascals : $\\Delta p = 1\\,000 \\times 1\\,000 \\times 2{,}0 = 2 \\times 10^6\\text{ Pa}$.',
      'Conversion en bars : $\\Delta p = 20\\text{ bar}$ (soit environ $204\\text{ mCE}$ de surpression).',
    ],
  },
  {
    id: 'ex_turbine_power_1',
    type: 'numeric',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Intermédiaire',
    title: 'Puissance électrique d’une micro-centrale hydraulique',
    statement:
      'Une turbine hydraulique fonctionne sous une chute nette $H_n = 50\\text{ m}$ avec un débit turbiné $Q = 0{,}80\\text{ m}^3\\text{/s}$ et un rendement global $\\eta = 0{,}85$. Avec $\\rho = 1\\,000\\text{ kg/m}^3$ et $g = 9{,}81\\text{ m/s}^2$, calculez la puissance utile $P_u$ en $\\text{kW}$.',
    hint: 'Calculez $P_u = \\eta\\,\\rho\\,g\\,Q\\,H_n$ en watts, puis divisez par $1\\,000$ pour obtenir des $\\text{kW}$.',
    expectedValue: 333.54,
    unit: 'kW',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'P_u = \\eta\\,\\rho\\,g\\,Q\\,H_n',
    correctionSteps: [
      'Puissance hydraulique brute : $P_h = 1\\,000 \\times 9{,}81 \\times 0{,}80 \\times 50 = 392\\,400\\text{ W} = 392{,}4\\text{ kW}$.',
      'Puissance utile : $P_u = 0{,}85 \\times 392{,}4 = 333{,}54\\text{ kW}$.',
    ],
  },
  {
    id: 'ex_cavitation_qcm_1',
    type: 'qcm',
    chapterId: 'pumps',
    chapterTitle: 'Pompes & Turbomachines',
    difficulty: 'Fondamental',
    title: 'Conséquence de la baisse de pression sous la pression de vapeur',
    statement:
      'Dans une roue de pompe centrifuge, quel phénomène physique apparaît lorsque la pression locale du liquide descend sous sa pression de vapeur saturante $p_v(T)$ ?',
    hint: 'La baisse de pression à température constante provoque la vaporisation locale du liquide.',
    options: [
      'Le liquide gèle instantanément sur les aubes.',
      'Des bulles de vapeur se forment puis implosent brutalement dans les zones de plus haute pression (cavitation).',
      'Le rendement hydraulique augmente fortement.',
      'Le nombre de Reynolds devient nul.',
    ],
    correctOptionIndex: 1,
    correctionSteps: [
      'La cavitation est la formation de bulles de vapeur lorsque $p < p_v(T)$, suivie de leur implosion violente dans les zones de compression de la roue.',
      'Elle entraîne bruit, vibrations, chute de hauteur/rendement et érosion mécanique des aubes.',
    ],
  },
];
