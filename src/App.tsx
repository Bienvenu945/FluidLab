import { lazy, Suspense, useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  getPathForSection,
  getSectionFromPathname,
  ModuleErrorBoundary,
  SECTION_TITLES,
} from './app/routing';
import { AppShell, NavSectionId } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import type { PumpFamilyType } from './components/scientific/three/LazyThreeViewers';
import { MeasurementDataset, PumpStudyRecord } from './core/models';
import { LIBRARY_ENTRIES } from './data/formulas/libraryData';
import { DashboardView } from './features/dashboard/DashboardView';
import type { HelpTopicId } from './features/help/HelpTutorialView';
import type { ExercisesLearningTab } from './features/learning/ExercisesView';
import type { LibraryViewMode } from './features/library/LibraryView';
import type { LabExperimentId } from './features/simulations/VirtualLabView';
import { useFluidLabWorkspace } from './hooks/useFluidLabWorkspace';
import { I18nProvider } from './i18n/I18nContext';
import { scrollToPageTop } from './components/motion';
import { ModuleSkeletonFallback } from './components/ui/LoadingIndicators';
import type { CompressorType } from './physics/machines/compressors';
import type { TurbineType } from './physics/machines/turbines';
import type { PumpAnalysisOutput } from './physics/calculations/pumps';
import { CalculationOutput, CalculatorToolId, MachineDefinition } from './physics/types';
import { captureLocalUtmAttribution } from './services/analytics/localUtm';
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
const CompressorAnalysisView = lazy(() =>
  import('./features/compressors/CompressorAnalysisView').then((m) => ({
    default: m.CompressorAnalysisView,
  }))
);
const CustomModelsView = lazy(() =>
  import('./features/models/CustomModelsView').then((m) => ({ default: m.CustomModelsView }))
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
    corruptedBackup,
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
    handleDownloadCorruptedBackup,
  } = useFluidLabWorkspace();

  const [activeSection, setActiveSection] = useState<NavSectionId>(() =>
    typeof window !== 'undefined' ? getSectionFromPathname(window.location.pathname) : 'dashboard'
  );
  const [activeTool, setActiveTool] = useState<CalculatorToolId>('reynolds');
  const [activeExperiment, setActiveExperiment] = useState<LabExperimentId>('pipe_flow');
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>(LIBRARY_ENTRIES[0].id);
  const [helpTopic, setHelpTopic] = useState<HelpTopicId>('beginner');
  const [reloadedCalculation, setReloadedCalculation] = useState<CalculationOutput | null>(null);
  const [seededTpDraft, setSeededTpDraft] = useState<TpReportRecord | null>(null);
  const [seededPumpStudy, setSeededPumpStudy] = useState<PumpStudyRecord | null>(null);
  const [requestedExercisesTab, setRequestedExercisesTab] = useState<ExercisesLearningTab | null>(
    null
  );
  const [requestedPumpType, setRequestedPumpType] = useState<
    'centrifugal' | PumpFamilyType | null
  >(null);
  const [requestedTurbineType, setRequestedTurbineType] = useState<TurbineType | null>(null);
  const [requestedCompressorType, setRequestedCompressorType] = useState<CompressorType | null>(
    null
  );
  const [requestedCustomModelId, setRequestedCustomModelId] = useState<string | null>(null);
  const [requestedLibraryMode, setRequestedLibraryMode] = useState<LibraryViewMode | null>(null);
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
    captureLocalUtmAttribution();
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

  const isDarkTheme =
    workspace.settings.theme === 'system'
      ? typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      : workspace.settings.theme === 'dark';

  const handleToggleTheme = () => {
    handleUpdateSettings({
      ...workspace.settings,
      theme: isDarkTheme ? 'light' : 'dark',
    });
  };

  const navigateToSection = (section: NavSectionId) => {
    setActiveSection(section);
    scrollToPageTop(true);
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

  const handleSendPumpToReport = (
    study: PumpStudyRecord,
    captures?: { assembled?: string | null; exploded?: string | null },
    analysis?: PumpAnalysisOutput | null
  ) => {
    setSeededPumpStudy(study);
    setSeededTpDraft(null);
    if (analysis || captures?.assembled || captures?.exploded) {
      import('./features/laboratory/tpReportHelpers').then(({ buildPumpTechnicalReport }) => {
        const built = buildPumpTechnicalReport(study, workspace.settings, analysis);
        if (built.machineSnapshot && (captures?.assembled || captures?.exploded)) {
          built.machineSnapshot = {
            ...built.machineSnapshot,
            assembledImageDataUrl: captures.assembled ?? null,
            explodedImageDataUrl: captures.exploded ?? null,
          };
        }
        setSeededPumpStudy(null);
        setSeededTpDraft(built);
        navigateToSection('tp');
      });
      showToast(
        'info',
        captures?.assembled || captures?.exploded
          ? `Étude « ${study.name} » et captures 3D transmises au rapport PDF.`
          : `Étude « ${study.name} » transmise au générateur de rapports techniques.`
      );
      return;
    }
    navigateToSection('tp');
    showToast('info', `Étude « ${study.name} » transmise au générateur de rapports techniques.`);
  };

  const handleSendMachineDraftToReport = (draft: TpReportRecord) => {
    setSeededPumpStudy(null);
    setSeededTpDraft(draft);
    navigateToSection('tp');
    showToast('info', `Rapport « ${draft.title} » prêt pour export PDF Courier.`);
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

  const openLibraryGallery = () => {
    setRequestedLibraryMode('gallery');
    navigateToSection('library');
  };

  const openCatalogMachine = (machine: MachineDefinition) => {
    if (machine.family === 'pump') {
      const pType =
        machine.type === 'gear' || machine.type === 'piston' || machine.type === 'axial'
          ? machine.type
          : 'centrifugal';
      setRequestedPumpType(pType);
      navigateToSection('pumps');
      return;
    }
    if (machine.family === 'turbine') {
      const tType: TurbineType =
        machine.type === 'pelton' || machine.type === 'kaplan' ? machine.type : 'francis';
      setRequestedTurbineType(tType);
      navigateToSection('turbines');
      return;
    }
    const cType: CompressorType =
      machine.type === 'screw' || machine.type === 'centrifugal' ? machine.type : 'piston';
    setRequestedCompressorType(cType);
    navigateToSection('compressors');
  };

  const openCustomModel = (modelId: string) => {
    setRequestedCustomModelId(modelId);
    navigateToSection('models');
  };

  return (
    <MotionConfig reducedMotion="user">
    <I18nProvider locale={workspace.settings.locale ?? 'fr'}>
      <AppShell
        activeSection={activeSection}
        activeProjectName={activeProject.name}
        isDarkTheme={isDarkTheme}
        onToggleTheme={handleToggleTheme}
        onNavigate={navigateToSection}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onNotify={showToast}
        toast={toast}
        onDismissToast={dismissToast}
      >
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          activeProject={activeProject}
          theme={isDarkTheme ? 'dark' : 'light'}
          onToggleTheme={handleToggleTheme}
          onNavigate={navigateToSection}
          onOpenCalculator={openCalculatorTool}
          onOpenLabExperiment={openLabExperiment}
          onOpenLibraryEntry={openLibraryEntry}
          onOpenGallery={openLibraryGallery}
          onOpenCatalogMachine={openCatalogMachine}
          onOpenCustomModel={openCustomModel}
        />

        {corruptedBackup && (
          <div
            role="alert"
            className="mb-5 p-4 rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-100 space-y-2.5"
          >
            <div className="font-semibold text-sm">
              Récupération de sauvegarde locale — enregistrement automatique suspendu
            </div>
            <p className="leading-relaxed">
              {corruptedBackup.reason} Vos données brutes ont été préservées intactes pour éviter toute perte silencieuse.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadCorruptedBackup}
                className="px-3.5 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-medium cursor-pointer"
              >
                Télécharger la sauvegarde brute (.json)
              </button>
              <button
                type="button"
                onClick={onResetAllData}
                className="px-3.5 py-2 rounded-lg border border-amber-700/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-medium cursor-pointer"
              >
                Réinitialiser l’espace de travail
              </button>
            </div>
          </div>
        )}

      <ModuleErrorBoundary resetKey={activeSection}>
        <Suspense fallback={<ModuleSkeletonFallback />}>
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
          {activeSection === 'dashboard' && (
            <DashboardView
              state={workspace}
              onNavigate={navigateToSection}
              onOpenCalculatorTool={openCalculatorTool}
              onOpenLabExperiment={openLabExperiment}
              onOpenLibraryEntry={openLibraryEntry}
              onOpenHelpTopic={openHelpTopic}
              onOpenGallery={openLibraryGallery}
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
              requestedPumpType={requestedPumpType}
              onClearRequestedPumpType={() => setRequestedPumpType(null)}
              onSendToReport={handleSendPumpToReport}
            />
          )}

          {activeSection === 'turbines' && (
            <TurbineAnalysisView
              settings={workspace.settings}
              onOpenHelp={() => openHelpTopic('pumps')}
              requestedTurbineType={requestedTurbineType}
              onClearRequestedTurbineType={() => setRequestedTurbineType(null)}
              onSendToReport={handleSendMachineDraftToReport}
            />
          )}

          {activeSection === 'compressors' && (
            <CompressorAnalysisView
              settings={workspace.settings}
              onOpenHelp={() => openHelpTopic('pumps')}
              requestedCompressorType={requestedCompressorType}
              onClearRequestedCompressorType={() => setRequestedCompressorType(null)}
              onSendToReport={handleSendMachineDraftToReport}
            />
          )}

          {activeSection === 'models' && (
            <CustomModelsView
              settings={workspace.settings}
              requestedModelId={requestedCustomModelId}
              onClearRequestedModelId={() => setRequestedCustomModelId(null)}
              onSendToReport={handleSendMachineDraftToReport}
              onNotify={showToast}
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
              requestedViewMode={requestedLibraryMode}
              onClearRequestedViewMode={() => setRequestedLibraryMode(null)}
              onAddCustomSource={handleAddCustomSource}
              onDeleteCustomSource={handleDeleteCustomSource}
              onOpenCalculatorTool={openCalculatorTool}
              onOpenLabExperiment={openLabExperiment}
              onOpenPumpsModule={() => navigateToSection('pumps')}
              onNavigate={navigateToSection}
              onOpenHelpTopic={openHelpTopic}
              onOpenGuidedTp={() => {
                setRequestedExercisesTab('tp_guided');
                navigateToSection('exercises');
              }}
            />
          )}

          {activeSection === 'exercises' && (
            <ExercisesView
              attempts={workspace.exerciseAttempts}
              settings={workspace.settings}
              requestedTab={requestedExercisesTab}
              onClearRequestedTab={() => setRequestedExercisesTab(null)}
              onRecordAttempt={handleRecordAttempt}
              onOpenHelp={() => openHelpTopic('quickstart')}
              onNavigate={navigateToSection}
              onOpenLabExperiment={openLabExperiment}
              onOpenLibraryEntry={openLibraryEntry}
              onCreateTpFromScenario={handleSendMachineDraftToReport}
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
              onOpenPumpStudy={(studyId) => {
                selectPumpStudyId(studyId);
                navigateToSection('pumps');
              }}
              onOpenTpReport={(report) => {
                setSeededTpDraft(report);
                navigateToSection('tp');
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
              onResetAllData={onResetAllData}
              onNotify={showToast}
            />
          )}
          </motion.div>
        </Suspense>
      </ModuleErrorBoundary>
    </AppShell>
    </I18nProvider>
    </MotionConfig>
  );
}
