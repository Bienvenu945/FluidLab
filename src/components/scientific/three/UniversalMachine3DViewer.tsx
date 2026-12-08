import { MutableRefObject, useCallback, useMemo } from 'react';
import { findMachineDefinition } from '../../../data/machines/catalog';
import type { ExplodeMode } from './machine/ExplodedController';
import {
  buildMachineProceduralRigById,
  getDefaultCameraPoseForMachine,
} from './machine/buildMachineById';
import { MachineViewer, MachineViewerHandle } from './machine/MachineViewer';

export interface UniversalMachine3DViewerProps {
  machineId: string;
  title?: string;
  telemetrySummary?: string;
  height?: number;
  animated?: boolean;
  defaultHotspotsEnabled?: boolean;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
  controlledSelectedPartId?: string | null;
  onPartSelect?: (partId: string | null) => void;
  controlledHiddenPartIds?: ReadonlySet<string>;
  controlledIsolatedPartId?: string | null;
  controlledExplodeFactor?: number;
  controlledExplodeMode?: ExplodeMode;
  hidePartsTreeAndSelectionCard?: boolean;
}

export function UniversalMachine3DViewer({
  machineId,
  title,
  telemetrySummary,
  height = 410,
  animated = true,
  defaultHotspotsEnabled = false,
  viewerActionsRef,
  controlledSelectedPartId,
  onPartSelect,
  controlledHiddenPartIds,
  controlledIsolatedPartId,
  controlledExplodeFactor,
  controlledExplodeMode,
  hidePartsTreeAndSelectionCard = false,
}: UniversalMachine3DViewerProps) {
  const definition = useMemo(() => findMachineDefinition(machineId), [machineId]);
  const cameraPose = useMemo(() => getDefaultCameraPoseForMachine(machineId), [machineId]);

  const buildProcedural = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    return buildMachineProceduralRigById(machineId, isDark, animated);
  }, [machineId, animated]);

  if (!definition) {
    return (
      <div className="p-6 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-sm text-[var(--label-2)]">
        Machine « {machineId} » introuvable dans le catalogue 3D.
      </div>
    );
  }

  return (
    <MachineViewer
      definition={definition}
      buildProcedural={buildProcedural}
      sceneKey={`universal:${machineId}:${animated ? 'anim' : 'still'}`}
      title={title || definition.labelFr}
      telemetryContent={
        telemetrySummary ? (
          <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300 text-[12px]">
            {telemetrySummary}
          </div>
        ) : undefined
      }
      cameraPose={cameraPose}
      enableExplode
      enableSection
      enablePartsInspector
      defaultHotspotsEnabled={defaultHotspotsEnabled}
      height={height}
      viewerActionsRef={viewerActionsRef}
      controlledSelectedPartId={controlledSelectedPartId}
      onPartSelect={onPartSelect}
      controlledHiddenPartIds={controlledHiddenPartIds}
      controlledIsolatedPartId={controlledIsolatedPartId}
      controlledExplodeFactor={controlledExplodeFactor}
      controlledExplodeMode={controlledExplodeMode}
      hidePartsTreeAndSelectionCard={hidePartsTreeAndSelectionCard}
    />
  );
}
