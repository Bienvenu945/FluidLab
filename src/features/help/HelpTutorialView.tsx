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
  Sparkles,
  Volume2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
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

const TOPICS: Array<{ id: HelpTopicId; labelFr: string; labelEn: string; icon: typeof BookOpen; badge?: string }> = [
  { id: 'beginner', labelFr: 'Pas-à-pas Débutant', labelEn: 'Beginner Walkthrough', icon: GraduationCap, badge: 'Sans jargon' },
  { id: 'glossary', labelFr: 'Décodeur d’Abréviations', labelEn: 'Acronym Decoder', icon: BookOpen, badge: '25 termes' },
  { id: 'cases', labelFr: 'Cas Réels d’Atelier', labelEn: 'Field Case Studies', icon: Lightbulb, badge: '10 cas' },
  { id: 'diagnostics', labelFr: 'Diagnostic & Pannes', labelEn: 'Diagnostics & Noise', icon: Wrench, badge: '8 fiches' },
  { id: 'quickstart', labelFr: 'Démarrage rapide', labelEn: 'Quickstart', icon: Compass },
  { id: 'calculators', labelFr: 'Calculs SI', labelEn: 'SI Solvers', icon: Calculator },
  { id: 'pumps', labelFr: 'Pompes & NPSH', labelEn: 'Pumps & NPSH', icon: Gauge },
  { id: 'lab', labelFr: 'Banc 1D & Moody', labelEn: '1D Lab & Moody', icon: Activity },
  { id: 'networks', labelFr: 'Réseaux maillés', labelEn: 'Looped Networks', icon: Network },
  { id: 'datasets', labelFr: 'Données & PDF', labelEn: 'Data & PDF', icon: Database },
  { id: 'faq', labelFr: 'FAQ & Dépannage', labelEn: 'FAQ & Tips', icon: HelpCircle },
];

const QUICKSTART_STEPS: Array<{
  num: string;
  title: string;
  desc: string;
  actionLabel: string;
  onAction: (props: HelpTutorialViewProps) => void;
}> = [
  {
    num: '01',
    title: 'Organiser votre projet d’étude',
    desc: 'Chaque calcul, jeu de mesures, pompe et réseau maillé est rattaché au projet actif et sauvegardé automatiquement dans votre navigateur (IndexedDB).',
    actionLabel: 'Ouvrir Projets',
    onAction: (p) => p.onNavigate('history'),
  },
  {
    num: '02',
    title: 'Normaliser et vérifier vos calculs en unités SI',
    desc: 'Saisissez vos grandeurs dans l’unité de votre choix (mm, bar, L/min, m³/h) : le moteur convertit en SI, résout l’équation exacte et détaille chaque étape.',
    actionLabel: 'Ouvrir Calculs SI',
    onAction: (p) => p.onOpenCalculator('head_loss'),
  },
  {
    num: '03',
    title: 'Dimensionner vos pompes et prévenir la cavitation',
    desc: 'Saisissez la courbe $H(Q)$, calculez automatiquement le rendement $\\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}$, tracez le point de fonctionnement et vérifiez la marge $\\text{NPSH}_a - \\text{NPSH}_r$.',
    actionLabel: 'Ouvrir Pompes',
    onAction: (p) => p.onNavigate('pumps'),
  },
  {
    num: '04',
    title: 'Explorer les régimes sur le banc 1D et le diagramme de Moody',
    desc: 'Faites varier diamètre $D$, débit $Q$, rugosité $\\varepsilon$ et température $f(T)$ pour observer l’évolution en direct sur Poiseuille, Colebrook–White, Bernoulli et Venturi.',
    actionLabel: 'Ouvrir Banc 1D',
    onAction: (p) => p.onOpenLabExperiment('pipe_flow'),
  },
  {
    num: '05',
    title: 'Importer vos mesures CSV/XLSX et exporter en PDF',
    desc: 'Contrôlez la qualité de vos relevés expérimentaux, ajustez les courbes par régression et générez un rapport technique PDF avec le logo de votre laboratoire.',
    actionLabel: 'Ouvrir Rapports PDF',
    onAction: (p) => p.onNavigate('tp'),
  },
];

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'Comment agrandir un graphique pour mieux lire les courbes ?',
    a: 'Cliquez sur l’icône d’agrandissement (carré fléché) dans la barre d’outils en haut à droite de n’importe quel graphique ou diagramme de Moody. Le graphique s’ouvre alors en plein écran avec zoom, infobulles au survol, régression et export CSV/SVG/PNG. Appuyez sur Échap ou sur « Réduire » pour revenir à la vue normale.',
  },
  {
    q: 'Pourquoi un calcul affiche-t-il un message d’erreur au lieu d’un résultat ?',
    a: 'FLUIDLAB n’ajuste jamais silencieusement des données invalides. Si un diamètre est nul, une pression absolue négative, un rapport $\\beta = \\frac{d}{D} \\ge 1$ ou une viscosité négative, le moteur bloque le calcul et indique précisément le paramètre hors domaine.',
  },
  {
    q: 'Comment éviter le manque de rendement ou la cavitation sur une pompe ?',
    a: 'Dans l’onglet Pompes, renseignez la pression de vapeur saturante $p_v(T)$ (ou sélectionnez votre fluide via la corrélation $f(T)$), l’altitude d’aspiration $z_{\\text{asp}}$ et les pertes de charge à l’aspiration $h_{f,\\text{asp}}$. Maintenez toujours $\\text{NPSH}_a \\ge \\text{NPSH}_r + 0{,}5\\text{ m}$ et privilégiez le vannage au refoulement plutôt qu’à l’aspiration.',
  },
  {
    q: 'Quelle formule utilise le solveur pour le facteur de frottement f ?',
    a: 'En régime laminaire ($Re < 2\\,300$), le solveur applique la loi exacte de Hagen–Poiseuille $f = \\frac{64}{Re}$. En régime turbulent ($Re \\ge 4\\,000$), il résout l’équation implicite de Colebrook–White par itération à haute précision. La zone de transition ($2\\,300 \\le Re < 4\\,000$) utilise une interpolation continue entre les deux branches.',
  },
  {
    q: 'Mes données et projets quittent-ils mon ordinateur ou mon téléphone ?',
    a: 'Non. Tous les calculs scientifiques, courbes ECharts, imports CSV/XLSX, exercices et rapports PDF s’exécutent localement dans votre navigateur. Vos projets sont stockés sur l’appareil (IndexedDB + localStorage) et exportables à tout moment au format JSON depuis Paramètres.',
  },
  {
    q: 'Comment retrouver rapidement un calculateur, un fluide ou une fiche de cours ?',
    a: 'Utilisez le bouton Rechercher dans la barre supérieure (ou le raccourci clavier Ctrl+K / ⌘+K sur ordinateur) pour ouvrir la palette de commandes, ou utilisez la recherche documentaire de l’Accueil et de la Bibliothèque.',
  },
];

