import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  FileSpreadsheet,
  Gauge,
  Info,
  Network,
  Search,
} from 'lucide-react';
import heroTurbineImg from '../../assets/images/fluidlab_hero_turbine_1796754875575.jpg';
import { NavSectionId } from '../../components/layout/AppShell';
import {
  MagneticButton,
  ScrollReveal,
  SpotlightSurface,
  TiltCard,
} from '../../components/motion';
import { useI18n } from '../../i18n/I18nContext';
import { CalculatorToolId } from '../../physics/types';
import { FluidLabState } from '../../services/storage/localStore';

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
            'Centrifugal pumps, Pelton/Francis/Kaplan turbines and compressors with Euler triangles, cavitation limits and live WebGL inspection.',
          cta: 'Open Pumps & Machines',
          icon: Gauge,
        },
        {
          id: 'networks',
          title: 'SI Solvers & Hardy–Cross',
          description:
            'Twelve deterministic SI fluid models, Darcy–Weisbach friction, ISO 5167 metering and balanced multi-loop pipe networks.',
          cta: 'Open Pipe Networks',
          icon: Network,
        },
        {
          id: 'models',
          title: 'Custom .glb CAD & Auto-Explode',
          description:
            'Drop binary glTF assemblies offline into IndexedDB with automatic radial or axial exploded views and clean BOM generation.',
          cta: 'Open 3D Models',
          icon: Box,
        },
        {
          id: 'tp',
          title: 'Courier PDF Engineering Reports',
          description:
            'Turn pump curves, 3D snapshots and laboratory datasets into formal offline PDF reports ready for academic or studio review.',
          cta: 'Open Technical Reports',
          icon: FileSpreadsheet,
        },
      ]
    : [
        {
          id: 'pumps',
          title: 'Turbomachines & Pompes 3D',
          description:
            'Pompes rotodynamiques, turbines Pelton, Francis et Kaplan et compresseurs avec triangles d’Euler, NPSH et inspection WebGL.',
          cta: 'Ouvrir Pompes & Machines',
          icon: Gauge,
        },
        {
          id: 'networks',
          title: 'Solveurs SI & Réseaux Maillés',
          description:
            'Douze modèles SI déterministes, perte de charge Colebrook, ISO 5167 et équilibrage complet de boucles Hardy–Cross.',
          cta: 'Ouvrir Réseaux de conduites',
          icon: Network,
        },
        {
          id: 'models',
          title: 'Modèles CAO .glb & Éclatement Auto',
          description:
            'Importez vos assemblages glTF hors ligne dans IndexedDB avec éclatement radial ou axial et nomenclature exportable.',
          cta: 'Ouvrir Modèles 3D',
          icon: Box,
        },
        {
          id: 'tp',
          title: 'Rapports PDF Scientifiques Courier',
          description:
            'Convertissez courbes H(Q), captures 3D éclatées et mesures expérimentales en rapports structurés prêts pour l’impression.',
          cta: 'Ouvrir Rapports techniques',
          icon: FileSpreadsheet,
        },
      ];

  const metrics = isEn
    ? [
        { value: '12', label: 'Deterministic SI Models', note: 'Colebrook, Bernoulli, ISO 5167' },
        { value: '10+', label: 'Interactive 3D Machines', note: 'Pumps, Turbines & Compressors' },
        { value: '100%', label: 'Offline IndexedDB Engine', note: 'Custom .glb, CSV & XLSX' },
        { value: 'PDF', label: 'Courier Lab Reports', note: 'Logo, curves & BOM snapshots' },
      ]
    : [
        { value: '12', label: 'Modèles SI déterministes', note: 'Colebrook, Bernoulli, ISO 5167' },
        { value: '10+', label: 'Machines 3D interactives', note: 'Pompes, Turbines & Compresseurs' },
        { value: '100 %', label: 'Moteur hors ligne IndexedDB', note: 'Import .glb, CSV & XLSX' },
        { value: 'PDF', label: 'Rapports techniques Courier', note: 'Logo, courbes & vues 3D' },
      ];

  return (
    <div className="space-y-24 pb-12">
      {/* 1. Futuristic Minimalist Hero Stage */}
      <SpotlightSurface
        radiusPx={620}
        spotlightColor="rgba(56, 189, 248, 0.13)"
        className="relative rounded-3xl border border-white/10 bg-[#0B1120]/70 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-7">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-cyan-400">
              {isEn
                ? 'Fluid Mechanics · Turbomachinery Workbench'
                : 'Mécanique des Fluides · Atelier Turbomachines'}
            </p>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.5rem] font-bold tracking-tight leading-[1.06] text-white">
              {isEn
                ? 'Precision engineering for every fluid system.'
                : 'La mécanique des fluides à précision instrumentale.'}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              {isEn
                ? 'Explore interactive 3D pumps, turbines and compressors, balance Hardy–Cross pipe networks and author offline Courier PDF reports from a single distraction-free workspace.'
                : 'Dimensionnez vos conduites SI, équilibrez vos réseaux Hardy–Cross, inspectez pompes, turbines et compresseurs en 3D et générez vos rapports PDF hors ligne depuis un espace épuré.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                type="button"
                onClick={() => onOpenCalculatorTool('head_loss')}
                className="min-h-[48px] px-6 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold shadow-[0_0_28px_rgba(56,189,248,0.28)] cursor-pointer"
              >
                <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Open SI Solvers' : 'Ouvrir un calculateur SI'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </MagneticButton>

              <a
                href="#fluidlab-capabilities"
                className="hover-feedback press min-h-[48px] px-5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 hover:bg-white/[0.08] text-slate-100 text-sm font-medium inline-flex items-center gap-2"
              >
                <span>{isEn ? 'Explore Capabilities' : 'Explorer les domaines'}</span>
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
            <TiltCard
              maxTiltDeg={5}
              scale={1.01}
              className="rounded-2xl border border-white/12 bg-[#07090E] p-2 shadow-[0_24px_70px_rgba(2,6,23,0.85)]"
            >
              <div className="relative overflow-hidden rounded-xl aspect-video bg-[#07090E]">
                <img
                  src={heroTurbineImg}
                  alt={
                    isEn
                      ? 'Cutaway metallic centrifugal pump and Francis turbine assembly with cyan streamlines'
                      : 'Coupe d’ingénierie d’une turbomachine hydraulique avec veines fluides lumineuses'
                  }
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#07090E]/55 via-transparent to-cyan-500/10"
                />
              </div>
            </TiltCard>
          </div>
        </div>
      </SpotlightSurface>

      {/* 2. Quantitative Engineering Scope */}
      <ScrollReveal>
        <section aria-label={isEn ? 'Technical scope' : 'Capacités scientifiques'}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-white/10 bg-white/10">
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

      {/* 3. Four Core Pillars with Cursor Spotlight & Interactive Tilt Cards */}
      <section id="fluidlab-capabilities" className="scroll-mt-24 space-y-8">
        <ScrollReveal>
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-400">
              {isEn ? 'Modular Architecture' : 'Navigation par ateliers'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isEn
                ? 'Launch any engineering workbench from the top menu or below.'
                : 'Accédez à chaque atelier depuis le menu supérieur ou ci-dessous.'}
            </h2>
          </div>
        </ScrollReveal>

        <SpotlightSurface
          radiusPx={520}
          spotlightColor="rgba(56, 189, 248, 0.14)"
          className="rounded-3xl"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal key={pillar.id} delayMs={idx * 70}>
                  <TiltCard
                    maxTiltDeg={5.5}
                    onClick={() => onNavigate(pillar.id)}
                    role="button"
                    tabIndex={0}
                    ariaLabel={pillar.cta}
                    className="group h-full rounded-2xl border border-white/10 hover:border-cyan-400/45 bg-[#0B1120]/90 p-6 sm:p-7 cursor-pointer flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="w-10 h-10 rounded-xl border border-white/12 bg-white/[0.04] flex items-center justify-center text-cyan-400 group-hover:border-cyan-400/40 group-hover:bg-cyan-400/10 transition-colors">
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

                    <div className="inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
                      <span>{pillar.cta}</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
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

      {/* 4. Minimalist Closing Action */}
      <ScrollReveal>
        <SpotlightSurface
          radiusPx={460}
          spotlightColor="rgba(56, 189, 248, 0.12)"
          className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#0F172A]/90 to-[#07090E] p-8 sm:p-10"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                {isEn ? 'Ready to run your next hydraulic study?' : 'Prêt pour votre prochaine étude hydraulique ?'}
              </h2>
              <p className="text-sm text-slate-300">
                {isEn
                  ? 'Use the top dropdown menus or press Ctrl+K anytime to jump directly to a formula, turbine or pipe network.'
                  : 'Utilisez les menus déroulants en haut de l’écran ou appuyez sur Ctrl+K à tout moment pour ouvrir un outil, une turbine ou un réseau.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="hover-feedback press min-h-[46px] px-4 rounded-xl border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 text-sm font-medium text-slate-100 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  <span>{isEn ? 'Quick Index' : 'Index rapide'}</span>
                  <kbd className="font-mono text-[11px] text-slate-400">Ctrl+K</kbd>
                </button>
              )}

              <MagneticButton
                type="button"
                onClick={() => onNavigate('turbines')}
                className="min-h-[46px] px-5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold cursor-pointer"
              >
                <span>{isEn ? 'Inspect 3D Turbines' : 'Inspecter les Turbines 3D'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>
        </SpotlightSurface>
      </ScrollReveal>

      {showAbout && (
        <Suspense fallback={null}>
          <DashboardAboutModal onClose={() => setShowAbout(false)} />
        </Suspense>
      )}
    </div>
  );
}
