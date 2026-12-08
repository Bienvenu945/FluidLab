import { lazy, Suspense, useEffect, useState } from 'react';
import {
  getPathForSection,
  getSectionFromPathname,
  ModuleErrorBoundary,
  SECTION_TITLES,
} from './app/routing';
import { AppShell, NavSectionId } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { MeasurementDataset, PumpStudyRecord } from './core/models';
import { LIBRARY_ENTRIES } from './data/formulas/libraryData';
import { DashboardView } from './features/dashboard/DashboardView';
import type { HelpTopicId } from './features/help/HelpTutorialView';
import type { LabExperimentId } from './features/simulations/VirtualLabView';
import { useFluidLabWorkspace } from './hooks/useFluidLabWorkspace';
import { CalculationOutput, CalculatorToolId } from './physics/types';
import { TpReportRecord } from './services/storage/localStore';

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
const TurbineAnalysisView = lazy(() =>
  import('./features/turbines/TurbineAnalysisView').then((m) => ({
    default: m.TurbineAnalysisView,
  }))
);
const SettingsView = lazy(() =>
  import('./features/settings/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const VirtualLabView = lazy(() =>
  import('./features/simulations/VirtualLabView').then((m) => ({ default: m.VirtualLabView }))
);

export default function App() {
  const {
    workspace,
    activeProject,
    toast,
    dismissToast,
    lastSavedAt,
    showToast,
    handleSaveCalculation,
    handleDeleteCalculation,
    handleSaveDataset,
    handleDeleteDataset,
    handleSavePumpStudy,
    handleDeletePumpStudy,
    selectPumpStudyId,
    handleSaveNetworkStudy,
    handleDeleteNetworkStudy,
    handleSaveSnapshot,
    handleDeleteSnapshot,
    handleToggleLibraryRead,
    handleAddCustomSource,
    handleDeleteCustomSource,
    handleRecordAttempt,
    handleSaveReport,
    handleDeleteReport,
    handleSelectProject,
    handleCreateProject,
    handleUpdateActiveProjectMeta,
    handleImportProject,
    handleDeleteProject,
    handleUpdateSettings,
    handleRestoreBackup,
    handleResetAll,
  } = useFluidLabWorkspace();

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
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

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

  const navigateToSection = (section: NavSectionId) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      const targetPath = getPathForSection(section);
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  const handleReloadCalculation = (calc: CalculationOutput) => {
    setActiveTool(calc.toolId);
    setReloadedCalculation(calc);
    navigateToSection('calculator');
    showToast('info', `Paramètres de « ${calc.toolTitle} » rechargés.`);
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

  const handleExportLabToTp = (draft: TpReportRecord) => {
    setSeededTpDraft(draft);
    navigateToSection('tp');
    showToast('info', 'Paramètres de l’expérience importés dans un nouveau rapport technique.');
  };

  const onResetAllData = () => {
    handleResetAll();
    setReloadedCalculation(null);
    setSeededTpDraft(null);
    setSeededPumpStudy(null);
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
      onDismissToast={dismissToast}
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
              onSaveDataset={(dataset: MeasurementDataset) => handleSaveDataset(dataset)}
              onDeleteDataset={handleDeleteDataset}
              onCreatePumpFromDataset={handleCreatePumpFromDataset}
            />
          )}

          {activeSection === 'pumps' && (
            <PumpAnalysisView
              studies={activeProject.pumpStudies}
              activeStudyId={workspace.activePumpStudyId}
              onSelectStudyId={selectPumpStudyId}
              onSaveStudy={handleSavePumpStudy}
              onDeleteStudy={handleDeletePumpStudy}
              settings={workspace.settings}
              onOpenHelp={() => openHelpTopic('pumps')}
              onSendToReport={handleSendPumpToReport}
            />
          )}

          {activeSection === 'turbines' && (
            <TurbineAnalysisView
              settings={workspace.settings}
              onOpenHelp={() => openHelpTopic('pumps')}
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
              onAddCustomSource={handleAddCustomSource}
              onDeleteCustomSource={handleDeleteCustomSource}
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
              onUpdateActiveProjectMeta={handleUpdateActiveProjectMeta}
              onImportProject={handleImportProject}
              onDeleteProject={handleDeleteProject}
              onReloadCalculation={handleReloadCalculation}
              onDeleteCalculation={handleDeleteCalculation}
              onDeleteSnapshot={handleDeleteSnapshot}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={workspace.settings}
              workspace={workspace}
              lastSavedAt={lastSavedAt}
              onUpdateSettings={handleUpdateSettings}
              onRestoreWorkspace={handleRestoreBackup}
              onResetAllData={onResetAllData}
            />
          )}
        </Suspense>
      </ModuleErrorBoundary>
    </AppShell>
  );
}
