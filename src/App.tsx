import { lazy, Suspense, useEffect, useState } from 'react';
import { AppShell, NavSectionId, ToastNotice } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { EngineeringProject, MeasurementDataset, PumpStudyRecord, SavedNetworkStudy } from './core/models';
import { LIBRARY_ENTRIES } from './data/formulas/libraryData';
import { DashboardView } from './features/dashboard/DashboardView';
import type { LabExperimentId } from './features/simulations/VirtualLabView';
import { CalculationOutput, CalculatorToolId } from './physics/types';

const AssistantView = lazy(() =>
  import('./features/assistant/AssistantView').then((m) => ({ default: m.AssistantView }))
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
import { TutorContext } from './services/ai/tutorClient';
import {
  clearIndexedDbWorkspace,
  loadWorkspaceFromIndexedDb,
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
  assistant: '/assistant',
  settings: '/parametres',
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

export default function App() {
  const [workspace, setWorkspace] = useState<FluidLabState>(() => loadWorkspaceState());
  const [activeSection, setActiveSection] = useState<NavSectionId>(() =>
    typeof window !== 'undefined' ? getSectionFromPathname(window.location.pathname) : 'dashboard'
  );
  const [activeTool, setActiveTool] = useState<CalculatorToolId>('reynolds');
  const [activeExperiment, setActiveExperiment] = useState<LabExperimentId>('pipe_flow');
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>(LIBRARY_ENTRIES[0].id);
  const [tutorContext, setTutorContext] = useState<TutorContext | null>(null);
  const [reloadedCalculation, setReloadedCalculation] = useState<CalculationOutput | null>(null);
  const [seededTpDraft, setSeededTpDraft] = useState<TpReportRecord | null>(null);
  const [seededPumpStudy, setSeededPumpStudy] = useState<PumpStudyRecord | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [idbReady, setIdbReady] = useState(false);

  const activeProject = getActiveProject(workspace);

  useEffect(() => {
    let active = true;
    void loadWorkspaceFromIndexedDb().then((stored) => {
      if (!active) return;
      setWorkspace(stored);
      setIdbReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (workspace.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [workspace.settings.theme]);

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

  const navigateToSection = (section: NavSectionId) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      const targetPath = getPathForSection(section);
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  useEffect(() => {
    saveWorkspaceState(workspace);
    if (idbReady) {
      void saveWorkspaceToIndexedDb(workspace);
    }
  }, [workspace, idbReady]);

  const showToast = (type: ToastNotice['type'], message: string) => {
    const id = `toast_${Date.now()}`;
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 4500);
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
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        datasets: proj.datasets.filter((d) => d.id !== id),
      }))
    );
    showToast('info', 'Jeu de données supprimé du projet.');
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
    showToast('info', 'Étude de pompe supprimée.');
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
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        networkStudies: (proj.networkStudies || []).filter((n) => n.id !== id),
      }))
    );
    showToast('info', 'Étude de réseau supprimée.');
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
    setWorkspace((prev) => ({
      ...prev,
      tpReports: prev.tpReports.filter((r) => r.id !== id),
    }));
    showToast('info', 'Rapport supprimé.');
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
    showToast('info', 'Projet supprimé.');
  };

  const handleUpdateSettings = (nextSettings: FluidLabSettings) => {
    setWorkspace((prev) => ({ ...prev, settings: nextSettings }));
    showToast('info', 'Paramètres mis à jour.');
  };

  const handleResetAll = () => {
    const empty = resetWorkspaceState();
    void clearIndexedDbWorkspace();
    setWorkspace(empty);
    setTutorContext(null);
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

  const openTutorWithContext = (ctx: TutorContext) => {
    setTutorContext(ctx);
    navigateToSection('assistant');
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
        theme={workspace.settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({
            ...workspace.settings,
            theme: workspace.settings.theme === 'dark' ? 'light' : 'dark',
          })
        }
        onNavigate={navigateToSection}
        onOpenCalculator={openCalculatorTool}
        onOpenLabExperiment={openLabExperiment}
        onOpenLibraryEntry={openLibraryEntry}
      />

      <Suspense
        fallback={
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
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
            onAskTutor={openTutorWithContext}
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
            onAskTutor={openTutorWithContext}
          />
        )}

        {activeSection === 'lab' && (
          <VirtualLabView
            activeExperiment={activeExperiment}
            onSelectExperiment={setActiveExperiment}
            settings={workspace.settings}
            onSaveSnapshot={handleSaveSnapshot}
            onAskTutor={openTutorWithContext}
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
            onAskTutor={openTutorWithContext}
          />
        )}

        {activeSection === 'assistant' && (
          <AssistantView
            activeContext={tutorContext}
            activeProject={activeProject}
            customSources={workspace.customSources}
            onClearContext={() => setTutorContext(null)}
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
            onDeleteCalculation={(id) =>
              setWorkspace((prev) =>
                updateActiveProjectInState(prev, (proj) => ({
                  ...proj,
                  calculations: proj.calculations.filter((c) => c.id !== id),
                }))
              )
            }
            onDeleteSnapshot={(id) =>
              setWorkspace((prev) => ({
                ...prev,
                labSnapshots: prev.labSnapshots.filter((s) => s.id !== id),
              }))
            }
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            settings={workspace.settings}
            onUpdateSettings={handleUpdateSettings}
            onResetAllData={handleResetAll}
          />
        )}
      </Suspense>
    </AppShell>
  );
}
