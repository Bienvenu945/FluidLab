import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Layers,
  Trash2,
} from 'lucide-react';
import {
  LazyUniversalMachine3DViewer,
  MachineViewerHandle,
} from '../../components/scientific/three/LazyThreeViewers';
import { findMachineDefinition, MACHINE_CATALOG } from '../../data/machines/catalog';
import {
  buildMachineBomRows,
  exportBomToCsv,
  exportBomToXlsx,
} from '../../services/export/bomExport';
import type { TpMachineReportSnapshot } from '../../services/storage/localStore';

interface TpMachineBomSectionProps {
  machineSnapshot?: TpMachineReportSnapshot;
  onUpdateMachineSnapshot: (next: TpMachineReportSnapshot | undefined) => void;
}

export function TpMachineBomSection({
  machineSnapshot,
  onUpdateMachineSnapshot,
}: TpMachineBomSectionProps) {
  const viewerRef = useRef<MachineViewerHandle | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState<string>(
    machineSnapshot?.machineId || MACHINE_CATALOG[0].id
  );
  const [captureStatus, setCaptureStatus] = useState<string | null>(null);

  const activeMachineId = machineSnapshot?.machineId || selectedMachineId;
  const definition = useMemo(
    () => findMachineDefinition(activeMachineId) ?? MACHINE_CATALOG[0],
    [activeMachineId]
  );

  const bomRows = useMemo(
    () =>
      machineSnapshot?.bomRows?.length
        ? machineSnapshot.bomRows
        : buildMachineBomRows(definition),
    [machineSnapshot, definition]
  );

  const handleAttachOrSwitchMachine = (nextId: string) => {
    setSelectedMachineId(nextId);
    const def = findMachineDefinition(nextId);
    if (!def) return;
    onUpdateMachineSnapshot({
      machineId: def.id,
      machineLabelFr: def.labelFr,
      family: def.family,
      telemetrySummary:
        machineSnapshot?.machineId === def.id ? machineSnapshot.telemetrySummary : undefined,
      keyMetrics:
        machineSnapshot?.machineId === def.id ? machineSnapshot.keyMetrics : undefined,
      assembledImageDataUrl:
        machineSnapshot?.machineId === def.id ? machineSnapshot.assembledImageDataUrl : null,
      explodedImageDataUrl:
        machineSnapshot?.machineId === def.id ? machineSnapshot.explodedImageDataUrl : null,
      bomRows: buildMachineBomRows(def),
    });
  };

  const handleCaptureBothViews = () => {
    const handle = viewerRef.current;
    if (!handle) {
      setStudioOpen(true);
      setCaptureStatus('Ouvrez la scène 3D une seconde le temps du chargement, puis cliquez à nouveau.');
      return;
    }

    const assembled = handle.captureSnapshot({ explodeFactor: 0, includeHotspots: false });
    const exploded = handle.captureSnapshot({ explodeFactor: 0.85, includeHotspots: true });

    if (!assembled && !exploded) {
      setCaptureStatus('Modèle 3D encore en cours d’initialisation, réessayez dans un instant.');
      return;
    }

    onUpdateMachineSnapshot({
      machineId: definition.id,
      machineLabelFr: definition.labelFr,
      family: definition.family,
      telemetrySummary: machineSnapshot?.telemetrySummary,
      keyMetrics: machineSnapshot?.keyMetrics,
      assembledImageDataUrl: assembled,
      explodedImageDataUrl: exploded,
      bomRows,
    });
    setCaptureStatus('Captures 3D assemblée et éclatée numérotée intégrées au dossier PDF.');
  };

  return (
    <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600" />
            <span>4B. Dossier CAO 3D, Vue éclatée numérotée &amp; Nomenclature (BOM)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Joignez les captures 3D (assemblée + éclatée avec repères 1..N) et exportez la nomenclature des pièces en CSV, XLSX ou PDF Courier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Machine 3D attachée au rapport"
            value={activeMachineId}
            onChange={(e) => handleAttachOrSwitchMachine(e.target.value)}
            className="min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            {MACHINE_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.labelFr}
              </option>
            ))}
          </select>

          {!machineSnapshot ? (
            <button
              type="button"
              onClick={() => handleAttachOrSwitchMachine(activeMachineId)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Attacher la nomenclature
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStudioOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
              >
                {studioOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{studioOpen ? 'Masquer studio 3D' : 'Studio capture 3D'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!studioOpen) {
                    setStudioOpen(true);
                    window.setTimeout(handleCaptureBothViews, 450);
                  } else {
                    handleCaptureBothViews();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Capturer vues 3D</span>
              </button>
              <button
                type="button"
                onClick={() => exportBomToCsv(definition.labelFr, bomRows)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>BOM CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void exportBomToXlsx(definition.labelFr, bomRows)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>BOM XLSX</span>
              </button>
              <button
                type="button"
                aria-label="Retirer la machine 3D du rapport"
                onClick={() => {
                  onUpdateMachineSnapshot(undefined);
                  setStudioOpen(false);
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {captureStatus && (
        <div className="no-print text-xs px-3 py-2 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200">
          {captureStatus}
        </div>
      )}

      {studioOpen && machineSnapshot && (
        <div className="no-print rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
          <LazyUniversalMachine3DViewer
            machineId={definition.id}
            animated={false}
            height={340}
            viewerActionsRef={viewerRef}
            defaultHotspotsEnabled
            telemetrySummary="Orientez la caméra puis cliquez sur « Capturer vues 3D » pour figer les vues assemblée et éclatée numérotée."
          />
        </div>
      )}

      {machineSnapshot && (
        <div className="space-y-4">
          {machineSnapshot.keyMetrics && machineSnapshot.keyMetrics.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {machineSnapshot.keyMetrics.map((m, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950"
                >
                  <div className="text-slate-500 dark:text-slate-400">{m.label}</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(machineSnapshot.assembledImageDataUrl || machineSnapshot.explodedImageDataUrl) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {machineSnapshot.assembledImageDataUrl && (
                <figure className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-950/5">
                  <img
                    src={machineSnapshot.assembledImageDataUrl}
                    alt={`Vue assemblée 3D — ${machineSnapshot.machineLabelFr}`}
                    className="w-full h-56 object-contain bg-slate-100 dark:bg-slate-950"
                  />
                  <figcaption className="px-3 py-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                    Fig. 2A : Vue 3D assemblée ({machineSnapshot.machineLabelFr})
                  </figcaption>
                </figure>
              )}
              {machineSnapshot.explodedImageDataUrl && (
                <figure className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-950/5">
                  <img
                    src={machineSnapshot.explodedImageDataUrl}
                    alt={`Vue éclatée numérotée — ${machineSnapshot.machineLabelFr}`}
                    className="w-full h-56 object-contain bg-slate-100 dark:bg-slate-950"
                  />
                  <figcaption className="px-3 py-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                    Fig. 2B : Vue éclatée avec repères numérotés (1..N)
                  </figcaption>
                </figure>
              )}
            </div>
          )}

          {/* BOM Nomenclature Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono">
                <tr>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">Rep.</th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">ID 3D</th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">Désignation</th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">Groupe</th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">Rôle fonctionnel</th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">Matériau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bomRows.map((row) => (
                  <tr key={row.partId} className="hover:bg-slate-50/70 dark:hover:bg-slate-950/40">
                    <td className="px-3 py-2 font-mono font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                      {row.index}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                      {row.meshName}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                      {row.labelFr}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {row.group}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                      {row.role}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                      {row.material}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
