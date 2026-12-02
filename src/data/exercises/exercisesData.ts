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
      'Un bassin d’essai est rempli d’eau pure (ρ = 1 000 kg/m³) sur une hauteur de 4,5 m. Calculez la pression relative (manométrique) Δp au fond du bassin en kPa (avec g = 9,81 m/s²).',
    hint: 'La pression relative ne dépend pas de la pression atmosphérique : Δp = ρ·g·h. Pensez à diviser par 1 000 pour passer des Pa aux kPa.',
    expectedValue: 44.145,
    unit: 'kPa',
    relativeTolerancePercent: 2,
    formulaHintLatex: '\\Delta p = \\rho g h',
    correctionSteps: [
      'Application directe : Δp = ρ · g · h = 1 000 × 9,81 × 4,5 = 44 145 Pa.',
      'Conversion en kilopascals : Δp = 44,145 kPa.',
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
      'Trois récipients de formes différentes (cylindrique, évasée, conique) contiennent de l’eau à la même hauteur h = 1,2 m et ont la même aire de fond. Comment se comparent les pressions au fond ?',
    hint: 'Examinez les variables présentes dans la loi p = p₀ + ρ·g·h.',
    options: [
      'La pression est plus grande au fond du récipient évasé car le volume d’eau est supérieur.',
      'La pression au fond est identique dans les trois récipients.',
      'La pression est plus grande dans le récipient conique étroit.',
      'La pression dépend de la masse totale du fluide divisée par l’aire du fond.',
    ],
    correctOptionIndex: 1,
    correctionSteps: [
      'Selon la loi fondamentale de l’hydrostatique p = p₀ + ρ·g·h, la pression statique ne dépend que de p₀, ρ, g et de la profondeur h.',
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
      'De l’eau s’écoule à un débit volumique de 6 L/s dans une conduite circulaire de diamètre intérieur D = 80 mm. Calculez la vitesse moyenne débitante v en m/s.',
    hint: 'Convertissez Q en m³/s (1 L/s = 0,001 m³/s) et D en mètres (0,08 m), puis calculez A = πD²/4 et v = Q/A.',
    expectedValue: 1.1937,
    unit: 'm/s',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'v = \\frac{4Q}{\\pi D^2}',
    correctionSteps: [
      'Q = 6 × 10⁻³ m³/s et D = 0,08 m.',
      'Section : A = π × (0,08)² / 4 = 5,0265 × 10⁻³ m².',
      'Vitesse : v = 0,006 / 5,0265 × 10⁻³ ≈ 1,194 m/s.',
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
      'Une huile (ρ = 890 kg/m³, μ = 0,25 Pa·s) circule à v = 1,4 m/s dans un tube de diamètre D = 40 mm. Calculez le nombre de Reynolds Re.',
    hint: 'Utilisez les unités SI : Re = (ρ · v · D) / μ avec D = 0,04 m.',
    expectedValue: 199.36,
    unit: '-',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'Re = \\frac{\\rho v D}{\\mu}',
    correctionSteps: [
      'Re = (890 × 1,4 × 0,04) / 0,25 = 49,84 / 0,25 = 199,36.',
      'Comme Re ≈ 199 < 2 300, l’écoulement est nettement laminaire.',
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
      'Dans une canalisation d’eau à débit constant, la température de l’eau augmente de 10 °C à 50 °C. Comment évolue le nombre de Reynolds ?',
    hint: 'La viscosité dynamique de l’eau diminue fortement lorsque la température augmente.',
    options: [
      'Re diminue car l’eau devient plus fluide.',
      'Re reste strictement constant car le débit ne change pas.',
      'Re augmente nettement car la viscosité μ diminue de plus de moitié.',
      'Re devient nul.',
    ],
    correctOptionIndex: 2,
    correctionSteps: [
      'Pour les liquides, une hausse de température réduit fortement la viscosité dynamique μ (de 1,31 mPa·s à 10 °C vers 0,55 mPa·s à 50 °C).',
      'Puisque μ est au dénominateur de Re = ρvD/μ, le nombre de Reynolds augmente nettement.',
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
      'De l’eau (ρ = 1 000 kg/m³) s’écoule horizontalement sans pertes d’une section 1 (v₁ = 1,5 m/s, p₁ = 180 kPa) vers une section 2 où la vitesse atteint v₂ = 6,0 m/s. Calculez la pression p₂ en kPa.',
    hint: 'Utilisez Bernoulli horizontal sans pertes : p₂ = p₁ + ½ ρ (v₁² - v₂²).',
    expectedValue: 163.125,
    unit: 'kPa',
    relativeTolerancePercent: 2,
    formulaHintLatex: 'p_2 = p_1 + \\frac{1}{2}\\rho(v_1^2 - v_2^2)',
    correctionSteps: [
      'Variation d’énergie cinétique volumique : ½ × 1 000 × (1,5² - 6,0²) = 500 × (2,25 - 36) = -16 875 Pa ≈ -16,875 kPa.',
      'p₂ = 180 - 16,875 = 163,125 kPa.',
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
      'Un écoulement laminaire (Re = 1 600) à v = 0,8 m/s traverse une conduite horizontale de diamètre D = 25 mm et de longueur L = 20 m. Calculez la perte de charge régulière h_f en mètres (g = 9,81 m/s²).',
    hint: 'En régime laminaire, f = 64 / Re = 0,04. Appliquez ensuite h_f = f · (L/D) · (v² / (2g)).',
    expectedValue: 1.0438,
    unit: 'm',
    relativeTolerancePercent: 2.5,
    formulaHintLatex: 'f = \\frac{64}{Re}, \\quad h_f = f \\frac{L}{D} \\frac{v^2}{2g}',
    correctionSteps: [
      'Facteur de frottement laminaire : f = 64 / 1 600 = 0,04.',
      'Rapport L/D = 20 / 0,025 = 800.',
      'Hauteur cinétique : v² / (2g) = 0,8² / (2 × 9,81) = 0,03262 m.',
      'Perte de charge : h_f = 0,04 × 800 × 0,03262 = 1,044 m.',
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
      'Pourquoi un tube de Venturi comporte-t-il un divergent progressif (angle faible d’environ 5° à 7°) après le col, plutôt qu’un élargissement brusque comme un diaphragme ?',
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
];
