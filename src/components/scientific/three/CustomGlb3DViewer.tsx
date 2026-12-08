import { MutableRefObject, useCallback } from 'react';
import * as THREE from 'three';
import { MachineDefinition } from '../../../physics/types';
import { MachineViewer, MachineViewerHandle } from './machine/MachineViewer';
import { ProceduralBuildOutput } from './machine/loadMachineModel';

export interface CustomGlb3DViewerProps {
  definition: MachineDefinition;
  glbBuffer: ArrayBuffer | null;
  sceneKey?: string;
  height?: number;
  selectedPartId?: string | null;
  onPartSelect?: (partId: string | null) => void;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
}

export function CustomGlb3DViewer({
  definition,
  glbBuffer,
  sceneKey = 'custom_glb',
  height = 420,
  selectedPartId,
  onPartSelect,
  viewerActionsRef,
}: CustomGlb3DViewerProps) {
  const buildFallback = useCallback((): ProceduralBuildOutput => {
    const fallbackGroup = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.7, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.3 })
    );
    box.name = definition.parts[0]?.meshName || 'PART_fallback';
    fallbackGroup.add(box);
    return { root: fallbackGroup };
  }, [definition.parts]);

  return (
    <MachineViewer
      definition={definition}
      buildProcedural={buildFallback}
      customGlbBuffer={glbBuffer}
      normalizeLoadedRoot={Boolean(glbBuffer)}
      sceneKey={sceneKey}
      title={definition.labelFr}
      height={height}
      enableExplode
      enableSection
      enablePartsInspector
      defaultHotspotsEnabled
      controlledSelectedPartId={selectedPartId}
      onPartSelect={onPartSelect}
      viewerActionsRef={viewerActionsRef}
    />
  );
}
