import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  ChevronRight,
  Cog,
  Database,
  Droplets,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Info,
  Lightbulb,
  Network,
  Search,
  TrendingUp,
} from 'lucide-react';
import { NavSectionId } from '../../components/layout/AppShell';
import {
  MagneticButton,
  ScrollReveal,
  SpotlightSurface,
  TiltCard,
} from '../../components/motion';
import { LIBRARY_ENTRIES } from '../../data/formulas/libraryData';
import { useI18n } from '../../i18n/I18nContext';
import { CalculatorToolId } from '../../physics/types';
import { FluidLabState } from '../../services/storage/localStore';
import { RealEquipmentGallerySection } from './RealEquipmentGallerySection';

const DashboardAboutModal = lazy(() =>
  import('./DashboardAboutModal').then((m) => ({ default: m.DashboardAboutModal }))
);

interface DashboardViewProps {
  state: FluidLabState;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi') => void;
  onOpenLibraryEntry: (entryId: string) => void;
  onOpenCommandPalette?: () => void;
}

type ActivityFilter = 'all' | 'calculations' | 'pumps' | 'reports';

interface WorkspaceActivityItem {
  id: string;
  kind: Exclude<ActivityFilter, 'all'>;
  kindLabel: string;
  title: string;
  detail: string;
  timestamp: string;
  onOpen: () => void;
}

const APP_LOGO_PATH =
  'assets/aistudio/file_000000009f9c8211b9d9456486457061_36f55972.png';

