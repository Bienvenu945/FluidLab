import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Box,
  Calculator,
  Camera,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  Gauge,
  Info,
  Network,
  Search,
} from 'lucide-react';
import { NavSectionId } from '../../components/layout/AppShell';
import {
  MagneticButton,
  ScrollReveal,
  SpotlightSurface,
  TiltCard,
} from '../../components/motion';
import {
  HERO_MACHINE_PHOTO,
  resolveGalleryAssetUrl,
} from '../../data/gallery/realEquipmentGallery';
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

export function DashboardView({
  onNavigate,
  onOpenCalculatorTool,
  onOpenCommandPalette,
}: DashboardViewProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';
  const [showAbout, setShowAbout] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    if (!showAbout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAbout(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout]);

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

  return (
    <div className="space-y-20 pb-10">
      {/* 1. Futuristic Minimalist Welcome Stage (concentric radii: 24px container, 20px tilt frame -> 12px inner image) */}
      <SpotlightSurface
        radiusPx={560}
        spotlightColor="rgba(56, 189, 248, 0.12)"
        className="relative rounded-[24px] border border-white/10 bg-[#0B1120]/80 px-6 py-9 sm:px-10 sm:py-12 lg:px-12 lg:py-14 overflow-hidden"
      >
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-medium text-cyan-300">
              {isEn
                ? 'Fluid Mechanics — Turbomachinery Workbench'
                : 'Mécanique des fluides — Atelier turbomachines'}
            </p>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.35rem] font-bold tracking-tight leading-[1.07] text-white">
              {isEn
                ? 'Precision engineering for every fluid system.'
                : 'La mécanique des fluides à précision instrumentale.'}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              {isEn
                ? 'Solve deterministic SI hydraulics, balance Hardy–Cross pipe networks, inspect 3D pumps, turbines and compressors and generate formal Courier PDF reports offline.'
                : 'Dimensionnez vos conduites SI, équilibrez vos réseaux Hardy–Cross, inspectez pompes, turbines et compresseurs en 3D et générez vos rapports PDF hors ligne depuis un espace épuré.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                type="button"
                onClick={() => onOpenCalculatorTool('head_loss')}
                className="min-h-[48px] px-6 rounded-[12px] bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold shadow-[0_0_24px_rgba(56,189,248,0.22)] cursor-pointer"
              >
                <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Open SI Solvers' : 'Ouvrir un calculateur SI'}</span>
              </MagneticButton>

              <a
                href="#fluidlab-capabilities"
                className="hover-feedback press min-h-[48px] px-5 rounded-[12px] border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 hover:bg-white/[0.08] text-slate-100 text-sm font-medium inline-flex items-center gap-2"
              >
                <span>{isEn ? 'Explore Capabilities' : 'Explorer les ateliers'}</span>
              </a>

              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className="hover-feedback press min-h-[44px] px-3 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-300 cursor-pointer"
              >
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'About' : 'À propos'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            {/* Concentric math: outer 20px, p-2 (8px) -> inner 12px */}
            <TiltCard
              maxTiltDeg={4.5}
              scale={1.01}
              className="rounded-[20px] border border-white/12 bg-[#07090E] p-2 shadow-[0_20px_60px_rgba(2,6,23,0.85)] space-y-2"
            >
              <div className="relative overflow-hidden rounded-[12px] aspect-[4/3] bg-[#07090E]">
                {heroImgError ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 p-6 text-center">
                    <Camera className="w-8 h-8 text-cyan-400" aria-hidden="true" />
                    <span className="text-sm font-medium text-slate-200">
                      {isEn ? HERO_MACHINE_PHOTO.titleEn : HERO_MACHINE_PHOTO.titleFr}
                    </span>
                  </div>
                ) : (
                  <img
                    src={resolveGalleryAssetUrl(HERO_MACHINE_PHOTO.localPath)}
                    alt={isEn ? HERO_MACHINE_PHOTO.captionEn : HERO_MACHINE_PHOTO.captionFr}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#07090E]/40 via-transparent to-cyan-500/10"
                />
              </div>

              <div className="px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-medium text-slate-200 truncate">
                  {isEn ? HERO_MACHINE_PHOTO.titleEn : HERO_MACHINE_PHOTO.titleFr}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={HERO_MACHINE_PHOTO.sourcePageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors"
                  >
                    <span>
                      {HERO_MACHINE_PHOTO.author} ({HERO_MACHINE_PHOTO.license})
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="#fluidlab-real-gallery"
                    className="text-cyan-300 hover:text-cyan-200 font-medium"
                  >
                    {isEn ? 'Photo gallery' : 'Photothèque'}
                  </a>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </SpotlightSurface>

      {/* 2. Verified Engineering Scope Strip */}
      <ScrollReveal>
        <section aria-label={isEn ? 'Technical scope' : 'Capacités scientifiques'}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[20px] overflow-hidden border border-white/10 bg-white/10">
            {metrics.map((metric) => (
              <div key={metric.label} className="bg-[#0B1120] p-6 sm:p-7 space-y-1.5">
                <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  {metric.value}
                </div>
                <div className="text-sm font-medium text-cyan-300">{metric.label}</div>
                <div className="text-xs text-slate-400">{metric.note}</div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 3. Core Engineering Workbenches */}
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
          spotlightColor="rgba(56, 189, 248, 0.13)"
          className="rounded-[24px]"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal key={pillar.id} delayMs={idx * 45}>
                  {/* Outer 20px, p-6 (24px) -> icon badge 10px */}
                  <TiltCard
                    maxTiltDeg={4.5}
                    onClick={() => onNavigate(pillar.id)}
                    role="button"
                    tabIndex={0}
                    ariaLabel={pillar.cta}
                    className="group h-full rounded-[20px] border border-white/10 hover:border-cyan-400/45 bg-[#0B1120]/90 p-6 sm:p-7 cursor-pointer flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="w-10 h-10 rounded-[10px] border border-white/12 bg-white/[0.04] flex items-center justify-center text-cyan-400 group-hover:border-cyan-400/40 group-hover:bg-cyan-400/10 transition-colors">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-display text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors">
                          {pillar.title}
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {pillar.description}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300">
                      <span>{pillar.cta}</span>
                      <ChevronRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </TiltCard>
                </ScrollReveal>
              );
            })}
          </div>
        </SpotlightSurface>
      </section>

      {/* 4. Real Engineering Photography Section */}
      <RealEquipmentGallerySection
        onNavigate={onNavigate}
        onOpenCalculatorTool={onOpenCalculatorTool}
      />

      {/* 5. Expandable Engineering FAQ + Direct Action Row (no extra closing card clutter) */}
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

          <div className="rounded-[20px] border border-white/10 bg-[#0B1120]/80 divide-y divide-white/10 overflow-hidden">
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
                        isOpen ? 'rotate-180 text-cyan-400' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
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
            className="min-h-[44px] px-5 rounded-[12px] bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold cursor-pointer"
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
