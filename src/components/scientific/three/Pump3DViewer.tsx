import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import {
  createFluidRenderer,
  detectSoftwareGl,
  disposeObject3D,
  sampleHydraulicColor,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './threeUtils';

export type Pump3DMode = 'cutaway' | 'cavitation' | 'series_parallel';

export interface Pump3DViewerProps {
  mode: Pump3DMode;
  onChangeMode?: (mode: Pump3DMode) => void;
  pumpName: string;
  ratedRpm: number | null;
  impellerDiameterMm: number | null;
  qDisplay: number | null;
  qUnit: string;
  hOpM: number | null;
  npshaM: number;
  npshrM: number | null;
  combineMode?: 'series' | 'parallel';
  onChangeCombineMode?: (m: 'series' | 'parallel') => void;
  secondPumpName?: string;
  useFrenchComma?: boolean;
  height?: number;
}

const FLOW_PARTICLE_COUNT = 220;
const BUBBLE_COUNT = 200;

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();

interface FlowParticle {
  t: number;
  lane: number;
  theta0: number;
  rNorm: number;
}

interface VaporBubble {
  t: number;
  angle: number;
  rFrac: number;
  size: number;
}

const MODE_OPTIONS: Array<{ id: Pump3DMode; label: string }> = [
  { id: 'cutaway', label: 'Pompe écorchée 3D' },
  { id: 'cavitation', label: 'Cavitation aspiration' },
  { id: 'series_parallel', label: 'Banc Série / Parallèle' },
];

export function Pump3DViewer({
  mode,
  onChangeMode,
  pumpName,
  ratedRpm,
  impellerDiameterMm,
  qDisplay,
  qUnit,
  hOpM,
  npshaM,
  npshrM,
  combineMode = 'parallel',
  onChangeCombineMode,
  secondPumpName,
  useFrenchComma = true,
  height = 390,
}: Pump3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [hudExpanded, setHudExpanded] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [localMode, setLocalMode] = useState<Pump3DMode>(mode);

  useEffect(() => {
    setLocalMode(mode);
  }, [mode]);

  const activeMode = onChangeMode ? mode : localMode;
  const setActiveMode = (next: Pump3DMode) => {
    if (onChangeMode) onChangeMode(next);
    else setLocalMode(next);
  };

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

  const fmt = (val: number | null, d = 2) => {
    if (val === null || !Number.isFinite(val)) return '—';
    const s = val.toFixed(d);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  const marginM = npshrM !== null ? npshaM - npshrM : null;
  const cavitationStatus = useMemo(() => {
    if (marginM === null) {
      return { label: 'NPSHr non fourni', tone: 'text-slate-600 dark:text-slate-300' };
    }
    if (marginM < 0) {
      return { label: 'Cavitation sévère (NPSHa < NPSHr)', tone: 'text-rose-600 dark:text-rose-400' };
    }
    if (marginM < 0.5) {
      return { label: 'Marge insuffisante (< 0,5 m)', tone: 'text-amber-600 dark:text-amber-400' };
    }
    return { label: 'Régime sain (sans cavitation)', tone: 'text-emerald-600 dark:text-emerald-400' };
  }, [marginM]);

  const liveParamsRef = useRef({
    activeMode,
    ratedRpm: ratedRpm && ratedRpm > 0 ? ratedRpm : 1450,
    qDisplay: qDisplay && qDisplay > 0 ? qDisplay : 45,
    npshaM,
    npshrM,
    combineMode,
  });

  useEffect(() => {
    liveParamsRef.current = {
      activeMode,
      ratedRpm: ratedRpm && ratedRpm > 0 ? ratedRpm : 1450,
      qDisplay: qDisplay && qDisplay > 0 ? qDisplay : 45,
      npshaM,
      npshrM,
      combineMode,
    };
  }, [activeMode, ratedRpm, qDisplay, npshaM, npshrM, combineMode]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isDark = document.documentElement.classList.contains('dark');
    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(280, mount.clientWidth || 640);
    const viewHeight = Math.max(240, mount.clientHeight || height);

    const renderer = createFluidRenderer(width, viewHeight, isSoftwareGl);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x0b1220 : 0xf1f5f9);
    const envTex = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(42, width / viewHeight, 0.1, 80);
    if (activeMode === 'series_parallel') {
      camera.position.set(0.4, 3.8, 7.8);
    } else if (activeMode === 'cavitation') {
      camera.position.set(2.9, 1.8, 3.6);
    } else {
      camera.position.set(3.4, 2.2, 4.1);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 16;
    controls.target.set(0, 0.25, 0);
    controls.update();

    // Three-point studio lighting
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

    // Ground plane + grid
    const rigGroup = new THREE.Group();
    scene.add(rigGroup);

    const floorGeo = new THREE.PlaneGeometry(18, 14);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x0f172a : 0xe2e8f0,
      roughness: 0.9,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.35;
    floor.receiveShadow = !isSoftwareGl;
    rigGroup.add(floor);

    const grid = new THREE.GridHelper(16, 16, isDark ? 0x334155 : 0x94a3b8, isDark ? 0x1e293b : 0xcbd5e1);
    grid.position.y = -1.34;
    rigGroup.add(grid);

    // Shared materials
    const metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.34,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.78,
      roughness: 0.28,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.76,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const glassVoluteMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x7dd3fc : 0x38bdf8,
      transparent: true,
      opacity: 0.26,
      roughness: 0.14,
      metalness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const impellerMeshes: THREE.Object3D[] = [];

    // Helper: build spiral volute + impeller unit centered around origin (shaft along Z)
    const buildCentrifugalUnit = (parent: THREE.Group, scaleFactor = 1.0, cutaway = true) => {
      const unit = new THREE.Group();
      unit.scale.setScalar(scaleFactor);

      // Baseplate skid
      const skid = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 3.1), metalDarkMat);
      skid.position.set(0, -1.25, -0.35);
      skid.castShadow = !isSoftwareGl;
      unit.add(skid);

      // Motor body (rear -Z)
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.35, 24), steelMat);
      motor.rotation.x = Math.PI / 2;
      motor.position.set(0, -0.25, -1.25);
      motor.castShadow = !isSoftwareGl;
      unit.add(motor);

      // Motor mounting foot
      const motorFoot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 1.0), metalDarkMat);
      motorFoot.position.set(0, -1.0, -1.25);
      unit.add(motorFoot);

      // Drive shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 18), steelMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(0, 0, -0.35);
      unit.add(shaft);

      // Impeller sub-group rotating around Z
      const impeller = new THREE.Group();
      impeller.position.set(0, 0, 0.15);

      const backShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 32), bronzeMat);
      backShroud.rotation.x = Math.PI / 2;
      backShroud.position.z = -0.14;
      impeller.add(backShroud);

      const hub = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 20), bronzeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.05;
      impeller.add(hub);

      // 7 curved impeller blades
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0.24, -0.02);
      bladeShape.quadraticCurveTo(0.55, 0.12, 0.82, 0.38);
      bladeShape.lineTo(0.79, 0.44);
      bladeShape.quadraticCurveTo(0.50, 0.19, 0.22, 0.04);
      bladeShape.closePath();
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.24,
        bevelEnabled: false,
      });
      bladeGeo.translate(0, 0, -0.12);

      const bladeCount = 7;
      for (let i = 0; i < bladeCount; i++) {
        const blade = new THREE.Mesh(bladeGeo, bronzeMat);
        blade.rotation.z = (i / bladeCount) * Math.PI * 2;
        impeller.add(blade);
      }

      unit.add(impeller);
      impellerMeshes.push(impeller);

      // Spiral volute casing + tangential discharge nozzle (+Y)
      const volutePts: THREE.Vector3[] = [];
      const nArc = 36;
      for (let i = 0; i <= nArc; i++) {
        const u = i / nArc;
        const ang = u * Math.PI * 1.9;
        const rad = 0.92 + 0.34 * u;
        volutePts.push(new THREE.Vector3(rad * Math.cos(ang), rad * Math.sin(ang), 0.15));
      }
      volutePts.push(new THREE.Vector3(1.24, 1.35, 0.15));
      volutePts.push(new THREE.Vector3(1.24, 2.05, 0.15));

      const voluteCurve = new THREE.CatmullRomCurve3(volutePts);
      const voluteGeo = new THREE.TubeGeometry(voluteCurve, 44, 0.28, 18, false);
      const voluteShell = new THREE.Mesh(voluteGeo, cutaway ? glassVoluteMat : steelMat);
      unit.add(voluteShell);

      // Front cutaway transparent ring + axial suction bellmouth (+Z)
      const suctionCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 1.95),
        new THREE.Vector3(0, 0, 0.42),
      ]);
      const suctionGeo = new THREE.TubeGeometry(suctionCurve, 12, 0.38, 22, false);
      const suctionPipe = new THREE.Mesh(suctionGeo, glassVoluteMat);
      unit.add(suctionPipe);

      // Suction & Discharge Flanges
      const suctionFlange = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 24), metalDarkMat);
      suctionFlange.position.set(0, 0, 1.95);
      unit.add(suctionFlange);

      const dischFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 24), metalDarkMat);
      dischFlange.position.set(1.24, 2.05, 0.15);
      unit.add(dischFlange);

      // Volute casing support leg
      const pumpLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.32), metalDarkMat);
      pumpLeg.position.set(0, -0.92, 0.15);
      unit.add(pumpLeg);

      parent.add(unit);
      return unit;
    };

    // Velocity vector builder
    const addArrow = (
      parent: THREE.Group,
      origin: THREE.Vector3,
      dir: THREE.Vector3,
      len: number,
      hex: number
    ) => {
      const arrow = new THREE.ArrowHelper(dir.clone().normalize(), origin, len, hex, 0.22, 0.12);
      parent.add(arrow);
    };

    // Build mode-specific rig
    const pipeColorSample = new THREE.Color();
    let pressureZoneMat: THREE.MeshStandardMaterial | null = null;
    let interstageMat: THREE.MeshStandardMaterial | null = null;
    let dischargeMat: THREE.MeshStandardMaterial | null = null;

    if (activeMode === 'cutaway') {
      buildCentrifugalUnit(rigGroup, 1.0, true);
      // Axial inlet vectors (-Z) and radial discharge vectors (+Y)
      addArrow(rigGroup, new THREE.Vector3(0, 0.08, 2.35), new THREE.Vector3(0, 0, -1), 0.85, 0x0ea5e9);
      addArrow(rigGroup, new THREE.Vector3(-0.14, -0.08, 2.35), new THREE.Vector3(0, 0, -1), 0.72, 0x0ea5e9);
      addArrow(rigGroup, new THREE.Vector3(1.24, 2.15, 0.15), new THREE.Vector3(0, 1, 0), 0.95, 0x10b981);
      addArrow(rigGroup, new THREE.Vector3(1.08, 2.15, 0.25), new THREE.Vector3(0, 1, 0), 0.78, 0x10b981);
    } else if (activeMode === 'cavitation') {
      buildCentrifugalUnit(rigGroup, 1.05, true);
      // Translucent suction eye sleeve colored by cavitation margin
      pressureZoneMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.28,
        roughness: 0.2,
        depthWrite: false,
      });
      const eyeRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.55, 24, 1, true),
        pressureZoneMat
      );
      eyeRing.rotation.x = Math.PI / 2;
      eyeRing.position.set(0, 0, 0.52);
      rigGroup.add(eyeRing);
    } else {
      // Series vs Parallel dual-pump test bench
      const suctionColor = sampleHydraulicColor(0.12, pipeColorSample).clone();
      const suctionMat = new THREE.MeshStandardMaterial({
        color: suctionColor,
        roughness: 0.3,
        metalness: 0.35,
      });

      const isSeries = combineMode === 'series';
      interstageMat = new THREE.MeshStandardMaterial({
        color: sampleHydraulicColor(isSeries ? 0.52 : 0.58, pipeColorSample).clone(),
        roughness: 0.3,
        metalness: 0.35,
      });
      dischargeMat = new THREE.MeshStandardMaterial({
        color: sampleHydraulicColor(isSeries ? 0.94 : 0.62, pipeColorSample).clone(),
        roughness: 0.3,
        metalness: 0.35,
      });

      const pumpA = buildCentrifugalUnit(rigGroup, 0.72, true);
      pumpA.position.set(-2.1, -0.35, 0);

      const pumpB = buildCentrifugalUnit(rigGroup, 0.72, true);
      pumpB.position.set(2.1, -0.35, 0);

      const addPipe = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 16, false), mat);
        rigGroup.add(mesh);
      };

      if (isSeries) {
        // Suction header -> Pump A suction (+Z)
        addPipe(
          [new THREE.Vector3(-4.2, -0.35, 1.4), new THREE.Vector3(-2.1, -0.35, 1.4)],
          0.2,
          suctionMat
        );
        // Interstage: Pump A discharge (+Y) -> cross-over -> Pump B suction (+Z)
        addPipe(
          [
            new THREE.Vector3(-1.21, 1.12, 0.11),
            new THREE.Vector3(-1.21, 1.65, 0.11),
            new THREE.Vector3(0.4, 1.65, 1.4),
            new THREE.Vector3(2.1, 0.55, 1.4),
            new THREE.Vector3(2.1, -0.35, 1.4),
          ],
          0.18,
          interstageMat
        );
        // High-pressure final discharge from Pump B
        addPipe(
          [
            new THREE.Vector3(2.99, 1.12, 0.11),
            new THREE.Vector3(2.99, 1.9, 0.11),
            new THREE.Vector3(4.5, 1.9, 0.11),
          ],
          0.2,
          dischargeMat
        );
        addArrow(rigGroup, new THREE.Vector3(3.6, 1.9, 0.11), new THREE.Vector3(1, 0, 0), 0.9, 0xef4444);
      } else {
        // Parallel suction manifold splitting to A and B
        addPipe(
          [new THREE.Vector3(-4.2, -0.35, 1.4), new THREE.Vector3(2.1, -0.35, 1.4)],
          0.22,
          suctionMat
        );
        // Pump A discharge -> upper collector
        addPipe(
          [
            new THREE.Vector3(-1.21, 1.12, 0.11),
            new THREE.Vector3(-1.21, 1.85, 0.11),
            new THREE.Vector3(4.5, 1.85, 0.11),
          ],
          0.2,
          interstageMat
        );
        // Pump B discharge -> upper collector (merges Q_A + Q_B)
        addPipe(
          [
            new THREE.Vector3(2.99, 1.12, 0.11),
            new THREE.Vector3(2.99, 1.85, 0.11),
          ],
          0.2,
          interstageMat
        );
        // Check valves markers on A and B discharge risers
        const valveGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.22, 16);
        const valveA = new THREE.Mesh(valveGeo, metalDarkMat);
        valveA.position.set(-1.21, 1.45, 0.11);
        const valveB = new THREE.Mesh(valveGeo, metalDarkMat);
        valveB.position.set(2.99, 1.45, 0.11);
        rigGroup.add(valveA, valveB);

        addArrow(rigGroup, new THREE.Vector3(3.5, 1.85, 0.11), new THREE.Vector3(1, 0, 0), 1.05, 0x10b981);
      }
    }

    // Recycled InstancedMesh for fluid particles
    const particleGeo = new THREE.SphereGeometry(0.042, 8, 8);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.1,
    });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, FLOW_PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    rigGroup.add(particleMesh);

    const particles: FlowParticle[] = Array.from({ length: FLOW_PARTICLE_COUNT }, (_, i) => ({
      t: i / FLOW_PARTICLE_COUNT,
      lane: i % 2,
      theta0: ((i * 2.39996) % (Math.PI * 2)),
      rNorm: 0.2 + 0.7 * (((i * 37) % 100) / 100),
    }));

    // Recycled InstancedMesh for vapor cavitation bubbles
    const bubbleGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.86,
      roughness: 0.1,
    });
    const bubbleMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
    bubbleMesh.frustumCulled = false;
    rigGroup.add(bubbleMesh);

    const bubbles: VaporBubble[] = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
      t: i / BUBBLE_COUNT,
      angle: ((i * 2.39996) % (Math.PI * 2)),
      rFrac: 0.35 + 0.55 * (((i * 19) % 100) / 100),
      size: 0.65 + 0.7 * (((i * 23) % 100) / 100),
    }));

    let rafId = 0;
    const timers: number[] = [];
    const registerTimer = (id: number) => timers.push(id);
    let disposed = false;
    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        activeMode: curMode,
        ratedRpm: curRpm,
        qDisplay: curQ,
        npshaM: curNpsha,
        npshrM: curNpshr,
        combineMode: curComb,
      } = liveParamsRef.current;

      // Rotate impeller(s) proportionally to N (scaled to avoid strobe aliasing)
      const omegaVisual = Math.min(8.5, Math.max(1.2, (curRpm / 1450) * 4.2));
      for (let i = 0; i < impellerMeshes.length; i++) {
        impellerMeshes[i].rotation.z -= omegaVisual * dt;
      }

      const flowSpeedFactor = Math.min(2.6, Math.max(0.35, curQ / 45));

      // Update liquid particles
      for (let i = 0; i < FLOW_PARTICLE_COUNT; i++) {
        const p = particles[i];
        p.t += dt * 0.42 * flowSpeedFactor;
        if (p.t > 1) p.t -= 1;

        if (curMode === 'series_parallel') {
          if (curComb === 'series') {
            if (p.t < 0.25) {
              const u = p.t / 0.25;
              _pos.set(-4.1 + u * 2.0, -0.35, 1.4);
              sampleHydraulicColor(0.15, _col);
            } else if (p.t < 0.65) {
              const u = (p.t - 0.25) / 0.4;
              _pos.set(-1.21 + u * 3.31, 1.65 - Math.sin(u * Math.PI) * 0.3 - u * 2.0, 0.15 + u * 1.25);
              sampleHydraulicColor(0.55, _col);
            } else {
              const u = (p.t - 0.65) / 0.35;
              _pos.set(2.99 + u * 1.5, 1.9, 0.11);
              sampleHydraulicColor(0.92, _col);
            }
          } else {
            // Parallel split into two lanes
            const isLaneA = p.lane === 0;
            if (p.t < 0.35) {
              const u = p.t / 0.35;
              const targetX = isLaneA ? -2.1 : 2.1;
              _pos.set(-4.1 + u * (targetX + 4.1), -0.35, 1.4);
              sampleHydraulicColor(0.15, _col);
            } else if (p.t < 0.65) {
              const u = (p.t - 0.35) / 0.3;
              const px = isLaneA ? -1.21 : 2.99;
              _pos.set(px, -0.1 + u * 1.95, 0.11);
              sampleHydraulicColor(0.55, _col);
            } else {
              const u = (p.t - 0.65) / 0.35;
              const startX = isLaneA ? -1.21 : 2.99;
              _pos.set(startX + u * (4.5 - startX), 1.85, 0.11);
              sampleHydraulicColor(0.68, _col);
            }
          }
          _scale.setScalar(1.0);
        } else {
          // Cutaway or cavitation single-pump flow
          const sc = curMode === 'cavitation' ? 1.05 : 1.0;
          if (p.t < 0.36) {
            const u = p.t / 0.36;
            const r = 0.25 * p.rNorm;
            _pos.set(
              sc * r * Math.cos(p.theta0),
              sc * r * Math.sin(p.theta0),
              sc * (1.92 - u * 1.75)
            );
            sampleHydraulicColor(0.14, _col);
          } else if (p.t < 0.72) {
            const u = (p.t - 0.36) / 0.36;
            const ang = p.theta0 + u * Math.PI * 1.45;
            const rad = sc * (0.28 + u * 0.92);
            _pos.set(rad * Math.cos(ang), rad * Math.sin(ang), sc * 0.15);
            sampleHydraulicColor(0.14 + u * 0.55, _col);
          } else {
            const u = (p.t - 0.72) / 0.28;
            _pos.set(sc * (1.22 + 0.08 * Math.sin(p.theta0)), sc * (0.95 + u * 1.15), sc * 0.15);
            sampleHydraulicColor(0.75 + u * 0.18, _col);
          }
          _scale.setScalar(1.0);
        }

        _mat4.compose(_pos, _quat, _scale);
        particleMesh.setMatrixAt(i, _mat4);
        particleMesh.setColorAt(i, _col);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

      // Update cavitation bubbles
      if (curMode === 'cavitation') {
        const margin = curNpshr !== null ? curNpsha - curNpshr : 2.0;
        const severity = margin >= 0.8 ? 0 : Math.min(1, (0.8 - margin) / 1.8);

        if (pressureZoneMat) {
          if (margin < 0) pressureZoneMat.color.setHex(0xef4444);
          else if (margin < 0.5) pressureZoneMat.color.setHex(0xf59e0b);
          else pressureZoneMat.color.setHex(0x0ea5e9);
        }

        for (let i = 0; i < BUBBLE_COUNT; i++) {
          const b = bubbles[i];
          if (severity <= 0.02) {
            _scale.setScalar(0.0001);
            _pos.set(0, -10, 0);
          } else {
            b.t += dt * (0.55 + 0.6 * severity);
            if (b.t > 1) b.t -= 1;

            const spin = b.angle - now * 0.001 * omegaVisual * 0.65;
            const r = 0.2 + b.rFrac * (0.28 + b.t * 0.58);
            const zPos = 0.62 - b.t * 0.52;
            _pos.set(r * Math.cos(spin), r * Math.sin(spin), zPos);

            // Grow in low-pressure eye, implode abruptly past b.t > 0.72
            const growth = b.t < 0.72 ? Math.sin((b.t / 0.72) * Math.PI * 0.5) : Math.max(0, 1 - (b.t - 0.72) / 0.2);
            const sVal = Math.max(0.0001, b.size * severity * growth * (0.65 + 0.75 * severity));
            _scale.setScalar(sVal);
          }
          _mat4.compose(_pos, _quat, _scale);
          bubbleMesh.setMatrixAt(i, _mat4);
        }
        bubbleMesh.instanceMatrix.needsUpdate = true;
      } else {
        for (let i = 0; i < BUBBLE_COUNT; i++) {
          _scale.setScalar(0.0001);
          _pos.set(0, -10, 0);
          _mat4.compose(_pos, _quat, _scale);
          bubbleMesh.setMatrixAt(i, _mat4);
        }
        bubbleMesh.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, () => {
          rafId = requestAnimationFrame(tick);
        }, registerTimer);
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
      cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      resizeObs.disconnect();
      controls.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [activeMode, combineMode, height, isMaximized, resetTick]);

  const content = (
    <div
      className={
        isMaximized
          ? 'fixed inset-0 z-50 bg-white dark:bg-slate-950 p-4 flex flex-col gap-3'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col'
      }
    >
      {/* Header Bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((m) => {
            const active = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMode(m.id)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                {m.label}
              </button>
            );
          })}

          {activeMode === 'series_parallel' && onChangeCombineMode && (
            <div className="flex items-center gap-1 ml-1 pl-2 border-l border-slate-200 dark:border-slate-700">
              {(['series', 'parallel'] as const).map((cm) => (
                <button
                  key={cm}
                  type="button"
                  onClick={() => onChangeCombineMode(cm)}
                  className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                    combineMode === cm
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {cm === 'series' ? 'Série (H_A + H_B)' : 'Parallèle (Q_A + Q_B)'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setResetTick((v) => v + 1)}
            title="Réinitialiser la caméra 3D"
            className="min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vue 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            title={isMaximized ? 'Réduire' : 'Agrandir plein écran'}
            className="min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas + Collapsible Bottom Dock */}
      <div
        className="relative w-full overflow-hidden"
        style={{ height: isMaximized ? 'calc(100vh - 110px)' : `${height}px` }}
      >
        <div ref={containerRef} className="w-full h-full" />

        <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none flex justify-between items-end gap-2">
          <div className="pointer-events-auto bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-[11px] shadow-sm max-w-2xl">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {pumpName}
                {activeMode === 'series_parallel' && secondPumpName ? ` + ${secondPumpName}` : ''}
              </span>
              <button
                type="button"
                onClick={() => setHudExpanded((v) => !v)}
                className="text-sky-600 dark:text-sky-400 font-medium cursor-pointer shrink-0"
              >
                {hudExpanded ? 'Masquer' : 'Paramètres'}
              </button>
            </div>
            {hudExpanded && (
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                <span>N = {fmt(ratedRpm, 0)} tr/min</span>
                <span>D₁ = {fmt(impellerDiameterMm, 0)} mm</span>
                <span>
                  Q = {fmt(qDisplay, 1)} {qUnit}
                </span>
                <span>H = {fmt(hOpM, 1)} m</span>
                {activeMode === 'cavitation' && (
                  <span className={`font-sans font-semibold ${cavitationStatus.tone}`}>
                    {cavitationStatus.label} (NPSHa={fmt(npshaM, 2)} m · NPSHr={fmt(npshrM, 2)} m)
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (isMaximized && typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}