export function DashboardView({
  state,
  onNavigate,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenCommandPalette,
}: DashboardViewProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';
  const [showAbout, setShowAbout] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [logoError, setLogoError] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const logoSrc = `${import.meta.env.BASE_URL}${APP_LOGO_PATH}`;

  useEffect(() => {
    if (!showAbout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAbout(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout]);

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0],
    [state.projects, state.activeProjectId]
  );

  const projectCounts = useMemo(() => {
    const calculations = activeProject?.calculations.length ?? state.calculations.length;
    const pumpStudies = activeProject?.pumpStudies.length ?? 0;
    const networkStudies = activeProject?.networkStudies?.length ?? 0;
    const datasets = activeProject?.datasets.length ?? 0;
    const reports = state.tpReports.length;
    const libraryRead = state.readLibraryIds.length;
    const libraryTotal = LIBRARY_ENTRIES.length;
    const totalAttempts = state.exerciseAttempts.length;
    const correctAttempts = state.exerciseAttempts.filter((a) => a.isCorrect).length;
    const accuracyPct = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    return {
      calculations,
      pumpStudies,
      networkStudies,
      datasets,
      reports,
      libraryRead,
      libraryTotal,
      libraryRatio: libraryTotal > 0 ? Math.min(1, libraryRead / libraryTotal) : 0,
      totalAttempts,
      accuracyPct,
    };
  }, [activeProject, state]);

  const workspaceActivity = useMemo<WorkspaceActivityItem[]>(() => {
    const items: WorkspaceActivityItem[] = [];
    const calcs = activeProject?.calculations ?? state.calculations;
    for (const calc of calcs) {
      items.push({
        id: `calc_${calc.id}`,
        kind: 'calculations',
        kindLabel: isEn ? 'SI Solver' : 'Calcul SI',
        title: calc.toolTitle,
        detail: `${calc.primaryResult.label} · ${calc.primaryResult.value.toPrecision(4)} ${calc.primaryResult.unit}`,
        timestamp: calc.timestamp,
        onOpen: () => onOpenCalculatorTool(calc.toolId),
      });
    }

    for (const study of activeProject?.pumpStudies ?? []) {
      items.push({
        id: `pump_${study.id}`,
        kind: 'pumps',
        kindLabel: isEn ? 'Pump H(Q)' : 'Pompe H(Q)',
        title: study.name,
        detail: `${study.points.length} ${isEn ? 'curve points' : 'points de mesure'} · ${study.fluidName}`,
        timestamp: study.updatedAt,
        onOpen: () => onNavigate('pumps'),
      });
    }

    for (const report of state.tpReports) {
      items.push({
        id: `report_${report.id}`,
        kind: 'reports',
        kindLabel: isEn ? 'PDF Report' : 'Rapport PDF',
        title: report.title,
        detail: `${report.fluidName} · ${report.trials.length} ${isEn ? 'trials' : 'essais'}`,
        timestamp: report.updatedAt || report.date,
        onOpen: () => onNavigate('tp'),
      });
    }

    return items.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [activeProject, state.calculations, state.tpReports, isEn, onOpenCalculatorTool, onNavigate]);

  const filteredActivity = useMemo(() => {
    const list =
      activityFilter === 'all'
        ? workspaceActivity
        : workspaceActivity.filter((item) => item.kind === activityFilter);
    return list.slice(0, 5);
  }, [workspaceActivity, activityFilter]);

  const philosophyPillars: Array<{
    id: string;
    label: string;
    sublabel: string;
    icon: typeof Droplets;
    onClick: () => void;
  }> = isEn
    ? [
        {
          id: 'hydraulics',
          label: 'Hydraulics',
          sublabel: '1D Benches & Moody',
          icon: Droplets,
          onClick: () => onOpenLabExperiment('pipe_flow'),
        },
        {
          id: 'scientific-calc',
          label: 'Scientific Solvers',
          sublabel: '15 SI Calculators',
          icon: Calculator,
          onClick: () => onOpenCalculatorTool('head_loss'),
        },
        {
          id: 'advanced-viz',
          label: 'Advanced Visuals',
          sublabel: 'Curves & 3D WebGL',
          icon: TrendingUp,
          onClick: () => onNavigate('pumps'),
        },
        {
          id: 'engineering',
          label: 'Engineering',
          sublabel: 'Hardy–Cross & ISO',
          icon: Cog,
          onClick: () => onNavigate('networks'),
        },
        {
          id: 'innovation',
          label: 'Innovation',
          sublabel: 'Custom .glb & Offline',
          icon: Lightbulb,
          onClick: () => onNavigate('models'),
        },
      ]
    : [
        {
          id: 'hydraulics',
          label: 'Hydraulique',
          sublabel: 'Bancs 1D & Moody',
          icon: Droplets,
          onClick: () => onOpenLabExperiment('pipe_flow'),
        },
        {
          id: 'scientific-calc',
          label: 'Calculs Scientifiques',
          sublabel: '15 Solveurs SI',
          icon: Calculator,
          onClick: () => onOpenCalculatorTool('head_loss'),
        },
        {
          id: 'advanced-viz',
          label: 'Visualisation Avancée',
          sublabel: 'Courbes & 3D WebGL',
          icon: TrendingUp,
          onClick: () => onNavigate('pumps'),
        },
        {
          id: 'engineering',
          label: 'Ingénierie',
          sublabel: 'Hardy–Cross & ISO',
          icon: Cog,
          onClick: () => onNavigate('networks'),
        },
        {
          id: 'innovation',
          label: 'Innovation',
          sublabel: 'CAO .glb & Hors ligne',
          icon: Lightbulb,
          onClick: () => onNavigate('models'),
        },
      ];

  const activityTabs: Array<{ id: ActivityFilter; label: string }> = isEn
    ? [
        { id: 'all', label: 'All' },
        { id: 'calculations', label: 'SI Solvers' },
        { id: 'pumps', label: 'Pumps' },
        { id: 'reports', label: 'Reports' },
      ]
    : [
        { id: 'all', label: 'Tout' },
        { id: 'calculations', label: 'Calculs SI' },
        { id: 'pumps', label: 'Pompes' },
        { id: 'reports', label: 'Rapports' },
      ];

  const quickLaunchTools: Array<{
    id: string;
    label: string;
    sublabel: string;
    icon: typeof Calculator;
    onClick: () => void;
  }> = isEn
    ? [
        {
          id: 'reynolds',
          label: 'Reynolds Regime',
          sublabel: 'Laminar / Turbulent',
          icon: Activity,
          onClick: () => onOpenCalculatorTool('reynolds'),
        },
        {
          id: 'head_loss',
          label: 'Colebrook Loss',
          sublabel: 'Darcy–Weisbach',
          icon: Calculator,
          onClick: () => onOpenCalculatorTool('head_loss'),
        },
        {
          id: 'pumps',
          label: 'Pump Curves H(Q)',
          sublabel: 'NPSHa & 3D Rotor',
          icon: Gauge,
          onClick: () => onNavigate('pumps'),
        },
        {
          id: 'venturi',
          label: 'Venturi 1D Bench',
          sublabel: 'ISO 5167-4 Live',
          icon: Database,
          onClick: () => onOpenLabExperiment('venturi'),
        },
        {
          id: 'networks',
          label: 'Hardy–Cross Loops',
          sublabel: 'Pipe Mesh Solver',
          icon: Network,
          onClick: () => onNavigate('networks'),
        },
        {
          id: 'models',
          label: 'CAD .glb Viewer',
          sublabel: 'Auto-Explode BOM',
          icon: Box,
          onClick: () => onNavigate('models'),
        },
      ]
    : [
        {
          id: 'reynolds',
          label: 'Régime Reynolds',
          sublabel: 'Laminaire / Turbulent',
          icon: Activity,
          onClick: () => onOpenCalculatorTool('reynolds'),
        },
        {
          id: 'head_loss',
          label: 'Pertes Colebrook',
          sublabel: 'Darcy–Weisbach SI',
          icon: Calculator,
          onClick: () => onOpenCalculatorTool('head_loss'),
        },
        {
          id: 'pumps',
          label: 'Pompes H(Q)',
          sublabel: 'NPSHa & Rotor 3D',
          icon: Gauge,
          onClick: () => onNavigate('pumps'),
        },
        {
          id: 'venturi',
          label: 'Banc Venturi 1D',
          sublabel: 'ISO 5167-4 animé',
          icon: Database,
          onClick: () => onOpenLabExperiment('venturi'),
        },
        {
          id: 'networks',
          label: 'Maillage Hardy–Cross',
          sublabel: 'Boucles de conduites',
          icon: Network,
          onClick: () => onNavigate('networks'),
        },
        {
          id: 'models',
          label: 'Modèles CAO .glb',
          sublabel: 'Éclatement & BOM',
          icon: Box,
          onClick: () => onNavigate('models'),
        },
      ];

  const pillars: Array<{
    id: NavSectionId;
    title: string;
    description: string;
    cta: string;
    icon: typeof Gauge;
  }> = isEn
    ? [
        {
          id: 'pumps',
          title: '3D Turbomachinery & Pumps',
          description:
            'Centrifugal, gear, piston and axial pumps, Pelton/Francis/Kaplan turbines and compressors with Euler velocity triangles and cavitation limits.',
          cta: 'Open Pumps & Machines',
          icon: Gauge,
        },
        {
          id: 'networks',
          title: 'SI Solvers & Hardy–Cross Networks',
          description:
            'Fifteen deterministic SI fluid solvers, Darcy–Weisbach friction, ISO 5167 metering and balanced multi-loop pipe networks.',
          cta: 'Open Pipe Networks',
          icon: Network,
        },
        {
          id: 'models',
          title: 'Custom .glb CAD & Auto-Explode',
          description:
            'Import binary glTF assemblies offline into IndexedDB with automatic radial or axial exploded views and exportable parts lists.',
          cta: 'Open 3D Models',
          icon: Box,
        },
        {
          id: 'tp',
          title: 'Courier PDF Engineering Reports',
          description:
            'Compile operating curves, exploded 3D captures and experimental datasets into formal offline Courier PDF documents.',
          cta: 'Open Technical Reports',
          icon: FileSpreadsheet,
        },
      ]
    : [
        {
          id: 'pumps',
          title: 'Turbomachines & Pompes 3D',
          description:
            'Pompes centrifuges, à engrenages, pistons et axiales, turbines Pelton/Francis/Kaplan et compresseurs avec triangles d’Euler et cavitation.',
          cta: 'Ouvrir Pompes & Machines',
          icon: Gauge,
        },
        {
          id: 'networks',
          title: 'Solveurs SI & Réseaux Maillés',
          description:
            'Quinze modèles SI déterministes, perte de charge Colebrook, débitmètres ISO 5167 et équilibrage complet de boucles Hardy–Cross.',
          cta: 'Ouvrir Réseaux de conduites',
          icon: Network,
        },
        {
          id: 'models',
          title: 'Modèles CAO .glb & Éclatement Auto',
          description:
            'Importez vos assemblages glTF hors ligne dans IndexedDB avec éclatement radial ou axial et nomenclature technique.',
          cta: 'Ouvrir Modèles 3D',
          icon: Box,
        },
        {
          id: 'tp',
          title: 'Rapports PDF Scientifiques Courier',
          description:
            'Assemblez courbes H(Q), captures 3D éclatées et relevés expérimentaux dans des rapports PDF structurés prêts pour impression.',
          cta: 'Ouvrir Rapports techniques',
          icon: FileSpreadsheet,
        },
      ];

  const metrics = isEn
    ? [
        { value: '15', label: 'Deterministic SI Calculators', note: 'Colebrook, Bernoulli, ISO 5167, Mach' },
        { value: '10', label: 'Interactive 3D Machines', note: 'Pumps, Turbines & Compressors' },
        { value: '4', label: 'Live 1D Test Benches', note: 'Venturi, Moody, Hydrostatics' },
        { value: '100 %', label: 'Offline IndexedDB Storage', note: 'Custom .glb, CSV & XLSX' },
      ]
    : [
        { value: '15', label: 'Calculateurs SI déterministes', note: 'Colebrook, Bernoulli, ISO 5167, Mach' },
        { value: '10', label: 'Machines 3D WebGL', note: 'Pompes, Turbines & Compresseurs' },
        { value: '4', label: 'Bancs d’essai 1D animés', note: 'Venturi, Moody, Hydrostatique' },
        { value: '100 %', label: 'Stockage local IndexedDB', note: 'Import .glb, CSV & XLSX' },
      ];

  const landingFaq = isEn
    ? [
        {
          q: 'How do I navigate across FluidLab engineering modules?',
          a: 'Use the four grouped dropdown menus in the top bar (3D Machines, Solvers & Networks, Lab & Reports, Resources) or press Ctrl+K anytime to jump directly to any equation, machine or dataset.',
        },
        {
          q: 'Do calculations, .glb assemblies or datasets leave my device?',
          a: 'No. Every SI solver, Hardy–Cross network iteration, WebGL 3D inspection, CSV/XLSX parser and Courier PDF generator executes locally in your browser without external servers.',
        },
        {
          q: 'Can I import custom CAD assemblies and inspect exploded views?',
          a: 'Yes. Open Custom 3D Models from the 3D Machines menu, drop any binary .glb file and FluidLab computes radial or axial explode vectors automatically while keeping parts editable.',
        },
        {
          q: 'Which hydraulic standards and references are implemented?',
          a: 'Pipe friction follows Hagen–Poiseuille and Colebrook–White; flow metering implements ISO 5167-2 and ISO 3966; turbines and centrifugal pumps reference Euler turbomachinery relations and Grévesse specific-speed tables.',
        },
      ]
    : [
        {
          q: 'Comment naviguer entre les modules de calcul et de 3D ?',
          a: 'Ouvrez les quatre menus déroulants de la barre supérieure (Machines 3D, Calculs & Réseaux, Labo & Rapports, Ressources) ou appuyez sur Ctrl+K pour atteindre directement un calculateur, une machine ou une fiche.',
        },
        {
          q: 'Mes calculs, fichiers .glb et jeux de mesures restent-ils privés ?',
          a: 'Oui. L’ensemble des solveurs SI, du maillage Hardy–Cross, du moteur WebGL et de l’export PDF Courier s’exécute localement dans votre navigateur (IndexedDB), sans envoi vers un serveur externe.',
        },
        {
          q: 'Puis-je importer mes propres assemblages CAO au format .glb ?',
          a: 'Oui. Dans Machines 3D → Modèles 3D personnalisés, déposez un fichier glTF binaire (.glb) : FLUIDLAB génère automatiquement les vecteurs d’éclatement radial ou axial et la nomenclature des pièces.',
        },
        {
          q: 'Quelles normes et références hydrauliques sont appliquées ?',
          a: 'Les pertes de charge utilisent Hagen–Poiseuille et Colebrook–White, les débitmètres suivent ISO 5167-2 et ISO 3966, et les turbomachines s’appuient sur les équations d’Euler, NPSHa/NPSHr et les abaques de Grévesse.',
        },
      ];

  const formatShortDate = (iso: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString(isEn ? 'en-US' : 'fr-FR', {
      day: '2-digit',
      month: 'short',
    });
  };

  return (
    <div className="space-y-16 pb-10">
      {/* 1. New FluidLab Presentation Hero + App Emblem (SIMULER · CALCULER · EXPLORER) */}
      <SpotlightSurface
        radiusPx={580}
        spotlightColor="rgba(56, 189, 248, 0.14)"
        className="glass-bento relative rounded-[24px] border border-white/12 px-6 py-8 sm:px-10 sm:py-11 lg:px-12 lg:py-12 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-20 w-96 h-96 rounded-full bg-orange-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl"
        />

        <div className="relative space-y-9">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-[0.18em] text-cyan-300">
                <span>{isEn ? 'SIMULATE' : 'SIMULER'}</span>
                <span aria-hidden="true" className="text-orange-400">
                  ·
                </span>
                <span>{isEn ? 'CALCULATE' : 'CALCULER'}</span>
                <span aria-hidden="true" className="text-orange-400">
                  ·
                </span>
                <span>{isEn ? 'EXPLORE' : 'EXPLORER'}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.35rem] font-bold tracking-tight leading-[1.07] text-white">
                {isEn ? (
                  <>
                    Fluid<span className="text-orange-400">Lab</span> — precision engineering for every fluid system.
                  </>
                ) : (
                  <>
                    Fluid<span className="text-orange-400">Lab</span> — la mécanique des fluides à précision instrumentale.
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                {isEn
                  ? 'Simulate 1D hydraulic benches, calculate deterministic SI equations, balance Hardy–Cross pipe networks and explore 3D turbomachinery offline in one unified workspace.'
                  : 'Simulez vos bancs hydrauliques 1D, calculez en unités SI déterministes, équilibrez vos réseaux maillés Hardy–Cross et explorez vos turbomachines en 3D depuis un espace 100 % hors ligne.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticButton
                  type="button"
                  onClick={() => onOpenCalculatorTool('head_loss')}
                  className="min-h-[48px] px-6 rounded-[12px] bg-orange-500 hover:bg-orange-400 text-slate-950 text-sm font-semibold shadow-[0_0_28px_rgba(249,115,22,0.3)] cursor-pointer"
                >
                  <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Open SI Solvers' : 'Ouvrir un calculateur SI'}</span>
                </MagneticButton>

                <a
                  href="#fluidlab-capabilities"
                  className="hover-feedback press min-h-[48px] px-5 rounded-[12px] border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 hover:bg-white/[0.08] text-slate-100 text-sm font-medium inline-flex items-center gap-2"
                >
                  <span>{isEn ? 'Explore Workbenches' : 'Explorer les ateliers'}</span>
                </a>

                <button
                  type="button"
                  onClick={() => setShowAbout(true)}
                  className="hover-feedback press min-h-[44px] px-3 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-orange-300 cursor-pointer"
                >
                  <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'About' : 'À propos'}</span>
                </button>
              </div>
            </motion.div>

            {/* Right column: Official FluidLab Emblem Presentation Card */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex justify-center lg:justify-end"
            >
              {/* Concentric math: outer 24px, p-3 (12px) -> inner 12px */}
              <TiltCard
                maxTiltDeg={5}
                scale={1.015}
                className="w-full max-w-[360px] rounded-[24px] border border-white/15 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-3 shadow-[0_24px_70px_rgba(2,6,23,0.9)]"
              >
                <div className="relative overflow-hidden rounded-[14px] aspect-square bg-slate-100 flex items-center justify-center">
                  {logoError ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#081529] text-white p-6 text-center">
                      <Droplets className="w-10 h-10 text-cyan-400" aria-hidden="true" />
                      <div className="font-display text-2xl font-bold">
                        Fluid<span className="text-orange-400">Lab</span>
                      </div>
                      <span className="text-xs tracking-widest text-slate-300">
                        SIMULER · CALCULER · EXPLORER
                      </span>
                    </div>
                  ) : (
                    <img
                      src={logoSrc}
                      alt={
                        isEn
                          ? 'FluidLab application emblem — Simulate, Calculate, Explore'
                          : 'Logo officiel FluidLab — Simuler, Calculer, Explorer'
                      }
                      loading="eager"
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </TiltCard>
            </motion.div>
          </div>

          {/* 5 Core Philosophy Pillars matching the emblem footer */}
          <div className="pt-6 border-t border-white/10">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {philosophyPillars.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -3 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                    onClick={item.onClick}
                    className="glass-bento-interactive rounded-[14px] border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] px-3.5 py-3 text-left flex items-center gap-3 cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-[9px] border border-white/12 bg-[#060C18]/80 flex items-center justify-center text-cyan-400 group-hover:text-orange-400 group-hover:border-orange-400/40 transition-colors shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-orange-300 transition-colors">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{item.sublabel}</div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </SpotlightSurface>

      {/* 2. Verified Engineering Scope Strip (Glassmorphic Bento KPIs) */}
      <ScrollReveal>
        <section aria-label={isEn ? 'Technical scope' : 'Capacités scientifiques'}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.map((metric, idx) => (
              <motion.div
                key={metric.label}
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="glass-bento glass-bento-interactive rounded-[20px] border border-white/10 p-6 sm:p-7 space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                    {metric.value}
                  </div>
                  <span className="font-mono text-[11px] text-orange-400/80 tabular-nums">
                    0{idx + 1}
                  </span>
                </div>
                <div className="text-sm font-medium text-cyan-300">{metric.label}</div>
                <div className="text-xs text-slate-400">{metric.note}</div>
              </motion.div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 3. Live Bento Workspace Console (100% real activeProject / IndexedDB data) */}
      <ScrollReveal>
        <section
          aria-label={isEn ? 'Active engineering workspace' : 'Espace de travail actif'}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
          {/* Left Bento Panel (7 cols): Recent Project Activity + Smooth Animated Filter */}
          <div className="lg:col-span-7 glass-bento rounded-[22px] border border-white/12 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white tracking-tight">
                    {isEn ? 'Active Workspace Records' : 'Activité récente du projet'}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <span className="text-orange-300 font-medium truncate max-w-[220px]">
                      {activeProject?.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {workspaceActivity.length}{' '}
                      {isEn ? 'saved items' : 'éléments enregistrés'}
                    </span>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label={isEn ? 'Filter activity' : 'Filtrer l’activité'}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-white/10 bg-[#060C18]/75 p-1 self-start sm:self-auto"
                >
                  {activityTabs.map((tab) => {
                    const isSelected = activityFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActivityFilter(tab.id)}
                        className={`relative px-3 py-1.5 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isSelected ? 'text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="dashboardActivityTab"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-[7px] bg-orange-400 shadow-[0_0_16px_rgba(249,115,22,0.3)]"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-white/10 border-t border-white/10">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activityFilter}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="divide-y divide-white/10"
                  >
                    {filteredActivity.length > 0 ? (
                      filteredActivity.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onOpen}
                          className="w-full py-3.5 px-2 -mx-2 rounded-[10px] hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-cyan-300 font-medium">{item.kindLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatShortDate(item.timestamp)}
                              </span>
                            </div>
                            <div className="text-sm font-medium text-white truncate group-hover:text-orange-300 transition-colors">
                              {item.title}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-400 truncate">
                              {item.detail}
                            </div>
                          </div>
                          <ArrowUpRight
                            className="w-4 h-4 text-slate-500 group-hover:text-orange-300 transition-transform group-hover:translate-x-0.5 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      ))
                    ) : (
                      <div className="py-10 text-center space-y-3">
                        <p className="text-sm text-slate-300">
                          {isEn
                            ? 'No saved records in this category yet.'
                            : 'Aucun enregistrement enregistré dans cette catégorie pour le moment.'}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            activityFilter === 'pumps'
                              ? onNavigate('pumps')
                              : activityFilter === 'reports'
                                ? onNavigate('tp')
                                : onOpenCalculatorTool('head_loss')
                          }
                          className="press min-h-[40px] px-4 rounded-[10px] bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {activityFilter === 'pumps'
                              ? isEn
                                ? 'Analyze a Pump'
                                : 'Analyser une pompe'
                              : activityFilter === 'reports'
                                ? isEn
                                  ? 'Create PDF Report'
                                  : 'Créer un rapport PDF'
                                : isEn
                                  ? 'Run First Calculation'
                                  : 'Lancer un premier calcul'}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                <span>
                  {projectCounts.calculations} {isEn ? 'calcs' : 'calculs'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {projectCounts.pumpStudies} {isEn ? 'pumps' : 'pompes'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {projectCounts.networkStudies} {isEn ? 'networks' : 'réseaux'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {projectCounts.datasets} {isEn ? 'datasets' : 'jeux CSV'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-cyan-300 hover:text-orange-300 font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Manage projects' : 'Gérer les projets'}</span>
              </button>
            </div>
          </div>

          {/* Right Bento Stack (5 cols): Quick Launchpad + Study Progress */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="glass-bento rounded-[22px] border border-white/12 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-white">
                  {isEn ? 'Quick Tool Launchpad' : 'Accès direct aux solveurs'}
                </h2>
                <span className="text-xs text-slate-400">
                  {isEn ? '1-click jump' : 'Ouverture immédiate'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {quickLaunchTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <motion.button
                      key={tool.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                      onClick={tool.onClick}
                      className="glass-bento-interactive rounded-[12px] border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] p-3 text-left flex items-start gap-2.5 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-[8px] border border-white/10 bg-[#060C18]/80 flex items-center justify-center text-cyan-400 group-hover:text-orange-400 group-hover:border-orange-400/45 shrink-0 transition-colors">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate group-hover:text-orange-300 transition-colors">
                          {tool.label}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{tool.sublabel}</div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="glass-bento rounded-[22px] border border-white/12 p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {isEn ? 'Curriculum & Reference Sheets' : 'Progression cours & exercices'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isEn
                      ? 'Synced automatically in local browser storage'
                      : 'Suivi mémorisé localement hors ligne'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="text-xs font-medium text-cyan-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Library' : 'Fiches'}</span>
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      {isEn ? 'Reference sheets read' : 'Fiches de mécanique lues'}
                    </span>
                    <span className="font-mono tabular-nums text-orange-300 font-medium">
                      {projectCounts.libraryRead} / {projectCounts.libraryTotal}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: projectCounts.libraryRatio }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full rounded-full bg-gradient-to-r from-cyan-400 to-orange-400"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {isEn ? 'Validated exercises' : 'Exercices résolus'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {projectCounts.totalAttempts > 0
                      ? `${projectCounts.accuracyPct} % (${projectCounts.totalAttempts})`
                      : isEn
                        ? '0 attempts'
                        : '0 essai'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 4. Core Engineering Workbenches */}
      <section id="fluidlab-capabilities" className="scroll-mt-24 space-y-7">
        <ScrollReveal>
          <div className="max-w-2xl space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isEn
                ? 'Launch any engineering workbench from the top menu or below.'
                : 'Accédez à chaque atelier depuis le menu supérieur ou ci-dessous.'}
            </h2>
            <p className="text-sm text-slate-400">
              {isEn
                ? 'Every workspace shares consistent SI units, real-time charts and local persistence.'
                : 'Chaque module partage le même moteur d’unités SI, les courbes interactives et la sauvegarde locale.'}
            </p>
          </div>
        </ScrollReveal>

        <SpotlightSurface
          radiusPx={480}
          spotlightColor="rgba(249, 115, 22, 0.11)"
          className="rounded-[24px]"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal key={pillar.id} delayMs={idx * 45}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 25 }}
                    className="h-full"
                  >
                    <TiltCard
                      maxTiltDeg={4}
                      scale={1.008}
                      onClick={() => onNavigate(pillar.id)}
                      role="button"
                      tabIndex={0}
                      ariaLabel={pillar.cta}
                      className="glass-bento glass-bento-interactive group h-full rounded-[20px] border border-white/10 p-6 sm:p-7 cursor-pointer flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-4">
                        <div className="w-10 h-10 rounded-[10px] border border-white/12 bg-white/[0.04] flex items-center justify-center text-cyan-400 group-hover:text-orange-400 group-hover:border-orange-400/45 group-hover:bg-orange-400/10 transition-colors">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="font-display text-lg font-semibold text-white group-hover:text-orange-300 transition-colors">
                            {pillar.title}
                          </h3>
                          <p className="text-sm text-slate-300 leading-relaxed">
                            {pillar.description}
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 group-hover:text-orange-300 transition-colors">
                        <span>{pillar.cta}</span>
                        <ChevronRight
                          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </TiltCard>
                  </motion.div>
                </ScrollReveal>
              );
            })}
          </div>
        </SpotlightSurface>
      </section>

      {/* 5. Real Engineering Photography Section */}
      <RealEquipmentGallerySection
        onNavigate={onNavigate}
        onOpenCalculatorTool={onOpenCalculatorTool}
      />

      {/* 6. Expandable Engineering FAQ + Direct Action Row */}
      <ScrollReveal>
        <section
          aria-label={isEn ? 'Frequently asked questions' : 'Questions fréquentes'}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                {isEn ? 'Frequently Asked Questions' : 'Questions fréquentes'}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {isEn
                  ? 'Architecture, offline data privacy and supported hydraulic models.'
                  : 'Navigation, confidentialité hors ligne et modèles physiques implémentés.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="hover-feedback press text-xs font-medium text-cyan-300 hover:underline self-start sm:self-auto cursor-pointer"
            >
              {isEn ? 'Open full documentation' : 'Consulter la documentation complète'}
            </button>
          </div>

          <div className="glass-bento rounded-[20px] border border-white/10 divide-y divide-white/10 overflow-hidden">
            {landingFaq.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-medium text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-orange-400' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-body"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="px-6 pb-5 pt-1 text-sm text-slate-300 leading-relaxed"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-400">
          {isEn
            ? 'Jump straight to any solver, machine assembly or reference sheet with Ctrl+K.'
            : 'Accédez à n’importe quel solveur, machine 3D ou fiche de cours avec Ctrl+K.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hover-feedback press min-h-[44px] px-4 rounded-[12px] border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 text-sm font-medium text-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span>{isEn ? 'Quick Index' : 'Index rapide'}</span>
              <kbd className="font-mono text-[11px] text-slate-400">Ctrl+K</kbd>
            </button>
          )}

          <MagneticButton
            type="button"
            onClick={() => onNavigate('turbines')}
            className="min-h-[44px] px-5 rounded-[12px] bg-orange-500 hover:bg-orange-400 text-slate-950 text-sm font-semibold cursor-pointer"
          >
            <span>{isEn ? 'Inspect 3D Turbines' : 'Inspecter les Turbines 3D'}</span>
          </MagneticButton>
        </div>
      </div>

      {showAbout && (
        <Suspense fallback={null}>
          <DashboardAboutModal onClose={() => setShowAbout(false)} />
        </Suspense>
      )}
    </div>
  );
}
