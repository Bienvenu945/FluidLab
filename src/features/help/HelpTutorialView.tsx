import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  GraduationCap,
  HelpCircle,
  Info,
  Lightbulb,
  Maximize2,
  Network,
  RotateCcw,
  Search,
  Settings,
  Volume2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import {
  GLOSSARY_ITEMS,
  GlossaryCategory,
  PRACTICAL_CASE_STUDIES,
  TUTORIAL_SELF_CHECK_QUIZ,
} from '../../data/help/glossaryData';
import { useI18n } from '../../i18n/I18nContext';
import type { CalculatorToolId } from '../../physics/types';
import type { LabExperimentId } from '../simulations/VirtualLabView';

export type HelpTopicId =
  | 'beginner'
  | 'glossary'
  | 'cases'
  | 'diagnostics'
  | 'quickstart'
  | 'calculators'
  | 'pumps'
  | 'lab'
  | 'networks'
  | 'datasets'
  | 'faq';

interface HelpTutorialViewProps {
  activeTopic: HelpTopicId;
  onSelectTopic: (topic: HelpTopicId) => void;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculator: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: LabExperimentId) => void;
}

const TOPICS: Array<{
  id: HelpTopicId;
  labelFr: string;
  labelEn: string;
  icon: typeof BookOpen;
  countFr?: string;
  countEn?: string;
}> = [
  { id: 'beginner', labelFr: 'Pas-à-pas Débutant', labelEn: 'Beginner Guide', icon: GraduationCap, countFr: 'Essentiel', countEn: 'Core' },
  { id: 'glossary', labelFr: 'Décodeur de Termes', labelEn: 'Term Decoder', icon: BookOpen, countFr: '25', countEn: '25' },
  { id: 'cases', labelFr: 'Cas Réels d’Atelier', labelEn: 'Field Cases', icon: Lightbulb, countFr: '10', countEn: '10' },
  { id: 'diagnostics', labelFr: 'Diagnostic & Pannes', labelEn: 'Diagnostics', icon: Wrench, countFr: '8', countEn: '8' },
  { id: 'quickstart', labelFr: 'Démarrage rapide', labelEn: 'Quickstart', icon: Compass },
  { id: 'calculators', labelFr: 'Calculs SI', labelEn: 'SI Solvers', icon: Calculator },
  { id: 'pumps', labelFr: 'Pompes & Cavitation', labelEn: 'Pumps & NPSH', icon: Gauge },
  { id: 'lab', labelFr: 'Banc 1D & Moody', labelEn: '1D Lab & Moody', icon: Activity },
  { id: 'networks', labelFr: 'Réseaux maillés', labelEn: 'Looped Networks', icon: Network },
  { id: 'datasets', labelFr: 'Données & PDF', labelEn: 'Data & PDF', icon: Database },
  { id: 'faq', labelFr: 'FAQ & Dépannage', labelEn: 'FAQ & Tips', icon: HelpCircle },
];

const QUICKSTART_STEPS: Array<{
  num: string;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  actionLabelFr: string;
  actionLabelEn: string;
  onAction: (props: HelpTutorialViewProps) => void;
}> = [
  {
    num: '01',
    titleFr: 'Organiser votre projet d’étude',
    titleEn: 'Organize your engineering project',
    descFr:
      'Chaque calcul, jeu de mesures, étude de pompe et réseau maillé est rattaché au projet actif et sauvegardé automatiquement localement dans votre navigateur.',
    descEn:
      'Every calculation, imported dataset, pump study, and pipe network is linked to your active project and saved automatically in your browser.',
    actionLabelFr: 'Ouvrir Projets',
    actionLabelEn: 'Open Projects',
    onAction: (p) => p.onNavigate('history'),
  },
  {
    num: '02',
    titleFr: 'Normaliser et vérifier vos calculs en unités SI',
    titleEn: 'Normalize and verify calculations in SI units',
    descFr:
      'Saisissez vos grandeurs dans l’unité de votre choix ($\\text{mm}$, $\\text{bar}$, $\\text{L/min}$, $\\text{m}^3\\text{/h}$) : le moteur convertit en unités SI, résout l’équation exacte et détaille chaque étape.',
    descEn:
      'Enter quantities in any unit ($\\text{mm}$, $\\text{bar}$, $\\text{L/min}$, $\\text{m}^3\\text{/h}$): the solver converts to SI, computes the exact physics equation, and prints every step.',
    actionLabelFr: 'Ouvrir Calculs SI',
    actionLabelEn: 'Open SI Solvers',
    onAction: (p) => p.onOpenCalculator('head_loss'),
  },
  {
    num: '03',
    titleFr: 'Dimensionner vos pompes et prévenir la cavitation',
    titleEn: 'Size centrifugal pumps and prevent cavitation',
    descFr:
      'Saisissez la courbe $H(Q)$, calculez le rendement $\\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}$, tracez le point de fonctionnement et vérifiez la marge $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$.',
    descEn:
      'Enter your $H(Q)$ curve, compute hydraulic efficiency $\\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}$, locate the operating point, and verify $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$ margin.',
    actionLabelFr: 'Ouvrir Pompes',
    actionLabelEn: 'Open Pumps',
    onAction: (p) => p.onNavigate('pumps'),
  },
  {
    num: '04',
    titleFr: 'Explorer les régimes sur le banc 1D et le diagramme de Moody',
    titleEn: 'Explore flow regimes on the 1D bench and Moody chart',
    descFr:
      'Faites varier diamètre $D$, débit $Q$, rugosité $\\varepsilon$ et température $f(T)$ pour observer en direct Poiseuille, Colebrook–White, Bernoulli et Venturi.',
    descEn:
      'Vary pipe diameter $D$, flow rate $Q$, roughness $\\varepsilon$, and fluid temperature $f(T)$ to inspect Poiseuille, Colebrook–White, Bernoulli, and Venturi live.',
    actionLabelFr: 'Ouvrir Banc 1D',
    actionLabelEn: 'Open 1D Lab',
    onAction: (p) => p.onOpenLabExperiment('pipe_flow'),
  },
  {
    num: '05',
    titleFr: 'Importer vos mesures CSV/XLSX et exporter en PDF',
    titleEn: 'Import CSV/XLSX data and export engineering PDF reports',
    descFr:
      'Contrôlez la qualité de vos relevés expérimentaux, ajustez vos courbes par régression polynomiale ($R^2$) et générez un rapport technique PDF.',
    descEn:
      'Validate experimental measurements, fit curves via polynomial regression ($R^2$), and export a printable laboratory PDF report.',
    actionLabelFr: 'Ouvrir Rapports PDF',
    actionLabelEn: 'Open PDF Reports',
    onAction: (p) => p.onNavigate('tp'),
  },
];

