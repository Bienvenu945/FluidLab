import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { AppShell, NavSectionId, ToastNotice } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { EngineeringProject, MeasurementDataset, PumpStudyRecord, SavedNetworkStudy } from './core/models';
import { LIBRARY_ENTRIES } from './data/formulas/libraryData';
import { DashboardView } from './features/dashboard/DashboardView';
import type { LabExperimentId } from './features/simulations/VirtualLabView';
import type { HelpTopicId } from './features/help/HelpTutorialView';
import { CalculationOutput, CalculatorToolId } from './physics/types';

const HelpTutorialView = lazy(() =>
  import('./features/help/HelpTutorialView').then((m) => ({ default: m.HelpTutorialView }))
);
const CalculatorView = lazy(() =>
  import('./features/calculator/CalculatorView').then((m) => ({ default: m.CalculatorView }))
);
const DatasetsView = lazy(() =>
  import('./features/datasets/DatasetsView').then((m) => ({ default: m.DatasetsView }))
);
const HistoryView = lazy(() =>
  import('./features/history/HistoryView').then((m) => ({ default: m.HistoryView }))
);
const TpReportsView = lazy(() =>
  import('./features/laboratory/TpReportsView').then((m) => ({ default: m.TpReportsView }))
);
const ExercisesView = lazy(() =>
  import('./features/learning/ExercisesView').then((m) => ({ default: m.ExercisesView }))
);
const LibraryView = lazy(() =>
  import('./features/library/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const NetworkSolverView = lazy(() =>
  import('./features/networks/NetworkSolverView').then((m) => ({ default: m.NetworkSolverView }))
);
const PumpAnalysisView = lazy(() =>
  import('./features/pumps/PumpAnalysisView').then((m) => ({ default: m.PumpAnalysisView }))
);
const SettingsView = lazy(() =>
  import('./features/settings/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const VirtualLabView = lazy(() =>
  import('./features/simulations/VirtualLabView').then((m) => ({ default: m.VirtualLabView }))
);
import {
  clearIndexedDbWorkspace,
  loadWorkspaceFromIndexedDb,
  requestPersistentStorage,
  saveWorkspaceToIndexedDb,
} from './services/storage/indexedDbStore';
import {
  createDefaultProject,
  ExerciseAttemptRecord,
  FluidLabSettings,
  FluidLabState,
  getActiveProject,
  LabSnapshotRecord,
  loadWorkspaceState,
  resetWorkspaceState,
  sanitizeAndHydrateState,
  saveWorkspaceState,
  TpReportRecord,
  updateActiveProjectInState,
} from './services/storage/localStore';

const SECTION_SLUGS: Record<NavSectionId, string> = {
  dashboard: '/',
  datasets: '/donnees',
  pumps: '/pompes',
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

const SECTION_TITLES: Record<NavSectionId, string> = {
  dashboard: 'FLUIDLAB — Laboratoire numérique de mécanique des fluides',
  datasets: 'FLUIDLAB — Données expérimentales CSV/XLSX',
  pumps: 'FLUIDLAB — Pompes & Courbes H(Q)',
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

function getSectionFromPathname(pathname: string): NavSectionId {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const stripped = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const normalized = (stripped || '/').replace(/\/+$/, '') || '/';
  const match = (Object.entries(SECTION_SLUGS) as Array<[NavSectionId, string]>).find(
    ([, slug]) => slug === normalized
  );
  return match ? match[0] : 'dashboard';
}

function getPathForSection(section: NavSectionId): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const slug = SECTION_SLUGS[section] || '/';
  return `${base}${slug}` || '/';
}

class ModuleErrorBoundary extends Component<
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

export default function App() {
  const [workspace, setWorkspace] = useState<FluidLabState>(() => loadWorkspaceState());
  const [activeSection, setActiveSection] = useState<NavSectionId>(() =>
    typeof window !== 'undefined' ? getSectionFromPathname(window.location.pathname) : 'dashboard'
  );
  const [activeTool, setActiveTool] = useState<CalculatorToolId>('reynolds');
  const [activeExperiment, setActiveExperiment] = useState<LabExperimentId>('pipe_flow');
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>(LIBRARY_ENTRIES[0].id);
  const [helpTopic, setHelpTopic] = useState<HelpTopicId>('quickstart');
  const [reloadedCalculation, setReloadedCalculation] = useState<CalculationOutput | null>(null);
  const [seededTpDraft, setSeededTpDraft] = useState<TpReportRecord | null>(null);
  const [seededPumpStudy, setSeededPumpStudy] = useState<PumpStudyRecord | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [idbReady, setIdbReady] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const tabIdRef = useRef(`tab_${Math.random().toString(36).slice(2, 10)}`);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const skipNextBroadcastRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const latestWorkspaceRef = useRef(workspace);
  latestWorkspaceRef.current = workspace;

  const activeProject = getActiveProject(workspace);

  useEffect(() => {
    let active = true;
    void loadWorkspaceFromIndexedDb().then((stored) => {
      if (!active) return;
      skipNextBroadcastRef.current = true;
      setWorkspace(stored);
      setIdbReady(true);
    });
    void requestPersistentStorage();
    return () => {
      active = false;
    };
  }, []);

  // Theme auto-detection (system | light | dark)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = workspace.settings.theme;
      const shouldBeDark = t === 'dark' || (t === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [workspace.settings.theme]);

  // Dynamic document.title per active route
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = SECTION_TITLES[activeSection] || 'FLUIDLAB';
    }
  }, [activeSection]);

  useEffect(() => {
    const onPopState = () => {
      setActiveSection(getSectionFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Multi-tab BroadcastChannel sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('fluidlab_workspace_sync');
    broadcastRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ sender?: string; state?: unknown }>) => {
      if (!event.data || event.data.sender === tabIdRef.current) return;
      const hydrated = sanitizeAndHydrateState(event.data.state);
      if (hydrated) {
        skipNextBroadcastRef.current = true;
        setWorkspace(hydrated);
      }
    };
    return () => {
      channel.close();
      broadcastRef.current = null;
    };
  }, []);

  const showToast = (
    type: ToastNotice['type'],
    message: string,
    options?: { onUndo?: () => void }
  ) => {
    const id = `toast_${Date.now()}`;
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id, type, message, onUndo: options?.onUndo });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast((current) => (current?.id === id ? null : current));
      },
      options?.onUndo ? 6000 : 4500
    );
  };

  // Debounced persistence + unload flush + explicit error notification
  useEffect(() => {
    const persistNow = async (snapshot: FluidLabState) => {
      const lsRes = saveWorkspaceState(snapshot);
      const idbRes = idbReady ? await saveWorkspaceToIndexedDb(snapshot) : { ok: true };
      if (!lsRes.ok && !idbRes.ok) {
        showToast('error', lsRes.error || idbRes.error || 'Échec de sauvegarde locale.');
        return;
      }
      setLastSavedAt(new Date().toISOString());
      if (skipNextBroadcastRef.current) {
        skipNextBroadcastRef.current = false;
      } else {
        broadcastRef.current?.postMessage({ sender: tabIdRef.current, state: snapshot });
      }
    };

    const timer = window.setTimeout(() => {
      void persistNow(workspace);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [workspace, idbReady]);

  useEffect(() => {
    const flushOnLeave = () => {
      saveWorkspaceState(latestWorkspaceRef.current);
      if (idbReady) {
        void saveWorkspaceToIndexedDb(latestWorkspaceRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushOnLeave();
    };
    window.addEventListener('beforeunload', flushOnLeave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushOnLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [idbReady]);

  const navigateToSection = (section: NavSectionId) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      const targetPath = getPathForSection(section);
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  // Calculations (stored inside active project + synced to workspace.calculations)
  const handleSaveCalculation = (calc: CalculationOutput) => {
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        calculations: [calc, ...proj.calculations.filter((c) => c.id !== calc.id)].slice(0, 50),
      }))
    );
    showToast('success', `Calcul « ${calc.toolTitle} » enregistré dans « ${activeProject.name} ».`);
  };

  const handleReloadCalculation = (calc: CalculationOutput) => {
    setActiveTool(calc.toolId);
    setReloadedCalculation(calc);
    navigateToSection('calculator');
    showToast('info', `Paramètres de « ${calc.toolTitle} » rechargés.`);
  };

  // Datasets (CSV / XLSX / Manual tables)
  const handleSaveDataset = (dataset: MeasurementDataset) => {
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => {
        const exists = proj.datasets.some((d) => d.id === dataset.id);
        return {
          ...proj,
          datasets: exists
            ? proj.datasets.map((d) => (d.id === dataset.id ? dataset : d))
            : [dataset, ...proj.datasets].slice(0, 30),
        };
      })
    );
    showToast('success', `Jeu de données « ${dataset.name} » enregistré.`);
  };

  const handleDeleteDataset = (id: string) => {
    const removed = activeProject.datasets.find((d) => d.id === id);
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        datasets: proj.datasets.filter((d) => d.id !== id),
      }))
    );
    showToast(
      'info',
      'Jeu de données supprimé.',
      removed ? { onUndo: () => handleSaveDataset(removed) } : undefined
    );
  };

  // Pump Studies
  const handleSavePumpStudy = (study: PumpStudyRecord) => {
    setWorkspace((prev) => {
      const next = updateActiveProjectInState(prev, (proj) => {
        const exists = proj.pumpStudies.some((s) => s.id === study.id);
        return {
          ...proj,
          pumpStudies: exists
            ? proj.pumpStudies.map((s) => (s.id === study.id ? study : s))
            : [study, ...proj.pumpStudies].slice(0, 30),
        };
      });
      return { ...next, activePumpStudyId: study.id };
    });
    showToast('success', `Étude de pompe « ${study.name} » sauvegardée.`);
  };

  const handleDeletePumpStudy = (id: string) => {
    const removed = activeProject.pumpStudies.find((s) => s.id === id);
    setWorkspace((prev) => {
      const next = updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        pumpStudies: proj.pumpStudies.filter((s) => s.id !== id),
      }));
      const remaining = getActiveProject(next).pumpStudies;
      return {
        ...next,
        activePumpStudyId:
          prev.activePumpStudyId === id ? remaining[0]?.id ?? null : prev.activePumpStudyId,
      };
    });
    showToast(
      'info',
      'Étude de pompe supprimée.',
      removed ? { onUndo: () => handleSavePumpStudy(removed) } : undefined
    );
  };

  const handleCreatePumpFromDataset = (study: PumpStudyRecord) => {
    handleSavePumpStudy(study);
    navigateToSection('pumps');
  };

  const handleSendPumpToReport = (study: PumpStudyRecord) => {
    setSeededPumpStudy(study);
    navigateToSection('tp');
    showToast('info', `Étude « ${study.name} » transmise au générateur de rapports techniques.`);
  };

  // Meshed Pipe Network Studies
  const handleSaveNetworkStudy = (study: SavedNetworkStudy) => {
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => {
        const current = proj.networkStudies || [];
        const exists = current.some((n) => n.id === study.id);
        return {
          ...proj,
          networkStudies: exists
            ? current.map((n) => (n.id === study.id ? study : n))
            : [study, ...current].slice(0, 25),
        };
      })
    );
    showToast('success', `Réseau « ${study.name} » enregistré dans « ${activeProject.name} ».`);
  };

  const handleDeleteNetworkStudy = (id: string) => {
    const removed = (activeProject.networkStudies || []).find((n) => n.id === id);
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        networkStudies: (proj.networkStudies || []).filter((n) => n.id !== id),
      }))
    );
    showToast(
      'info',
      'Étude de réseau supprimée.',
      removed ? { onUndo: () => handleSaveNetworkStudy(removed) } : undefined
    );
  };

  // Lab snapshots & TP
  const handleSaveSnapshot = (snapshot: LabSnapshotRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      labSnapshots: [snapshot, ...prev.labSnapshots].slice(0, 50),
    }));
    showToast('success', `Relevé « ${snapshot.experimentTitle} » enregistré.`);
  };

  const handleExportLabToTp = (draft: TpReportRecord) => {
    setSeededTpDraft(draft);
    navigateToSection('tp');
    showToast('info', 'Paramètres de l’expérience importés dans un nouveau rapport technique.');
  };

  // Library
  const handleToggleLibraryRead = (id: string) => {
    setWorkspace((prev) => {
      const exists = prev.readLibraryIds.includes(id);
      const nextIds = exists
        ? prev.readLibraryIds.filter((x) => x !== id)
        : [...prev.readLibraryIds, id];
      return { ...prev, readLibraryIds: nextIds };
    });
  };

  const handleRecordAttempt = (attempt: ExerciseAttemptRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      exerciseAttempts: [attempt, ...prev.exerciseAttempts].slice(0, 100),
    }));
  };

  // Reports
  const handleSaveReport = (report: TpReportRecord) => {
    setWorkspace((prev) => {
      const exists = prev.tpReports.some((r) => r.id === report.id);
      const nextReports = exists
        ? prev.tpReports.map((r) => (r.id === report.id ? report : r))
        : [report, ...prev.tpReports];
      return { ...prev, tpReports: nextReports };
    });
    showToast('success', `Rapport « ${report.title} » sauvegardé.`);
  };

  const handleDeleteReport = (id: string) => {
    const removed = workspace.tpReports.find((r) => r.id === id);
    setWorkspace((prev) => ({
      ...prev,
      tpReports: prev.tpReports.filter((r) => r.id !== id),
    }));
    showToast(
      'info',
      'Rapport supprimé.',
      removed ? { onUndo: () => handleSaveReport(removed) } : undefined
    );
  };

  // Projects CRUD
  const handleSelectProject = (id: string) => {
    setWorkspace((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      if (!target) return prev;
      return {
        ...prev,
        activeProjectId: id,
        activePumpStudyId: target.pumpStudies[0]?.id ?? null,
        calculations: target.calculations,
      };
    });
    showToast('info', 'Projet actif changé.');
  };

  const handleCreateProject = (name: string, author: string, affiliation: string, description: string) => {
    const proj: EngineeringProject = {
      ...createDefaultProject(author),
      name,
      affiliation,
      description,
    };
    setWorkspace((prev) => ({
      ...prev,
      projects: [proj, ...prev.projects],
      activeProjectId: proj.id,
      activePumpStudyId: null,
      calculations: [],
    }));
    showToast('success', `Projet « ${name} » créé et activé.`);
  };

  const handleImportProject = (project: EngineeringProject) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
      activeProjectId: project.id,
      activePumpStudyId: project.pumpStudies[0]?.id ?? null,
      calculations: project.calculations,
    }));
    showToast('success', `Projet « ${project.name} » importé avec succès.`);
  };

  const handleDeleteProject = (id: string) => {
    const removed = workspace.projects.find((p) => p.id === id);
    setWorkspace((prev) => {
      if (prev.projects.length <= 1) return prev;
      const remaining = prev.projects.filter((p) => p.id !== id);
      const nextActive =
        prev.activeProjectId === id ? remaining[0] : getActiveProject(prev);
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActive.id,
        activePumpStudyId: nextActive.pumpStudies[0]?.id ?? null,
        calculations: nextActive.calculations,
      };
    });
    showToast(
      'info',
      'Projet supprimé.',
      removed && workspace.projects.length > 1
        ? {
            onUndo: () =>
              setWorkspace((prev) => ({
                ...prev,
                projects: [removed, ...prev.projects],
                activeProjectId: removed.id,
                activePumpStudyId: removed.pumpStudies[0]?.id ?? null,
                calculations: removed.calculations,
              })),
          }
        : undefined
    );
  };

  const handleUpdateSettings = (nextSettings: FluidLabSettings) => {
    setWorkspace((prev) => ({ ...prev, settings: nextSettings }));
    showToast('info', 'Paramètres mis à jour.');
  };

  const handleRestoreBackup = (restoredState: FluidLabState) => {
    setWorkspace(restoredState);
    showToast('success', 'Sauvegarde complète restaurée avec succès.');
  };

  const handleResetAll = () => {
    const empty = resetWorkspaceState();
    void clearIndexedDbWorkspace();
    setWorkspace(empty);
    setReloadedCalculation(null);
    setSeededTpDraft(null);
    setSeededPumpStudy(null);
    showToast('info', 'Toutes les données locales (IndexedDB et cache) ont été effacées.');
  };

  const openCalculatorTool = (toolId: CalculatorToolId) => {
    setActiveTool(toolId);
    navigateToSection('calculator');
  };

  const openLabExperiment = (expId: LabExperimentId) => {
    setActiveExperiment(expId);
    navigateToSection('lab');
  };

  const openLibraryEntry = (entryId: string) => {
    setSelectedLibraryId(entryId);
    navigateToSection('library');
  };

  const openHelpTopic = (topic: HelpTopicId = 'quickstart') => {
    setHelpTopic(topic);
    navigateToSection('help');
  };

  return (
    <AppShell
      activeSection={activeSection}
      activeProjectName={activeProject.name}
      onNavigate={navigateToSection}
      onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      toast={toast}
      onDismissToast={() => setToast(null)}
    >
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        activeProject={activeProject}
        theme={
          workspace.settings.theme === 'system'
            ? typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
              ? 'dark'
              : 'light'
            : workspace.settings.theme
        }
        onToggleTheme={() => {
          const currentlyDark =
            typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
          handleUpdateSettings({
            ...workspace.settings,
            theme: currentlyDark ? 'light' : 'dark',
          });
        }}
        onNavigate={navigateToSection}
        onOpenCalculator={openCalculatorTool}
        onOpenLabExperiment={openLabExperiment}
        onOpenLibraryEntry={openLibraryEntry}
      />

      <ModuleErrorBoundary resetKey={activeSection}>
        <Suspense
          fallback={
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
              Chargement du module d’ingénierie…
            </div>
          }
        >
        {activeSection === 'dashboard' && (
          <DashboardView
            state={workspace}
            onNavigate={navigateToSection}
            onOpenCalculatorTool={openCalculatorTool}
            onOpenLabExperiment={openLabExperiment}
            onOpenLibraryEntry={openLibraryEntry}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          />
        )}

        {activeSection === 'datasets' && (
          <DatasetsView
            datasets={activeProject.datasets}
            settings={workspace.settings}
            onSaveDataset={handleSaveDataset}
            onDeleteDataset={handleDeleteDataset}
            onCreatePumpFromDataset={handleCreatePumpFromDataset}
          />
        )}

        {activeSection === 'pumps' && (
          <PumpAnalysisView
            studies={activeProject.pumpStudies}
            activeStudyId={workspace.activePumpStudyId}
            onSelectStudyId={(id) =>
              setWorkspace((prev) => ({ ...prev, activePumpStudyId: id }))
            }
            onSaveStudy={handleSavePumpStudy}
            onDeleteStudy={handleDeletePumpStudy}
            settings={workspace.settings}
            onOpenHelp={() => openHelpTopic('pumps')}
            onSendToReport={handleSendPumpToReport}
          />
        )}

        {activeSection === 'calculator' && (
          <CalculatorView
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            reloadedCalculation={reloadedCalculation}
            onClearReloaded={() => setReloadedCalculation(null)}
            settings={workspace.settings}
            onSaveCalculation={handleSaveCalculation}
            onOpenHelp={() => openHelpTopic('calculators')}
          />
        )}

        {activeSection === 'lab' && (
          <VirtualLabView
            activeExperiment={activeExperiment}
            onSelectExperiment={setActiveExperiment}
            settings={workspace.settings}
            onSaveSnapshot={handleSaveSnapshot}
            onOpenHelp={() => openHelpTopic('lab')}
            onExportToTp={handleExportLabToTp}
          />
        )}

        {activeSection === 'networks' && (
          <NetworkSolverView
            savedNetworks={activeProject.networkStudies || []}
            settings={workspace.settings}
            onSaveNetwork={handleSaveNetworkStudy}
            onDeleteNetwork={handleDeleteNetworkStudy}
          />
        )}

        {activeSection === 'library' && (
          <LibraryView
            selectedEntryId={selectedLibraryId}
            onSelectEntryId={setSelectedLibraryId}
            readLibraryIds={workspace.readLibraryIds}
            onToggleRead={handleToggleLibraryRead}
            customSources={workspace.customSources}
            activeProject={activeProject}
            onAddCustomSource={(src) =>
              setWorkspace((prev) => ({
                ...prev,
                customSources: [src, ...prev.customSources].slice(0, 50),
              }))
            }
            onDeleteCustomSource={(id) =>
              setWorkspace((prev) => ({
                ...prev,
                customSources: prev.customSources.filter((s) => s.id !== id),
              }))
            }
            onOpenCalculatorTool={openCalculatorTool}
            onOpenLabExperiment={openLabExperiment}
            onOpenPumpsModule={() => navigateToSection('pumps')}
          />
        )}

        {activeSection === 'exercises' && (
          <ExercisesView
            attempts={workspace.exerciseAttempts}
            settings={workspace.settings}
            onRecordAttempt={handleRecordAttempt}
            onOpenHelp={() => openHelpTopic('quickstart')}
          />
        )}

        {activeSection === 'help' && (
          <HelpTutorialView
            activeTopic={helpTopic}
            onSelectTopic={setHelpTopic}
            onNavigate={navigateToSection}
            onOpenCalculator={openCalculatorTool}
            onOpenLabExperiment={openLabExperiment}
          />
        )}

        {activeSection === 'tp' && (
          <TpReportsView
            reports={workspace.tpReports}
            seededDraft={seededTpDraft}
            onClearSeededDraft={() => setSeededTpDraft(null)}
            seededPumpStudy={seededPumpStudy}
            onClearSeededPumpStudy={() => setSeededPumpStudy(null)}
            settings={workspace.settings}
            onSaveReport={handleSaveReport}
            onDeleteReport={handleDeleteReport}
          />
        )}

        {activeSection === 'history' && (
          <HistoryView
            state={workspace}
            onSelectProject={handleSelectProject}
            onCreateProject={handleCreateProject}
            onUpdateActiveProjectMeta={(patch) =>
              setWorkspace((prev) =>
                updateActiveProjectInState(prev, (proj) => ({ ...proj, ...patch }))
              )
            }
            onImportProject={handleImportProject}
            onDeleteProject={handleDeleteProject}
            onReloadCalculation={handleReloadCalculation}
            onDeleteCalculation={(id) => {
              const removed = activeProject.calculations.find((c) => c.id === id);
              setWorkspace((prev) =>
                updateActiveProjectInState(prev, (proj) => ({
                  ...proj,
                  calculations: proj.calculations.filter((c) => c.id !== id),
                }))
              );
              showToast(
                'info',
                'Calcul supprimé.',
                removed
                  ? {
                      onUndo: () =>
                        setWorkspace((prev) =>
                          updateActiveProjectInState(prev, (proj) => ({
                            ...proj,
                            calculations: [removed, ...proj.calculations].slice(0, 50),
                          }))
                        ),
                    }
                  : undefined
              );
            }}
            onDeleteSnapshot={(id) => {
              const removed = workspace.labSnapshots.find((s) => s.id === id);
              setWorkspace((prev) => ({
                ...prev,
                labSnapshots: prev.labSnapshots.filter((s) => s.id !== id),
              }));
              showToast(
                'info',
                'Relevé supprimé.',
                removed
                  ? {
                      onUndo: () =>
                        setWorkspace((prev) => ({
                          ...prev,
                          labSnapshots: [removed, ...prev.labSnapshots].slice(0, 50),
                        })),
                    }
                  : undefined
              );
            }}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            settings={workspace.settings}
            workspace={workspace}
            lastSavedAt={lastSavedAt}
            onUpdateSettings={handleUpdateSettings}
            onRestoreWorkspace={handleRestoreBackup}
            onResetAllData={handleResetAll}
          />
        )}
        </Suspense>
      </ModuleErrorBoundary>
    </AppShell>
  );
}
