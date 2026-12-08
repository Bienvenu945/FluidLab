import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { MachineDefinition } from '../../../../physics/types';
import {
  createFluidRenderer,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from '../threeUtils';
import { captureMachineCanvasWithHotspots } from './captureMachineSnapshot';
import { ExplodedController, ExplodeMode } from './ExplodedController';
import { HotspotLayer, ProjectedHotspot } from './HotspotLayer';
import { loadMachineModel, ProceduralBuildOutput } from './loadMachineModel';
import { MachineDockControls } from './MachineDockControls';
import { MachinePartsTree } from './MachinePartsTree';
import { MachineWebGLFallback } from './MachineWebGLFallback';
import { PartInfoPanel } from './PartInfoPanel';
import { PartRegistry } from './PartRegistry';
import { SectionPlaneConfig, SectionPlaneController } from './SectionPlane';
import type { MutableRefObject } from 'react';

export interface MachineViewerCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface MachineViewerHandle {
  captureSnapshot: (options?: {
    explodeFactor?: number;
    includeHotspots?: boolean;
  }) => string | null;
}

export interface MachineViewerProps {
  definition: MachineDefinition;
  buildProcedural: () => ProceduralBuildOutput;
  /** Changing this key rebuilds the loaded procedural/glTF scene (e.g. pump operating mode change). */
  sceneKey?: string;
  title?: string;
  headerLeft?: ReactNode;
  telemetryContent?: ReactNode;
  cameraPose?: MachineViewerCameraPose;
  enableExplode?: boolean;
  enableSection?: boolean;
  enablePartsInspector?: boolean;
  defaultHotspotsEnabled?: boolean;
  height?: number;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
  controlledSelectedPartId?: string | null;
  onPartSelect?: (partId: string | null) => void;
  controlledHiddenPartIds?: ReadonlySet<string>;
  controlledIsolatedPartId?: string | null;
  controlledExplodeFactor?: number;
  controlledExplodeMode?: ExplodeMode;
  hidePartsTreeAndSelectionCard?: boolean;
  customGlbBuffer?: ArrayBuffer | null;
  normalizeLoadedRoot?: boolean;
}

const DEFAULT_CAMERA: MachineViewerCameraPose = {
  position: [3.4, 2.2, 4.1],
  target: [0, 0.25, 0],
};

const _anchorWorld = new THREE.Vector3();
const _anchorNdc = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function readReducedMotionPreference(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function MachineViewer({
  definition,
  buildProcedural,
  sceneKey = 'default',
  title,
  headerLeft,
  telemetryContent,
  cameraPose = DEFAULT_CAMERA,
  enableExplode = true,
  enableSection = true,
  enablePartsInspector = true,
  defaultHotspotsEnabled = false,
  height = 390,
  viewerActionsRef,
  controlledSelectedPartId,
  onPartSelect,
  controlledHiddenPartIds,
  controlledIsolatedPartId,
  controlledExplodeFactor,
  controlledExplodeMode,
  hidePartsTreeAndSelectionCard = false,
  customGlbBuffer = null,
  normalizeLoadedRoot = false,
}: MachineViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const registryRef = useRef<PartRegistry | null>(null);
  const explodedRef = useRef<ExplodedController | null>(null);
  const sectionRef = useRef<SectionPlaneController | null>(null);
  const buildProceduralRef = useRef(buildProcedural);
  buildProceduralRef.current = buildProcedural;
  const onPartSelectRef = useRef(onPartSelect);
  onPartSelectRef.current = onPartSelect;

  const [isMaximized, setIsMaximized] = useState(false);
  const [hudExpanded, setHudExpanded] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(readReducedMotionPreference);

  const [explodeFactorState, setExplodeFactorState] = useState(0);
  const [explodeModeState, setExplodeModeState] = useState<ExplodeMode>('simultaneous');
  const [sectionConfig, setSectionConfig] = useState<SectionPlaneConfig>({
    enabled: false,
    axis: 'x',
    offset: 0,
    inverted: false,
  });

  const [selectedPartIdState, setSelectedPartIdState] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [isolatedPartIdState, setIsolatedPartIdState] = useState<string | null>(null);
  const [ghostMode, setGhostMode] = useState(false);
  const [hiddenPartIdsState, setHiddenPartIdsState] = useState<Set<string>>(() => new Set());
  const [partsTreeOpen, setPartsTreeOpen] = useState(false);
  const [hotspotsEnabled, setHotspotsEnabled] = useState(defaultHotspotsEnabled);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);

  const explodeFactor = controlledExplodeFactor ?? explodeFactorState;
  const explodeMode = controlledExplodeMode ?? explodeModeState;
  const selectedPartId =
    controlledSelectedPartId !== undefined ? controlledSelectedPartId : selectedPartIdState;
  const isolatedPartId =
    controlledIsolatedPartId !== undefined ? controlledIsolatedPartId : isolatedPartIdState;
  const hiddenPartIds = controlledHiddenPartIds ?? hiddenPartIdsState;

  const setSelectedPartId = useCallback((nextId: string | null) => {
    setSelectedPartIdState(nextId);
    onPartSelectRef.current?.(nextId);
  }, []);

  const [loadingProgress, setLoadingProgress] = useState<number>(100);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [modelSource, setModelSource] = useState<'gltf' | 'procedural'>('procedural');
  const [triangleCount, setTriangleCount] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const selectedPart = useMemo(
    () => definition.parts.find((p) => p.id === selectedPartId) ?? null,
    [definition.parts, selectedPartId]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isMaximized || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMaximized(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMaximized]);

  // Sync reactive UI controls into 3D controllers without tearing down WebGL context
  useEffect(() => {
    const exploded = explodedRef.current;
    if (!exploded) return;
    exploded.setReducedMotion(reducedMotion);
    exploded.setMode(explodeMode);
    exploded.setTarget(enableExplode ? explodeFactor : 0);
  }, [explodeFactor, explodeMode, reducedMotion, enableExplode]);

  useEffect(() => {
    const registry = registryRef.current;
    const section = sectionRef.current;
    if (!registry || !section) return;
    section.setConfig(sectionConfig);
    registry.applyVisualStates({
      selectedPartId,
      hoveredPartId,
      isolatedPartId,
      ghostMode,
      hiddenPartIds,
      clippingPlanes: section.getActivePlanes(),
    });
  }, [selectedPartId, hoveredPartId, isolatedPartId, ghostMode, hiddenPartIds, sectionConfig]);

  const hotspotsRef = useRef({ enabled: hotspotsEnabled, definition });
  hotspotsRef.current = { enabled: hotspotsEnabled && enablePartsInspector, definition };

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const cameraPoseRef = useRef(cameraPose);
  cameraPoseRef.current = cameraPose;

  const uiStateRef = useRef({
    explodeFactor,
    explodeMode,
    sectionConfig,
    selectedPartId,
    isolatedPartId,
    ghostMode,
    hiddenPartIds,
  });
  uiStateRef.current = {
    explodeFactor,
    explodeMode,
    sectionConfig,
    selectedPartId,
    isolatedPartId,
    ghostMode,
    hiddenPartIds,
  };
  const prevProjectedRef = useRef<ProjectedHotspot[]>([]);

  // Main WebGL mount lifecycle
  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isDark = document.documentElement.classList.contains('dark');
    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(280, mount.clientWidth || 640);
    const viewHeight = Math.max(240, mount.clientHeight || height);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createFluidRenderer(width, viewHeight, isSoftwareGl);
      renderer.localClippingEnabled = true;
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Impossible d’initialiser le contexte WebGL2.'
      );
      return;
    }

    setWebglError(null);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contexte GPU WebGL interrompu par le système.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x0b1220 : 0xf1f5f9);
    const envTex = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(42, width / viewHeight, 0.1, 80);
    camera.position.set(...cameraPoseRef.current.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl && !reducedMotionRef.current;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 18;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(...cameraPoseRef.current.target);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xf8fafc, isDark ? 0x0f172a : 0xcbd5e1, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(4.5, 6.5, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimLight.position.set(-4.5, 2.5, -3.5);
    scene.add(rimLight);

    const floorGroup = new THREE.Group();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 14),
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x0f172a : 0xe2e8f0,
        roughness: 0.9,
        metalness: 0.05,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.35;
    floor.receiveShadow = !isSoftwareGl;
    floorGroup.add(floor);

    const grid = new THREE.GridHelper(
      16,
      16,
      isDark ? 0x334155 : 0x94a3b8,
      isDark ? 0x1e293b : 0xcbd5e1
    );
    grid.position.y = -1.34;
    floorGroup.add(grid);
    scene.add(floorGroup);

    const registry = new PartRegistry();
    const exploded = new ExplodedController();
    const section = new SectionPlaneController();
    section.attachHelperTo(scene);
    registryRef.current = registry;
    explodedRef.current = exploded;
    sectionRef.current = section;

    if (viewerActionsRef) {
      viewerActionsRef.current = {
        captureSnapshot: (options) => {
          const prevFactor = exploded.getFactor();
          const prevTarget = exploded.getTarget();
          const prevMode = uiStateRef.current.explodeMode;
          const prevSelected = uiStateRef.current.selectedPartId;
          const prevIso = uiStateRef.current.isolatedPartId;
          const prevHidden = uiStateRef.current.hiddenPartIds;

          if (options?.explodeFactor !== undefined) {
            exploded.setMode('simultaneous');
            exploded.snapTo(options.explodeFactor);
          }

          registry.applyVisualStates({
            selectedPartId: null,
            hoveredPartId: null,
            isolatedPartId: null,
            ghostMode: false,
            hiddenPartIds: new Set(),
            clippingPlanes: section.getActivePlanes(),
          });

          const dataUrl = captureMachineCanvasWithHotspots({
            renderer,
            scene,
            camera,
            registry,
            definition,
            includeHotspots: Boolean(options?.includeHotspots),
          });

          if (options?.explodeFactor !== undefined) {
            exploded.setMode(prevMode);
            exploded.snapTo(prevFactor);
            exploded.setTarget(prevTarget);
          }
          registry.applyVisualStates({
            selectedPartId: prevSelected,
            hoveredPartId: null,
            isolatedPartId: prevIso,
            ghostMode: uiStateRef.current.ghostMode,
            hiddenPartIds: prevHidden,
            clippingPlanes: section.getActivePlanes(),
          });
          renderer.render(scene, camera);
          return dataUrl;
        },
      };
    }

    const abortController = new AbortController();
    let machineRoot: THREE.Group | null = null;
    let updateAnim: ((dt: number, nowMs: number) => void) | undefined;

    setIsLoadingModel(true);
    setLoadingProgress(0);

    loadMachineModel({
      definition,
      buildProcedural: () => buildProceduralRef.current(),
      customGlbBuffer,
      normalizeLoadedRoot,
      onProgress: (p) => setLoadingProgress(p),
      signal: abortController.signal,
    })
      .then((res) => {
        if (disposed || abortController.signal.aborted) {
          disposeObject3D(res.root);
          return;
        }
        machineRoot = res.root;
        updateAnim = res.updateAnimation;
        setModelSource(res.source);
        setTriangleCount(res.triangleCount);
        setIsLoadingModel(false);

        const curUi = uiStateRef.current;
        scene.add(res.root);
        registry.registerFromRoot(res.root, definition.parts);
        exploded.bindParts(registry.getAll());
        exploded.setReducedMotion(reducedMotionRef.current);
        exploded.setMode(curUi.explodeMode);
        exploded.snapTo(enableExplode ? curUi.explodeFactor : 0);

        const box = new THREE.Box3().setFromObject(res.root);
        section.setBounds(box);
        section.setConfig(curUi.sectionConfig);
        registry.applyVisualStates({
          selectedPartId: curUi.selectedPartId,
          hoveredPartId: null,
          isolatedPartId: curUi.isolatedPartId,
          ghostMode: curUi.ghostMode,
          hiddenPartIds: curUi.hiddenPartIds,
          clippingPlanes: section.getActivePlanes(),
        });
      })
      .catch(() => {
        if (!abortController.signal.aborted) {
          setIsLoadingModel(false);
        }
      });

    // Raycast click + throttled hover
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    let lastHoverMs = 0;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const pickPartAt = (clientX: number, clientY: number): string | null => {
      if (!enablePartsInspector) return null;
      const pickables = registry.getPickableMeshes();
      if (pickables.length === 0) return null;
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length === 0) return null;
      return registry.resolvePartIdFromObject(hits[0].object);
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6 || !enablePartsInspector) return;
      const partId = pickPartAt(e.clientX, e.clientY);
      setSelectedPartId(partId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!enablePartsInspector) return;
      const now = performance.now();
      if (now - lastHoverMs < 60) return;
      lastHoverMs = now;
      const partId = pickPartAt(e.clientX, e.clientY);
      renderer.domElement.style.cursor = partId ? 'pointer' : 'grab';
      setHoveredPartId((prev) => (prev === partId ? prev : partId));
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let rafId = 0;
    const timers: number[] = [];
    const registerTimer = (id: number) => timers.push(id);
    let disposed = false;
    let lastTime = performance.now();
    let lastProjectionMs = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      exploded.update(dt);
      if (!reducedMotionRef.current) {
        updateAnim?.(dt, now);
      }

      controls.enableDamping = !isSoftwareGl && !reducedMotionRef.current;
      controls.update();
      renderer.render(scene, camera);

      // Update projected hotspot pins smoothly (~30Hz max, only on geometric movement)
      if (hotspotsRef.current.enabled && now - lastProjectionMs > 32) {
        lastProjectionMs = now;
        const canvasW = renderer.domElement.clientWidth || width;
        const canvasH = renderer.domElement.clientHeight || viewHeight;
        const nextPins: ProjectedHotspot[] = hotspotsRef.current.definition.hotspots.map(
          (hotspot, idx) => {
            const hasAnchor = registry.getWorldAnchor(hotspot.partId, _anchorWorld);
            if (!hasAnchor) {
              return { index: idx + 1, hotspot, x: 0, y: 0, visible: false };
            }
            _anchorNdc.copy(_anchorWorld).project(camera);
            const inFront = _anchorNdc.z >= -1 && _anchorNdc.z <= 1;
            const px = Math.round((( _anchorNdc.x + 1) * 0.5) * canvasW);
            const py = Math.round((-( _anchorNdc.y - 1) * 0.5) * canvasH);
            const inBounds = px >= 12 && px <= canvasW - 12 && py >= 12 && py <= canvasH - 12;
            return {
              index: idx + 1,
              hotspot,
              x: px,
              y: py,
              visible: inFront && inBounds,
            };
          }
        );

        const prev = prevProjectedRef.current;
        const changed =
          prev.length !== nextPins.length ||
          nextPins.some(
            (p, i) =>
              p.visible !== prev[i].visible ||
              Math.abs(p.x - prev[i].x) >= 1 ||
              Math.abs(p.y - prev[i].y) >= 1
          );
        if (changed) {
          prevProjectedRef.current = nextPins;
          setProjectedHotspots(nextPins);
        }
      }

      if (isSoftwareGl) {
        scheduleAfterDraw(
          renderer,
          () => {
            rafId = requestAnimationFrame(tick);
          },
          registerTimer
        );
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    const resizeObs = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(220, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObs.observe(mount);

    return () => {
      disposed = true;
      abortController.abort();
      cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      registry.clear();
      exploded.clear();
      section.dispose();
      registryRef.current = null;
      explodedRef.current = null;
      sectionRef.current = null;
      if (viewerActionsRef) {
        viewerActionsRef.current = null;
      }
      if (machineRoot) {
        scene.remove(machineRoot);
      }

      controls.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [
    definition,
    sceneKey,
    height,
    isMaximized,
    resetTick,
    enablePartsInspector,
    enableExplode,
    viewerActionsRef,
    customGlbBuffer,
    normalizeLoadedRoot,
  ]);

  const handleToggleHide = useCallback((partId: string) => {
    setHiddenPartIdsState((prev) => {
      const next = new Set(prev);
      if (next.has(partId)) next.delete(partId);
      else next.add(partId);
      return next;
    });
  }, []);

  const handleToggleIsolate = useCallback((partId: string) => {
    setIsolatedPartIdState((prev) => (prev === partId ? null : partId));
  }, []);

  const handleResetVisibility = useCallback(() => {
    setHiddenPartIdsState(new Set());
    setIsolatedPartIdState(null);
    setGhostMode(false);
  }, []);

  const effectiveTitle = title || definition.labelFr;

  const content = (
    <div
      className={
        isMaximized
          ? 'fixed inset-0 z-50 bg-white dark:bg-slate-950 p-4 flex flex-col gap-3'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col'
      }
    >
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {headerLeft ?? (
            <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              {effectiveTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setResetTick((v) => v + 1)}
            title="Réinitialiser la caméra 3D"
            className="min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vue 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            title={isMaximized ? 'Réduire' : 'Agrandir plein écran'}
            aria-label={isMaximized ? 'Réduire le visualiseur 3D' : 'Agrandir le visualiseur 3D'}
            className="min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Viewport Stage */}
      <div
        className="relative w-full overflow-hidden"
        style={{ height: isMaximized ? 'calc(100vh - 110px)' : `${height}px` }}
      >
        {webglError ? (
          <MachineWebGLFallback
            title={effectiveTitle}
            reason={webglError}
            height={height}
            onRetry={() => setResetTick((v) => v + 1)}
          />
        ) : (
          <>
            <div ref={containerRef} className="w-full h-full" />

            {isLoadingModel && (
              <div
                className="absolute inset-0 z-30 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-slate-100 text-xs"
                role="status"
                aria-live="polite"
              >
                <div className="w-6 h-6 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
                <span>Chargement du modèle 3D ({loadingProgress} %)…</span>
              </div>
            )}

            <HotspotLayer
              items={projectedHotspots}
              enabled={hotspotsEnabled && enablePartsInspector && !hidePartsTreeAndSelectionCard}
              selectedPartId={selectedPartId}
              onSelectPart={(id) => setSelectedPartId(id)}
            />

            {/* Corner Drawer for Hierarchical Parts List or Selected Part Card */}
            {enablePartsInspector &&
              !hidePartsTreeAndSelectionCard &&
              (partsTreeOpen || selectedPart) && (
                <div className="absolute top-2.5 right-2.5 bottom-24 z-25 w-[min(320px,calc(100%-20px))] pointer-events-none flex flex-col gap-2">
                  {selectedPart && (
                    <div className="pointer-events-auto max-h-[60%] flex flex-col">
                      <PartInfoPanel
                        part={selectedPart}
                        isHidden={hiddenPartIds.has(selectedPart.id)}
                        isIsolated={isolatedPartId === selectedPart.id}
                        ghostMode={ghostMode}
                        onToggleHide={handleToggleHide}
                        onToggleIsolate={handleToggleIsolate}
                        onToggleGhost={() => setGhostMode((v) => !v)}
                        onClose={() => setSelectedPartId(null)}
                      />
                    </div>
                  )}

                  {partsTreeOpen && (
                    <div className="pointer-events-auto flex-1 min-h-0 flex flex-col">
                      <MachinePartsTree
                        parts={definition.parts}
                        selectedPartId={selectedPartId}
                        isolatedPartId={isolatedPartId}
                        hiddenPartIds={hiddenPartIds}
                        onSelectPart={(id) => setSelectedPartId(id)}
                        onToggleHide={handleToggleHide}
                        onResetVisibility={handleResetVisibility}
                        onClose={() => setPartsTreeOpen(false)}
                      />
                    </div>
                  )}
                </div>
              )}

            <MachineDockControls
              title={effectiveTitle}
              hudExpanded={hudExpanded}
              onToggleHud={() => setHudExpanded((v) => !v)}
              enableExplode={enableExplode}
              explodeFactor={explodeFactor}
              onChangeExplodeFactor={setExplodeFactorState}
              explodeMode={explodeMode}
              onChangeExplodeMode={setExplodeModeState}
              enableSection={enableSection}
              sectionConfig={sectionConfig}
              onChangeSectionConfig={setSectionConfig}
              enablePartsInspector={enablePartsInspector && !hidePartsTreeAndSelectionCard}
              hotspotsEnabled={hotspotsEnabled}
              onToggleHotspots={() => setHotspotsEnabled((v) => !v)}
              partsTreeOpen={partsTreeOpen}
              onTogglePartsTree={() => setPartsTreeOpen((v) => !v)}
              ghostMode={ghostMode}
              onToggleGhostMode={() => setGhostMode((v) => !v)}
              isolatedPartId={isolatedPartId}
              onClearIsolation={() => setIsolatedPartIdState(null)}
              telemetryContent={telemetryContent}
              modelSource={modelSource}
              triangleCount={triangleCount}
            />
          </>
        )}
      </div>
    </div>
  );

  if (isMaximized && typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}
