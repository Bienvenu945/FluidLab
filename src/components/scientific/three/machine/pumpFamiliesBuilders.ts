import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
import type { ProceduralBuildOutput } from './loadMachineModel';

const FLOW_COUNT = 160;
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();

function makePart(id: string): THREE.Group {
  const g = new THREE.Group();
  g.name = `PART_${id}`;
  return g;
}

function createMaterials(isDark: boolean) {
  return {
    metalDark: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.34,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.8,
      roughness: 0.25,
    }),
    inox: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.84,
      roughness: 0.22,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.75,
      roughness: 0.26,
      side: THREE.DoubleSide,
    }),
    seal: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.2,
      roughness: 0.65,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: isDark ? 0x7dd3fc : 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      roughness: 0.14,
      metalness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

// ============================================================================
// 1. POMPE VOLUMÉTRIQUE À ENGRENAGES EXTÉRIEURS
// ============================================================================

export interface GearLiveParams {
  speedRpm: number;
  etaVolPct: number;
  deltaPBar: number;
}

function createGearWheelMesh(
  pitchRadius: number,
  width: number,
  teeth: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(pitchRadius * 0.82, pitchRadius * 0.82, width, 24),
    mat
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const toothGeo = new THREE.BoxGeometry(
    pitchRadius * 0.32,
    (Math.PI * 2 * pitchRadius) / (teeth * 2.15),
    width * 0.96
  );
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(
      pitchRadius * 0.9 * Math.cos(angle),
      pitchRadius * 0.9 * Math.sin(angle),
      0
    );
    t.rotation.z = angle;
    g.add(t);
  }
  return g;
}

