import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Eye, EyeOff, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { FlowGeometryType } from '../../../physics/fluids/customFluid';
import {
  createFluidRenderer,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './threeUtils';

export interface FluidFlow3DViewerProps {
  geometry: FlowGeometryType;
  onChangeGeometry?: (geom: FlowGeometryType) => void;
  diameterMm: number;
  secondaryDiameterMm?: number;
  lengthM: number;
  velocityMs: number;
  reynolds: number;
  headLossM: number;
  deltaPressureKpa?: number;
  piezometerHeadsM?: [number, number, number];
  piezometerLabels?: [string, string, string];
  fluidColorHex?: string;
  fluidOpacity?: number;
  isGas?: boolean;
  useFrenchComma?: boolean;
  height?: number;
}

const PARTICLE_COUNT = 380;

// Module-level pre-allocated math objects (zero allocations inside render loop)
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();

interface ParticleState {
  s: number; // axial progress [0, 1]
  rFrac: number; // normalized radius [0, 0.92]
  theta: number; // angle [0, 2*PI]
  phase: number; // jitter phase
}

const GEOMETRY_LABELS: Array<{ id: FlowGeometryType; label: string }> = [
  { id: 'straight', label: 'Conduite droite' },
  { id: 'venturi', label: 'Tube Venturi' },
  { id: 'elbow90', label: 'Coude 90°' },
  { id: 'sudden_expansion', label: 'Élargissement brusque' },
  { id: 'sphere_obstacle', label: 'Obstacle sphérique' },
];

function computeLocalRadius(geom: FlowGeometryType, s: number, ratioD2D1: number): number {
  const baseR = 0.62;
  if (geom === 'venturi') {
    const throatScale = Math.max(0.32, Math.min(0.82, ratioD2D1 || 0.52));
    const gauss = Math.exp(-Math.pow((s - 0.48) / 0.14, 2));
    return baseR * (1 - (1 - throatScale) * gauss);
  }
  if (geom === 'sudden_expansion') {
    const expScale = Math.max(1.28, Math.min(1.85, ratioD2D1 || 1.62));
    const smoothStep = 1 / (1 + Math.exp(-(s - 0.38) * 65));
    return baseR * (0.68 + (expScale * 0.68 - 0.68) * smoothStep);
  }
  return baseR;
}

function getCenterlinePointAndTangent(
  geom: FlowGeometryType,
  s: number,
  outPos: THREE.Vector3,
  outTan: THREE.Vector3
): void {
  if (geom !== 'elbow90') {
    const x = -4.0 + s * 8.0;
    outPos.set(x, 0, 0);
    outTan.set(1, 0, 0);
    return;
  }

  // Smooth 90° bend in XZ plane: straight [-4, -1.2], 90° arc radius R=2.4, straight to Z=+4
  if (s < 0.32) {
    const u = s / 0.32;
    outPos.set(-4.0 + u * 2.8, 0, -1.4);
    outTan.set(1, 0, 0);
  } else if (s < 0.68) {
    const u = (s - 0.32) / 0.36;
    const ang = -Math.PI / 2 + u * (Math.PI / 2);
    const arcR = 2.2;
    // Arc center at (-1.2, 0, 0.8): starts at (-1.2, 0, -1.4) for ang = -PI/2, ends at (+1.0, 0, +0.8) for ang = 0
    outPos.set(-1.2 + arcR * Math.cos(ang), 0, 0.8 + arcR * Math.sin(ang));
    outTan.set(-Math.sin(ang), 0, Math.cos(ang)).normalize();
  } else {
    const u = (s - 0.68) / 0.32;
    outPos.set(1.0, 0, 0.8 + u * 2.8);
    outTan.set(0, 0, 1);
  }
}

export function FluidFlow3DViewer({
  geometry,
  onChangeGeometry,
  diameterMm,
  secondaryDiameterMm,
  lengthM,
  velocityMs,
  reynolds,
  headLossM,
  deltaPressureKpa,
  piezometerHeadsM,
  piezometerLabels,
  fluidColorHex = '#0ea5e9',
  fluidOpacity = 0.78,
  isGas = false,
  useFrenchComma = true,
  height = 400,
}: FluidFlow3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [internalGeom, setInternalGeom] = useState<FlowGeometryType>(geometry);
  const activeGeometry = onChangeGeometry ? geometry : internalGeom;
  const setGeometry = (g: FlowGeometryType) => {
    if (onChangeGeometry) onChangeGeometry(g);
    else setInternalGeom(g);
  };

  const [showStreamlines, setShowStreamlines] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showPiezometers, setShowPiezometers] = useState(true);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [cameraPresetTick, setCameraPresetTick] = useState<{
    mode: 'iso' | 'profile' | 'section';
    seq: number;
  }>({ mode: 'iso', seq: 0 });
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Refs synced to props for 60 FPS loop without tearing down WebGL context
  const simRef = useRef({
    geometry: activeGeometry,
    velocityMs,
    reynolds,
    ratioD2D1:
      diameterMm > 0 && secondaryDiameterMm
        ? secondaryDiameterMm / diameterMm
        : activeGeometry === 'venturi'
          ? 0.52
          : 1.62,
    fluidColorHex,
    fluidOpacity,
    isGas,
    piezometerHeadsM: piezometerHeadsM ?? [10, 8.8, 7.6],
    showStreamlines,
    showVectors,
    showPiezometers,
  });

  simRef.current = {
    geometry: activeGeometry,
    velocityMs,
    reynolds,
    ratioD2D1:
      diameterMm > 0 && secondaryDiameterMm
        ? secondaryDiameterMm / diameterMm
        : activeGeometry === 'venturi'
          ? 0.52
          : 1.62,
    fluidColorHex,
    fluidOpacity,
    isGas,
    piezometerHeadsM: piezometerHeadsM ?? [10, 8.8, 7.6],
    showStreamlines,
    showVectors,
    showPiezometers,
  };

  const cameraTargetPresetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0, 3.2, 8.6),
    target: new THREE.Vector3(0, 0.4, 0),
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isMaximized || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMaximized(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMaximized]);

  useEffect(() => {
    if (cameraPresetTick.seq === 0) return;
    const isElbow = activeGeometry === 'elbow90';
    if (cameraPresetTick.mode === 'iso') {
      cameraTargetPresetRef.current = {
        active: true,
        pos: isElbow ? new THREE.Vector3(4.8, 5.2, 5.6) : new THREE.Vector3(0.4, 3.1, 8.5),
        target: isElbow ? new THREE.Vector3(-0.6, 0.3, 0.4) : new THREE.Vector3(0, 0.35, 0),
      };
    } else if (cameraPresetTick.mode === 'profile') {
      cameraTargetPresetRef.current = {
        active: true,
        pos: isElbow ? new THREE.Vector3(0, 9.2, 0.4) : new THREE.Vector3(0, 0.55, 9.6),
        target: isElbow ? new THREE.Vector3(-0.6, 0, 0.4) : new THREE.Vector3(0, 0.35, 0),
      };
    } else {
      cameraTargetPresetRef.current = {
        active: true,
        pos: isElbow ? new THREE.Vector3(7.5, 1.2, -1.4) : new THREE.Vector3(-7.6, 0.8, 0.4),
        target: isElbow ? new THREE.Vector3(-1.2, 0, -1.4) : new THREE.Vector3(0, 0, 0),
      };
    }
  }, [cameraPresetTick, activeGeometry]);

  const regime = useMemo(() => {
    if (!Number.isFinite(reynolds) || reynolds <= 0) {
      return { label: 'Repos (Q = 0)', color: '#64748b' };
    }
    if (reynolds < 2100) return { label: 'Laminaire (Poiseuille)', color: '#059669' };
    if (reynolds <= 4000) return { label: 'Transitoire (instable)', color: '#d97706' };
    return { label: 'Turbulent (tourbillons 3D)', color: '#dc2626' };
  }, [reynolds]);

  const fmt = (val: number, d = 2) => {
    if (!Number.isFinite(val)) return '—';
    const s = val.toFixed(d);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  // Dedicated static Scene & Renderer lifecycle (rebuilds only CAD assembly cleanly when geometry/layers change)
  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    conduitGroup: THREE.Group;
    streamlinesGroup: THREE.Group;
    vectorsGroup: THREE.Group;
    piezoGroup: THREE.Group;
    piezoFluidMeshes: THREE.Mesh[];
    fluidMesh: THREE.Mesh | null;
    isSoftwareGl: boolean;
  } | null>(null);

  // Initialize WebGLRenderer, Lights, RoomEnvironment, OrbitControls, Recycled Particle InstancedMesh
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(300, container.clientWidth || 640);
    const h = Math.max(240, container.clientHeight || height);

    const renderer = createFluidRenderer(width, height === h ? h : h, isSoftwareGl);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x0b1220 : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.028);

    const envTexture = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(42, width / h, 0.1, 100);
    camera.position.set(0.4, 3.1, 8.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 18;
    controls.target.set(0, 0.35, 0);
    controls.addEventListener('start', () => {
      cameraTargetPresetRef.current.active = false;
    });

    // Studio 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, isDark ? 0x0f172a : 0xcbd5e1, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(6, 10, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Grounded lab bench & grid
    const benchGeo = new THREE.PlaneGeometry(24, 16);
    benchGeo.rotateX(-Math.PI / 2);
    const benchMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x0f172a : 0xe2e8f0,
      roughness: 0.88,
      metalness: 0.08,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.position.y = -1.25;
    benchMesh.receiveShadow = !isSoftwareGl;
    scene.add(benchMesh);

    const gridHelper = new THREE.GridHelper(16, 24, isDark ? 0x334155 : 0x94a3b8, isDark ? 0x1e293b : 0xcbd5e1);
    gridHelper.position.y = -1.23;
    scene.add(gridHelper);

    // CAD hierarchy groups
    const conduitGroup = new THREE.Group();
    const streamlinesGroup = new THREE.Group();
    const vectorsGroup = new THREE.Group();
    const piezoGroup = new THREE.Group();
    scene.add(conduitGroup, streamlinesGroup, vectorsGroup, piezoGroup);

    sceneObjectsRef.current = {
      scene,
      conduitGroup,
      streamlinesGroup,
      vectorsGroup,
      piezoGroup,
      piezoFluidMeshes: [],
      fluidMesh: null,
      isSoftwareGl,
    };

    // Recycled InstancedMesh for fluid tracer particles
    const particleGeo = new THREE.SphereGeometry(0.044, 10, 10);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(fluidColorHex),
      emissiveIntensity: 0.35,
    });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(particleMesh);

    const particles: ParticleState[] = Array.from({ length: PARTICLE_COUNT }, (_, idx) => ({
      s: (idx / PARTICLE_COUNT + Math.random() * 0.03) % 1,
      rFrac: Math.sqrt(Math.random()) * 0.88,
      theta: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
    }));

    // Seed initial particle colors
    const baseCol = new THREE.Color(fluidColorHex);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      _col.copy(baseCol).offsetHSL((i % 7 - 3) * 0.012, 0, (i % 5 - 2) * 0.04);
      particleMesh.setColorAt(i, _col);
    }
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const ht = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = w / ht;
      camera.updateProjectionMatrix();
      renderer.setSize(w, ht, false);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const timers: number[] = [];
    let disposed = false;
    let lastTime = performance.now();
    const tanVec = new THREE.Vector3();
    const normVec = new THREE.Vector3();
    const binormVec = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const re = Math.max(0, sim.reynolds);
      const vMag = Math.max(0, sim.velocityMs);
      const visualSpeedBase = vMag <= 0.001 ? 0 : Math.min(1.8, 0.14 + vMag * 0.16);
      const isLaminar = re > 0 && re < 2100;
      const isTrans = re >= 2100 && re <= 4000;
      const isTurb = re > 4000;

      // Update active layer visibility without recreating geometry
      streamlinesGroup.visible = sim.showStreamlines;
      vectorsGroup.visible = sim.showVectors;
      piezoGroup.visible = sim.showPiezometers;

      // Smoothly tint particle emissive color and core liquid translucency
      particleMat.emissive.set(sim.fluidColorHex);
      if (sceneObjectsRef.current?.fluidMesh) {
        const fmMat = sceneObjectsRef.current.fluidMesh.material as THREE.MeshPhysicalMaterial;
        fmMat.color.set(sim.fluidColorHex);
        fmMat.opacity = sim.isGas ? Math.min(0.28, sim.fluidOpacity * 0.45) : Math.max(0.18, sim.fluidOpacity * 0.42);
      }

      // Exponentially damp camera preset transitions
      const preset = cameraTargetPresetRef.current;
      if (preset.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, preset.pos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, preset.pos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, preset.pos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, preset.target.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, preset.target.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, preset.target.z, 6, dt);
        if (camera.position.distanceTo(preset.pos) < 0.04) {
          preset.active = false;
        }
      }

      // Advance particle trajectories according to Reynolds regime and local diameter
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        const localR = computeLocalRadius(sim.geometry, p.s, sim.ratioD2D1);
        const areaRatio = Math.pow(0.62 / localR, 2);

        let radialProfile = 1;
        if (isLaminar) {
          radialProfile = Math.max(0.15, 2 * (1 - p.rFrac * p.rFrac));
        } else if (isTrans) {
          radialProfile = Math.max(0.35, 1.35 * Math.pow(1 - p.rFrac, 1 / 4));
        } else if (isTurb) {
          radialProfile = Math.max(0.55, 1.22 * Math.pow(1 - p.rFrac, 1 / 7));
        }

        const ds = visualSpeedBase * areaRatio * radialProfile * dt * 0.34;
        p.s = (p.s + ds) % 1;

        if (isTrans) {
          p.theta += dt * 0.55 * Math.sin(now * 0.004 + p.phase);
        } else if (isTurb) {
          p.theta += dt * (1.8 + 1.2 * Math.sin(p.s * 14 + p.phase));
          p.rFrac = THREE.MathUtils.clamp(
            p.rFrac + Math.sin(now * 0.008 + p.phase + p.s * 12) * 0.18 * dt,
            0.05,
            0.9
          );
        }

        getCenterlinePointAndTangent(sim.geometry, p.s, _pos, tanVec);
        normVec.crossVectors(tanVec, upAxis);
        if (normVec.lengthSq() < 1e-4) normVec.set(0, 0, 1);
        normVec.normalize();
        binormVec.crossVectors(normVec, tanVec).normalize();

        let radialOffset = p.rFrac * (localR * 0.84);
        // Deflect around central sphere obstacle at s = 0.45
        if (sim.geometry === 'sphere_obstacle') {
          const distS = (p.s - 0.45) * 8.0;
          if (Math.abs(distS) < 0.72) {
            const minClear = Math.sqrt(Math.max(0, 0.34 * 0.34 - distS * distS * 0.25)) + 0.08;
            radialOffset = Math.max(radialOffset, minClear);
          } else if (distS > 0.28 && distS < 1.8 && isTurb) {
            // Wake eddies downstream of sphere
            radialOffset *= 0.85 + 0.22 * Math.sin(distS * 8 + now * 0.01 + p.phase);
          }
        }

        // Sudden expansion corner recirculation eddy
        if (sim.geometry === 'sudden_expansion' && p.s > 0.38 && p.s < 0.56 && p.rFrac > 0.65) {
          p.theta += dt * 2.5;
        }

        const cosT = Math.cos(p.theta);
        const sinT = Math.sin(p.theta);
        _pos.addScaledVector(normVec, radialOffset * cosT);
        _pos.addScaledVector(binormVec, radialOffset * sinT);

        const pScale = isTurb ? 0.9 + 0.35 * ((i % 3) - 1) * 0.3 : 1;
        _scale.setScalar(pScale);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        particleMesh.setMatrixAt(i, _mat4);
      }
      particleMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => timers.push(id));
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      resizeObserver.disconnect();
      controls.dispose();
      disposeObject3D(scene);
      envTexture.dispose();
      renderer.dispose();
      sceneObjectsRef.current = null;
    };
    // Only re-initialize renderer/context when dark mode or fullscreen portal toggles
  }, [isDark, isMaximized, height]);

  // Rebuild CAD pipe shell, obstacle, streamlines, velocity profile vectors, and 3D piezometers when geometry/parameters change
  useEffect(() => {
    const ctx = sceneObjectsRef.current;
    if (!ctx) return;
    const {
      conduitGroup,
      streamlinesGroup,
      vectorsGroup,
      piezoGroup,
      isSoftwareGl,
    } = ctx;

    // Cleanly dispose previous sub-geometries and materials before rebuilding
    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        disposeObject3D(child);
      }
    };
    clearGroup(conduitGroup);
    clearGroup(streamlinesGroup);
    clearGroup(vectorsGroup);
    clearGroup(piezoGroup);
    ctx.piezoFluidMeshes = [];

    const ratioD2D1 =
      diameterMm > 0 && secondaryDiameterMm
        ? secondaryDiameterMm / diameterMm
        : activeGeometry === 'venturi'
          ? 0.52
          : 1.62;

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x93c5fd : 0xe0f2fe,
      metalness: 0.05,
      roughness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.42,
      ior: 1.48,
      thickness: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const fluidCoreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(fluidColorHex),
      metalness: 0.02,
      roughness: 0.25,
      transparent: true,
      opacity: isGas ? Math.min(0.24, fluidOpacity * 0.4) : Math.max(0.18, fluidOpacity * 0.36),
      depthWrite: false,
    });

    const flangeMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x64748b : 0x475569,
      metalness: 0.85,
      roughness: 0.28,
    });

    const standMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x334155 : 0x64748b,
      metalness: 0.55,
      roughness: 0.55,
    });

    // Build Primary Pipe Shell + Inner Fluid Core
    if (activeGeometry === 'elbow90') {
      const pathPts: THREE.Vector3[] = [];
      const pTmp = new THREE.Vector3();
      const tTmp = new THREE.Vector3();
      for (let i = 0; i <= 48; i++) {
        getCenterlinePointAndTangent('elbow90', i / 48, pTmp, tTmp);
        pathPts.push(pTmp.clone());
      }
      const curve = new THREE.CatmullRomCurve3(pathPts);
      const outerMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.65, 28, false), glassMat);
      outerMesh.renderOrder = 5;
      const innerMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.56, 24, false), fluidCoreMat);
      innerMesh.renderOrder = 3;
      conduitGroup.add(innerMesh, outerMesh);
      ctx.fluidMesh = innerMesh;

      // Inlet flange at (-4, 0, -1.4), outlet flange at (+1.0, 0, +3.6)
      const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 24), flangeMat);
      f1.rotation.z = Math.PI / 2;
      f1.position.set(-4.0, 0, -1.4);
      const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 24), flangeMat);
      f2.rotation.x = Math.PI / 2;
      f2.position.set(1.0, 0, 3.6);
      conduitGroup.add(f1, f2);

      // Grounded cradles
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.9), standMat);
      s1.position.set(-3.1, -0.89, -1.4);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.32), standMat);
      s2.position.set(1.0, -0.89, 2.7);
      conduitGroup.add(s1, s2);
    } else {
      // LatheGeometry revolved along Y then rotated onto X axis (-4 to +4)
      const latheOuter: THREE.Vector2[] = [];
      const latheInner: THREE.Vector2[] = [];
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const r = computeLocalRadius(activeGeometry, s, ratioD2D1);
        const y = -4.0 + s * 8.0;
        latheOuter.push(new THREE.Vector2(r + 0.04, y));
        latheInner.push(new THREE.Vector2(r * 0.9, y));
      }
      const outerGeo = new THREE.LatheGeometry(latheOuter, 32);
      outerGeo.rotateZ(-Math.PI / 2);
      const innerGeo = new THREE.LatheGeometry(latheInner, 28);
      innerGeo.rotateZ(-Math.PI / 2);

      const outerMesh = new THREE.Mesh(outerGeo, glassMat);
      outerMesh.renderOrder = 5;
      const innerMesh = new THREE.Mesh(innerGeo, fluidCoreMat);
      innerMesh.renderOrder = 3;
      conduitGroup.add(innerMesh, outerMesh);
      ctx.fluidMesh = innerMesh;

      // Inlet & Outlet Bolted Flanges
      const rIn = computeLocalRadius(activeGeometry, 0, ratioD2D1);
      const rOut = computeLocalRadius(activeGeometry, 1, ratioD2D1);
      const f1 = new THREE.Mesh(new THREE.CylinderGeometry(rIn + 0.24, rIn + 0.24, 0.14, 24), flangeMat);
      f1.rotation.z = Math.PI / 2;
      f1.position.set(-4.0, 0, 0);
      const f2 = new THREE.Mesh(new THREE.CylinderGeometry(rOut + 0.24, rOut + 0.24, 0.14, 24), flangeMat);
      f2.rotation.z = Math.PI / 2;
      f2.position.set(4.0, 0, 0);
      conduitGroup.add(f1, f2);

      // Bolt heads around flanges (InstancedMesh)
      const boltGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8);
      boltGeo.rotateZ(Math.PI / 2);
      const bolts = new THREE.InstancedMesh(boltGeo, flangeMat, 16);
      const bDummy = new THREE.Object3D();
      for (let b = 0; b < 8; b++) {
        const ang = (b / 8) * Math.PI * 2;
        bDummy.position.set(-4.0, Math.cos(ang) * (rIn + 0.14), Math.sin(ang) * (rIn + 0.14));
        bDummy.updateMatrix();
        bolts.setMatrixAt(b, bDummy.matrix);
        bDummy.position.set(4.0, Math.cos(ang) * (rOut + 0.14), Math.sin(ang) * (rOut + 0.14));
        bDummy.updateMatrix();
        bolts.setMatrixAt(b + 8, bDummy.matrix);
      }
      bolts.instanceMatrix.needsUpdate = true;
      conduitGroup.add(bolts);

      // Grounded Support Saddles (flush with y = -1.25 floor)
      [-2.8, 2.8].forEach((xPos, idx) => {
        const rLocal = idx === 0 ? rIn : rOut;
        const hCol = Math.max(0.2, 1.25 - rLocal);
        const colMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, hCol, 0.72), standMat);
        colMesh.position.set(xPos, -1.25 + hCol / 2, 0);
        conduitGroup.add(colMesh);
      });

      // Geometry-specific internal accent: sphere obstacle or step collar
      if (activeGeometry === 'sphere_obstacle') {
        const sphereMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          metalness: 0.72,
          roughness: 0.22,
        });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), sphereMat);
        sphere.position.set(-0.4, 0, 0);
        const sting = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 12), flangeMat);
        sting.position.set(-0.4, -0.32, 0);
        conduitGroup.add(sphere, sting);
      } else if (activeGeometry === 'sudden_expansion') {
        const stepRing = new THREE.Mesh(
          new THREE.RingGeometry(rIn, rOut, 32),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide })
        );
        stepRing.rotation.y = Math.PI / 2;
        stepRing.position.set(-4.0 + 0.38 * 8.0, 0, 0);
        conduitGroup.add(stepRing);
      }
    }

    // Streamlines Layer (7 3D streamlines)
    const isTurb = reynolds > 4000;
    const isTrans = reynolds >= 2100 && reynolds <= 4000;
    const lineMat = new THREE.LineBasicMaterial({
      color: isTurb ? 0xf59e0b : isTrans ? 0x10b981 : 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    const pTmp = new THREE.Vector3();
    const tTmp = new THREE.Vector3();
    const nTmp = new THREE.Vector3();
    const bTmp = new THREE.Vector3();
    const yUp = new THREE.Vector3(0, 1, 0);

    for (let lane = 0; lane < 7; lane++) {
      const rFrac = lane === 0 ? 0 : 0.42 + ((lane % 2) * 0.24);
      const ang = (lane / 6) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let step = 0; step <= 44; step++) {
        const s = step / 44;
        const rLocal = computeLocalRadius(activeGeometry, s, ratioD2D1);
        getCenterlinePointAndTangent(activeGeometry, s, pTmp, tTmp);
        nTmp.crossVectors(tTmp, yUp);
        if (nTmp.lengthSq() < 1e-4) nTmp.set(0, 0, 1);
        nTmp.normalize();
        bTmp.crossVectors(nTmp, tTmp).normalize();

        let rad = rFrac * (rLocal * 0.78);
        if (activeGeometry === 'sphere_obstacle') {
          const distS = (s - 0.45) * 8.0;
          if (Math.abs(distS) < 0.72) {
            rad = Math.max(rad, Math.sqrt(Math.max(0, 0.34 * 0.34 - distS * distS * 0.25)) + 0.07);
          }
        }
        const swirl = isTurb ? 0.06 * Math.sin(s * 24 + lane * 1.4) : isTrans ? 0.025 * Math.sin(s * 14 + lane) : 0;
        const pt = pTmp
          .clone()
          .addScaledVector(nTmp, rad * Math.cos(ang + swirl * 3))
          .addScaledVector(bTmp, rad * Math.sin(ang + swirl * 3));
        pts.push(pt);
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      streamlinesGroup.add(new THREE.Line(lineGeo, lineMat));
    }

    // Velocity Profile Vectors Layer (cross-section at s = 0.22)
    const vecProfileMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.2,
    });
    const rSec = computeLocalRadius(activeGeometry, 0.22, ratioD2D1);
    const xSec = activeGeometry === 'elbow90' ? -2.2 : -4.0 + 0.22 * 8.0;
    const zSec = activeGeometry === 'elbow90' ? -1.4 : 0;
    const ySamples = [-0.72, -0.45, -0.2, 0, 0.2, 0.45, 0.72];
    const isLam = reynolds > 0 && reynolds < 2100;
    ySamples.forEach((yf) => {
      const absR = Math.abs(yf);
      const profileScale =
        velocityMs <= 0.001
          ? 0.08
          : isLam
            ? Math.max(0.2, 1 - absR * absR)
            : Math.max(0.45, Math.pow(1 - absR, 1 / 7));
      const arrowLen = 0.25 + profileScale * 0.85;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, arrowLen, 8), vecProfileMat);
      shaft.rotation.z = -Math.PI / 2;
      shaft.position.set(xSec + arrowLen / 2, yf * rSec * 0.9, zSec);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 10), vecProfileMat);
      tip.rotation.z = -Math.PI / 2;
      tip.position.set(xSec + arrowLen + 0.06, yf * rSec * 0.9, zSec);
      vectorsGroup.add(shaft, tip);
    });

    // 3D Piezometric Tubes Layer (3 glass standpipes rising from pipe taps)
    const heads = piezometerHeadsM ?? [10, 8.8, 7.6];
    const maxHead = Math.max(...heads.map((v) => Math.abs(v)), 1);
    const minHead = Math.min(...heads);
    const spanHead = Math.max(0.5, maxHead - minHead);
    const tapCoords: number[] = [0.16, 0.46, 0.84];

    const piezoGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.32,
      roughness: 0.1,
      metalness: 0.05,
      depthWrite: false,
    });
    const piezoColMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(fluidColorHex),
      emissive: new THREE.Color(fluidColorHex),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });

    tapCoords.forEach((sTap, idx) => {
      const pTap = new THREE.Vector3();
      const tTap = new THREE.Vector3();
      getCenterlinePointAndTangent(activeGeometry, sTap, pTap, tTap);
      const rTap = computeLocalRadius(activeGeometry, sTap, ratioD2D1);

      const tubeHeight = 2.4;
      const tubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, tubeHeight, 16), piezoGlassMat);
      tubeMesh.position.set(pTap.x, rTap + tubeHeight / 2, pTap.z);
      piezoGroup.add(tubeMesh);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), flangeMat);
      collar.position.set(pTap.x, rTap + 0.03, pTap.z);
      piezoGroup.add(collar);

      const normFill = 0.22 + ((heads[idx] - minHead) / spanHead) * 0.65;
      const colH = Math.max(0.2, normFill * (tubeHeight - 0.18));
      const liquidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, colH, 14), piezoColMat);
      liquidMesh.position.set(pTap.x, rTap + colH / 2 + 0.04, pTap.z);
      piezoGroup.add(liquidMesh);
      ctx.piezoFluidMeshes.push(liquidMesh);
    });
  }, [activeGeometry, diameterMm, secondaryDiameterMm, piezometerHeadsM, fluidColorHex, fluidOpacity, isGas, isDark, velocityMs, reynolds]);

  const cardShell = (
    <div
      onClick={isMaximized ? (e) => e.stopPropagation() : undefined}
      className={
        isMaximized
          ? 'w-full flex-1 min-h-0 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 gap-3 shadow-2xl'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3'
      }
    >
      {/* Top Header + Geometry Selector */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              Prévisualisateur 3D CFD (Three.js / WebGL)
            </h3>
            <span
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold border"
              style={{
                color: regime.color,
                borderColor: `${regime.color}55`,
                backgroundColor: `${regime.color}14`,
              }}
            >
              {regime.label}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
            D = {fmt(diameterMm, 0)} mm · L = {fmt(lengthM, 1)} m · v = {fmt(velocityMs, 2)} m/s · Re = {fmt(reynolds, 0)} · ΔH = {fmt(headLossM, 2)} mCE
            {deltaPressureKpa !== undefined ? ` · ΔP = ${fmt(deltaPressureKpa, 2)} kPa (${fmt(deltaPressureKpa / 100, 3)} bar)` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsMaximized((v) => !v)}
          aria-label={isMaximized ? 'Réduire la vue 3D' : 'Plein écran vue 3D'}
          className={`no-print press min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border text-xs cursor-pointer ${
            isMaximized
              ? 'bg-[#0066CC] border-[#0066CC] text-white font-semibold'
              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          {isMaximized ? (
            <>
              <Minimize2 className="w-4 h-4" />
              <span>Réduire</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Plein écran</span>
            </>
          )}
        </button>
      </div>

      {/* Geometry Pills */}
      <div className="no-print shrink-0 flex flex-wrap items-center gap-1.5">
        {GEOMETRY_LABELS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGeometry(g.id)}
            className={`press min-h-[38px] px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
              activeGeometry === g.id
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-sky-400'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Isolated 3D WebGL Viewport + Collapsible Bottom Dock */}
      <div
        className={`relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950 ${
          isMaximized ? 'flex-1 min-h-[300px]' : ''
        }`}
        style={isMaximized ? undefined : { height }}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Piezometer Heads Readout (Top-Left solid card, no backdrop-filter) */}
        {showPiezometers && piezometerHeadsM && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1.5 rounded-lg bg-white/92 dark:bg-slate-900/92 border border-slate-200 dark:border-slate-700 text-[10px] font-mono tabular-nums text-slate-700 dark:text-slate-200 space-y-0.5">
            <div className="font-semibold text-sky-700 dark:text-sky-400">
              Piézomètres (LP en mCE)
            </div>
            <div className="flex flex-wrap gap-2.5">
              <span>{piezometerLabels?.[0] || 'P1'} : {fmt(piezometerHeadsM[0], 2)} m</span>
              <span>{piezometerLabels?.[1] || 'P2'} : {fmt(piezometerHeadsM[1], 2)} m</span>
              <span>{piezometerLabels?.[2] || 'P3'} : {fmt(piezometerHeadsM[2], 2)} m</span>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Control Dock (Zero backdrop-filter per WebGL perf spec) */}
        <div className="no-print absolute bottom-2.5 left-1/2 -translate-x-1/2 max-w-[96%] flex flex-col items-center gap-1 z-10">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="px-2.5 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white/92 dark:bg-slate-900/92 text-[10px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
          >
            {hudCollapsed ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{hudCollapsed ? 'Afficher contrôles 3D' : 'Masquer HUD'}</span>
          </button>

          {!hudCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/94 dark:bg-slate-900/94 shadow-md text-[11px]">
              <button
                type="button"
                onClick={() => setShowStreamlines((v) => !v)}
                className={`min-h-[34px] px-2.5 rounded-lg border font-medium cursor-pointer ${
                  showStreamlines
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Lignes de courant
              </button>
              <button
                type="button"
                onClick={() => setShowVectors((v) => !v)}
                className={`min-h-[34px] px-2.5 rounded-lg border font-medium cursor-pointer ${
                  showVectors
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Vecteurs v(r)
              </button>
              <button
                type="button"
                onClick={() => setShowPiezometers((v) => !v)}
                className={`min-h-[34px] px-2.5 rounded-lg border font-medium cursor-pointer ${
                  showPiezometers
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Piézomètres 3D
              </button>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              {(['iso', 'profile', 'section'] as const).map((camMode) => (
                <button
                  key={camMode}
                  type="button"
                  onClick={() => setCameraPresetTick((s) => ({ mode: camMode, seq: s.seq + 1 }))}
                  className="min-h-[34px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {camMode === 'iso' ? 'Vue Iso' : camMode === 'profile' ? 'Profil' : 'Section'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCameraPresetTick((s) => ({ mode: 'iso', seq: s.seq + 1 }))}
                title="Recentrer la caméra 3D"
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (isMaximized && typeof document !== 'undefined') {
    return (
      <>
        <div
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center gap-3 text-center"
          style={{ minHeight: height }}
        >
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Prévisualiseur 3D CFD affiché en plein écran
          </p>
          <button
            type="button"
            onClick={() => setIsMaximized(false)}
            className="press min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
            <span>Réduire ici</span>
          </button>
        </div>
        {createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Prévisualiseur 3D CFD agrandi"
            onClick={() => setIsMaximized(false)}
            className="no-print fixed inset-0 z-[70] flex flex-col bg-slate-950/75 p-2 sm:p-5"
          >
            {cardShell}
          </div>,
          document.body
        )}
      </>
    );
  }

  return cardShell;
}
