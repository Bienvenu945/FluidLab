import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronRight,
  Compass,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  GraduationCap,
  HelpCircle,
  Maximize2,
  Network,
  Search,
  Settings,
} from 'lucide-react';
import { NavSectionId } from '../../components/layout/AppShell';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { CalculatorToolId } from '../../physics/types';
import { LabExperimentId } from '../simulations/VirtualLabView';

export type HelpTopicId =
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

const TOPICS: Array<{ id: HelpTopicId; label: string }> = [
  { id: 'quickstart', label: 'Démarrage rapide' },
  { id: 'calculators', label: 'Calculs SI' },
  { id: 'pumps', label: 'Pompes & NPSH' },
  { id: 'lab', label: 'Banc 1D & Moody' },
  { id: 'networks', label: 'Réseaux maillés' },
  { id: 'datasets', label: 'Données, Graphiques & PDF' },
  { id: 'faq', label: 'FAQ & Dépannage' },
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

export function HelpTutorialView(props: HelpTutorialViewProps) {
  const { activeTopic, onSelectTopic, onNavigate, onOpenCalculator, onOpenLabExperiment } = props;
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            Aide &amp; Tutoriel
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1 max-w-2xl">
            Guide pratique de prise en main, méthodes de calcul en unités SI, utilisation des graphiques et dépannage hors ligne.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[var(--tint)]" />
          <span>Ouvrir la Bibliothèque</span>
        </button>
      </div>

      {/* Topic Selector Strip */}
      <nav
        aria-label="Rubriques d’aide"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        {TOPICS.map((t) => {
          const isActive = activeTopic === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTopic(t.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`press min-h-[44px] px-4 rounded-xl border text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Topic 1: Quickstart */}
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
                    <span className="font-mono tabular-nums text-[15px] font-bold text-[var(--tint)] pt-0.5 shrink-0">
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
                    className="press inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--tint)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                Navigation rapide
              </h2>
              <div className="group-list">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <Compass className="w-4 h-4 text-[var(--tint)]" />
                    <span>Accueil &amp; Débit vivant</span>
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
                    <span>Exercices corrigés</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-[15px] font-medium text-[var(--label)]">
                    <Settings className="w-4 h-4 text-[var(--tint)]" />
                    <span>Paramètres, g &amp; Logo PDF</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
                </button>
              </div>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--label)]">
                <Search className="w-4 h-4 text-[var(--tint)]" />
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

      {/* Topic 2: Calculators */}
      {activeTopic === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <section className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
                <Calculator className="w-5 h-5 text-[var(--tint)]" />
                <h2>Fonctionnement des calculateurs scientifiques SI</h2>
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
            <ul className="list-disc pl-5 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
              <li>Utilisez indifféremment le point ou la virgule comme séparateur décimal.</li>
              <li>Vérifiez la valeur de pesanteur <MathFormula latex="g" /> dans Paramètres (<MathFormula latex="9{,}81" /> ou <MathFormula latex="9{,}80665\text{ m/s}^2" />).</li>
              <li>Enregistrez vos calculs importants pour les recharger en un clic depuis l’historique du projet.</li>
            </ul>
          </aside>
        </div>
      )}

      {/* Topic 3: Pumps */}
      {activeTopic === 'pumps' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Gauge className="w-5 h-5 text-[var(--tint)]" />
              <h2>Tutoriel complet : Pompes &amp; Cavitation</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pumps')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 shrink-0 cursor-pointer"
            >
              <span>Ouvrir le module Pompes</span>
              <ArrowRight className="w-4 h-4" />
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

      {/* Topic 4: Lab 1D */}
      {activeTopic === 'lab' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Activity className="w-5 h-5 text-[var(--tint)]" />
              <h2>Banc d’essai 1D &amp; Diagramme de Moody</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenLabExperiment('pipe_flow')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 shrink-0 cursor-pointer"
            >
              <span>Ouvrir le Banc 1D</span>
              <ArrowRight className="w-4 h-4" />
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

      {/* Topic 5: Networks */}
      {activeTopic === 'networks' && (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--separator)]">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Network className="w-5 h-5 text-[var(--tint)]" />
              <h2>Solveur de réseaux maillés (Hardy–Cross)</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('networks')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 shrink-0 cursor-pointer"
            >
              <span>Ouvrir Réseaux</span>
              <ArrowRight className="w-4 h-4" />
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

      {/* Topic 6: Datasets, Charts & PDF */}
      {activeTopic === 'datasets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-[18px] font-semibold text-[var(--label)]">
              <Maximize2 className="w-5 h-5 text-[var(--tint)]" />
              <h2>Exploiter les graphiques scientifiques</h2>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-[14px] text-[var(--label-2)] leading-relaxed">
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
                  <Database className="w-4 h-4 text-[var(--tint)]" />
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
                  <FileSpreadsheet className="w-4 h-4 text-[var(--tint)]" />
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
                  <FolderKanban className="w-4 h-4 text-[var(--tint)]" />
                  <span>Projets &amp; Sauvegardes JSON</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Topic 7: FAQ */}
      {activeTopic === 'faq' && (
        <section className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <HelpCircle className="w-4 h-4 text-[var(--tint)]" />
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
                        isOpen ? 'rotate-180' : ''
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
