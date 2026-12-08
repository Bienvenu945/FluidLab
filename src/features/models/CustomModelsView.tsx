import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Download,
  FileSpreadsheet,
  FolderUp,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { MachineFamily, MachinePart } from '../../physics/types';
import {
  buildMachineBomRows,
  exportBomToCsv,
  exportBomToXlsx,
} from '../../services/export/bomExport';
import {
  AutoExplodeStrategy,
  CustomGlbModelRecord,
  deleteCustomGlbModel,
  exportCustomMachineConfigJson,
  getCustomGlbBuffer,
  listCustomGlbModels,
  parseCustomMachineConfigJson,
  saveCustomGlbModel,
  subscribeCustomGlbUpdates,
  updateCustomGlbMetadata,
} from '../../services/storage/customGlbStore';
import { FluidLabSettings, TpReportRecord } from '../../services/storage/localStore';
import {
  LazyCustomGlb3DViewer,
  MachineViewerHandle,
} from '../../components/scientific/three/LazyThreeViewers';
import { buildCustomMachineTechnicalReport } from '../laboratory/tpReportHelpers';
import { CustomModelPartsEditor } from './CustomModelPartsEditor';
import { CustomModelsSidebar } from './CustomModelsSidebar';

interface CustomModelsViewProps {
  settings: FluidLabSettings;
  requestedModelId?: string | null;
  onClearRequestedModelId?: () => void;
  onSendToReport?: (draft: TpReportRecord) => void;
  onNotify?: (type: 'success' | 'info' | 'error', message: string) => void;
}

const STRATEGY_LABELS: Record<AutoExplodeStrategy, string> = {
  auto: 'Automatique (détection forme & axe)',
  radial: 'Radial (centrifuge depuis centroïde)',
  axial_z: 'Axial sur Z (arbre / turbine / bride)',
  axial_y: 'Axial sur Y (vertical)',
};