export function buildGearPumpRig(options: {
  isDark: boolean;
  liveParamsRef: { current: GearLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createMaterials(isDark);
  const root = new THREE.Group();
  root.name = 'gear_pump_root';

  const centerOffset = 0.56;

  // Casing (figure-8 bore)
  const casingPart = makePart('gear_casing');
  const ringTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.68, 28, 1, true),
    mats.glass
  );
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.set(0, centerOffset, 0);
  const ringBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.68, 28, 1, true),
    mats.glass
  );
  ringBot.rotation.x = Math.PI / 2;
  ringBot.position.set(0, -centerOffset, 0);
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.45, 0.14), mats.metalDark);
  backPlate.position.set(0, 0, -0.4);
  casingPart.add(ringTop, ringBot, backPlate);
  root.add(casingPart);

  // Front inspection cover
  const coverPart = makePart('gear_cover');
  const frontCover = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.42, 0.1), mats.glass);
  frontCover.position.set(0, 0, 0.38);
  coverPart.add(frontCover);
  root.add(coverPart);

  // Driving gear (top)
  const drivingPart = makePart('driving_gear');
  const drivingRotor = createGearWheelMesh(0.56, 0.54, 12, mats.steel);
  drivingPart.position.set(0, centerOffset, 0);
  drivingPart.add(drivingRotor);
  root.add(drivingPart);

  // Driven gear (bottom)
  const drivenPart = makePart('driven_gear');
  const drivenRotor = createGearWheelMesh(0.56, 0.54, 12, mats.bronze);
  drivenRotor.rotation.z = Math.PI / 12;
  drivenPart.position.set(0, -centerOffset, 0);
  drivenPart.add(drivenRotor);
  root.add(drivenPart);

  // Shaft, seal, bearings
  const shaftPart = makePart('gear_shaft');
  const shaftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.55, 18), mats.inox);
  shaftMesh.rotation.x = Math.PI / 2;
  shaftMesh.position.set(0, centerOffset, -0.55);
  shaftPart.add(shaftMesh);
  root.add(shaftPart);

  const sealPart = makePart('gear_seal');
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 10, 22), mats.seal);
  sealRing.position.set(0, centerOffset, -0.48);
  sealPart.add(sealRing);
  root.add(sealPart);

  const bearingsPart = makePart('gear_bearings');
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 18), mats.bronze);
  b1.rotation.x = Math.PI / 2;
  b1.position.set(0, centerOffset, -0.32);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 18), mats.bronze);
  b2.rotation.x = Math.PI / 2;
  b2.position.set(0, -centerOffset, -0.32);
  bearingsPart.add(b1, b2);
  root.add(bearingsPart);

  // Suction & discharge ports
  const suctionPart = makePart('suction_port');
  const sucPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.85, 20), mats.metalDark);
  sucPipe.rotation.z = Math.PI / 2;
  sucPipe.position.set(-1.12, 0, 0);
  suctionPart.add(sucPipe);
  root.add(suctionPart);

  const dischPart = makePart('discharge_port');
  const disPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 20), mats.bronze);
  disPipe.rotation.z = Math.PI / 2;
  disPipe.position.set(1.12, 0, 0);
  dischPart.add(disPipe);
  root.add(dischPart);

  // Flow particles travelling around the outer perimeter of both gears
  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }),
    FLOW_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  const states = Array.from({ length: FLOW_COUNT }, (_, i) => ({
    t: i / FLOW_COUNT,
    lane: i % 2 === 0 ? 1 : -1,
    leak: i % 9 === 0,
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, etaVolPct, deltaPBar } = liveParamsRef.current;
    const omega = Math.min(8, Math.max(0.8, (speedRpm / 1450) * 3.8));
    drivingRotor.rotation.z -= omega * dt;
    drivenRotor.rotation.z += omega * dt;

    const slipFactor = Math.max(0, Math.min(1, 1 - etaVolPct / 100));
    const pressureNorm = Math.min(1, Math.max(0.2, deltaPBar / 160));

    for (let i = 0; i < FLOW_COUNT; i++) {
      const p = states[i];
      p.t += dt * (0.28 + 0.14 * (omega / 3.8));
      if (p.t > 1) p.t -= 1;

      if (p.leak && slipFactor > 0.04) {
        // Internal back-leakage particle along casing wall & center pinch
        const u = p.t;
        _pos.set(0.5 - u * 1.0, (Math.sin(u * Math.PI * 2) * 0.06), 0);
        sampleHydraulicColor(0.95, _col);
        _scale.setScalar(0.55 + slipFactor * 0.8);
      } else if (p.t < 0.2) {
        const u = p.t / 0.2;
        _pos.set(-1.45 + u * 0.9, p.lane * 0.08, 0);
        sampleHydraulicColor(0.12, _col);
        _scale.setScalar(1);
      } else if (p.t < 0.8) {
        const u = (p.t - 0.2) / 0.6;
        // Top gear sweeps counter-clockwise over top; bottom gear sweeps clockwise under bottom
        const ang = p.lane > 0 ? Math.PI - u * Math.PI : -Math.PI + u * Math.PI;
        _pos.set(0.55 * Math.cos(ang), p.lane * (centerOffset + 0.54 * Math.abs(Math.sin(ang))), 0);
        sampleHydraulicColor(0.15 + u * 0.72 * pressureNorm, _col);
        _scale.setScalar(1);
      } else {
        const u = (p.t - 0.8) / 0.2;
        _pos.set(0.55 + u * 0.95, p.lane * 0.06, 0);
        sampleHydraulicColor(0.35 + 0.6 * pressureNorm, _col);
        _scale.setScalar(1);
      }

      _mat4.compose(_pos, _quat, _scale);
      particlesMesh.setMatrixAt(i, _mat4);
      particlesMesh.setColorAt(i, _col);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}

// ============================================================================
// 2. POMPE VOLUMÉTRIQUE À PISTON (BIELLE-MANIVELLE)
// ============================================================================

export interface PistonLiveParams {
  speedRpm: number;
  strokeMm: number;
  actingMode: 'single' | 'double';
  headM: number;
}

export function buildPistonPumpRig(options: {
  isDark: boolean;
  liveParamsRef: { current: PistonLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createMaterials(isDark);
  const root = new THREE.Group();
  root.name = 'piston_pump_root';

  // Crankcase
  const crankcasePart = makePart('crankcase');
  const ccBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.95), mats.metalDark);
  ccBox.position.set(0, -1.05, 0);
  crankcasePart.add(ccBox);
  root.add(crankcasePart);

  // Crankshaft
  const crankPart = makePart('crankshaft');
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0, -1.05, 0);
  const mainJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.25, 18), mats.steel);
  mainJournal.rotation.x = Math.PI / 2;
  const crankWeb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.14), mats.inox);
  crankWeb.position.set(0, 0.2, 0.15);
  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 16), mats.bronze);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(0, 0.42, 0);
  crankPivot.add(mainJournal, crankWeb, crankPin);
  crankPart.add(crankPivot);
  root.add(crankPart);

  // Connecting rod
  const rodPart = makePart('connecting_rod');
  const rodMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), mats.steel);
  rodPart.add(rodMesh);
  root.add(rodPart);

  // Piston plunger
  const pistonPart = makePart('piston');
  const pistonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.42, 24), mats.bronze);
  const pistonRing = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.025, 8, 24), mats.seal);
  pistonRing.rotation.x = Math.PI / 2;
  pistonRing.position.y = 0.12;
  pistonPart.add(pistonBody, pistonRing);
  root.add(pistonPart);

  // Cylinder sleeve
  const cylPart = makePart('cylinder');
  const cylShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.45, 26, 1, true),
    mats.glass
  );
  cylShell.position.set(0, 0.78, 0);
  const cylHead = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 26), mats.metalDark);
  cylHead.position.set(0, 1.52, 0);
  cylPart.add(cylShell, cylHead);
  root.add(cylPart);

  // Suction & discharge check valves (animated balls)
  const sucValvePart = makePart('suction_valve');
  const sucBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mats.inox);
  sucValvePart.position.set(-0.68, 1.32, 0);
  const sucSeat = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 10, 20), mats.seal);
  sucSeat.rotation.x = Math.PI / 2;
  sucValvePart.add(sucBall, sucSeat);
  root.add(sucValvePart);

  const disValvePart = makePart('discharge_valve');
  const disBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mats.bronze);
  disValvePart.position.set(0.68, 1.32, 0);
  const disSeat = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 10, 20), mats.seal);
  disSeat.rotation.x = Math.PI / 2;
  disValvePart.add(disBall, disSeat);
  root.add(disValvePart);

  // Manifolds
  const sucManifold = makePart('suction_manifold');
  const smPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 18), mats.metalDark);
  smPipe.rotation.z = Math.PI / 2;
  smPipe.position.set(-0.98, 1.32, 0);
  sucManifold.add(smPipe);
  root.add(sucManifold);

  const disManifold = makePart('discharge_manifold');
  const dmPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 18), mats.bronze);
  dmPipe.rotation.z = Math.PI / 2;
  dmPipe.position.set(0.98, 1.32, 0);
  disManifold.add(dmPipe);
  root.add(disManifold);

  // Fluid particles showing suction -> compression -> discharge pulse
  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }),
    FLOW_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  let crankTheta = 0;
  const states = Array.from({ length: FLOW_COUNT }, (_, i) => ({
    t: i / FLOW_COUNT,
    rFrac: ((i * 29) % 100) / 100,
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, headM } = liveParamsRef.current;
    const omega = Math.min(7.5, Math.max(1.0, (speedRpm / 300) * 3.2));
    crankTheta += omega * dt;

    const r = 0.42;
    const lRod = 1.15;
    const pinX = r * Math.sin(crankTheta);
    const pinY = -1.05 + r * Math.cos(crankTheta);
    const wristY = pinY + Math.sqrt(Math.max(0.01, lRod * lRod - pinX * pinX));

    crankPivot.rotation.z = -crankTheta;
    rodMesh.position.set(pinX * 0.5, (pinY + wristY) * 0.5, 0);
    rodMesh.rotation.z = Math.atan2(pinX, wristY - pinY);
    pistonPart.position.set(0, wristY + 0.35, 0);

    // Piston velocity derivative: rising when sin(crankTheta) < 0 -> compression/discharge stroke
    const vNorm = -Math.sin(crankTheta);
    sucBall.position.y = vNorm < -0.05 ? 0.11 : 0.0;
    disBall.position.y = vNorm > 0.05 ? 0.13 : 0.0;

    const pulseSpeed = Math.max(0.15, Math.abs(vNorm) * 1.1);
    const pNorm = Math.min(1, Math.max(0.25, headM / 150));

    for (let i = 0; i < FLOW_COUNT; i++) {
      const p = states[i];
      p.t += dt * 0.32 * pulseSpeed;
      if (p.t > 1) p.t -= 1;

      if (p.t < 0.38) {
        const u = p.t / 0.38;
        _pos.set(-1.35 + u * 1.15, 1.32 + (p.rFrac - 0.5) * 0.08, (p.rFrac - 0.5) * 0.06);
        sampleHydraulicColor(0.14, _col);
      } else if (p.t < 0.62) {
        const u = (p.t - 0.38) / 0.24;
        _pos.set((u - 0.5) * 0.45, wristY + 0.72 + (1 - p.rFrac) * 0.24, 0);
        sampleHydraulicColor(0.18 + 0.65 * Math.max(0, vNorm), _col);
      } else {
        const u = (p.t - 0.62) / 0.38;
        _pos.set(0.2 + u * 1.25, 1.32 + (p.rFrac - 0.5) * 0.08, (p.rFrac - 0.5) * 0.06);
        sampleHydraulicColor(0.4 + 0.55 * pNorm, _col);
      }
      _scale.setScalar(1);
      _mat4.compose(_pos, _quat, _scale);
      particlesMesh.setMatrixAt(i, _mat4);
      particlesMesh.setColorAt(i, _col);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}

// ============================================================================
// 3. POMPE AXIALE À HÉLICE (KAPLAN / HÉLICE ORIENTABLE)
// ============================================================================

export interface AxialLiveParams {
  speedRpm: number;
  bladePitchDeg: number;
  qM3h: number;
  bepQM3h: number;
}

export function buildAxialPumpRig(options: {
  isDark: boolean;
  liveParamsRef: { current: AxialLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createMaterials(isDark);
  const root = new THREE.Group();
  root.name = 'axial_pump_root';

  // Suction bellmouth (+Z side)
  const bellPart = makePart('suction_bellmouth');
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 1.05, 0.65, 28, 1, true),
    mats.metalDark
  );
  bell.rotation.x = Math.PI / 2;
  bell.position.set(0, 0, 1.45);
  bellPart.add(bell);
  root.add(bellPart);

  // Tubular casing
  const casingPart = makePart('tubular_casing');
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 2.3, 28, 1, true),
    mats.glass
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 0, 0);
  casingPart.add(tube);
  root.add(casingPart);

  // Rotor spinning group
  const rotorGroup = new THREE.Group();

  const nosePart = makePart('rotor_nose');
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.45, 20), mats.bronze);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0, 0.92);
  nosePart.add(nose);
  rotorGroup.add(nosePart);

  const hubPart = makePart('axial_hub');
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 22), mats.inox);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 0, 0.5);
  hubPart.add(hub);
  rotorGroup.add(hubPart);

  const bladesPart = makePart('axial_blades');
  const bladeMeshes: THREE.Mesh[] = [];
  const bladeGeo = new THREE.BoxGeometry(0.42, 0.045, 0.24);
  const bladeCount = 5;
  for (let i = 0; i < bladeCount; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, mats.bronze);
    blade.position.set(0.48, 0, 0.5);
    pivot.add(blade);
    bladesPart.add(pivot);
    bladeMeshes.push(blade);
  }
  rotorGroup.add(bladesPart);
  root.add(rotorGroup);

  // Diffuser vanes (stator downstream of propeller)
  const diffPart = makePart('diffuser_vanes');
  const statorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.52, 20), mats.metalDark);
  statorHub.rotation.x = Math.PI / 2;
  statorHub.position.set(0, 0, -0.2);
  diffPart.add(statorHub);
  const vaneGeo = new THREE.BoxGeometry(0.45, 0.04, 0.42);
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(vaneGeo, mats.inox);
    const a = (i / 6) * Math.PI * 2;
    v.position.set(0.48 * Math.cos(a), 0.48 * Math.sin(a), -0.2);
    v.rotation.z = a;
    v.rotation.y = 0.25;
    diffPart.add(v);
  }
  root.add(diffPart);

  // Shaft & Bearing
  const shaftPart = makePart('axial_shaft');
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.0, 18), mats.steel);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0, -0.65);
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingPart = makePart('axial_bearing');
  const brg = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 22), mats.bronze);
  brg.position.set(0, 0, -1.05);
  bearingPart.add(brg);
  root.add(bearingPart);

  // Discharge elbow
  const elbowPart = makePart('discharge_elbow');
  const elbowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -1.15),
    new THREE.Vector3(0, 0.35, -1.58),
    new THREE.Vector3(0, 1.05, -1.72),
  ]);
  const elbowMesh = new THREE.Mesh(
    new THREE.TubeGeometry(elbowCurve, 18, 0.56, 20, false),
    mats.metalDark
  );
  elbowPart.add(elbowMesh);
  root.add(elbowPart);

  // Axial helical particles that straighten after stator diffuser vanes
  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22 }),
    FLOW_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  const states = Array.from({ length: FLOW_COUNT }, (_, i) => ({
    t: i / FLOW_COUNT,
    theta0: (i * 2.39996) % (Math.PI * 2),
    rNorm: 0.34 + 0.34 * (((i * 37) % 100) / 100),
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, bladePitchDeg, qM3h, bepQM3h } = liveParamsRef.current;
    const omega = Math.min(8.5, Math.max(1.2, (speedRpm / 980) * 4.2));
    rotorGroup.rotation.z -= omega * dt;

    // Reflect live blade pitch angle beta2 visually
    const pitchRad = ((bladePitchDeg - 22) * Math.PI) / 180 + 0.42;
    for (let i = 0; i < bladeMeshes.length; i++) {
      bladeMeshes[i].rotation.x = pitchRad;
    }

    const qFactor = bepQM3h > 0 ? Math.max(0.25, Math.min(2.2, qM3h / bepQM3h)) : 1;

    for (let i = 0; i < FLOW_COUNT; i++) {
      const p = states[i];
      p.t += dt * 0.38 * qFactor;
      if (p.t > 1) p.t -= 1;

      const z = 1.75 - p.t * 3.1;
      // Swirl induced by propeller between z=0.5 and z=-0.1, then straightened by diffuser vanes
      const swirl =
        p.t > 0.38 && p.t < 0.58 ? (p.t - 0.38) * 3.5 : p.t >= 0.58 ? 0.7 - (p.t - 0.58) * 1.4 : 0;
      const ang = p.theta0 - swirl;

      if (p.t < 0.85) {
        _pos.set(p.rNorm * Math.cos(ang), p.rNorm * Math.sin(ang), z);
      } else {
        const u = (p.t - 0.85) / 0.15;
        _pos.set(p.rNorm * 0.65 * Math.cos(ang), u * 1.0, -1.15 - u * 0.55);
      }

      sampleHydraulicColor(Math.min(0.9, Math.max(0.15, p.t * 0.8)), _col);
      _scale.setScalar(1);
      _mat4.compose(_pos, _quat, _scale);
      particlesMesh.setMatrixAt(i, _mat4);
      particlesMesh.setColorAt(i, _col);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}