const DIAGNOSTICS_DATA = [
  {
    symptomFr: 'La pompe émet un bruit assourdissant de gravier ou de billes de verre broyées',
    symptomEn: 'Pump emits a loud rattling sound like gravel or crushed glass',
    causeFr: 'Cavitation hydrodynamique pure. La pression à l’aspiration chute sous la pression de vapeur : des micro-bulles se forment puis implosent avec une force destructrice contre la roue.',
    causeEn: 'Hydrodynamic cavitation. Suction pressure drops below vapor pressure, creating vapor cavities that implode against the impeller.',
    actionsFr: [
      'Ouvrez immédiatement la vanne d’aspiration à 100 % (ne jamais réguler le débit à l’aspiration).',
      'Nettoyez le panier-filtre d’aspiration colmaté.',
      'Si possible, augmentez le diamètre de la conduite d’arrivée ou descendez la pompe plus près du liquide.',
      'Réglez le débit UNIQUEMENT avec la vanne de refoulement (située après la pompe).',
    ],
    actionsEn: [
      'Fully open suction valve (never throttle flow on suction side).',
      'Clean clogged suction strainer.',
      'Increase suction pipe diameter or lower pump closer to water surface.',
      'Throttle flow exclusively with the discharge valve downstream.',
    ],
    toolId: 'npsha' as CalculatorToolId,
  },
  {
    symptomFr: 'Le moteur tourne normalement mais le débit est nul ou très faible',
    symptomEn: 'Motor runs smoothly but flow rate is zero or severely restricted',
    causeFr: 'Hauteur de relevage trop importante (la HMT demandée par votre réseau dépasse la capacité maximale de la pompe) ou pompe désamorcée contenant une poche d’air.',
    causeEn: 'Excessive head requirement (system TDH exceeds pump shut-off head) or airlock / loss of prime.',
    actionsFr: [
      'Vérifiez la purge d’air du corps de pompe et remplissez-la d’eau avant démarrage.',
      'Vérifiez que le clapet de pied de crépine ne fuit pas.',
      'Calculez la HMT exacte de votre réseau avec notre outil Pertes de charge pour vérifier la compatibilité.',
    ],
    actionsEn: [
      'Purge air from pump volute and re-prime completely with liquid.',
      'Check foot valve seal for leaks.',
      'Compute accurate system head with our Head Loss solver to ensure pump sizing matches.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Vibrations rythmiques et sifflement aigu dans les tuyaux métalliques',
    symptomEn: 'Periodic vibrations and high-pitched singing tone in metal piping',
    causeFr: 'Allée de tourbillons de Von Kármán à la fréquence de Strouhal, ou vitesse d’écoulement excessive (> 2,5 m/s) provoquant des turbulences sévères.',
    causeEn: 'Von Kármán vortex shedding at Strouhal frequency or excessive velocity (> 2.5 m/s) generating severe turbulence.',
    actionsFr: [
      'Vérifiez la vitesse : si V > 2,5 m/s, augmentez le diamètre du tuyau.',
      'Fixez des colliers antivibratoires avec manchons élastiques.',
      'Évitez de placer une vanne ou un coude serré immédiatement avant l’entrée d’une pompe ou d’un débitmètre.',
    ],
    actionsEn: [
      'Check flow velocity: if V > 2.5 m/s, upgrade to a larger pipe diameter.',
      'Install anti-vibration pipe brackets with rubber sleeves.',
      'Ensure at least 5 to 10 straight pipe diameters before pumps and meters.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Violent coup de bélier (claquement sec et ébranlement des canalisations à l’arrêt)',
    symptomEn: 'Severe water hammer (loud metallic thud and pipe shake upon closing)',
    causeFr: 'Arrêt instantané de la masse d’eau en mouvement. L’énergie cinétique se transforme en une brutale onde de surpression (loi d’Allievi).',
    causeEn: 'Abrupt deceleration of moving fluid mass. Kinetic energy converts into a destructive shock surge wave.',
    actionsFr: [
      'Ne fermez jamais les vannes quart-de-tour brutalement : prenez 5 à 10 secondes.',
      'Installez un clapet anti-retour à fermeture amortie ou un antibélier à membrane près de la vanne.',
      'Sur les pompes de puissance, prévoyez un démarreur progressif ou variateur de vitesse.',
    ],
    actionsEn: [
      'Close quarter-turn valves slowly over 5 to 10 seconds.',
      'Install cushioned check valves or an expansion shock arrestor bladder.',
      'Use soft starters or variable frequency drives on pump motors.',
    ],
    toolId: 'compressible' as CalculatorToolId,
  },
  {
    symptomFr: 'Le moteur électrique chauffe anormalement et disjoncte après quelques minutes',
    symptomEn: 'Electric motor overheats and trips thermal overload breaker after a few minutes',
    causeFr: 'Fonctionnement à débit excessif (trop à droite de la courbe caractéristique). Lorsque la résistance du réseau est plus faible que prévu, la pompe débite au maximum et la puissance absorbée P2 dépasse la puissance nominale du moteur.',
    causeEn: 'Operating too far to the right of pump curve (run-out condition). Lower-than-expected system resistance drives flow and motor power demand beyond rated capacity.',
    actionsFr: [
      'Vannez légèrement le refoulement pour réduire le débit vers le point de meilleur rendement (BEP).',
      'Vérifiez la densité du liquide : si le fluide est plus lourd que l’eau (saumure, boue), la puissance grimpe proportionnellement.',
      'Calculez la puissance absorbée réelle avec notre module Pompes & Moteurs.',
    ],
    actionsEn: [
      'Partially throttle discharge valve to bring flow back toward BEP.',
      'Verify fluid density: denser liquids draw proportionally higher electrical shaft power.',
      'Check shaft power curve inside our Pump module.',
    ],
    toolId: 'volumetric_pump' as CalculatorToolId,
  },
  {
    symptomFr: 'Fuite continue d’eau ou destruction rapide de la garniture mécanique d’arbre',
    symptomEn: 'Continuous fluid leakage or rapid destruction of shaft mechanical seal',
    causeFr: 'Fonctionnement prolongé à débit nul (vanne de refoulement fermée) : toute la puissance du moteur se transforme en chaleur dans le corps de pompe, l’eau se met à bouillir et détruit les faces de frottement de la garniture.',
    causeEn: 'Deadhead operation (running with closed discharge valve): hydraulic power dissipates into intense internal heat, boiling fluid and burning mechanical seal faces.',
    actionsFr: [
      'Ne laissez jamais tourner une pompe vanne fermée plus de 60 secondes.',
      'Installez une boucle de recirculation minimale (by-pass avec orifice de sécurité).',
      'Vérifiez l’alignement au comparateur entre l’arbre du moteur et l’arbre de la pompe.',
    ],
    actionsEn: [
      'Never operate a centrifugal pump against a closed valve for more than 60 seconds.',
      'Install a minimum continuous flow bypass line with an orifice plate.',
      'Verify shaft dial indicator laser alignment.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Baisse progressive du débit de 20 à 40 % sur plusieurs mois d’utilisation',
    symptomEn: 'Gradual 20% to 40% loss of delivered flow rate over several months',
    causeFr: 'Entartrage, oxydation ou dépôt de bio-film sur les parois intérieures du tuyau. La rugosité relative ε/D augmente considérablement, multipliant les pertes de charge linéaires.',
    causeEn: 'Scaling, bio-fouling or corrosion inside pipe walls. Relative roughness ε/D skyrockets, multiplying Darcy friction losses.',
    actionsFr: [
      'Inspectez et détartrez un échantillon de conduite ou mesurez la perte de pression réelle manométrique.',
      'Nettoyez les filtres et crépines de fond de cuve souvent encrassés.',
      'Comparez la courbe actuelle avec le point d’origine dans le module Réseaux.',
    ],
    actionsEn: [
      'Inspect pipe sample for scaling and measure differential pressure drop.',
      'Clean suction strainers and intake foot valves.',
      'Compare current flow against design point in Looped Networks solver.',
    ],
    toolId: 'head_loss' as CalculatorToolId,
  },
  {
    symptomFr: 'Deux pompes identiques montées en parallèle, mais une seule semble débiter',
    symptomEn: 'Two identical parallel pumps operating together, but only one delivers flow',
    causeFr: 'Point de fonctionnement situé au-dessus de la hauteur de coupure d’une des deux pompes (due à de légères différences d’usure de roue) ou clapet anti-retour d’une branche coincé fermé.',
    causeEn: 'Operating head exceeds shut-off head of one pump (due to minor wear differences) or jammed discharge check valve.',
    actionsFr: [
      'Vérifiez l’ouverture effective des clapets de refoulement sur chaque branche.',
      'Dans notre onglet Pompes → Jumelage parallèle, tracez la courbe combinée 2×Q pour vérifier l’intersection avec votre réseau.',
      'Sur les réseaux à forte pente statique, préférez le montage en série au montage en parallèle.',
    ],
    actionsEn: [
      'Inspect discharge check valve mobility on each individual pump line.',
      'Use our Parallel Combining tab to verify the exact 2xQ system intersection.',
      'For high static lift systems, prefer series compounding over parallel staging.',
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

  return (
    <div className="space-y-6">
      {/* Header with pedagogy reassurance banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/10 border border-orange-500/25 text-orange-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? 'Accessible Learning & Field Guide' : 'Guide Accessible & Pédagogie de Terrain'}</span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            {isEn ? 'Tutorial, Glossary & Guide' : 'Tutoriel, Décodeur & Guide Pratique'}
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1 max-w-2xl leading-relaxed">
            {isEn
              ? 'Master fluid mechanics and use FLUIDLAB without intimidating technical jargon or obscure acronyms.'
              : 'Apprenez la mécanique des fluides et maîtrisez FLUIDLAB facilement, sans jargon intimidant ni abréviations incompréhensibles.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTopic('beginner')}
            className={`press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl transition-all cursor-pointer ${
              activeTopic === 'beginner'
                ? 'bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.35)]'
                : 'border border-orange-500/30 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>{isEn ? 'Start Beginner Tour' : 'Tutoriel Débutant'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTopic('glossary')}
            className={`press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl border transition-all cursor-pointer ${
              activeTopic === 'glossary'
                ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                : 'border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] hover:border-cyan-400/50'
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>{isEn ? 'Acronym Decoder' : 'Décodeur d’Abréviations'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Topics Strip */}
      <nav
        aria-label="Rubriques d’aide et de formation"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        {TOPICS.map((t) => {
          const isActive = activeTopic === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTopic(t.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`press min-h-[44px] px-3.5 rounded-xl border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-2 ${
                isActive
                  ? 'bg-[var(--surface)] border-orange-400 text-orange-400 shadow-sm font-semibold'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)] hover:border-white/20'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-400' : 'text-[var(--label-2)]'}`} />
              <span>{isEn ? t.labelEn : t.labelFr}</span>
              {t.badge && (
                <span className="px-1.5 py-0.5 rounded text-xs bg-orange-500/15 text-orange-300 font-normal">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* =========================================================================
          TOPIC: BEGINNER (Pas-à-pas débutant sans jargon)
      ========================================================================= */}
      {activeTopic === 'beginner' && (
        <div className="space-y-7">
          {/* Welcome block */}
          <section className="bg-gradient-to-br from-orange-500/10 via-[var(--surface)] to-[var(--surface)] border border-orange-500/25 rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--label)]">
                  {isEn ? 'Fluid Mechanics in 4 Simple Concepts (No Jargon)' : 'La Mécanique des Fluides en 4 Idées Claires (Sans Jargon)'}
                </h2>
                <p className="text-sm sm:text-base text-[var(--label-2)] leading-relaxed">
                  {isEn
                    ? 'No engineering degree required. Everything in fluids boils down to four tangible everyday physical rules.'
                    : 'Pas besoin d’un doctorat en physique ! Tout le comportement des liquides et des gaz repose sur quatre règles simples de la vie quotidienne.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--separator)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-orange-400">
                  <span className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-400 inline-flex items-center justify-center text-xs">1</span>
                  <span>Le fluide : Masse ($\rho$) et Viscosité ($\mu$)</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                  <strong>La masse volumique ($\rho$) :</strong> c’est simplement le poids d’un litre. 1 litre d’eau pèse 1 kg (1 000 kg/m³). L’huile est plus légère et flotte.<br />
                  <strong>La viscosité ($\mu$) :</strong> c’est la facilité d’écoulement. L’eau coule vite, le miel résiste. Quand on chauffe de l’huile, elle devient plus fluide.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--separator)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-cyan-400">
                  <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 inline-flex items-center justify-center text-xs">2</span>
                  <span>Le Débit ($Q$) et la Vitesse : La règle de l’entonnoir</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                  Le débit est le nombre de litres qui passent par minute. Si vous pincez un tuyau d’arrosage, le passage se rétrécit : pour que toute l’eau continue de sortir, <strong>elle est obligée d’accélérer</strong>. C’est la loi de conservation ($Q = S \times V$).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--separator)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 inline-flex items-center justify-center text-xs">3</span>
                  <span>La Pression ($P$) et les Pertes de charge ($h_f$)</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                  La pression est la poussée exercée par le liquide (1 bar = le poids de 10 mètres d’eau). Quand l’eau frotte contre l’intérieur d’un tuyau ou négocie des coudes, <strong>elle perd de la pression en route</strong> : ce sont les pertes de charge. Doubler le diamètre du tuyau divise les pertes par 32 !
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--separator)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 inline-flex items-center justify-center text-xs">4</span>
                  <span>La Pompe et le mystère de la Cavitation</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                  La pompe est le moteur qui pousse l’eau. Mais attention : si on étrangle l’entrée d’eau (aspiration), la pression s’effondre tellement que <strong>l’eau se met à bouillir à température ambiante</strong> ! Ces bulles de vapeur implosent et détruisent la turbine. C’est la cavitation.
                </p>
              </div>
            </div>
          </section>

          {/* 4-Step User Workflow */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--label)]">
                {isEn ? 'How to use FLUIDLAB in 4 effortless steps' : 'Comment utiliser l’application pas-à-pas en 4 étapes'}
              </h3>
              <span className="text-xs font-mono text-orange-400">Guide officiel</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl p-5 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-orange-400">ÉTAPE 1</span>
                  <h4 className="font-semibold text-[var(--label)]">Choisissez votre objectif</h4>
                  <p className="text-xs text-[var(--label-2)] leading-relaxed">
                    Un calcul de tuyau ou de vanne ? Allez dans <strong>Calculs</strong>. Une pompe à dimensionner ? Allez dans <strong>Machines</strong>. Observer l’eau couler en direct ? Allez dans <strong>Labo 1D</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('calculator')}
                  className="mt-3 press inline-flex items-center gap-1 text-xs font-semibold text-orange-400 hover:underline cursor-pointer"
                >
                  <span>Ouvrir les solveurs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl p-5 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-cyan-400">ÉTAPE 2</span>
                  <h4 className="font-semibold text-[var(--label)]">Entrez vos chiffres librement</h4>
                  <p className="text-xs text-[var(--label-2)] leading-relaxed">
                    Tapez vos diamètres en mm ou pouces, vos pressions en bar ou psi, vos débits en L/min ou m³/h. <strong>FLUIDLAB convertit tout automatiquement</strong> sans risque de vous tromper.
                  </p>
                </div>
                <div className="mt-3 text-xs text-cyan-400 font-medium inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Conversions garanties</span>
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl p-5 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-amber-400">ÉTAPE 3</span>
                  <h4 className="font-semibold text-[var(--label)]">Lisez la réponse expliquée</h4>
                  <p className="text-xs text-[var(--label-2)] leading-relaxed">
                    Le résultat s’affiche en gros caractères avec sa signification concrète, son schéma animé et les étapes mathématiques détaillées pour vos devoirs ou rapports.
                  </p>
                </div>
                <div className="mt-3 text-xs text-amber-400 font-medium inline-flex items-center gap-1">
                  <Info className="w-3.5 h-3.5" />
                  <span>Étapes de calcul transparentes</span>
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl p-5 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-emerald-400">ÉTAPE 4</span>
                  <h4 className="font-semibold text-[var(--label)]">Exportez votre fiche PDF</h4>
                  <p className="text-xs text-[var(--label-2)] leading-relaxed">
                    Générez un rapport technique imprimable au format PDF avec le logo de votre entreprise ou école, graphiques ECharts en haute résolution et tableau de relevés.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tp')}
                  className="mt-3 press inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                >
                  <span>Créer un rapport PDF</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Interactive Beginner Self-Check Quiz */}
          <section className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEn ? 'Interactive Self-Check' : 'Vérification Interactive des Acquis'}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[var(--label)]">
                  {isEn ? 'Test Your Intuition (5 Practical Questions)' : 'Vérifiez vos acquis : Mini-Quiz Pratique (5 questions)'}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Click an option to receive an immediate plain-language explanation—zero stress, zero math formulas required.'
                    : 'Cliquez sur une réponse pour obtenir immédiatement l’explication claire de terrain, sans formule compliquée.'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="px-3.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-xs font-semibold text-[var(--label)] tabular-nums">
                  {isEn ? 'Score' : 'Score'} :{' '}
                  <span className="text-cyan-400 font-mono">
                    {quizCorrectCount} / {TUTORIAL_SELF_CHECK_QUIZ.length}
                  </span>
                </div>
                {quizAnsweredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuizAnswers({})}
                    className="press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-xs font-medium text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset' : 'Recommencer'}</span>
                  </button>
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
                    className="rounded-xl border border-[var(--separator)] bg-[var(--surface-2)]/40 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/15 text-cyan-400 font-mono font-bold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                        {qIdx + 1}
                      </span>
                      <p className="text-sm font-semibold text-[var(--label)] leading-snug">
                        {isEn ? q.questionEn : q.questionFr}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pl-0 sm:pl-8">
                      {options.map((opt, oIdx) => {
                        const isPicked = selectedIdx === oIdx;
                        const isRightOption = oIdx === q.correctIdx;

                        let btnClass =
                          'border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] hover:text-[var(--label)] hover:border-white/20';
                        if (hasAnswered) {
                          if (isRightOption) {
                            btnClass =
                              'border-emerald-400/60 bg-emerald-500/15 text-emerald-300 font-semibold';
                          } else if (isPicked && !isRightOption) {
                            btnClass = 'border-rose-400/60 bg-rose-500/15 text-rose-300';
                          } else {
                            btnClass = 'border-[var(--separator)] bg-[var(--surface)]/50 text-[var(--label-2)]/60';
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
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            )}
                            {hasAnswered && isPicked && !isRightOption && (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            )}
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {hasAnswered && (
                      <div
                        className={`sm:ml-8 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border flex items-start gap-2 ${
                          isCorrect
                            ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                            : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                        }`}
                      >
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{isEn ? q.explanationEn : q.explanationFr}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--separator)]">
              <span className="text-xs text-[var(--label-2)]">
                {isEn
                  ? 'Want to explore real numerical examples or decode technical acronyms?'
                  : 'Envie d’aller plus loin avec des cas chiffrés réels ou le décodeur d’abréviations ?'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTopic('cases')}
                  className="press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <span>{isEn ? 'Explore 10 Field Cases' : 'Voir les 10 cas réels'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTopic('glossary')}
                  className="press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 text-xs font-semibold cursor-pointer"
                >
                  <span>{isEn ? 'Open Decoder (25 terms)' : 'Ouvrir le Décodeur (25 termes)'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          TOPIC: GLOSSARY (Décodeur d'abréviations interactif)
      ========================================================================= */}
      {activeTopic === 'glossary' && (
        <div className="space-y-6">
          {/* Search bar and category selector */}
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-lg font-bold text-[var(--label)]">
                  {isEn ? 'Interactive Acronym & Technical Term Decoder' : 'Décodeur Interactif de Sigles & Termes Techniques'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Type any acronym (NPSH, Re, HMT, BEP, etc.) to get its plain-language definition, real-world metaphor, and engineering golden rule.'
                    : 'Tapez un sigle (NPSH, Re, HMT, BEP, bar, etc.) pour obtenir son explication en français courant, sa métaphore et sa règle d’or.'}
                </p>
              </div>

              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={glossarySearch}
                  onChange={(e) => setGlossarySearch(e.target.value)}
                  placeholder={isEn ? 'Search acronym or keyword...' : 'Chercher un sigle (NPSH, Re, HMT...)'}
                  className="w-full pl-9 pr-8 py-2 rounded-xl text-xs sm:text-sm bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label)] placeholder:text-[var(--label-2)]/60 focus:outline-none focus:border-cyan-400"
                />
                {glossarySearch && (
                  <button
                    type="button"
                    onClick={() => setGlossarySearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Filter tags + count */}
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
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-semibold'
                          : 'bg-[var(--surface-2)]/50 border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-mono text-[var(--label-2)] shrink-0">
                {filteredGlossary.length} / {GLOSSARY_ITEMS.length} {isEn ? 'terms' : 'termes'}
              </span>
            </div>
          </div>

          {/* Cards List */}
          {filteredGlossary.length === 0 ? (
            <div className="p-8 text-center bg-[var(--surface)] border border-[var(--separator)] rounded-2xl space-y-2">
              <p className="text-sm text-[var(--label-2)]">
                {isEn ? 'No term matches your search query.' : 'Aucun terme ne correspond à votre recherche.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setGlossarySearch('');
                  setSelectedGlossaryCategory('all');
                }}
                className="text-xs text-cyan-400 underline cursor-pointer"
              >
                {isEn ? 'Reset filters' : 'Réinitialiser les filtres'}
              </button>
            </div>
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
                  <div
                    key={item.id}
                    className={`rounded-2xl border transition-all p-5 space-y-3.5 ${
                      isExpanded
                        ? 'bg-[var(--surface)] border-cyan-400/50 shadow-[0_4px_24px_rgba(6,182,212,0.12)]'
                        : 'bg-[var(--surface)] border-[var(--separator)] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base sm:text-lg font-bold text-cyan-400">
                            {item.term}
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-white/5 border border-white/10 text-slate-300">
                            {categoryLabel}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-semibold text-[var(--label)] leading-snug">
                          {fullName}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedGlossaryId(isExpanded ? null : item.id)}
                        className="w-8 h-8 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--label-2)] hover:text-white shrink-0 cursor-pointer"
                        aria-label={isExpanded ? 'Réduire' : 'Déplier'}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-cyan-400' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {/* Plain language definition */}
                    <div className="space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? 'In plain words' : 'En clair (sans jargon)'}
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--label-2)] leading-relaxed">
                        {definition}
                      </p>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-[var(--separator)] space-y-3">
                        <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/20 p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                            <span>{isEn ? 'Everyday Metaphor' : 'Image du quotidien'}</span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">
                            {analogy}
                          </p>
                        </div>

                        <div className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/20 p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{isEn ? 'Engineering Golden Rule' : 'Règle d’or pratique'}</span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">
                            {goldenRule}
                          </p>
                        </div>

                        {/* Direct action button */}
                        {(item.relatedToolId || item.relatedSection) && (
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                if (item.relatedToolId) {
                                  onOpenCalculator(item.relatedToolId);
                                } else if (item.relatedSection) {
                                  onNavigate(item.relatedSection);
                                }
                              }}
                              className="press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer"
                            >
                              <span>{isEn ? 'Try in solver' : 'Tester dans le solveur'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TOPIC: CASES (3 Cas réels d'atelier pas-à-pas)
      ========================================================================= */}
      {activeTopic === 'cases' && (
        <div className="space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[var(--label)]">
                  {isEn ? 'Practical Field Case Studies (Step-by-Step)' : 'Études de Cas Réelles d’Atelier (Pas-à-Pas)'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--label-2)]">
                  {isEn
                    ? 'Follow real sizing calculations for domestic and industrial installations with clear numerical examples and direct solver shortcuts.'
                    : 'Suivez le dimensionnement réel d’installations domestiques et industrielles avec des chiffres concrets et un accès direct aux calculs.'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-400 text-xs font-mono font-semibold shrink-0 self-start sm:self-auto">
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
                        ? 'bg-orange-500/20 border-orange-400 text-orange-300 font-semibold'
                        : 'bg-[var(--surface-2)]/50 border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
                    }`}
                  >
                    {isEn ? lvl.labelEn : lvl.labelFr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6">
            {filteredCaseStudies.map((study) => (
              <div
                key={study.id}
                className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-6 sm:p-7 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--separator)]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-orange-500/15 text-orange-400 text-xs font-semibold">
                        {isEn ? study.badgeEn : study.badgeFr}
                      </span>
                      <span className="text-xs text-[var(--label-2)]">
                        Niveau : {isEn ? study.difficultyEn : study.difficultyFr}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-xl font-bold text-[var(--label)]">
                      {isEn ? study.titleEn : study.titleFr}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (study.targetSection === 'calculator') {
                        onOpenCalculator(study.toolId);
                      } else {
                        onNavigate(study.targetSection);
                      }
                    }}
                    className="press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white font-semibold text-xs shrink-0 cursor-pointer shadow-[0_0_15px_rgba(249,115,22,0.25)]"
                  >
                    <span>{isEn ? study.presetButtonLabelEn : study.presetButtonLabelFr}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--separator)] text-xs sm:text-sm text-[var(--label)] leading-relaxed">
                  <strong>Situation de départ :</strong> {isEn ? study.situationEn : study.situationFr}
                </div>

                {/* Steps */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Déroulement du calcul pas-à-pas :
                  </h4>
                  <div className="space-y-2.5">
                    {study.steps.map((st) => (
                      <div
                        key={st.num}
                        className="p-3.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-400 font-bold text-xs inline-flex items-center justify-center shrink-0">
                            {st.num}
                          </span>
                          <div className="space-y-0.5">
                            <strong className="text-[var(--label)]">{isEn ? st.actionEn : st.actionFr}</strong>
                            <p className="text-[var(--label-2)] text-xs leading-relaxed">
                              {isEn ? st.explanationEn : st.explanationFr}
                            </p>
                          </div>
                        </div>
                        <div className="sm:text-right shrink-0 font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1.5 rounded-lg border border-cyan-400/20">
                          {isEn ? st.resultEn : st.resultFr}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] p-4 text-xs sm:text-sm text-slate-200 space-y-1">
                  <strong className="text-emerald-300 font-semibold block">
                    {isEn ? 'Practical takeaway :' : 'À retenir pour vos installations :'}
                  </strong>
                  <p className="leading-relaxed">{isEn ? study.takeawayEn : study.takeawayFr}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: DIAGNOSTICS (Guide de diagnostic de pannes et bruits)
      ========================================================================= */}
      {activeTopic === 'diagnostics' && (
        <div className="space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-rose-400 text-sm font-semibold">
                <Volume2 className="w-4 h-4" />
                <span>{isEn ? 'Workshop Troubleshooting Guide' : 'Guide d’Aide au Diagnostic en Atelier'}</span>
              </div>
              <h2 className="text-lg font-bold text-[var(--label)]">
                {isEn ? 'Troubleshooting & Noise Identification Guide' : 'Identifier et Résoudre les Bruits Anormaux & Pannes Réelles'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--label-2)]">
                {isEn
                  ? 'Recognize symptoms like cavitation rattles, flow whistling, water hammer thuds, and apply immediate engineering cures.'
                  : 'Reconnaissez immédiatement les bruits suspects (gravier dans la pompe, sifflements de tuyau, coups de bélier) et appliquez la bonne solution sans attendre.'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-mono font-semibold shrink-0 self-start sm:self-auto">
              {DIAGNOSTICS_DATA.length} {isEn ? 'diagnostics' : 'fiches'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {DIAGNOSTICS_DATA.map((diag, idx) => (
              <div
                key={idx}
                className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <h3 className="font-semibold text-sm sm:text-base text-[var(--label)] leading-snug">
                      {isEn ? diag.symptomEn : diag.symptomFr}
                    </h3>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-500/[0.08] border border-rose-500/20 text-xs text-rose-200 leading-relaxed">
                    <strong>Cause réelle :</strong> {isEn ? diag.causeEn : diag.causeFr}
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Remèdes d’ingénieur recommandés :
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--label-2)] leading-relaxed">
                      {(isEn ? diag.actionsEn : diag.actionsFr).map((act, aIdx) => (
                        <li key={aIdx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--separator)] flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenCalculator(diag.toolId)}
                    className="press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] hover:border-cyan-400 text-cyan-400 text-xs font-semibold cursor-pointer"
                  >
                    <span>Vérifier dans le solveur</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: QUICKSTART (Démarrage rapide en 5 étapes)
      ========================================================================= */}
      {activeTopic === 'quickstart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 space-y-2">
            <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Parcours recommandé en 5 étapes
            </h2>
            <div className="group-list">
              {QUICKSTART_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="font-mono tabular-nums text-[15px] font-bold text-orange-400 pt-0.5 shrink-0">
                      {step.num}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-[16px] font-semibold text-[var(--label)]">
                        {step.title}
                      </h3>
                      <p className="text-[14px] text-[var(--label-2)] leading-relaxed">
                        <MathText text={step.desc} />
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => step.onAction(props)}
                    className="press inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-orange-400 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{step.actionLabel}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                Accès direct aux modules
              </h2>
              <div className="group-list">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <Compass className="w-4 h-4 text-orange-400" />
                    <span>Accueil &amp; Galerie Réelle</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('exercises')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <GraduationCap className="w-4 h-4 text-cyan-400" />
                    <span>Exercices corrigés &amp; Quiz</span>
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
                    <span>Paramètres &amp; Logo PDF</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
              </div>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--label)]">
                <Search className="w-4 h-4 text-orange-400" />
                <span>Raccourcis clavier</span>
              </div>
              <div className="divide-y divide-[var(--separator)] text-[14px]">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[var(--label-2)]">Palette de commandes</span>
                  <kbd className="font-mono text-[13px] px-2 py-0.5 rounded border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]">
                    Ctrl / ⌘ + K
                  </kbd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[var(--label-2)]">Fermer fenêtre / plein écran</span>
                  <kbd className="font-mono text-[13px] px-2 py-0.5 rounded border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]">
                    Échap
                  </kbd>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* =========================================================================
          TOPIC: CALCULATORS
      ========================================================================= */}
      {activeTopic === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <section className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
                <Calculator className="w-5 h-5 text-orange-400" />
                <h2>Fonctionnement des calculateurs scientifiques SI</h2>
              </div>
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.08] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-slate-200">
                <span>
                  <strong className="text-cyan-300">En clair (sans jargon) :</strong> « Unités SI » signifie simplement les unités de référence internationales (mètre, kilogramme, seconde). Vous pouvez entrer vos chiffres en mm, bars ou L/min : le logiciel s’occupe de toutes les conversions pour vous.
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTopic('glossary')}
                  className="shrink-0 font-semibold text-cyan-300 hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Décodeur</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[15px] text-[var(--label-2)] leading-relaxed">
                Tous les calculateurs utilisent un moteur déterministe vérifié par tests unitaires. Vos entrées sont d’abord converties en unités SI de base (m, kg, s, Pa, K), puis résolues sans approximation cachée.
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
                <li>
                  <strong className="text-[var(--label)]">Sélectionnez un modèle :</strong> Reynolds, Darcy–Weisbach, Poiseuille &amp; Stokes (Landau–Lifchitz), Écoulement compressible &amp; Mach, Pompe volumétrique (rendements moteur/transmission/pompe), Venturi, Pitot, Diaphragme ISO 5167-2, Conduites en parallèle ou NPSHa.
                </li>
                <li>
                  <strong className="text-[var(--label)]">Utilisez les préréglages ou la corrélation <MathFormula latex="f(T)" /> :</strong> Chargez rapidement un fluide catalogue (eau, huile, glycérine, air) ou calculez <MathFormula latex="\rho(T)" /> et <MathFormula latex="\mu(T)" /> à la température exacte.
                </li>
                <li>
                  <strong className="text-[var(--label)]">Lisez la fiche de résolution complète :</strong> Valeur principale, grandeurs dérivées, étapes littérales avec substitutions numériques, schéma animé et diagramme de Moody associé.
                </li>
              </ol>
            </section>

            <section className="space-y-2">
              <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                Accès direct aux modèles clés
              </h3>
              <div className="group-list">
                {[
                  { id: 'head_loss' as const, label: 'Pertes de charge (Darcy–Weisbach & Colebrook–White)' },
                  { id: 'volumetric_pump' as const, label: 'Pompe volumétrique & chaîne de rendement global' },
                  { id: 'stokes_poiseuille' as const, label: 'Poiseuille (§ 17) & Loi de Stokes (§ 20)' },
                  { id: 'compressible' as const, label: 'Écoulement compressible, Mach & Saint-Venant' },
                  { id: 'npsha' as const, label: 'NPSHa & marge anti-cavitation' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenCalculator(item.id)}
                    className="group-row press w-full text-left cursor-pointer"
                  >
                    <span className="text-[15px] font-medium text-[var(--label)]">{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-3">
            <h3 className="text-[16px] font-semibold text-[var(--label)]">
              Bonnes pratiques de saisie
            </h3>
            <ul className="list-none pl-0 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
              <li>Utilisez indifféremment le point ou la virgule comme séparateur décimal.</li>
              <li>Vérifiez la valeur de pesanteur <MathFormula latex="g" /> dans Paramètres (<MathFormula latex="9{,}81" /> ou <MathFormula latex="9{,}80665\text{ m/s}^2" />).</li>
              <li>Enregistrez vos calculs importants pour les recharger en un clic depuis l’historique du projet.</li>
            </ul>
          </aside>
        </div>
      )}

      {/* =========================================================================
          TOPIC: PUMPS
      ========================================================================= */}
      {activeTopic === 'pumps' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Gauge className="w-5 h-5 text-orange-400" />
              <h2>Tutoriel complet : Pompes &amp; Cavitation</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pumps')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-orange-500 text-white shrink-0 cursor-pointer"
            >
              <span>Ouvrir le module Pompes</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.08] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-slate-200">
            <span>
              <strong className="text-cyan-300">En clair (sans jargon) :</strong> <strong>HMT</strong> = hauteur totale de poussée demandée à la pompe ; <strong>BEP</strong> = régime idéal sans usure ; <strong>NPSHa / NPSHr</strong> = marge de pression à l’entrée pour éviter que l’eau ne bouille à froid (cavitation).
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-cyan-300 hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>Voir le Décodeur</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[14px] text-[var(--label-2)] leading-relaxed">
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                1. Courbe caractéristique &amp; rendement
              </h3>
              <p>
                <MathText text={"Renseignez au minimum 3 points $(Q, H)$ issus d’une fiche constructeur ou d’un relevé de banc. Si vous saisissez $P_{\\text{abs}}$ sans $\\eta$, le logiciel calcule automatiquement le rendement hydraulique. Renseignez $\\eta_m$ et $\\eta_t$ pour obtenir $\\eta_{\\text{global}}$ et la puissance électrique absorbée."} />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula latex="\eta = \frac{\rho g Q H}{P_{\text{abs}}}, \qquad \eta_{\text{global}} = \eta_m \cdot \eta_p \cdot \eta_t" block align="left" />
              </div>
            </div>
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                2. Point de fonctionnement réseau
              </h3>
              <p>
                <MathText text={"Choisissez entre une conduite physique réelle (Darcy–Weisbach + Colebrook–White + $H_g$ + $\\Delta p$ réservoirs) ou une loi quadratique simplifiée. L’intersection exacte détermine $(Q_{\\text{op}}, H_{\\text{op}})$ et l’écart au BEP."} />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula latex="H_{\text{pompe}}(Q) = H_{\text{réseau}}(Q) = H_g + k\,Q^2" block align="left" />
              </div>
            </div>
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                3. Lois d’affinité &amp; rognage de roue
              </h3>
              <p>
                <MathText text={"Simulez un changement de vitesse de rotation $N_2$ ou un rognage de roue $D_2$. Le mode « Rognage à largeur constante » s’applique aux pompes centrifuges usuelles avec alerte automatique au-delà de $15\\,\\%$ de réduction."} />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula latex="\frac{Q_2}{Q_1} = \frac{N_2}{N_1}\frac{D_2}{D_1}, \quad \frac{H_2}{H_1} = \left(\frac{N_2}{N_1}\right)^2\left(\frac{D_2}{D_1}\right)^2, \quad \frac{P_2}{P_1} = \left(\frac{N_2}{N_1}\right)^3\left(\frac{D_2}{D_1}\right)^3" block align="left" />
              </div>
            </div>
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                4. NPSHa(Q) dynamique &amp; protection cavitation
              </h3>
              <p>
                <MathText text={"Dans l’onglet « 4. NPSHa & Cavitation », les pertes à l’aspiration évoluent avec le débit $Q$. Le graphique superpose $\\text{NPSH}_a(Q)$ et $\\text{NPSH}_r(Q)$ afin d’identifier le débit maximal admissible sans cavitation ($\\text{NPSH}_a \\ge \\text{NPSH}_r + 0{,}5\\text{ m}$)."} />
              </p>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
                <MathFormula latex="\text{NPSH}_a(Q) = \frac{p_{\text{atm}} + p_{\text{rel}} - p_v(T)}{\rho g} + z_{\text{asp}} - h_{f,\text{asp}}(Q)" block align="left" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: LAB
      ========================================================================= */}
      {activeTopic === 'lab' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Activity className="w-5 h-5 text-orange-400" />
              <h2>Banc d’essai 1D &amp; Diagramme de Moody</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenLabExperiment('pipe_flow')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-orange-500 text-white shrink-0 cursor-pointer"
            >
              <span>Ouvrir le Banc 1D</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.08] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-slate-200">
            <span>
              <strong className="text-cyan-300">En clair (sans jargon) :</strong> Le <strong>Banc 1D</strong> est un laboratoire virtuel pour voir l’écoulement réagir en direct, et le <strong>diagramme de Moody</strong> est la carte universelle qui donne la force de frottement du tuyau selon sa rugosité et la vitesse.
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-cyan-300 hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>Voir le Décodeur</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[14px] text-[var(--label-2)] leading-relaxed">
            <div className="space-y-2">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                4 montages paramétriques en direct
              </h3>
              <p>
                Basculez entre Écoulement en conduite, Théorème de Bernoulli, Venturimètre différentiel et Hydrostatique. Utilisez les scénarios rapides (laminaire visqueux, transition, turbulent rugueux) pour observer l’effet sur la ligne piézométrique et le profil de vitesse.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-[15px] font-semibold text-[var(--label)]">
                Relevés &amp; export vers les TP
              </h3>
              <p>
                Cliquez sur « Enregistrer le relevé » pour archiver une configuration, ou sur « Ouvrir en TP » pour pré-remplir un rapport technique avec les paramètres physiques du banc.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: NETWORKS
      ========================================================================= */}
      {activeTopic === 'networks' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Network className="w-5 h-5 text-orange-400" />
              <h2>Solveur de réseaux maillés (Hardy–Cross)</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('networks')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-orange-500 text-white shrink-0 cursor-pointer"
            >
              <span>Ouvrir Réseaux</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.08] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs leading-relaxed text-slate-200">
            <span>
              <strong className="text-cyan-300">En clair (sans jargon) :</strong> Un <strong>réseau maillé</strong> est un circuit de tuyaux reliés en boucles fermées (comme les rues d’une ville). La méthode de <strong>Hardy–Cross</strong> répartit automatiquement l’eau pour que chaque carrefour soit équilibré.
            </span>
            <button
              type="button"
              onClick={() => onSelectTopic('glossary')}
              className="shrink-0 font-semibold text-cyan-300 hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>Voir le Décodeur</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ol className="list-decimal pl-5 space-y-2.5 text-[14px] text-[var(--label-2)] leading-relaxed">
            <li>
              <strong className="text-[var(--label)]">Définissez nœuds et mailles :</strong>{' '}
              <MathText text={"déclarez les cotes altimétriques et soutirages aux nœuds (bilan $\\sum Q = 0$ vérifié automatiquement), puis les tronçons ($L$, $D$, rugosité $\\varepsilon$, singularités $\\sum K$)."} />
            </li>
            <li>
              <strong className="text-[var(--label)]">Intégrez une pompe sur un tronçon :</strong> associez si besoin une hauteur de refoulement ou courbe quadratique sur une branche motrice.
            </li>
            <li>
              <strong className="text-[var(--label)]">Lancez l’équilibrage :</strong>{' '}
              <MathText text={"le solveur itératif ajuste les débits de boucle $\\Delta Q$ jusqu’à atteindre la tolérance d’énergie $\\sum \\Delta H = 0$, puis affiche vitesses, pertes par tronçon et pressions piézométriques nodales."} />
            </li>
          </ol>
          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            <MathFormula latex="\sum_{\text{nœud}} Q = 0, \qquad \sum_{\text{maille}} \Delta H = 0, \qquad \Delta Q = -\frac{\sum h_f}{2\sum |h_f / Q|}" block align="left" />
          </div>
        </div>
      )}

      {/* =========================================================================
          TOPIC: DATASETS & PDF
      ========================================================================= */}
      {activeTopic === 'datasets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Maximize2 className="w-5 h-5 text-orange-400" />
              <h2>Exploiter les graphiques scientifiques</h2>
            </div>
            <ul className="list-none pl-0 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
              <li>
                <strong className="text-[var(--label)]">Agrandir en plein écran :</strong> le bouton <span className="font-mono text-[var(--label)]">Maximiser</span> (carré fléché) ouvre n’importe quel graphique ou diagramme de Moody en plein écran (fermeture par bouton Réduire ou touche Échap).
              </li>
              <li>
                <strong className="text-[var(--label)]">Échelles &amp; zoom :</strong> basculez Log X / Log Y (lorsque toutes les valeurs sont strictement positives), zoomez avec les boutons + / −, le curseur inférieur ou la molette, puis réinitialisez la vue avec l’icône de retour.
              </li>
              <li>
                <strong className="text-[var(--label)]">Régression &amp; exports :</strong> affichez une régression polynomiale (degré 1 ou 2 avec R²), cliquez sur les séries de la légende pour les masquer, ou exportez directement en CSV, SVG ou PNG.
              </li>
            </ul>
          </section>

          <section className="lg:col-span-5 space-y-2">
            <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Modules de données et sauvegarde
            </h3>
            <div className="group-list">
              <button
                type="button"
                onClick={() => onNavigate('datasets')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                  <Database className="w-4 h-4 text-orange-400" />
                  <span>Données CSV / XLSX</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tp')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                  <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
                  <span>Rapports techniques PDF</span>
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
                  <span>Projets &amp; Sauvegardes JSON</span>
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
            <HelpCircle className="w-4 h-4 text-orange-400" />
            <h2 className="text-[13px] font-medium text-[var(--label-2)]">
              Questions fréquentes &amp; dépannage
            </h2>
          </div>

          <div className="group-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="group-row press w-full text-left cursor-pointer"
                  >
                    <span className="text-[15px] font-semibold text-[var(--label)] pr-3">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--label-2)] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-orange-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-[14px] text-[var(--label-2)] leading-relaxed bg-[var(--surface-2)]/50">
                      <MathText text={item.a} />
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