export function CustomModelsView({
  settings,
  requestedModelId,
  onClearRequestedModelId,
  onSendToReport,
  onNotify,
}: CustomModelsViewProps) {
  const t = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const viewerRef = useRef<MachineViewerHandle | null>(null);

  const [models, setModels] = useState<CustomGlbModelRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeBuffer, setActiveBuffer] = useState<ArrayBuffer | null>(null);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshCatalog = async (preferId?: string | null) => {
    const list = await listCustomGlbModels();
    setModels(list);
    setActiveId((prev) => {
      if (preferId && list.some((m) => m.id === preferId)) return preferId;
      if (prev && list.some((m) => m.id === prev)) return prev;
      return list[0]?.id ?? null;
    });
  };

  useEffect(() => {
    void refreshCatalog(requestedModelId);
    const unsub = subscribeCustomGlbUpdates(() => {
      void refreshCatalog();
    });
    return unsub;
  }, [requestedModelId]);

  useEffect(() => {
    if (requestedModelId) {
      setActiveId(requestedModelId);
      onClearRequestedModelId?.();
    }
  }, [requestedModelId, onClearRequestedModelId]);

  const activeModel = models.find((m) => m.id === activeId) ?? models[0] ?? null;

  useEffect(() => {
    let cancelled = false;
    if (!activeModel) {
      setActiveBuffer(null);
      return;
    }
    void getCustomGlbBuffer(activeModel.id).then((buf) => {
      if (!cancelled) {
        setActiveBuffer(buf);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeModel?.id]);

  const processGlbFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.glb')) {
      const msg = 'Format non pris en charge : veuillez importer un fichier glTF binaire (.glb).';
      setErrorMsg(msg);
      onNotify?.('error', msg);
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const buffer = await file.arrayBuffer();
      const { inspectAndAutoExplodeGlb } = await import(
        '../../components/scientific/three/machine/autoExplodeGlb'
      );
      const res = await inspectAndAutoExplodeGlb({
        buffer,
        fileName: file.name,
        strategy: 'auto',
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        onNotify?.('error', res.error);
        return;
      }
      await saveCustomGlbModel(res.record, buffer);
      setActiveBuffer(buffer);
      setSelectedPartId(null);
      await refreshCatalog(res.record.id);
      onNotify?.(
        'success',
        `Modèle « ${res.record.name} » importé (${res.record.definition.parts.length} pièces).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de l’import .glb.';
      setErrorMsg(msg);
      onNotify?.('error', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processGlbFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processGlbFile(file);
  };

  const handleGenerateSampleGlb = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const { buildSamplePumpGlbBuffer, inspectAndAutoExplodeGlb } = await import(
        '../../components/scientific/three/machine/autoExplodeGlb'
      );
      const buffer = await buildSamplePumpGlbBuffer();
      const res = await inspectAndAutoExplodeGlb({
        buffer,
        fileName: 'pompe_centrifuge_demo.glb',
        name: 'Pompe centrifuge CAO (démo .glb)',
        family: 'pump',
        strategy: 'auto',
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      await saveCustomGlbModel(res.record, buffer);
      setActiveBuffer(buffer);
      setSelectedPartId(null);
      await refreshCatalog(res.record.id);
      onNotify?.('success', 'Modèle .glb de démonstration généré et stocké dans IndexedDB.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Impossible de générer le modèle .glb.';
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteModel = async (record: CustomGlbModelRecord) => {
    await deleteCustomGlbModel(record.id);
    if (activeModel?.id === record.id) {
      setActiveBuffer(null);
      setSelectedPartId(null);
    }
    await refreshCatalog();
    onNotify?.('info', `Modèle « ${record.name} » supprimé du stockage IndexedDB.`);
  };

  const handleStrategyRecompute = async (nextStrategy: AutoExplodeStrategy) => {
    if (!activeModel || !activeBuffer) return;
    setIsProcessing(true);
    try {
      const { recomputeCustomModelExplodeVectors } = await import(
        '../../components/scientific/three/machine/autoExplodeGlb'
      );
      const updated = await recomputeCustomModelExplodeVectors(
        activeBuffer,
        activeModel,
        nextStrategy
      );
      await updateCustomGlbMetadata(updated);
      await refreshCatalog(updated.id);
      onNotify?.('success', `Vecteurs d’éclatement recalculés (${STRATEGY_LABELS[nextStrategy]}).`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdatePart = async (updatedPart: MachinePart) => {
    if (!activeModel) return;
    const nextParts = activeModel.definition.parts.map((p) =>
      p.id === updatedPart.id ? updatedPart : p
    );
    const nextHotspots = nextParts.slice(0, 8).map((p, idx) => ({
      partId: p.id,
      textFr: `${idx + 1}. ${p.labelFr}`,
    }));
    const updated: CustomGlbModelRecord = {
      ...activeModel,
      definition: {
        ...activeModel.definition,
        parts: nextParts,
        hotspots: nextHotspots,
      },
    };
    await updateCustomGlbMetadata(updated);
    await refreshCatalog(updated.id);
  };

  const handleUpdateMeta = async (patch: { name?: string; family?: MachineFamily }) => {
    if (!activeModel) return;
    const nextName = patch.name ?? activeModel.name;
    const nextFamily = patch.family ?? activeModel.family;
    const updated: CustomGlbModelRecord = {
      ...activeModel,
      name: nextName,
      family: nextFamily,
      definition: {
        ...activeModel.definition,
        labelFr: nextName,
        family: nextFamily,
      },
    };
    await updateCustomGlbMetadata(updated);
    await refreshCatalog(updated.id);
  };

  const handleExportJsonConfig = () => {
    if (!activeModel) return;
    const json = exportCustomMachineConfigJson(activeModel);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeModel.id}_config.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonConfig = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeModel) return;
    const text = await file.text();
    const parsed = parseCustomMachineConfigJson(text);
    if (!parsed) {
      onNotify?.('error', 'Fichier JSON de configuration invalide ou corrompu.');
      return;
    }
    const updatedById = new Map(parsed.parts.map((p) => [p.id, p]));
    const updatedByMesh = new Map(parsed.parts.map((p) => [p.meshName, p]));
    const mergedParts = activeModel.definition.parts.map(
      (p) => updatedById.get(p.id) ?? updatedByMesh.get(p.meshName) ?? p
    );
    const updated: CustomGlbModelRecord = {
      ...activeModel,
      name: parsed.name ?? activeModel.name,
      family: parsed.family ?? activeModel.family,
      explodeStrategy: parsed.explodeStrategy ?? activeModel.explodeStrategy,
      definition: {
        ...activeModel.definition,
        labelFr: parsed.name ?? activeModel.definition.labelFr,
        family: parsed.family ?? activeModel.definition.family,
        parts: mergedParts,
        hotspots:
          parsed.hotspots ??
          mergedParts.slice(0, 8).map((p, idx) => ({
            partId: p.id,
            textFr: `${idx + 1}. ${p.labelFr}`,
          })),
      },
    };
    await updateCustomGlbMetadata(updated);
    await refreshCatalog(updated.id);
    onNotify?.('success', 'Configuration JSON appliquée au modèle 3D.');
  };

  const handleSendReport = () => {
    if (!activeModel || !onSendToReport) return;
    const assembled = viewerRef.current?.captureSnapshot({ explodeFactor: 0, includeHotspots: false });
    const exploded = viewerRef.current?.captureSnapshot({ explodeFactor: 1, includeHotspots: true });
    onSendToReport(
      buildCustomMachineTechnicalReport(activeModel, settings, { assembled, exploded })
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--label)]">
            {t.models.pageTitle}
          </h2>
          <p className="text-sm text-[var(--label-2)] max-w-3xl">{t.models.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb"
            onChange={handleFileChange}
            className="sr-only"
            aria-label={t.models.pickFileBtn}
          />
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="press min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{t.models.pickFileBtn}</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => void handleGenerateSampleGlb()}
            className="press min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] hover:border-[var(--tint)] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-[var(--tint)]" aria-hidden="true" />
            <span>{t.models.generateSampleBtn}</span>
          </button>
        </div>
      </header>

      {/* Drag & drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
          isDragging
            ? 'border-sky-500 bg-sky-500/10'
            : 'border-[var(--separator)] bg-[var(--surface)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-sm">
          <FolderUp className="w-6 h-6 text-[var(--tint)] shrink-0" aria-hidden="true" />
          <div className="text-left sm:text-center space-y-0.5">
            <p className="font-semibold text-[var(--label)]">
              {isProcessing ? 'Analyse glTF et calcul d’éclatement en cours…' : t.models.dropzoneTitle}
            </p>
            <p className="text-xs text-[var(--label-2)]">{t.models.dropzoneHint}</p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 flex items-start gap-2.5 text-sm text-rose-800 dark:text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {models.length === 0 ? (
        <div className="rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-10 text-center space-y-3">
          <Box className="w-9 h-9 mx-auto text-[var(--label-2)]" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--label)]">{t.models.emptyCatalog}</p>
          <p className="text-xs text-[var(--label-2)] max-w-md mx-auto">
            Déposez un assemblage SolidWorks/Fusion exporté en .glb ou cliquez sur « {t.models.generateSampleBtn} » pour tester l’éclatement automatique radial et axial.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <CustomModelsSidebar
            models={models}
            activeModelId={activeModel?.id ?? null}
            onSelectModel={(id) => {
              setActiveId(id);
              setSelectedPartId(null);
            }}
            onDeleteModel={(record) => void handleDeleteModel(record)}
          />

          {/* Active Model 3D Studio & Editor */}
          {activeModel && (
            <div className="xl:col-span-8 space-y-5">
              {/* Metadata + Auto-explode + JSON Export/Import bar */}
              <div className="rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <label className="sm:col-span-5 space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--label-2)]">
                      Nom du modèle dans FLUIDLAB
                    </span>
                    <input
                      type="text"
                      defaultValue={activeModel.name}
                      key={`name_${activeModel.id}`}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val && val !== activeModel.name) void handleUpdateMeta({ name: val });
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-sm font-medium text-[var(--label)]"
                    />
                  </label>

                  <label className="sm:col-span-3 space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--label-2)]">
                      Famille machine
                    </span>
                    <select
                      value={activeModel.family}
                      onChange={(e) =>
                        void handleUpdateMeta({ family: e.target.value as MachineFamily })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-xs font-medium text-[var(--label)]"
                    >
                      <option value="pump">Pompe</option>
                      <option value="turbine">Turbine</option>
                      <option value="compressor">Compresseur</option>
                    </select>
                  </label>

                  <label className="sm:col-span-4 space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--label-2)]">
                      {t.models.explodeModeLabel}
                    </span>
                    <select
                      value={activeModel.explodeStrategy}
                      disabled={isProcessing}
                      onChange={(e) =>
                        void handleStrategyRecompute(e.target.value as AutoExplodeStrategy)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-xs font-medium text-[var(--label)]"
                    >
                      {(Object.keys(STRATEGY_LABELS) as AutoExplodeStrategy[]).map((k) => (
                        <option key={k} value={k}>
                          {STRATEGY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {activeModel.warnings.length > 0 && (
                  <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{activeModel.warnings.join(' · ')}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--separator)]">
                  <button
                    type="button"
                    disabled={isProcessing || !activeBuffer}
                    onClick={() => void handleStrategyRecompute(activeModel.explodeStrategy)}
                    className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.models.recomputeExplodeBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportJsonConfig}
                    className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.models.exportJsonBtn}</span>
                  </button>

                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => void handleImportJsonConfig(e)}
                    className="sr-only"
                    aria-label={t.models.importJsonBtn}
                  />
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.models.importJsonBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportBomToCsv(
                        activeModel.name,
                        buildMachineBomRows(activeModel.definition)
                      )
                    }
                    className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>BOM CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void exportBomToXlsx(
                        activeModel.name,
                        buildMachineBomRows(activeModel.definition)
                      )
                    }
                    className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>BOM XLSX</span>
                  </button>

                  {onSendToReport && (
                    <button
                      type="button"
                      onClick={handleSendReport}
                      className="min-h-[36px] px-3.5 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.models.sendToReportBtn}</span>
                    </button>
                  )}
                </div>
              </div>

              <LazyCustomGlb3DViewer
                definition={activeModel.definition}
                glbBuffer={activeBuffer}
                sceneKey={`${activeModel.id}_${activeModel.updatedAt}`}
                height={430}
                selectedPartId={selectedPartId}
                onPartSelect={setSelectedPartId}
                viewerActionsRef={viewerRef}
              />

              <CustomModelPartsEditor
                title={t.models.partsEditorTitle}
                parts={activeModel.definition.parts}
                selectedPartId={selectedPartId}
                onSelectPart={setSelectedPartId}
                onUpdatePart={(p) => void handleUpdatePart(p)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
