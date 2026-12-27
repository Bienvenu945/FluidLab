import { useEffect, useRef, useState } from 'react';
import { ToastNotice } from '../components/layout/AppShell';
import {
  BibliographicSource,
  EngineeringProject,
  MeasurementDataset,
  PumpStudyRecord,
  SavedNetworkStudy,
} from '../core/models';
import { CalculationOutput } from '../physics/types';
import {
  clearIndexedDbWorkspace,
  loadWorkspaceFromIndexedDb,
  requestPersistentStorage,
  saveWorkspaceToIndexedDb,
} from '../services/storage/indexedDbStore';
import {
  createDefaultProject,
  ExerciseAttemptRecord,
  FluidLabSettings,
  FluidLabState,
  getActiveProject,
  LabSnapshotRecord,
  loadWorkspaceDetailed,
  resetWorkspaceState,
  sanitizeAndHydrateState,
  saveWorkspaceState,
  TpReportRecord,
  updateActiveProjectInState,
  WorkspaceLoadResult,
} from '../services/storage/localStore';

export interface CorruptedWorkspaceBackup {
  raw: string;
  reason: string;
}

export function useFluidLabWorkspace() {
  const initialLoadRef = useRef<WorkspaceLoadResult | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadWorkspaceDetailed();
  }
  const [workspace, setWorkspace] = useState<FluidLabState>(initialLoadRef.current.state);
  const [corruptedBackup, setCorruptedBackup] = useState<CorruptedWorkspaceBackup | null>(() =>
    initialLoadRef.current?.status === 'corrupted'
      ? {
          raw: initialLoadRef.current.rawCorrupted ?? '',
          reason:
            initialLoadRef.current.reason ??
            'Données locales illisibles ou corrompues.',
        }
      : null
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [idbReady, setIdbReady] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const tabIdRef = useRef(`tab_${Math.random().toString(36).slice(2, 10)}`);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const skipNextBroadcastRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const latestWorkspaceRef = useRef(workspace);
  latestWorkspaceRef.current = workspace;
  const corruptedRef = useRef(corruptedBackup);
  corruptedRef.current = corruptedBackup;

  const activeProject = getActiveProject(workspace);

  useEffect(() => {
    let active = true;
    void loadWorkspaceFromIndexedDb().then((res) => {
      if (!active) return;
      if (res.status === 'corrupted') {
        setCorruptedBackup((prev) =>
          prev ?? {
            raw: res.rawCorrupted ?? '',
            reason: res.reason ?? 'Données locales illisibles ou corrompues.',
          }
        );
        return;
      }
      skipNextBroadcastRef.current = true;
      setWorkspace(res.state);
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

  // Debounced persistence + unload flush + explicit error notification (suspended while corrupted recovery is active)
  useEffect(() => {
    if (corruptedBackup) return;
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
  }, [workspace, idbReady, corruptedBackup]);

  useEffect(() => {
    const flushOnLeave = () => {
      if (corruptedRef.current) return;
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

  const handleSaveCalculation = (calc: CalculationOutput) => {
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({
        ...proj,
        calculations: [calc, ...proj.calculations.filter((c) => c.id !== calc.id)].slice(0, 50),
      }))
    );
    showToast('success', `Calcul « ${calc.toolTitle} » enregistré dans « ${activeProject.name} ».`);
  };

  const handleDeleteCalculation = (id: string) => {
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
  };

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

  const handleSaveSnapshot = (snapshot: LabSnapshotRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      labSnapshots: [snapshot, ...prev.labSnapshots].slice(0, 50),
    }));
    showToast('success', `Relevé « ${snapshot.experimentTitle} » enregistré.`);
  };

  const handleDeleteSnapshot = (id: string) => {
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
  };

  const handleToggleLibraryRead = (id: string) => {
    setWorkspace((prev) => {
      const exists = prev.readLibraryIds.includes(id);
      const nextIds = exists
        ? prev.readLibraryIds.filter((x) => x !== id)
        : [...prev.readLibraryIds, id];
      return { ...prev, readLibraryIds: nextIds };
    });
  };

  const handleAddCustomSource = (src: BibliographicSource) => {
    setWorkspace((prev) => ({
      ...prev,
      customSources: [src, ...prev.customSources].slice(0, 50),
    }));
  };

  const handleDeleteCustomSource = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      customSources: prev.customSources.filter((s) => s.id !== id),
    }));
  };

  const handleRecordAttempt = (attempt: ExerciseAttemptRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      exerciseAttempts: [attempt, ...prev.exerciseAttempts].slice(0, 100),
    }));
  };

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

  const handleCreateProject = (
    name: string,
    author: string,
    affiliation: string,
    description: string
  ) => {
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

  const handleUpdateActiveProjectMeta = (
    patch: Partial<Pick<EngineeringProject, 'name' | 'author' | 'affiliation' | 'description'>>
  ) => {
    setWorkspace((prev) =>
      updateActiveProjectInState(prev, (proj) => ({ ...proj, ...patch }))
    );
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
    setCorruptedBackup(null);
    setWorkspace(empty);
    setIdbReady(true);
    showToast('info', 'Toutes les données locales (IndexedDB et cache) ont été effacées.');
  };

  const handleDownloadCorruptedBackup = () => {
    if (!corruptedBackup) return;
    const content =
      corruptedBackup.raw ||
      window.localStorage.getItem('fluidlab_workspace_corrupted_backup') ||
      window.localStorage.getItem('fluidlab_workspace_v2') ||
      '';
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluidlab_sauvegarde_brute_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('success', 'Sauvegarde brute téléchargée.');
  };

  const selectPumpStudyId = (id: string) => {
    setWorkspace((prev) => ({ ...prev, activePumpStudyId: id }));
  };

  return {
    workspace,
    activeProject,
    corruptedBackup,
    toast,
    dismissToast: () => setToast(null),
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
  };
}