const FAQ_ITEMS: Array<{ qFr: string; qEn: string; aFr: string; aEn: string }> = [
  {
    qFr: 'Comment agrandir un graphique pour mieux lire les courbes ?',
    qEn: 'How do I expand a chart for detailed curve inspection?',
    aFr: 'Cliquez sur le bouton d’agrandissement en haut à droite de n’importe quel graphique ou diagramme de Moody. Le graphique s’ouvre en plein écran avec zoom, curseur interactif, régression et export CSV, SVG ou PNG. Appuyez sur Échap pour revenir.',
    aEn: 'Click the expand icon at the top-right corner of any chart or Moody diagram. It opens full-screen with zoom, tooltips, regression fitting, and CSV/SVG/PNG export. Press Esc to close.',
  },
  {
    qFr: 'Pourquoi un calcul affiche-t-il une erreur au lieu d’un résultat ?',
    qEn: 'Why does a solver return a validation alert instead of a number?',
    aFr: 'FLUIDLAB ne corrige jamais silencieusement des grandeurs invalides. Si un diamètre est nul, une pression absolue négative, un rapport $\\beta = \\frac{d}{D} \\ge 1$ ou une viscosité $\\mu \\le 0$, le moteur signale explicitement le paramètre hors domaine.',
    aEn: 'FLUIDLAB never silently alters invalid physical inputs. If a diameter is zero, absolute pressure is negative, diameter ratio $\\beta = \\frac{d}{D} \\ge 1$, or viscosity $\\mu \\le 0$, the solver flags the exact out-of-range parameter.',
  },
  {
    qFr: 'Comment vérifier et prévenir la cavitation sur une pompe ?',
    qEn: 'How do I verify and prevent pump cavitation?',
    aFr: 'Dans l’onglet Pompes, renseignez la pression de vapeur saturante $p_v(T)$, la hauteur d’aspiration $z_{\\text{asp}}$ et les pertes de charge à l’aspiration $h_{f,\\text{asp}}$. Maintenez toujours $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ et régulez le débit au refoulement.',
    aEn: 'In the Pumps tab, enter vapor pressure $p_v(T)$, static suction height $z_{\\text{suc}}$, and suction friction loss $h_{f,\\text{suc}}$. Keep $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ and throttle only on the discharge side.',
  },
  {
    qFr: 'Quelle méthode résout le facteur de frottement $f$ de Darcy–Weisbach ?',
    qEn: 'Which equation computes the Darcy–Weisbach friction factor $f$?',
    aFr: 'En régime laminaire ($Re < 2\\,300$), le solveur applique la loi exacte de Hagen–Poiseuille $f = \\frac{64}{Re}$. En régime turbulent ($Re \\ge 4\\,000$), il résout numériquement l’équation implicite de Colebrook–White à $10^{-10}$ près.',
    aEn: 'In laminar flow ($Re < 2\\,300$), the engine uses exact Hagen–Poiseuille $f = \\frac{64}{Re}$. In turbulent flow ($Re \\ge 4\\,000$), it iterates the implicit Colebrook–White equation to $10^{-10}$ tolerance.',
  },
  {
    qFr: 'Mes projets quittent-ils mon poste ou mon téléphone ?',
    qEn: 'Do my calculations and projects leave my computer?',
    aFr: 'Non. Tous les solveurs physiques, graphiques, imports de tableaux et exports PDF s’exécutent localement dans votre navigateur (IndexedDB et stockage local), avec sauvegarde JSON manuelle possible depuis Paramètres.',
    aEn: 'No. Every physics solver, chart, spreadsheet import, and PDF export runs locally inside your browser (IndexedDB and local storage), with optional JSON backup in Settings.',
  },
  {
    qFr: 'Comment retrouver rapidement un calculateur, un fluide ou une fiche ?',
    qEn: 'How can I quickly jump to a solver, fluid preset, or engineering sheet?',
    aFr: 'Utilisez le bouton Rechercher dans la barre supérieure (ou $\\text{Ctrl}+K$ / $\\text{Cmd}+K$) pour ouvrir la palette de commandes, ou utilisez la recherche documentaire de la Bibliothèque.',
    aEn: 'Use the Search button in the top bar (or $\\text{Ctrl}+K$ / $\\text{Cmd}+K$) to open the command palette, or search directly inside the Scientific Library.',
  },
];

