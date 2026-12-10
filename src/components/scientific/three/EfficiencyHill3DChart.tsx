import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { EfficiencyHillGrid } from '../../../physics/fluids/customFluid';
import {
  createFluidRenderer,
  detectSoftwareGl,
  disposeObject3D,
  sampleHydraulicColor,
  setupStudioEnvironment,
} from './threeUtils';

export interface EfficiencyHill3DChartProps {
  grid: EfficiencyHillGrid;
  qUnit: string;
  operatingPoint?: {
    q: number | null;
    speedRpm: number | null;
    etaPercent: number | null;
  };
  useFrenchComma?: boolean;
  height?: number;
}

export function EfficiencyHill3DChart({
  grid,
  qUnit,
  operatingPoint,
  useFrenchComma = true,
  height = 350,
}: EfficiencyHill3DChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    if (!isMaximized || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMaximized(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMaximized]);

  const fmt = (val: number | null | undefined, d = 1) => {
    if (val === null || val === undefined || !Number.isFinite(val)) return '—';
    const s = val.toFixed(d);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isDark = document.documentElement.classList.contains('dark');
    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(260, mount.clientWidth || 600);
    const viewHeight = Math.max(220, mount.clientHeight || height);

    const renderer = createFluidRenderer(width, viewHeight, isSoftwareGl);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x0b1220 : 0xf8fafc);
    const envTex = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(42, width / viewHeight, 0.1, 60);
    camera.position.set(5.2, 4.1, 5.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 14;
    controls.target.set(0, 0.9, 0);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xffffff, isDark ? 0x0f172a : 0xdbeafe, 1.05);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);

    const nRows = grid.speedValues.length;
    const nCols = grid.qValues.length;
    const qMin = grid.qValues[0];
    const qMax = grid.qValues[nCols - 1];
    const nMin = grid.speedValues[0];
    const nMax = grid.speedValues[nRows - 1];

    const spanX = 5.2;
    const spanZ = 4.0;
    const maxY = 2.3;

    const mapQ = (q: number) =>
      ((q - qMin) / Math.max(1e-9, qMax - qMin) - 0.5) * spanX;
    const mapN = (n: number) =>
      ((n - nMin) / Math.max(1e-9, nMax - nMin) - 0.5) * spanZ;
    const mapEta = (eta: number) => (eta / Math.max(1, grid.maxEta)) * maxY;

    // Ground plane grid
    const basePlane = new THREE.GridHelper(
      5.6,
      12,
      isDark ? 0x334155 : 0x94a3b8,
      isDark ? 0x1e293b : 0xe2e8f0
    );
    scene.add(basePlane);

    // Build surface BufferGeometry with vertexColors
    const positions = new Float32Array(nRows * nCols * 3);
    const colors = new Float32Array(nRows * nCols * 3);
    const cTmp = new THREE.Color();

    for (let r = 0; r < nRows; r++) {
      const z = mapN(grid.speedValues[r]);
      for (let c = 0; c < nCols; c++) {
        const idx = r * nCols + c;
        const x = mapQ(grid.qValues[c]);
        const eta = grid.etaGrid[r][c];
        const y = mapEta(eta);
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;

        sampleHydraulicColor(eta / Math.max(1, grid.maxEta), cTmp);
        colors[idx * 3] = cTmp.r;
        colors[idx * 3 + 1] = cTmp.g;
        colors[idx * 3 + 2] = cTmp.b;
      }
    }

    const indices: number[] = [];
    for (let r = 0; r < nRows - 1; r++) {
      for (let c = 0; c < nCols - 1; c++) {
        const a = r * nCols + c;
        const b = a + 1;
        const d = (r + 1) * nCols + c;
        const e = d + 1;
        indices.push(a, d, b);
        indices.push(b, d, e);
      }
    }

    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    surfGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    surfGeo.setIndex(indices);
    surfGeo.computeVertexNormals();

    const surfMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    const surfaceMesh = new THREE.Mesh(surfGeo, surfMat);
    scene.add(surfaceMesh);

    // Subtle iso-grid wireframe overlay on surface
    const wireGeo = new THREE.WireframeGeometry(surfGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: isDark ? 0x0f172a : 0x334155,
      transparent: true,
      opacity: 0.24,
    });
    const wire = new THREE.LineSegments(wireGeo, wireMat);
    wire.position.y = 0.005;
    scene.add(wire);

    // Operating point 3D marker
    if (
      operatingPoint?.q !== null &&
      operatingPoint?.q !== undefined &&
      operatingPoint?.speedRpm !== null &&
      operatingPoint?.speedRpm !== undefined &&
      operatingPoint?.etaPercent !== null &&
      operatingPoint?.etaPercent !== undefined
    ) {
      const px = mapQ(operatingPoint.q);
      const pz = mapN(operatingPoint.speedRpm);
      const py = mapEta(operatingPoint.etaPercent);

      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 18, 18),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x059669,
          emissiveIntensity: 0.6,
          roughness: 0.2,
        })
      );
      marker.position.set(px, py + 0.05, pz);
      scene.add(marker);

      const stemGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(px, 0, pz),
        new THREE.Vector3(px, py + 0.05, pz),
      ]);
      const stem = new THREE.Line(
        stemGeo,
        new THREE.LineBasicMaterial({ color: 0x10b981 })
      );
      scene.add(stem);
    }

    let rafId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    tick();

    const resizeObs = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(200, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObs.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [grid, operatingPoint, height, isMaximized, resetTick]);

  const card = (
    <div
      className={
        isMaximized
          ? 'fixed inset-0 z-50 bg-white dark:bg-slate-950 p-4 flex flex-col gap-3'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col'
      }
    >
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Surface 3D — Colline de rendement η(Q, N)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Transposition en vitesse [0,6·N₁ → 1,25·N₁] par lois d’affinité | Rendement max : {fmt(grid.maxEta, 1)} %
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setResetTick((v) => v + 1)}
            className="min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            aria-label={isMaximized ? 'Réduire' : 'Agrandir plein écran'}
            className="min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div
        className="relative w-full"
        style={{ height: isMaximized ? 'calc(100vh - 120px)' : `${height}px` }}
      >
        <div ref={containerRef} className="w-full h-full" />
        <div className="absolute bottom-2.5 left-2.5 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
          Axes : Q ({fmt(grid.qValues[0], 0)}–{fmt(grid.qValues[grid.qValues.length - 1], 0)} {qUnit}) | N ({fmt(grid.speedValues[0], 0)}–{fmt(grid.speedValues[grid.speedValues.length - 1], 0)} tr/min) | η (0–{fmt(grid.maxEta, 1)} %)
        </div>
      </div>
    </div>
  );

  if (isMaximized && typeof document !== 'undefined') {
    return createPortal(card, document.body);
  }
  return card;
}
