import * as THREE from 'three';
import { MachineDefinition } from '../../../../physics/types';
import { PartRegistry } from './PartRegistry';

const _anchorWorld = new THREE.Vector3();
const _anchorNdc = new THREE.Vector3();

export interface CaptureMachineSnapshotOptions {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  registry: PartRegistry;
  definition: MachineDefinition;
  includeHotspots?: boolean;
  maxWidthPx?: number;
}

/**
 * Renders synchronously and composites numbered engineering callout pins (`1`, `2`, ...)
 * aligned with `definition.hotspots` onto a crisp offscreen 2D canvas PNG data URL.
 */
export function captureMachineCanvasWithHotspots({
  renderer,
  scene,
  camera,
  registry,
  definition,
  includeHotspots = false,
  maxWidthPx = 960,
}: CaptureMachineSnapshotOptions): string | null {
  try {
    scene.updateMatrixWorld(true);
    renderer.render(scene, camera);

    const glCanvas = renderer.domElement;
    const srcW = glCanvas.width || glCanvas.clientWidth || 800;
    const srcH = glCanvas.height || glCanvas.clientHeight || 500;
    if (srcW <= 0 || srcH <= 0) return null;

    const scale = srcW > maxWidthPx ? maxWidthPx / srcW : 1;
    const outW = Math.max(320, Math.round(srcW * scale));
    const outH = Math.max(200, Math.round(srcH * scale));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(glCanvas, 0, 0, outW, outH);

    if (includeHotspots && definition.hotspots.length > 0) {
      const radius = Math.max(11, Math.round(outW * 0.015));
      ctx.font = `700 ${Math.round(radius * 1.08)}px "Courier New", Courier, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      definition.hotspots.forEach((hotspot, idx) => {
        if (!registry.getWorldAnchor(hotspot.partId, _anchorWorld)) return;
        _anchorNdc.copy(_anchorWorld).project(camera);
        if (_anchorNdc.z < -1 || _anchorNdc.z > 1) return;

        const px = ((_anchorNdc.x + 1) * 0.5) * outW;
        const py = (-(_anchorNdc.y - 1) * 0.5) * outH;
        if (px < radius + 4 || px > outW - radius - 4 || py < radius + 4 || py > outH - radius - 4) {
          return;
        }

        // Leader shadow ring + solid engineering badge
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(idx + 1), px, py + 0.5);
        ctx.restore();
      });
    }

    return outCanvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
