import { Box, Construction } from 'lucide-react';
import type { FluidFlow3DViewerProps } from './FluidFlow3DViewer';
import type { Pump3DViewerProps } from './Pump3DViewer';
import type { PumpFamily3DViewerProps } from './PumpFamily3DViewer';
import type { Turbine3DViewerProps } from './Turbine3DViewer';
import type { Compressor3DViewerProps } from './Compressor3DViewer';
import type { EfficiencyHill3DChartProps } from './EfficiencyHill3DChart';
import type { UniversalMachine3DViewerProps } from './UniversalMachine3DViewer';
import type { CustomGlb3DViewerProps } from './CustomGlb3DViewer';

export type { Pump3DMode } from './Pump3DViewer';
export type { PumpFamilyType } from './PumpFamily3DViewer';
export type { MachineViewerHandle } from './machine/MachineViewer';

interface DevelopmentPanelProps {
  height?: number;
  category: string;
  title: string;
  description: string;
}

/**
 * État explicite des visualisations 3D pendant leur remise en service.
 * Les composants et modèles d'origine restent dans le dépôt ; ce panneau
 * évite de présenter une scène inactive comme une simulation fonctionnelle.
 */
function DevelopmentPanel({
  height = 360,
  category,
  title,
  description,
}: DevelopmentPanelProps) {
  return (
    <section
      aria-label={`Visualisation 3D : ${title}`}
      className="relative isolate flex w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--separator)] bg-[var(--surface)] px-5 py-8 text-center"
      style={{
        minHeight: height,
        backgroundImage:
          'radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--tint) 12%, transparent), transparent 68%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(var(--separator) 1px, transparent 1px), linear-gradient(90deg, var(--separator) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(to bottom, black, transparent 82%)',
        }}
      />

      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--tint)]/25 bg-[var(--tint)]/10 text-[var(--tint)] shadow-sm">
        <Box aria-hidden="true" size={27} strokeWidth={1.6} />
      </div>

      <div className="flex max-w-xl flex-col items-center gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--label-2)]">
          {category}
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-[var(--label)] sm:text-xl">
          {title}
        </h3>
        <p className="max-w-lg text-sm leading-relaxed text-[var(--label-2)]">
          {description}
        </p>

        <span
          role="status"
          className="mt-2 inline-flex min-h-8 items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <Construction aria-hidden="true" size={14} />
          En cours de développement
        </span>
      </div>
    </section>
  );
}

export function LazyFluidFlow3DViewer(props: FluidFlow3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Mécanique des fluides"
      title="Visualisation de l'écoulement"
      description="La représentation tridimensionnelle de l'écoulement sera réactivée dans une prochaine version. Les outils de calcul et les résultats associés restent indépendants de cet affichage."
    />
  );
}

export function LazyPump3DViewer(props: Pump3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Visualisation 3D de la pompe"
      description="La scène de la pompe et ses interactions 3D sont conservées dans le projet. Leur remise en service est en préparation ; les analyses et calculs de pompe restent accessibles."
    />
  );
}

export function LazyPumpFamily3DViewer(props: PumpFamily3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Familles de pompes en 3D"
      description="Les représentations des différentes familles de pompes seront réactivées après vérification de leur affichage sur les appareils mobiles et de bureau."
    />
  );
}

export function LazyTurbine3DViewer(props: Turbine3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Visualisation 3D de la turbine"
      description="Les scènes et composants de visualisation des turbines sont conservés. Leur affichage interactif est en cours de préparation ; l'analyse hydraulique reste disponible."
    />
  );
}

export function LazyCompressor3DViewer(props: Compressor3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines thermiques"
      title="Visualisation 3D du compresseur"
      description="La scène interactive du compresseur sera remise en service après validation de ses performances et de son comportement sur les appareils pris en charge."
    />
  );
}

export function LazyEfficiencyHill3DChart(props: EfficiencyHill3DChartProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Analyse des performances"
      title="Carte de rendement tridimensionnelle"
      description="La visualisation 3D de la carte de rendement est temporairement indisponible. Les valeurs et analyses numériques ne dépendent pas de ce rendu."
    />
  );
}

export function LazyUniversalMachine3DViewer(props: UniversalMachine3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 400}
      category="Visualisation des machines"
      title="Explorateur 3D des composants"
      description="L'explorateur générique, les outils de sélection et les vues éclatées sont conservés dans le code. Leur réactivation fera l'objet d'une validation dédiée."
    />
  );
}

export function LazyCustomGlb3DViewer(props: CustomGlb3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 420}
      category="Modèles CAO importés"
      title="Aperçu du modèle 3D"
      description="Le rendu interactif des modèles importés est en préparation. L'import et la conservation locale des fichiers restent distincts de cette visualisation."
    />
  );
}