const DIAGNOSTICS_DATA = [
  {
    symptomFr: 'La pompe émet un bruit de gravier ou de billes broyées',
    symptomEn: 'Pump emits a loud gravel-rattling sound',
    causeFr:
      'Cavitation hydrodynamique active : la pression à l’aspiration chute sous $p_v(T)$ ($\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$), provoquant l’implosion de bulles de vapeur contre la roue.',
    causeEn:
      'Active hydrodynamic cavitation: suction pressure falls below $p_v(T)$ ($\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$), causing vapor bubbles to implode violently on the impeller.',
    actionsFr: [
      'Ouvrir la vanne d’aspiration à $100\\,\\%$ (ne jamais étrangler le débit avant la pompe).',
      'Nettoyer la crépine ou le filtre d’aspiration colmaté.',
      'Augmenter le diamètre d’aspiration ou abaisser l’axe de pompe pour accroître $z_{\\text{asp}}$.',
      'Réguler le débit uniquement sur la vanne de refoulement aval.',
    ],
    actionsEn: [
      'Open the suction valve $100\\,\\%$ (never throttle upstream of the impeller).',
      'Clean any clogged suction strainer or foot valve.',
      'Increase suction pipe diameter or lower pump elevation to raise $z_{\\text{suc}}$.',
      'Throttle flow exclusively via the downstream discharge valve.',
    ],
    toolId: 'npsha' as CalculatorToolId,
  },
  {
    symptomFr: 'Le moteur tourne mais le débit reste nul ou très faible',
    symptomEn: 'Motor runs smoothly yet flow rate is zero or negligible',
    causeFr:
      'Hauteur de réseau supérieure à la hauteur de coupure $H_0$ de la pompe, ou poche d’air bloquant l’amorçage dans la volute.',
    causeEn:
      'System required head exceeds pump shut-off head $H_0$, or airlock prevents priming inside the volute.',
    actionsFr: [
      'Purger l’air du corps de pompe et remplir intégralement la colonne d’aspiration.',
      'Vérifier l’étanchéité du clapet de pied de crépine.',
      'Calculer la $H_{\\text{MT}}$ totale du réseau pour vérifier que $H_0 > H_{\\text{MT}}$.',
    ],
    actionsEn: [
      'Vent trapped air from the volute and completely prime the suction column.',
      'Inspect the suction foot check valve for leakage.',
      'Compute total system $\\mathrm{TDH}$ to ensure $H_0 > H_{\\text{TDH}}$.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Vibrations périodiques et sifflement aigu dans la tuyauterie',
    symptomEn: 'Periodic pipe vibrations and high-pitched acoustic singing',
    causeFr:
      'Échappement tourbillonnaire de Strouhal ($f \\approx 0{,}21\\frac{v}{D}$) ou vitesse excessive ($v > 2{,}5\\text{ m/s}$ dans l’eau).',
    causeEn:
      'Strouhal vortex shedding ($f \\approx 0{,}21\\frac{v}{D}$) or excessive liquid velocity ($v > 2{,}5\\text{ m/s}$).',
    actionsFr: [
      'Si $v > 2{,}5\\text{ m/s}$, passer au diamètre nominal supérieur afin de réduire $v \\propto 1/D^2$.',
      'Poser des colliers antivibratoires amortis près des coudes et organes de réglage.',
      'Respecter $5$ à $10\\,D$ de longueur droite avant pompes et débitmètres.',
    ],
    actionsEn: [
      'If $v > 2{,}5\\text{ m/s}$, upsize pipe diameter so velocity drops via $v \\propto 1/D^2$.',
      'Add cushioned pipe supports near bends and throttling valves.',
      'Maintain $5$ to $10\\,D$ of straight pipe upstream of pumps and flowmeters.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Coup de bélier violent à la fermeture de vanne ou à l’arrêt pompe',
    symptomEn: 'Severe water hammer shock upon valve closure or pump trip',
    causeFr:
      'Décélération brutale de la colonne de fluide convertissant l’énergie cinétique en onde de pression d’Allievi ($\\Delta p = \\rho\\,a\\,\\Delta v$).',
    causeEn:
      'Sudden fluid deceleration converting kinetic energy into an Allievi–Joukowsky pressure surge ($\\Delta p = \\rho\\,a\\,\\Delta v$).',
    actionsFr: [
      'Allonger le temps de fermeture des vannes à $5\\text{–}10\\text{ s}$ minimum.',
      'Installer un clapet anti-retour à fermeture amortie ou un réservoir antibélier.',
      'Équiper les moteurs de variateurs de fréquence à rampe d’arrêt progressive.',
    ],
    actionsEn: [
      'Extend valve closing time to $5\\text{–}10\\text{ s}$ minimum.',
      'Install a damped non-return valve or hydro-pneumatic surge arrestor.',
      'Add soft-stop variable frequency drive ramps on motor starters.',
    ],
    toolId: 'compressible' as CalculatorToolId,
  },
  {
    symptomFr: 'Échauffement et disjonction thermique du moteur électrique',
    symptomEn: 'Electric motor overheating and thermal overload tripping',
    causeFr:
      'Point de fonctionnement trop à droite de la courbe ($Q \\gg Q_{\\text{BEP}}$) ou fluide plus dense ($\\rho > 1\\,000\\text{ kg/m}^3$), augmentant la puissance absorbée $P_{\\text{arbre}} = \\frac{\\rho g Q H}{\\eta}$.',
    causeEn:
      'Run-out operation far right of $Q_{\\text{BEP}}$ or high liquid density $\\rho$, driving shaft power $P_{\\text{shaft}} = \\frac{\\rho g Q H}{\\eta}$ above motor rating.',
    actionsFr: [
      'Brider légèrement la vanne de refoulement pour ramener le débit vers $[0{,}8 ; 1{,}1]\\,Q_{\\text{BEP}}$.',
      'Vérifier $\\rho$ et la viscosité réelle $\\mu$ du fluide pompé.',
      'Contrôler $P_{\\text{arbre}}$ et la marge moteur dans l’onglet Pompes.',
    ],
    actionsEn: [
      'Slightly throttle the discharge valve to bring flow back inside $[0{,}8 ; 1{,}1]\\,Q_{\\text{BEP}}$.',
      'Verify fluid density $\\rho$ and operating viscosity $\\mu$.',
      'Inspect shaft power demand across the full curve in the Pumps module.',
    ],
    toolId: 'volumetric_pump' as CalculatorToolId,
  },
  {
    symptomFr: 'Fuite ou usure prématurée de la garniture mécanique d’arbre',
    symptomEn: 'Mechanical shaft seal leakage or rapid face failure',
    causeFr:
      'Marche prolongée à débit nul ($Q \\approx 0$, vanne fermée) : la dissipation interne fait bouillir le film liquide lubrifiant la garniture.',
    causeEn:
      'Extended deadhead operation ($Q \\approx 0$) vaporizing the lubricating liquid film between mechanical seal faces.',
    actionsFr: [
      'Limiter la marche vanne fermée à moins de $60\\text{ s}$.',
      'Installer une boucle de débit minimal continu avec orifice calibré.',
      'Contrôler le lignage laser arbre moteur / arbre pompe.',
    ],
    actionsEn: [
      'Never run deadheaded for more than $60\\text{ s}$.',
      'Install a continuous minimum-flow bypass recirculation orifice.',
      'Verify laser shaft alignment between motor and pump.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Chute lente du débit de $20$ à $40\\,\\%$ après plusieurs mois',
    symptomEn: 'Gradual $20$ to $40\\,\\%$ flow decline over months of operation',
    causeFr:
      'Entartrage ou encrassement augmentant la rugosité relative $\\varepsilon/D$ et réduisant le diamètre utile $D$ (effet en $1/D^5$).',
    causeEn:
      'Scaling or fouling increasing relative roughness $\\varepsilon/D$ and shrinking effective bore $D$ (amplified by $1/D^5$).',
    actionsFr: [
      'Mesurer l’écart de pression manométrique entre l’amont et l’aval d’un tronçon.',
      'Nettoyer crépines, filtres et échangeurs encrassés.',
      'Comparer la courbe mesurée au point nominal dans le module Réseaux.',
    ],
    actionsEn: [
      'Measure differential pressure across suspected pipe sections.',
      'Descale heat exchangers and clean suction strainers.',
      'Compare measured operating flow against design conditions in Networks.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Deux pompes en parallèle, mais une seule assure le débit',
    symptomEn: 'Two parallel pumps running, yet only one contributes flow',
    causeFr:
      'Hauteur de réseau supérieure à la hauteur de coupure $H_0$ de la pompe la plus usée ou clapet anti-retour bloqué fermé.',
    causeEn:
      'System operating head exceeds the worn pump shut-off head $H_0$, or one check valve is stuck closed.',
    actionsFr: [
      'Contrôler la mobilité mécanique de chaque clapet de refoulement.',
      'Tracer l’association parallèle $Q_{\\text{tot}}(H)$ dans Pompes pour valider l’intersection.',
      'Pour les circuits à forte hauteur géométrique $H_g$, préférer un montage en série.',
    ],
    actionsEn: [
      'Inspect discharge check valves on both parallel branches.',
      'Plot combined parallel curves $Q_{\\text{tot}}(H)$ in the Pumps module.',
      'For steep static head networks, stage pumps in series rather than parallel.',
    ],
    toolId: 'parallel_pipes' as CalculatorToolId,
  },
];

export function HelpTutorialView(props: HelpTutorialViewProps) {
  const { activeTopic, onSelectTopic, onNavigate, onOpenCalculator, onOpenLabExperiment } = props;
  const t = useI18n();
  const isEn = t.locale === 'en';

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [glossarySearch, setGlossarySearch] = useState('');
  const [selectedGlossaryCategory, setSelectedGlossaryCategory] = useState<GlossaryCategory>('all');
  const [expandedGlossaryId, setExpandedGlossaryId] = useState<string | null>('npsha');
  const [caseDifficultyFilter, setCaseDifficultyFilter] = useState<'all' | 'Débutant' | 'Intermédiaire' | 'Avancé'>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const filteredCaseStudies = useMemo(() => {
    if (caseDifficultyFilter === 'all') return PRACTICAL_CASE_STUDIES;
    return PRACTICAL_CASE_STUDIES.filter((study) => study.difficultyFr === caseDifficultyFilter);
  }, [caseDifficultyFilter]);

  const quizAnsweredCount = Object.keys(quizAnswers).length;
  const quizCorrectCount = TUTORIAL_SELF_CHECK_QUIZ.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctIdx ? 1 : 0);
  }, 0);

  const filteredGlossary = useMemo(() => {
    return GLOSSARY_ITEMS.filter((item) => {
      const matchesCategory =
        selectedGlossaryCategory === 'all' || item.category === selectedGlossaryCategory;
      if (!matchesCategory) return false;

      if (!glossarySearch.trim()) return true;
      const q = glossarySearch.toLowerCase().trim();
      const termMatch = item.term.toLowerCase().includes(q);
      const fullNameMatch = (isEn ? item.fullNameEn : item.fullNameFr).toLowerCase().includes(q);
      const defMatch = (isEn ? item.shortDefinitionEn : item.shortDefinitionFr).toLowerCase().includes(q);
      const analogyMatch = (isEn ? item.plainAnalogyEn : item.plainAnalogyFr).toLowerCase().includes(q);
      return termMatch || fullNameMatch || defMatch || analogyMatch;
    });
  }, [glossarySearch, selectedGlossaryCategory, isEn]);

  const glossaryCategories: Array<{ id: GlossaryCategory; label: string }> = [
    { id: 'all', label: isEn ? 'All terms' : 'Tous les termes' },
    { id: 'pumps', label: isEn ? 'Pumps & Motors' : 'Pompes & Cavitation' },
    { id: 'regimes', label: isEn ? 'Regimes & Flows' : 'Régimes d’écoulement' },
    { id: 'pressures', label: isEn ? 'Pressure & Losses' : 'Pression & Pertes' },
    { id: 'units', label: isEn ? 'Units & Fluids' : 'Unités & Propriétés' },
    { id: 'machinery', label: isEn ? 'Meters & Networks' : 'Métrologie & Réseaux' },
  ];

  const beginnerConcepts = [
    {
      num: '1',
      titleFr: 'Masse volumique ($\\rho$) et viscosité ($\\mu$)',
      titleEn: 'Density ($\\rho$) and viscosity ($\\mu$)',
      bodyFr:
        '**Masse volumique $\\rho$ :** masse par unité de volume ($1\\,000\\text{ kg/m}^3$ pour l’eau à $4\\,^\\circ\\text{C}$). **Viscosité $\\mu$ :** résistance interne à l’écoulement — faible pour l’eau ($1{,}002\\text{ mPa}\\cdot\\text{s}$), élevée pour les huiles ou la glycérine.',
      bodyEn:
        '**Density $\\rho$:** mass per unit volume ($1\\,000\\text{ kg/m}^3$ for water at $4\\,^\\circ\\text{C}$). **Viscosity $\\mu$:** internal shear resistance — low for water ($1{,}002\\text{ mPa}\\cdot\\text{s}$), high for heavy oils or glycerin.',
    },
    {
      num: '2',
      titleFr: 'Débit ($Q$) et conservation de la masse',
      titleEn: 'Flow rate ($Q$) and continuity equation',
      bodyFr:
        'En régime incompressible stationnaire, le produit section par vitesse reste constant : $Q = A \\cdot v = \\frac{\\pi D^2}{4}v$. Réduire le diamètre accélère obligatoirement le fluide.',
      bodyEn:
        'For steady incompressible flow, area times mean speed remains constant: $Q = A \\cdot v = \\frac{\\pi D^2}{4}v$. Constraining pipe bore forces fluid velocity upward.',
    },
    {
      num: '3',
      titleFr: 'Pression ($p$) et pertes de charge ($\\Delta H$)',
      titleEn: 'Pressure ($p$) and friction head loss ($\\Delta H$)',
      bodyFr:
        'La pression traduit l’effort exercé par le fluide ($1\\text{ bar} = 10^5\\text{ Pa} \\approx 10{,}2\\text{ mCE}$). Le frottement pariétal dissipe une charge $\\Delta H = f\\frac{L}{D}\\frac{v^2}{2g}$ qui varie comme $1/D^5$.',
      bodyEn:
        'Pressure represents fluid normal force per area ($1\\text{ bar} = 10^5\\text{ Pa} \\approx 10{,}2\\text{ m}$ water head). Wall friction dissipates head $\\Delta H = f\\frac{L}{D}\\frac{v^2}{2g}$, scaling steeply as $1/D^5$.',
    },
    {
      num: '4',
      titleFr: 'Pompage et seuil de cavitation ($\\mathrm{NPSH}_a$)',
      titleEn: 'Pumping head and cavitation prevention ($\\mathrm{NPSH}_a$)',
      bodyFr:
        'Une pompe compense la hauteur géométrique $H_g$ et les pertes $\\Delta H$. À l’aspiration, il faut conserver $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ pour empêcher la vaporisation froide ($p < p_v$).',
      bodyEn:
        'A pump supplies static lift $H_g$ plus friction $\\Delta H$. At the suction inlet, always maintain $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$ so liquid never flashes below $p_v(T)$.',
    },
  ];

  const beginnerWorkflow = [
    {
      stepFr: 'ÉTAPE 1',
      stepEn: 'STEP 1',
      titleFr: 'Choisissez votre solveur',
      titleEn: 'Pick the matching workspace',
      descFr:
        'Calculs unitaires de conduites ou débitmètres dans **Calculs**, courbes de pompes et cavitation dans **Machines**, ou visualisation 1D en direct dans **Labo 1D**.',
      descEn:
        'Run conduit and metering formulas in **Solvers**, pump/turbine curves in **Machines**, or live flow profiles in **1D Lab**.',
      ctaFr: 'Ouvrir les solveurs',
      ctaEn: 'Open Solvers',
      action: () => onNavigate('calculator'),
    },
    {
      stepFr: 'ÉTAPE 2',
      stepEn: 'STEP 2',
      titleFr: 'Saisissez vos unités librement',
      titleEn: 'Enter familiar units freely',
      descFr:
        'Entrez vos diamètres en $\\text{mm}$ ou pouces, pressions en $\\text{bar}$ ou $\\text{psi}$, et débits en $\\text{L/s}$ ou $\\text{m}^3\\text{/h}$ : **FLUIDLAB normalise tout en unités SI** sans approximation.',
      descEn:
        'Enter bores in $\\text{mm}$ or inches, pressures in $\\text{bar}$ or $\\text{psi}$, and flow in $\\text{L/s}$ or $\\text{m}^3\\text{/h}$: **FLUIDLAB normalizes everything into SI units**.',
      tagFr: 'Conversions SI automatiques',
      tagEn: 'Automatic SI normalization',
    },
    {
      stepFr: 'ÉTAPE 3',
      stepEn: 'STEP 3',
      titleFr: 'Vérifiez chaque étape algébrique',
      titleEn: 'Inspect algebraic steps',
      descFr:
        'Chaque résultat affiche l’équation symbolique en $\\LaTeX$, la substitution numérique, le régime $Re$, le domaine de validité et les alertes physiques éventuelles.',
      descEn:
        'Every calculation displays symbolic equations, numerical substitutions, Reynolds regime $Re$, validity bounds, and diagnostic warnings.',
      tagFr: 'Formules et substitutions détaillées',
      tagEn: 'Transparent formula trace',
    },
    {
      stepFr: 'ÉTAPE 4',
      stepEn: 'STEP 4',
      titleFr: 'Exportez votre compte rendu PDF',
      titleEn: 'Export laboratory PDF report',
      descFr:
        'Compilez vos mesures, tableaux de résultats et courbes scientifiques haute résolution dans un rapport PDF structuré prêt pour la revue technique.',
      descEn:
        'Bundle your measurements, structured result tables, and high-resolution charts into a clean PDF report.',
      ctaFr: 'Créer un rapport PDF',
      ctaEn: 'Create PDF report',
      action: () => onNavigate('tp'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--tint)] mb-1.5">
            {isEn ? 'Engineering Guide & Interactive Reference' : 'Guide d’Ingénierie & Pédagogie Interactive'}
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            {isEn ? 'Tutorial, Glossary & Guide' : 'Aide, Tutoriel & Décodeur Technique'}
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1 max-w-2xl leading-relaxed">
            {isEn
              ? 'Master fluid mechanics equations, hydraulic troubleshooting, and FLUIDLAB workflows step by step.'
              : 'Maîtrisez pas à pas les lois de la mécanique des fluides, le diagnostic terrain et tous les solveurs FLUIDLAB avec notations mathématiques claires.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant={activeTopic === 'beginner' ? 'default' : 'outline'}
            onClick={() => onSelectTopic('beginner')}
          >
            <GraduationCap className="w-4 h-4" />
            <span>{isEn ? 'Beginner Guide' : 'Tutoriel Débutant'}</span>
          </Button>

          <Button
            type="button"
            variant={activeTopic === 'glossary' ? 'cyan' : 'outline'}
            onClick={() => onSelectTopic('glossary')}
          >
            <BookOpen className="w-4 h-4" />
            <span>{isEn ? 'Term Decoder' : 'Décodeur de Termes'}</span>
          </Button>
        </div>
      </div>

      {/* Navigation Topics Strip */}
      <nav
        aria-label={isEn ? 'Help and tutorial topics' : 'Rubriques d’aide et de formation'}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        {TOPICS.map((topic) => {
          const isActive = activeTopic === topic.id;
          const Icon = topic.icon;
          const countLabel = isEn ? topic.countEn : topic.countFr;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onSelectTopic(topic.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`press min-h-[42px] px-3.5 rounded-xl border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-2 ${
                isActive
                  ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)] shadow-xs font-semibold'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)] hover:border-[var(--tint)]/50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[var(--tint)]' : 'text-[var(--label-2)]'}`} />
              <span>{isEn ? topic.labelEn : topic.labelFr}</span>
              {countLabel && (
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  ({countLabel})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* =========================================================================
          TOPIC: BEGINNER
      ========================================================================= */}
      {activeTopic === 'beginner' && (
        <div className="space-y-7">
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[var(--brand-primary)]/12 dark:bg-[var(--tint)]/15 text-[var(--brand-primary)] dark:text-[var(--tint)] flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--label)]">
                  {isEn
                    ? 'Fluid Mechanics in 4 Clear Physical Principles'
                    : 'La mécanique des fluides en 4 principes clairs'}
                </h2>
                <p className="text-sm text-[var(--label-2)] leading-relaxed">
                  {isEn
                    ? 'Every hydraulic calculation builds upon four concrete physical laws connecting mass, velocity, pressure, and pumping safety.'
                    : 'Tout dimensionnement hydraulique s’appuie sur quatre relations physiques concrètes reliant masse, vitesse, pertes d’énergie et pompage.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {beginnerConcepts.map((concept) => (
                <div
                  key={concept.num}
                  className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] space-y-2"
                >
                  <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--label)]">
                    <span className="w-6 h-6 rounded-full bg-[var(--brand-primary)] text-white inline-flex items-center justify-center font-mono text-xs shrink-0">
                      {concept.num}
                    </span>
                    <MathText text={isEn ? concept.titleEn : concept.titleFr} />
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                    <MathText text={isEn ? concept.bodyEn : concept.bodyFr} />
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--label)]">
                {isEn ? 'FLUIDLAB Workflow in 4 Steps' : 'Utiliser FLUIDLAB en 4 étapes'}
              </h3>
              <span className="text-xs font-mono text-[var(--tint)]">
                {isEn ? 'Standard Workflow' : 'Méthode complète'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {beginnerWorkflow.map((w) => (
                <Card key={w.stepEn} className="p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <span className="text-xs font-mono font-bold text-[var(--tint)]">
                      {isEn ? w.stepEn : w.stepFr}
                    </span>
                    <h4 className="font-semibold text-[var(--label)]">
                      {isEn ? w.titleEn : w.titleFr}
                    </h4>
                    <p className="text-xs text-[var(--label-2)] leading-relaxed">
                      <MathText text={isEn ? w.descEn : w.descFr} />
                    </p>
                  </div>
                  {w.action ? (
                    <button
                      type="button"
                      onClick={w.action}
                      className="press inline-flex items-center gap-1 text-xs font-semibold text-[var(--tint)] hover:underline cursor-pointer self-start"
                    >
                      <span>{isEn ? w.ctaEn : w.ctaFr}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="text-xs text-[var(--water)] font-medium inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{isEn ? w.tagEn : w.tagFr}</span>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </section>

          {/* Interactive Beginner Self-Check Quiz */}
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--tint)]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEn ? 'Interactive Self-Check' : 'Auto-évaluation interactive'}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[var(--label)]">
                  {isEn
                    ? 'Test Your Engineering Intuition (5 Questions)'
                    : 'Testez vos réflexes d’ingénierie (5 questions)'}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Select an option to display immediate physical reasoning and equations.'
                    : 'Choisissez une réponse pour afficher immédiatement l’explication physique et la relation associée.'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="px-3.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-xs font-semibold text-[var(--label)] tabular-nums">
                  {isEn ? 'Score' : 'Score'} :{' '}
                  <span className="text-[var(--tint)] font-mono">
                    {quizCorrectCount} / {TUTORIAL_SELF_CHECK_QUIZ.length}
                  </span>
                </div>
                {quizAnsweredCount > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setQuizAnswers({})}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset' : 'Recommencer'}</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {TUTORIAL_SELF_CHECK_QUIZ.map((q, qIdx) => {
                const selectedIdx = quizAnswers[q.id];
                const hasAnswered = selectedIdx !== undefined;
                const isCorrect = selectedIdx === q.correctIdx;
                const options = isEn ? q.optionsEn : q.optionsFr;

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[var(--brand-primary)]/15 text-[var(--brand-primary)] dark:text-[var(--tint)] font-mono font-bold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                        {qIdx + 1}
                      </span>
                      <p className="text-sm font-semibold text-[var(--label)] leading-snug">
                        <MathText text={isEn ? q.questionEn : q.questionFr} />
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pl-0 sm:pl-8">
                      {options.map((opt, oIdx) => {
                        const isPicked = selectedIdx === oIdx;
                        const isRightOption = oIdx === q.correctIdx;

                        let btnClass =
                          'border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] hover:border-[var(--tint)]';
                        if (hasAnswered) {
                          if (isRightOption) {
                            btnClass =
                              'border-emerald-500/60 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 font-semibold';
                          } else if (isPicked && !isRightOption) {
                            btnClass =
                              'border-rose-500/60 bg-rose-500/12 text-rose-800 dark:text-rose-300';
                          } else {
                            btnClass =
                              'border-[var(--separator)] bg-[var(--surface)]/60 text-[var(--label-2)]';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                            className={`press text-left px-3.5 py-2.5 rounded-xl border text-xs leading-snug transition-colors cursor-pointer flex items-start gap-2 ${btnClass}`}
                          >
                            {hasAnswered && isRightOption && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            )}
                            {hasAnswered && isPicked && !isRightOption && (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            )}
                            <span>
                              <MathText text={opt} />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {hasAnswered && (
                      <div
                        className={`sm:ml-8 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border flex items-start gap-2 ${
                          isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <MathText text={isEn ? q.explanationEn : q.explanationFr} />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--separator)]">
              <span className="text-xs text-[var(--label-2)]">
                {isEn
                  ? 'Continue with real numerical field cases or inspect technical terms.'
                  : 'Poursuivez avec les études de cas chiffrées ou le décodeur de termes.'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={() => onSelectTopic('cases')}>
                  <span>{isEn ? 'Explore 10 Field Cases' : 'Voir les 10 cas réels'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => onSelectTopic('glossary')}>
                  <span>{isEn ? 'Open Decoder (25 terms)' : 'Ouvrir le Décodeur (25 termes)'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* =========================================================================
          TOPIC: GLOSSARY
      ========================================================================= */}
      {activeTopic === 'glossary' && (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-lg font-bold text-[var(--label)]">
                  {isEn
                    ? 'Interactive Technical Term & Symbol Decoder'
                    : 'Décodeur interactif de sigles, symboles et notions'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Search any symbol or acronym (NPSH, Re, TDH, BEP, bar) for its exact definition, physical intuition, and golden rule.'
                    : 'Recherchez un sigle ou symbole (NPSH, Re, HMT, BEP, bar) pour obtenir sa définition claire, sa formule et sa règle d’or.'}
                </p>
              </div>

              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-[var(--tint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  value={glossarySearch}
                  onChange={(e) => setGlossarySearch(e.target.value)}
                  placeholder={isEn ? 'Search symbol or term...' : 'Chercher un sigle (NPSH, Re, HMT...)'}
                  className="pl-9 pr-8 text-xs sm:text-sm"
                />
                {glossarySearch && (
                  <button
                    type="button"
                    aria-label={isEn ? 'Clear search' : 'Effacer la recherche'}
                    onClick={() => setGlossarySearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
                {glossaryCategories.map((c) => {
                  const isSelected = selectedGlossaryCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedGlossaryCategory(c.id)}
                      className={`press text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-[var(--brand-primary)] border-[var(--brand-primary)] text-white font-semibold'
                          : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--label-2)] shrink-0">
                {filteredGlossary.length} / {GLOSSARY_ITEMS.length} {isEn ? 'terms' : 'termes'}
              </span>
            </div>
          </Card>

          {filteredGlossary.length === 0 ? (
            <Card className="p-8 text-center space-y-2">
              <p className="text-sm text-[var(--label-2)]">
                {isEn ? 'No term matches your query.' : 'Aucun terme ne correspond à votre recherche.'}
              </p>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => {
                  setGlossarySearch('');
                  setSelectedGlossaryCategory('all');
                }}
              >
                {isEn ? 'Reset filters' : 'Réinitialiser les filtres'}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGlossary.map((item) => {
                const isExpanded = expandedGlossaryId === item.id;
                const fullName = isEn ? item.fullNameEn : item.fullNameFr;
                const categoryLabel = isEn ? item.categoryLabelEn : item.categoryLabelFr;
                const definition = isEn ? item.shortDefinitionEn : item.shortDefinitionFr;
                const analogy = isEn ? item.plainAnalogyEn : item.plainAnalogyFr;
                const goldenRule = isEn ? item.goldenRuleEn : item.goldenRuleFr;

                return (
                  <Card
                    key={item.id}
                    className={`p-5 space-y-3.5 transition-colors ${
                      isExpanded ? 'border-[var(--tint)]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base sm:text-lg font-bold text-[var(--tint)]">
                            {item.symbol ? <MathFormula latex={item.symbol} /> : item.term}
                          </span>
                          <span className="text-xs font-medium text-[var(--label-2)]">
                            · {categoryLabel}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-semibold text-[var(--label)] leading-snug">
                          <MathText text={fullName} />
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedGlossaryId(isExpanded ? null : item.id)}
                        className="w-8 h-8 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--label-2)] hover:text-[var(--label)] shrink-0 cursor-pointer"
                        aria-label={
                          isExpanded
                            ? isEn ? 'Collapse' : 'Réduire'
                            : isEn ? 'Expand' : 'Déplier'
                        }
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-[var(--tint)]' : ''
                          }`}
                        />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[var(--label-2)]">
                        {isEn ? 'Physical meaning' : 'Sens physique'}
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                        <MathText text={definition} />
                      </p>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-[var(--separator)] space-y-3">
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                            <span>{isEn ? 'Physical Intuition' : 'Image concrète'}</span>
                          </div>
                          <p className="text-xs text-[var(--label)] leading-relaxed">
                            <MathText text={analogy} />
                          </p>
                        </div>

                        <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] dark:text-[var(--tint)]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{isEn ? 'Engineering Golden Rule' : 'Règle d’or pratique'}</span>
                          </div>
                          <p className="text-xs text-[var(--label)] leading-relaxed">
                            <MathText text={goldenRule} />
                          </p>
                        </div>

                        {(item.relatedToolId || item.relatedSection) && (
                          <div className="pt-1 flex justify-end">
                            <Button
                              type="button"
                              variant="cyan"
                              size="sm"
                              onClick={() => {
                                if (item.relatedToolId) {
                                  onOpenCalculator(item.relatedToolId);
                                } else if (item.relatedSection) {
                                  onNavigate(item.relatedSection);
                                }
                              }}
                            >
                              <span>{isEn ? 'Open in solver' : 'Tester dans le solveur'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TOPIC: CASES
      ========================================================================= */}
      {activeTopic === 'cases' && (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[var(--label)]">
                  {isEn
                    ? 'Practical Field Case Studies (Step-by-Step)'
                    : 'Études de cas réelles d’atelier (pas-à-pas)'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Follow worked numerical sizing across pumping, piping, air headers, and hydropower installations.'
                    : 'Suivez le dimensionnement chiffré complet d’installations domestiques et industrielles avec accès direct aux solveurs.'}
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--tint)] tabular-nums shrink-0">
                {filteredCaseStudies.length} / {PRACTICAL_CASE_STUDIES.length} {isEn ? 'cases' : 'cas'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'all', labelFr: 'Tous les niveaux', labelEn: 'All levels' },
                  { id: 'Débutant', labelFr: 'Débutant', labelEn: 'Beginner' },
                  { id: 'Intermédiaire', labelFr: 'Intermédiaire', labelEn: 'Intermediate' },
                  { id: 'Avancé', labelFr: 'Avancé', labelEn: 'Advanced' },
                ] as const
              ).map((lvl) => {
                const isSelected = caseDifficultyFilter === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setCaseDifficultyFilter(lvl.id)}
                    className={`press text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brand-primary)] border-[var(--brand-primary)] text-white font-semibold'
                        : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
                    }`}
                  >
                    {isEn ? lvl.labelEn : lvl.labelFr}
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="space-y-6">
            {filteredCaseStudies.map((study) => (
              <Card key={study.id} className="p-6 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--separator)]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[var(--tint)] font-semibold">
                      <span>{isEn ? study.badgeEn : study.badgeFr}</span>
                      <span className="text-[var(--label-2)] font-normal">
                        · {isEn ? `Level: ${study.difficultyEn}` : `Niveau : ${study.difficultyFr}`}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-xl font-bold text-[var(--label)]">
                      <MathText text={isEn ? study.titleEn : study.titleFr} />
                    </h3>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (study.targetSection === 'calculator') {
                        onOpenCalculator(study.toolId);
                      } else {
                        onNavigate(study.targetSection);
                      }
                    }}
                  >
                    <span>{isEn ? study.presetButtonLabelEn : study.presetButtonLabelFr}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </div>

                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-xs sm:text-sm text-[var(--label)] leading-relaxed">
                  <strong>{isEn ? 'Design brief:' : 'Situation de départ :'}</strong>{' '}
                  <MathText text={isEn ? study.situationEn : study.situationFr} />
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--label-2)]">
                    {isEn ? 'Step-by-step calculation:' : 'Déroulement du calcul pas-à-pas :'}
                  </h4>
                  <div className="space-y-2.5">
                    {study.steps.map((st) => (
                      <div
                        key={st.num}
                        className="p-3.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-[var(--brand-primary)] text-white font-mono font-bold text-xs inline-flex items-center justify-center shrink-0">
                            {st.num}
                          </span>
                          <div className="space-y-0.5">
                            <strong className="text-[var(--label)]">
                              <MathText text={isEn ? st.actionEn : st.actionFr} />
                            </strong>
                            <p className="text-[var(--label-2)] text-xs leading-relaxed">
                              <MathText text={isEn ? st.explanationEn : st.explanationFr} />
                            </p>
                          </div>
                        </div>
                        <div className="sm:text-right shrink-0 font-mono tabular-nums text-xs font-bold text-[var(--tint)] bg-[var(--surface)] px-3 py-1.5 rounded-lg border border-[var(--separator)]">
                          <MathText text={isEn ? st.resultEn : st.resultFr} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs sm:text-sm text-[var(--label)] space-y-1">
                  <strong className="text-emerald-800 dark:text-emerald-300 font-semibold block">
                    {isEn ? 'Engineering takeaway:' : 'À retenir pour vos installations :'}
                  </strong>
                  <p className="leading-relaxed">
                    <MathText text={isEn ? study.takeawayEn : study.takeawayFr} />
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: DIAGNOSTICS
      ========================================================================= */}
      {activeTopic === 'diagnostics' && (
        <div className="space-y-6">
          <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-sm font-semibold">
                <Volume2 className="w-4 h-4" />
                <span>{isEn ? 'Workshop Troubleshooting Guide' : 'Guide de diagnostic en atelier'}</span>
              </div>
              <h2 className="text-lg font-bold text-[var(--label)]">
                {isEn
                  ? 'Troubleshooting & Noise Identification Guide'
                  : 'Identifier et résoudre les bruits anormaux & pannes'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--label-2)]">
                {isEn
                  ? 'Diagnose cavitation rattles, vortex singing, water hammer shocks, and motor overload with immediate corrective actions.'
                  : 'Reconnaissez cavitation, vibrations tourbillonnaires, coups de bélier et surcharges moteur avec les remèdes adaptés.'}
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 shrink-0 tabular-nums">
              {DIAGNOSTICS_DATA.length} {isEn ? 'sheets' : 'fiches'}
            </span>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {DIAGNOSTICS_DATA.map((diag, idx) => (
              <Card key={idx} className="p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <h3 className="font-semibold text-sm sm:text-base text-[var(--label)] leading-snug">
                      <MathText text={isEn ? diag.symptomEn : diag.symptomFr} />
                    </h3>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                    <strong>{isEn ? 'Root cause:' : 'Cause physique :'}</strong>{' '}
                    <MathText text={isEn ? diag.causeEn : diag.causeFr} />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-[var(--label-2)] uppercase tracking-wider">
                      {isEn ? 'Corrective engineering actions:' : 'Actions correctives recommandées :'}
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--label-2)] leading-relaxed">
                      {(isEn ? diag.actionsEn : diag.actionsFr).map((act, aIdx) => (
                        <li key={aIdx}>
                          <MathText text={act} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--separator)] flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenCalculator(diag.toolId)}
                  >
                    <span>{isEn ? 'Verify in solver' : 'Vérifier dans le solveur'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: QUICKSTART
      ========================================================================= */}
      {activeTopic === 'quickstart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 space-y-2">
            <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              {isEn ? 'Recommended 5-step workflow' : 'Parcours recommandé en 5 étapes'}
            </h2>
            <div className="group-list">
              {QUICKSTART_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="font-mono tabular-nums text-[15px] font-bold text-[var(--tint)] pt-0.5 shrink-0">
                      {step.num}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-[16px] font-semibold text-[var(--label)]">
                        {isEn ? step.titleEn : step.titleFr}
                      </h3>
                      <p className="text-[14px] text-[var(--label-2)] leading-relaxed">
                        <MathText text={isEn ? step.descEn : step.descFr} />
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => step.onAction(props)}
                    className="shrink-0"
                  >
                    <span>{isEn ? step.actionLabelEn : step.actionLabelFr}</span>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                {isEn ? 'Direct module links' : 'Accès direct aux modules'}
              </h2>
              <div className="group-list">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <Compass className="w-4 h-4 text-[var(--tint)]" />
                    <span>{isEn ? 'Dashboard & Equipment Gallery' : 'Accueil & Galerie Réelle'}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('exercises')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <GraduationCap className="w-4 h-4 text-[var(--tint)]" />
                    <span>{isEn ? 'Solved Exercises & Quiz' : 'Exercices corrigés & Quiz'}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <Settings className="w-4 h-4 text-[var(--label-2)]" />
                    <span>{isEn ? 'Settings & PDF Branding' : 'Paramètres & Logo PDF'}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
              </div>
            </div>

            <Card className="p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--label)]">
                <Search className="w-4 h-4 text-[var(--tint)]" />
                <span>{isEn ? 'Keyboard shortcuts' : 'Raccourcis clavier'}</span>
              </div>
              <div className="divide-y divide-[var(--separator)] text-[14px]">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[var(--label-2)]">
                    {isEn ? 'Command palette' : 'Palette de commandes'}
                  </span>
                  <kbd className="font-mono text-[13px] px-2 py-0.5 rounded border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]">
                    Ctrl / ⌘ + K
                  </kbd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[var(--label-2)]">
                    {isEn ? 'Close dialog / fullscreen' : 'Fermer fenêtre / plein écran'}
                  </span>
                  <kbd className="font-mono text-[13px] px-2 py-0.5 rounded border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]">
                    {isEn ? 'Esc' : 'Échap'}
                  </kbd>
                </div>
              </div>
            </Card>
          </aside>
        </div>
      )}

      {/* =========================================================================
          TOPIC: CALCULATORS
      ========================================================================= */}
      {activeTopic === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
                <Calculator className="w-5 h-5 text-[var(--tint)]" />
                <h2>
                  {isEn
                    ? 'How SI Scientific Solvers Work'
                    : 'Fonctionnement des calculateurs scientifiques SI'}
                </h2>
              </div>
              <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-[var(--label)]">
                <span>
                  <strong className="text-[var(--brand-primary)] dark:text-[var(--tint)]">
                    {isEn ? 'Unit convention:' : 'Convention SI :'}
                  </strong>{' '}
                  <MathText
                    text={
                      isEn
                        ? 'Inputs entered in $\\text{mm}$, $\\text{bar}$, or $\\text{L/min}$ are converted into SI ($\\text{m}$, $\\text{kg}$, $\\text{s}$, $\\text{Pa}$, $\\text{K}$) before evaluation.'
                        : 'Vos grandeurs ($\\text{mm}$, $\\text{bar}$, $\\text{L/min}$) sont d’abord converties en unités SI ($\\text{m}$, $\\text{kg}$, $\\text{s}$, $\\text{Pa}$, $\\text{K}$) avant résolution.'
                    }
                  />
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTopic('glossary')}
                  className="shrink-0 font-semibold text-[var(--tint)] hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>{isEn ? 'Term Decoder' : 'Décodeur'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[15px] text-[var(--label-2)] leading-relaxed">
                {isEn
                  ? 'Every solver runs a deterministic physics kernel backed by unit tests without hidden approximations.'
                  : 'Chaque calculateur exécute un noyau déterministe vérifié par tests unitaires, avec traçabilité complète des équations.'}
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
                <li>
                  <strong className="text-[var(--label)]">
                    {isEn ? 'Select a physical model:' : 'Sélectionnez un modèle :'}
                  </strong>{' '}
                  <MathText
                    text={
                      isEn
                        ? 'Reynolds ($Re$), Darcy–Weisbach, Poiseuille & Stokes, Compressible ($Ma$), Volumetric pump ($\\eta_{\\text{global}}$), Venturi, Pitot, Orifice, Parallel pipes, or $\\mathrm{NPSH}_a$.'
                        : 'Reynolds ($Re$), Darcy–Weisbach, Poiseuille & Stokes, Compressible ($Ma$), Pompe volumétrique ($\\eta_{\\text{global}}$), Venturi, Pitot, Diaphragme ISO 5167-2, Conduites parallèles ou $\\mathrm{NPSH}_a$.'
                    }
                  />
                </li>
                <li>
                  <strong className="text-[var(--label)]">
                    {isEn ? 'Apply fluid correlations f(T):' : 'Utilisez les corrélations f(T) :'}
                  </strong>{' '}
                  <MathText
                    text={
                      isEn
                        ? 'Pick a catalog fluid or compute $\\rho(T)$, $\\mu(T)$, and $p_v(T)$ directly at operating temperature.'
                        : 'Chargez un fluide de référence ou calculez $\\rho(T)$, $\\mu(T)$ et $p_v(T)$ à la température exacte.'
                    }
                  />
                </li>
                <li>
                  <strong className="text-[var(--label)]">
                    {isEn ? 'Inspect full derivation steps:' : 'Consultez les étapes détaillées :'}
                  </strong>{' '}
                  {isEn
                    ? 'Primary result, secondary quantities, symbolic steps, live schematic, and Moody operating point.'
                    : 'Valeur principale, grandeurs dérivées, étapes symboliques, schéma animé et point sur Moody.'}
                </li>
              </ol>
            </Card>

            <section className="space-y-2">
              <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                {isEn ? 'Direct access to core solvers' : 'Accès direct aux modèles clés'}
              </h3>
              <div className="group-list">
                {[
                  {
                    id: 'head_loss' as const,
                    labelFr: 'Pertes de charge (Darcy–Weisbach & Colebrook–White)',
                    labelEn: 'Head Loss (Darcy–Weisbach & Colebrook–White)',
                  },
                  {
                    id: 'volumetric_pump' as const,
                    labelFr: 'Pompe volumétrique & chaîne de rendement ($\\eta_{\\text{global}}$)',
                    labelEn: 'Volumetric Pump & Global Efficiency Chain ($\\eta_{\\text{global}}$)',
                  },
                  {
                    id: 'stokes_poiseuille' as const,
                    labelFr: 'Écoulement de Poiseuille & loi de Stokes',
                    labelEn: 'Hagen–Poiseuille Flow & Stokes Drag Law',
                  },
                  {
                    id: 'compressible' as const,
                    labelFr: 'Écoulement compressible ($Ma$, Saint-Venant)',
                    labelEn: 'Compressible Flow ($Ma$, Isentropic Stagnation)',
                  },
                  {
                    id: 'npsha' as const,
                    labelFr: 'Marge anti-cavitation ($\\mathrm{NPSH}_a$)',
                    labelEn: 'Cavitation Margin ($\\mathrm{NPSH}_a$)',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenCalculator(item.id)}
                    className="group-row press w-full text-left cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={isEn ? item.labelEn : item.labelFr} />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          <Card className="lg:col-span-4 p-5 space-y-3">
            <h3 className="text-[16px] font-semibold text-[var(--label)]">
              {isEn ? 'Input best practices' : 'Bonnes pratiques de saisie'}
            </h3>
            <ul className="list-none pl-0 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
              <li>
                {isEn
                  ? 'Use either dot or comma as decimal separator.'
                  : 'Utilisez indifféremment le point ou la virgule comme séparateur décimal.'}
              </li>
              <li>
                <MathText
                  text={
                    isEn
                      ? 'Check gravity $g$ in Settings ($9{,}81$ or $9{,}80665\\text{ m/s}^2$).'
                      : 'Vérifiez la pesanteur $g$ dans Paramètres ($9{,}81$ ou $9{,}80665\\text{ m/s}^2$).'
                  }
                />
              </li>
              <li>
                {isEn
                  ? 'Save key runs to reload any calculation state from Project History.'
                  : 'Enregistrez vos calculs importants pour les recharger depuis l’historique du projet.'}
              </li>
            </ul>
          </Card>
        </div>
      )}

      {/* =========================================================================
          TOPIC: PUMPS
      ========================================================================= */}
      {activeTopic === 'pumps' && (
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Gauge className="w-5 h-5 text-[var(--tint)]" />
              <h2>
                {isEn ? 'Complete Guide: Pumps & Cavitation' : 'Tutoriel complet : Pompes & Cavitation'}
              </h2>
            </div>
            <Button type="button" onClick={() => onNavigate('pumps')}>
              <span>{isEn ? 'Open Pumps Module' : 'Ouvrir le module Pompes'}</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-[var(--label)]">
            <span>
              <MathText
                text={
                  isEn
                    ? '**Quick legend:** $\\mathrm{TDH}$ = required system elevation & loss head; $Q_{\\text{BEP}}$ = optimal efficiency point; $\\mathrm{NPSH}_a / \\mathrm{NPSH}_r$ = suction boiling margin.'
                    : '**Repères :** $H_{\\text{MT}}$ = hauteur totale à fournir ; $Q_{\\text{BEP}}$ = point de meilleur rendement ; $\\mathrm{NPSH}_a / \\mathrm{NPSH}_r$ = marge de pression anti-cavitation.'
                }
              />
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-[var(--tint)] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Open Decoder' : 'Voir le Décodeur'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[14px] text-[var(--label-2)] leading-relaxed">
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? '1. Characteristic curve & efficiency' : '1. Courbe caractéristique & rendement'}
              </h3>
              <p>
                <MathText
                  text={
                    isEn
                      ? 'Enter at least 3 datasheet $(Q, H)$ points. Supplying $P_{\\text{abs}}$ computes hydraulic efficiency automatically, while $\\eta_m$ and $\\eta_t$ give $\\eta_{\\text{global}}$ and electrical power.'
                      : 'Renseignez au minimum 3 points $(Q, H)$ issus d’une fiche constructeur. Saisir $P_{\\text{abs}}$ calcule le rendement hydraulique, puis $\\eta_m$ et $\\eta_t$ donnent $\\eta_{\\text{global}}$ et la puissance électrique.'
                  }
                />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula
                  latex="\eta = \frac{\rho g Q H}{P_{\text{abs}}}, \qquad \eta_{\text{global}} = \eta_m \cdot \eta_p \cdot \eta_t"
                  block
                  align="left"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? '2. Network operating point' : '2. Point de fonctionnement réseau'}
              </h3>
              <p>
                <MathText
                  text={
                    isEn
                      ? 'Intersect the pump curve with a physical Darcy–Weisbach pipe circuit or quadratic system curve $H_{\\text{sys}}(Q)$ to obtain $(Q_{\\text{op}}, H_{\\text{op}})$ and deviation from $Q_{\\text{BEP}}$.'
                      : 'Croisez la courbe pompe avec un circuit physique (Darcy–Weisbach + Colebrook–White + $H_g$) ou une loi quadratique pour trouver $(Q_{\\text{op}}, H_{\\text{op}})$ et l’écart au $Q_{\\text{BEP}}$.'
                  }
                />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula
                  latex="H_{\text{pompe}}(Q) = H_{\text{réseau}}(Q) = H_g + k\,Q^2"
                  block
                  align="left"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? '3. Affinity laws & impeller trimming' : '3. Lois d’affinité & rognage de roue'}
              </h3>
              <p>
                <MathText
                  text={
                    isEn
                      ? 'Simulate variable speed $N_2$ or impeller trimming $D_2$ with automatic alerts whenever diameter reduction exceeds $15\\,\\%$.'
                      : 'Simulez une variation de vitesse $N_2$ ou un rognage $D_2$ avec alerte automatique au-delà de $15\\,\\%$ de réduction de diamètre.'
                  }
                />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula
                  latex="\frac{Q_2}{Q_1} = \frac{N_2}{N_1}\frac{D_2}{D_1}, \quad \frac{H_2}{H_1} = \left(\frac{N_2}{N_1}\right)^2\left(\frac{D_2}{D_1}\right)^2, \quad \frac{P_2}{P_1} = \left(\frac{N_2}{N_1}\right)^3\left(\frac{D_2}{D_1}\right)^3"
                  block
                  align="left"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? '4. Dynamic NPSHa(Q) & cavitation safety' : '4. NPSHa(Q) dynamique & protection cavitation'}
              </h3>
              <p>
                <MathText
                  text={
                    isEn
                      ? 'Track suction losses vs flow rate and superimpose $\\mathrm{NPSH}_a(Q)$ against $\\mathrm{NPSH}_r(Q)$ to verify safe margin $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$.'
                      : 'Superposez $\\mathrm{NPSH}_a(Q)$ et $\\mathrm{NPSH}_r(Q)$ pour déterminer le débit maximal admissible sans cavitation ($\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$).'
                  }
                />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula
                  latex="\mathrm{NPSH}_a(Q) = \frac{p_{\text{atm}} + p_{\text{rel}} - p_v(T)}{\rho g} + z_{\text{asp}} - h_{f,\text{asp}}(Q)"
                  block
                  align="left"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* =========================================================================
          TOPIC: LAB
      ========================================================================= */}
      {activeTopic === 'lab' && (
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Activity className="w-5 h-5 text-[var(--tint)]" />
              <h2>
                {isEn ? '1D Interactive Bench & Moody Diagram' : 'Banc d’essai 1D & Diagramme de Moody'}
              </h2>
            </div>
            <Button type="button" onClick={() => onOpenLabExperiment('pipe_flow')}>
              <span>{isEn ? 'Open 1D Bench' : 'Ouvrir le Banc 1D'}</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-[var(--label)]">
            <span>
              <MathText
                text={
                  isEn
                    ? 'The **1D Bench** visualizes velocity profiles and hydraulic grade lines in real time alongside the Moody $f(Re, \\varepsilon/D)$ chart.'
                    : 'Le **Banc 1D** visualise en direct le profil de vitesse et la ligne piézométrique en couplage avec le diagramme de Moody $f(Re, \\varepsilon/D)$.'
                }
              />
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-[var(--tint)] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Open Decoder' : 'Voir le Décodeur'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[14px] text-[var(--label-2)] leading-relaxed">
            <div className="space-y-2">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? '4 live parametric rigs' : '4 montages paramétriques en direct'}
              </h3>
              <p>
                {isEn
                  ? 'Switch between Pipe Flow, Bernoulli Theorem, Differential Venturi, and Hydrostatics using quick scenarios across laminar, transitional, and rough turbulent regimes.'
                  : 'Basculez entre Écoulement en conduite, Théorème de Bernoulli, Venturimètre différentiel et Hydrostatique avec scénarios laminaire, transitoire et turbulent rugueux.'}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                {isEn ? 'Snapshots & lab report export' : 'Relevés & export vers les TP'}
              </h3>
              <p>
                {isEn
                  ? 'Archive any bench run or launch directly into a structured Lab Report with populated physical telemetry.'
                  : 'Archivez vos relevés ou ouvrez directement un compte rendu de TP pré-rempli avec les paramètres physiques du banc.'}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* =========================================================================
          TOPIC: NETWORKS
      ========================================================================= */}
      {activeTopic === 'networks' && (
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Network className="w-5 h-5 text-[var(--tint)]" />
              <h2>
                {isEn ? 'Looped Network Solver (Hardy–Cross)' : 'Solveur de réseaux maillés (Hardy–Cross)'}
              </h2>
            </div>
            <Button type="button" onClick={() => onNavigate('networks')}>
              <span>{isEn ? 'Open Networks' : 'Ouvrir Réseaux'}</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-[var(--label)]">
            <span>
              <MathText
                text={
                  isEn
                    ? 'A **looped network** interconnects pipes in closed meshes. **Hardy–Cross** iterates loop corrections $\\Delta Q$ until every junction satisfies $\\sum Q = 0$.'
                    : 'Un **réseau maillé** relie les tronçons en boucles fermées. La méthode **Hardy–Cross** ajuste les débits de boucle $\\Delta Q$ jusqu’à équilibrer chaque maille.'
                }
              />
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-[var(--tint)] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Open Decoder' : 'Voir le Décodeur'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ol className="list-decimal pl-5 space-y-2.5 text-[14px] text-[var(--label-2)] leading-relaxed">
            <li>
              <strong className="text-[var(--label)]">
                {isEn ? 'Define nodes and pipes:' : 'Définissez nœuds et mailles :'}
              </strong>{' '}
              <MathText
                text={
                  isEn
                    ? 'set nodal elevations and demands ($\\sum Q = 0$ checked automatically), plus pipe segments ($L$, $D$, $\\varepsilon$, $\\sum K$).'
                    : 'déclarez cotes et soutirages aux nœuds (bilan $\\sum Q = 0$ vérifié), puis tronçons ($L$, $D$, rugosité $\\varepsilon$, singularités $\\sum K$).'
                }
              />
            </li>
            <li>
              <strong className="text-[var(--label)]">
                {isEn ? 'Include booster pumps:' : 'Intégrez une pompe sur un tronçon :'}
              </strong>{' '}
              {isEn
                ? 'optionally assign a booster head or quadratic pump curve onto a pipe branch.'
                : 'associez si besoin une hauteur de refoulement ou courbe quadratique sur une branche motrice.'}
            </li>
            <li>
              <strong className="text-[var(--label)]">
                {isEn ? 'Run iterative balancing:' : 'Lancez l’équilibrage :'}
              </strong>{' '}
              <MathText
                text={
                  isEn
                    ? 'iterate loop corrections $\\Delta Q$ until $\\sum \\Delta H = 0$, then read velocities, pipe losses, and nodal piezometric heads.'
                    : 'le solveur ajuste $\\Delta Q$ jusqu’à $\\sum \\Delta H = 0$ et affiche vitesses, pertes par tronçon et pressions nodales.'
                }
              />
            </li>
          </ol>

          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            <MathFormula
              latex="\sum_{\text{nœud}} Q = 0, \qquad \sum_{\text{maille}} \Delta H = 0, \qquad \Delta Q = -\frac{\sum h_f}{2\sum |h_f / Q|}"
              block
              align="left"
            />
          </div>
        </Card>
      )}

      {/* =========================================================================
          TOPIC: DATASETS & PDF
      ========================================================================= */}
      {activeTopic === 'datasets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Maximize2 className="w-5 h-5 text-[var(--tint)]" />
              <h2>
                {isEn ? 'Working with Scientific Charts & Data' : 'Exploiter les graphiques et données'}
              </h2>
            </div>
            <ul className="list-none pl-0 space-y-2.5 text-[14px] text-[var(--label-2)] leading-relaxed">
              <li>
                <strong className="text-[var(--label)]">
                  {isEn ? 'Fullscreen inspection:' : 'Agrandir en plein écran :'}
                </strong>{' '}
                {isEn
                  ? 'click Expand in any chart toolbar to zoom, inspect crosshair values, or export.'
                  : 'cliquez sur Maximiser dans la barre de tout graphique ou Moody pour inspecter au curseur (fermeture par Échap).'}
              </li>
              <li>
                <strong className="text-[var(--label)]">
                  {isEn ? 'Log scales & zoom:' : 'Échelles logarithmiques & zoom :'}
                </strong>{' '}
                <MathText
                  text={
                    isEn
                      ? 'toggle $\\log X$ / $\\log Y$ on strictly positive datasets and zoom interactively.'
                      : 'basculez $\\log X$ / $\\log Y$ sur données positives et zoomez avec les commandes intégrées.'
                  }
                />
              </li>
              <li>
                <strong className="text-[var(--label)]">
                  {isEn ? 'Regression & exports:' : 'Régression & exports :'}
                </strong>{' '}
                <MathText
                  text={
                    isEn
                      ? 'overlay degree 1 or 2 polynomial regressions with $R^2$ and export CSV, SVG, or PNG.'
                      : 'affichez une régression polynomiale (degré 1 ou 2 avec $R^2$) et exportez en CSV, SVG ou PNG.'
                  }
                />
              </li>
            </ul>
          </Card>

          <section className="lg:col-span-5 space-y-2">
            <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              {isEn ? 'Data & backup modules' : 'Modules de données et sauvegarde'}
            </h3>
            <div className="group-list">
              <button
                type="button"
                onClick={() => onNavigate('datasets')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                  <Database className="w-4 h-4 text-[var(--tint)]" />
                  <span>{isEn ? 'CSV / XLSX Datasets' : 'Données CSV / XLSX'}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tp')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                  <FileSpreadsheet className="w-4 h-4 text-[var(--tint)]" />
                  <span>{isEn ? 'PDF Technical Reports' : 'Rapports techniques PDF'}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                  <FolderKanban className="w-4 h-4 text-[var(--label-2)]" />
                  <span>{isEn ? 'Projects & JSON Backups' : 'Projets & Sauvegardes JSON'}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          TOPIC: FAQ
      ========================================================================= */}
      {activeTopic === 'faq' && (
        <section className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <HelpCircle className="w-4 h-4 text-[var(--tint)]" />
            <h2 className="text-[13px] font-medium text-[var(--label-2)]">
              {isEn ? 'Frequently asked questions & troubleshooting' : 'Questions fréquentes & dépannage'}
            </h2>
          </div>

          <div className="group-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              const qText = isEn ? item.qEn : item.qFr;
              const aText = isEn ? item.aEn : item.aFr;
              return (
                <div key={item.qFr}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="group-row press w-full text-left cursor-pointer"
                  >
                    <span className="text-[15px] font-semibold text-[var(--label)] pr-3">
                      <MathText text={qText} />
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--label-2)] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[var(--tint)]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-[14px] text-[var(--label-2)] leading-relaxed bg-[var(--surface-2)]/50">
                      <MathText text={aText} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
