import { Component, ReactNode } from 'react';
import { NavSectionId } from '../components/layout/AppShell';

export const SECTION_SLUGS: Record<NavSectionId, string> = {
  dashboard: '/',
  datasets: '/donnees',
  pumps: '/pompes',
  turbines: '/turbines',
  compressors: '/compresseurs',
  models: '/modeles-3d',
  calculator: '/calculs',
  lab: '/banc-1d',
  networks: '/reseaux',
  library: '/bibliotheque',
  tp: '/rapports',
  history: '/projets',
  exercises: '/exercices',
  help: '/aide',
  settings: '/parametres',
};

export const SECTION_TITLES: Record<NavSectionId, string> = {
  dashboard: 'FLUIDLAB — Laboratoire numérique de mécanique des fluides',
  datasets: 'FLUIDLAB — Données expérimentales CSV/XLSX',
  pumps: 'FLUIDLAB — Pompes & Courbes H(Q)',
  turbines: 'FLUIDLAB — Turbines hydrauliques 3D & Euler',
  compressors: 'FLUIDLAB — Compresseurs 3D & Thermodynamique P–V / T–s',
  models: 'FLUIDLAB — Modèles 3D utilisateur (.glb) & Éclatement automatique',
  calculator: 'FLUIDLAB — Calculateurs scientifiques SI',
  lab: 'FLUIDLAB — Écoulement 1D & Moody',
  networks: 'FLUIDLAB — Solveur de réseaux Hardy–Cross',
  library: 'FLUIDLAB — Bibliothèque de mécanique des fluides',
  tp: 'FLUIDLAB — Rapports techniques & PDF',
  history: 'FLUIDLAB — Projets & Historique',
  exercises: 'FLUIDLAB — Exercices corrigés',
  help: 'FLUIDLAB — Aide & Tutoriel',
  settings: 'FLUIDLAB — Paramètres',
};

export function getSectionFromPathname(pathname: string): NavSectionId {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const stripped = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const normalized = (stripped || '/').replace(/\/+$/, '') || '/';
  const match = (Object.entries(SECTION_SLUGS) as Array<[NavSectionId, string]>).find(
    ([, slug]) => slug === normalized
  );
  return match ? match[0] : 'dashboard';
}

export function getPathForSection(section: NavSectionId): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const slug = SECTION_SLUGS[section] || '/';
  return `${base}${slug}` || '/';
}

export class ModuleErrorBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { resetKey: string; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Le module n’a pas pu s’afficher correctement
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Une mise à jour de ressource ou un incident de chargement est survenu. Rechargez la page pour réinitialiser le module.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white cursor-pointer"
          >
            Recharger FLUIDLAB
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
