import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { NavSectionId } from '../../components/layout/AppShell';
import { useI18n } from '../../i18n/I18nContext';
import type { CalculatorToolId } from '../../physics/types';
import type { FluidLabState } from '../../services/storage/localStore';
import type { HelpTopicId } from '../help/HelpTutorialView';
import { DashboardHero } from './DashboardHero';
import { DashboardRecentWork } from './DashboardRecentWork';

const DashboardAboutModal = lazy(() =>
  import('./DashboardAboutModal').then((m) => ({ default: m.DashboardAboutModal }))
);

interface DashboardViewProps {
  state: FluidLabState;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi') => void;
  onOpenLibraryEntry: (entryId: string) => void;
  onOpenHelpTopic?: (topic: HelpTopicId) => void;
  onOpenGallery?: () => void;
  onOpenCommandPalette?: () => void;
}

export function DashboardView({
  state,
  onNavigate,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenHelpTopic,
  onOpenGallery,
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

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0],
    [state.projects, state.activeProjectId]
  );

  return (
    <div className="space-y-12 pb-6">
      <DashboardHero
        isEn={isEn}
        onNavigate={onNavigate}
        onOpenCalculatorTool={onOpenCalculatorTool}
        onOpenLabExperiment={onOpenLabExperiment}
        onOpenHelpTopic={onOpenHelpTopic}
        onOpenGallery={onOpenGallery}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenAbout={() => setShowAbout(true)}
      />

      <DashboardRecentWork
        state={state}
        activeProject={activeProject}
        isEn={isEn}
        onNavigate={onNavigate}
        onOpenCalculatorTool={onOpenCalculatorTool}
      />

      {showAbout && (
        <Suspense fallback={null}>
          <DashboardAboutModal onClose={() => setShowAbout(false)} />
        </Suspense>
      )}
    </div>
  );
}
