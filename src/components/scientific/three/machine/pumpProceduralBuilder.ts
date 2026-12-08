import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
import { createIndustrialMaterials } from './cadMaterials';
import {
  createBallBearing,
  createBoltedFlange,
  createCentrifugalBladeGeo,
  createFinnedMotor,
  createJawCoupling,
  createMachinedSkid,
  createSteppedShaftGeo,
  createVariableTubeGeo,
} from './cadPrimitives';
import type { ProceduralBuildOutput } from './loadMachineModel';

export type Pump3DMode = 'cutaway' | 'cavitation' | 'series_parallel';

export interface PumpLiveParams {
  activeMode: Pump3DMode;
  ratedRpm: number;
  qDisplay: number;
  npshaM: number;
  npshrM: number | null;
  combineMode: 'series' | 'parallel';
  diameterRatio?: number;
  wearRingWearPercent?: number;
  airIngressPercent?: number;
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

function makePartGroup(id: string): THREE.Group {
  const g = new THREE.Group();
  g.name = `PART_${id}`;
  return g;
}

function buildHandwheelValve(
  matBody: THREE.Material,
  matStem: THREE.Material,
  matWheel: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.24, 20), matBody);
  const bonnet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.24, 18), matBody);
  bonnet.position.y = 0.2;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 12), matStem);
  stem.position.y = 0.4;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 10, 24), matWheel);
  wheelRim.rotation.x = Math.PI / 2;
  wheelRim.position.y = 0.54;
  g.add(body, bonnet, stem, wheelRim);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), matWheel);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 3;
    spoke.position.y = 0.54;
    g.add(spoke);
  }
  return g;
}

/**
 * Builds an anatomical 21-part centrifugal pump CAD assembly matching Annexe A.1 `PART_<id>` names
 * (compatible with `PartRegistry`, `ExplodedController`, and `SectionPlaneController`), plus
 * variable-section volute, 3D double-curved Francis impeller vanes, TEFC finned motor, ANSI flanges,
 * deep-groove ball bearings, and dual-pump test bench.
 */
export function buildPumpProceduralRig(options: {
  mode: Pump3DMode;
  combineMode: 'series' | 'parallel';
  isDark: boolean;
  isSoftwareGl: boolean;
  liveParamsRef: { current: PumpLiveParams };
}): ProceduralBuildOutput {
  const { mode, combineMode, isDark, isSoftwareGl, liveParamsRef } = options;
  const root = new THREE.Group();
  root.name = 'pump_procedural_root';

  const mats = createIndustrialMaterials({ isDark, isSoftwareGl });
  const wearRingMat = mats.bronze.clone();
  wearRingMat.emissive = new THREE.Color(0x000000);

  const wheelRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    metalness: 0.32,
    roughness: 0.28,
    clearcoat: 0.78,
  });

  const rotatingGroups: THREE.Object3D[] = [];
  const trimmableImpellers: THREE.Object3D[] = [];

  const buildSingleUnit = (parent: THREE.Group, scaleFactor: number, tagParts: boolean) => {
    const unit = new THREE.Group();
    unit.scale.setScalar(scaleFactor);

    const wrapPart = (id: string): THREE.Group => {
      const g = tagParts ? makePartGroup(id) : new THREE.Group();
      unit.add(g);
      return g;
    };

    // 1. Baseplate skid (PART_baseplate)
    const baseplate = wrapPart('baseplate');
    const skid = createMachinedSkid({
      width: 2.15,
      height: 0.22,
      length: 3.32,
      matIron: mats.castIron,
      matSteel: mats.stainless,
      isSoftwareGl,
    });
    skid.position.set(0, -1.24, -0.35);

    const pumpPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.52, 20),
      mats.castIron
    );
    pumpPedestal.position.set(0, -0.9, 0.15);
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), mats.castIron);
    gusset.position.set(0, -0.94, 0.15);

    const motorRiser = createMachinedSkid({
      width: 0.96,
      height: 0.34,
      length: 1.04,
      matIron: mats.castIron,
      matSteel: mats.forgedSteel,
      isSoftwareGl,
    });
    motorRiser.position.set(0, -1.0, -1.42);
    baseplate.add(skid, pumpPedestal, gusset, motorRiser);

    // 2. TEFC Finned Electric Motor (PART_motor)
    const motorPart = wrapPart('motor');
    const motorAsm = createFinnedMotor({
      radius: 0.56,
      length: 1.24,
      matBody: mats.motorEnamel,
      matFin: mats.motorEnamel,
      matDark: mats.castIron,
      matSteel: mats.stainless,
      matCopper: mats.copper,
      isSoftwareGl,
    });
    motorAsm.position.set(0, -0.02, -1.46);
    motorPart.add(motorAsm);

    // 3. Elastomeric Jaw Coupling (PART_coupling)
    const couplingPart = wrapPart('coupling');
    const jaw = createJawCoupling({
      radius: 0.23,
      length: 0.28,
      matSteel: mats.forgedSteel,
      matElastomer: mats.epdm,
    });
    jaw.position.set(0, 0, -0.78);
    couplingPart.add(jaw);
    rotatingGroups.push(couplingPart);

    // 4. Stepped Machined Drive Shaft (PART_shaft)
    const shaftPart = wrapPart('shaft');
    const shaftGeo = createSteppedShaftGeo([
      { r: 0.092, zStart: -0.92, zEnd: -0.68, chamfer: 0.012 },
      { r: 0.118, zStart: -0.68, zEnd: -0.18, chamfer: 0.01 },
      { r: 0.105, zStart: -0.18, zEnd: 0.26, chamfer: 0.012 },
    ]);
    const shaftMesh = new THREE.Mesh(shaftGeo, mats.stainless);
    shaftPart.add(shaftMesh);
    rotatingGroups.push(shaftPart);

    // 5. Bearing housing & deep-groove ball bearings
    const bearingHousingPart = wrapPart('bearing_housing');
    const bhPts = [
      new THREE.Vector2(0.24, -0.3),
      new THREE.Vector2(0.35, -0.3),
      new THREE.Vector2(0.35, -0.18),
      new THREE.Vector2(0.31, -0.16),
      new THREE.Vector2(0.31, 0.16),
      new THREE.Vector2(0.35, 0.18),
      new THREE.Vector2(0.35, 0.3),
      new THREE.Vector2(0.24, 0.3),
    ];
    const bhGeo = new THREE.LatheGeometry(bhPts, 28);
    bhGeo.rotateX(Math.PI / 2);
    const bHousing = new THREE.Mesh(bhGeo, mats.castIron);
    bHousing.position.set(0, 0, -0.45);
    const bFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.36), mats.castIron);
    bFoot.position.set(0, -0.7, -0.45);
    const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), mats.brass);
    oilCap.position.set(0, 0.38, -0.45);
    bearingHousingPart.add(bHousing, bFoot, oilCap);

    const bearingDrivePart = wrapPart('bearing_drive');
    const bDrive = createBallBearing({
      innerR: 0.12,
      outerR: 0.24,
      width: 0.09,
      ballsCount: 12,
      matSteel: mats.stainless,
      matBrass: mats.brass,
    });
    bDrive.position.set(0, 0, -0.24);
    bearingDrivePart.add(bDrive);

    const bearingThrustPart = wrapPart('bearing_thrust');
    const bThrust = createBallBearing({
      innerR: 0.12,
      outerR: 0.24,
      width: 0.09,
      ballsCount: 12,
      matSteel: mats.stainless,
      matBrass: mats.brass,
    });
    bThrust.position.set(0, 0, -0.62);
    bearingThrustPart.add(bThrust);

    // 6. Gland housing, Mechanical seal, O-ring, Shaft sleeve, Gasket
    const glandPart = wrapPart('gland_housing');
    const gland = createBoltedFlange({
      innerR: 0.16,
      outerR: 0.31,
      neckR: 0.22,
      thickness: 0.08,
      boltCount: 4,
      matFlange: mats.stainless,
      matBolt: mats.forgedSteel,
    });
    gland.position.set(0, 0, -0.14);
    glandPart.add(gland);

    const mechSealPart = wrapPart('mechanical_seal');
    const sealRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.07, 24),
      mats.ceramic
    );
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.set(0, 0, -0.02);
    const springCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.06, 20),
      mats.stainless
    );
    springCollar.rotation.x = Math.PI / 2;
    springCollar.position.set(0, 0, -0.08);
    mechSealPart.add(sealRing, springCollar);

    const oRingPart = wrapPart('o_ring');
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 12, 28), mats.epdm);
    oRing.position.set(0, 0, -0.09);
    oRingPart.add(oRing);

    const sleevePart = wrapPart('shaft_sleeve');
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.126, 0.126, 0.3, 24),
      mats.stainless
    );
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0, -0.05);
    sleevePart.add(sleeve);

    const gasketPart = wrapPart('gasket');
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.022, 10, 36), mats.gasket);
    gasketPart.add(gasket);

    // 7. Back & Front Wear rings (turned profile)
    const wearBackPart = wrapPart('wear_ring_back');
    const wrBack = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 12, 32), wearRingMat);
    wrBack.position.set(0, 0, 0.02);
    wearBackPart.add(wrBack);

    const wearFrontPart = wrapPart('wear_ring_front');
    const wrFront = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.034, 12, 32), wearRingMat);
    wrFront.position.set(0, 0, 0.31);
    wearFrontPart.add(wrFront);

    // 8. Key & Impeller nose nut (PART_key, PART_impeller_nut)
    const keyPart = wrapPart('key');
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.22), mats.forgedSteel);
    keyMesh.position.set(0, 0.11, 0.15);
    keyPart.add(keyMesh);

    const nutPart = wrapPart('impeller_nut');
    const nutProfile = [
      new THREE.Vector2(0, 0.12),
      new THREE.Vector2(0.06, 0.11),
      new THREE.Vector2(0.135, -0.04),
      new THREE.Vector2(0.145, -0.1),
      new THREE.Vector2(0, -0.1),
    ];
    const nutGeo = new THREE.LatheGeometry(nutProfile, 6);
    nutGeo.rotateX(Math.PI / 2);
    const nutMesh = new THREE.Mesh(nutGeo, mats.stainless);
    nutMesh.position.set(0, 0, 0.35);
    nutPart.add(nutMesh);

    // 9. Impeller (PART_impeller) — children[0] MUST remain trimmable rotor group
    const impellerPart = wrapPart('impeller');
    const impellerRotor = new THREE.Group();
    impellerRotor.position.set(0, 0, 0.15);

    const shroudPts = [
      new THREE.Vector2(0.13, -0.16),
      new THREE.Vector2(0.35, -0.16),
      new THREE.Vector2(0.84, -0.14),
      new THREE.Vector2(0.85, -0.1),
      new THREE.Vector2(0.32, -0.11),
      new THREE.Vector2(0.13, 0.04),
    ];
    const backShroudGeo = new THREE.LatheGeometry(shroudPts, 36);
    backShroudGeo.rotateX(Math.PI / 2);
    backShroudGeo.computeVertexNormals();
    const backShroud = new THREE.Mesh(backShroudGeo, mats.bronze);
    impellerRotor.add(backShroud);

    // Eye shroud ring for realistic closed impeller cutaway
    const eyeShroud = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.84, 36),
      mats.bronze
    );
    eyeShroud.position.z = 0.13;
    impellerRotor.add(eyeShroud);

    // Balance holes around back shroud
    const holeGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.07, 12);
    holeGeo.rotateX(Math.PI / 2);
    const holes = new THREE.InstancedMesh(holeGeo, mats.castIron, 7);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) / 7) * Math.PI * 2;
      dummy.position.set(0.28 * Math.cos(a), 0.28 * Math.sin(a), -0.135);
      dummy.updateMatrix();
      holes.setMatrixAt(i, dummy.matrix);
    }
    holes.instanceMatrix.needsUpdate = true;
    impellerRotor.add(holes);

    const bladeGeo = createCentrifugalBladeGeo({
      rHub: 0.21,
      rTip: 0.82,
      widthInlet: 0.22,
      widthOutlet: 0.18,
      sweepAngleRad: 0.88,
      twistRad: 0.44,
      thickness: 0.032,
    });
    const bladeCount = 7;
    for (let i = 0; i < bladeCount; i++) {
      const blade = new THREE.Mesh(bladeGeo, mats.bronze);
      blade.rotation.z = (i / bladeCount) * Math.PI * 2;
      impellerRotor.add(blade);
    }
    impellerPart.add(impellerRotor);
    rotatingGroups.push(impellerRotor);
    if (tagParts) trimmableImpellers.push(impellerRotor);

    // 10. Variable-radius expanding spiral volute casing (PART_casing_volute)
    const volutePart = wrapPart('casing_volute');
    const volutePts: THREE.Vector3[] = [];
    const nArc = 40;
    for (let i = 0; i <= nArc; i++) {
      const u = i / nArc;
      const ang = u * Math.PI * 1.92;
      const rad = 0.88 + 0.38 * u;
      volutePts.push(new THREE.Vector3(rad * Math.cos(ang), rad * Math.sin(ang), 0.15));
    }
    volutePts.push(new THREE.Vector3(1.24, 1.38, 0.15));
    volutePts.push(new THREE.Vector3(1.24, 2.02, 0.15));

    const voluteGeo = createVariableTubeGeo(
      volutePts,
      (u) => (u < 0.84 ? 0.14 + 0.21 * (u / 0.84) : 0.35 - 0.04 * ((u - 0.84) / 0.16)),
      52,
      22
    );
    const voluteShell = new THREE.Mesh(voluteGeo, mats.glass);
    voluteShell.renderOrder = 4;
    volutePart.add(voluteShell);

    // 11. ANSI Bolted Discharge Flange (PART_discharge_flange)
    const dischFlangePart = wrapPart('discharge_flange');
    const dischFlange = createBoltedFlange({
      innerR: 0.28,
      outerR: 0.46,
      thickness: 0.09,
      boltCount: 8,
      axis: 'y',
      matFlange: mats.castIron,
      matBolt: mats.stainless,
      matGasket: mats.gasket,
    });
    dischFlange.position.set(1.24, 2.05, 0.15);
    dischFlangePart.add(dischFlange);

    // 12. Front Casing Cover & Suction Bell Pipe (PART_casing_cover)
    const coverPart = wrapPart('casing_cover');
    const coverPts = [
      new THREE.Vector2(0.37, 1.92),
      new THREE.Vector2(0.37, 0.54),
      new THREE.Vector2(0.45, 0.42),
      new THREE.Vector2(0.88, 0.35),
      new THREE.Vector2(0.92, 0.35),
      new THREE.Vector2(0.92, 0.3),
    ];
    const coverGeo = new THREE.LatheGeometry(coverPts, 36);
    coverGeo.rotateX(Math.PI / 2);
    const coverMesh = new THREE.Mesh(coverGeo, mats.glass);
    coverMesh.renderOrder = 4;
    coverPart.add(coverMesh);

    // 13. ANSI Bolted Suction Flange (PART_suction_flange)
    const suctionFlangePart = wrapPart('suction_flange');
    const suctionFlange = createBoltedFlange({
      innerR: 0.34,
      outerR: 0.54,
      thickness: 0.09,
      boltCount: 8,
      axis: 'z',
      matFlange: mats.castIron,
      matBolt: mats.stainless,
      matGasket: mats.gasket,
    });
    suctionFlange.position.set(0, 0, 1.95);
    suctionFlangePart.add(suctionFlange);

    parent.add(unit);
    return unit;
  };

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

  const pipeColorSample = new THREE.Color();
  let pressureZoneMat: THREE.MeshPhysicalMaterial | null = null;

  if (mode === 'cutaway') {
    buildSingleUnit(root, 1.0, true);
    addArrow(root, new THREE.Vector3(0, 0.08, 2.38), new THREE.Vector3(0, 0, -1), 0.85, 0x0ea5e9);
    addArrow(root, new THREE.Vector3(-0.14, -0.08, 2.38), new THREE.Vector3(0, 0, -1), 0.72, 0x0ea5e9);
    addArrow(root, new THREE.Vector3(1.24, 2.18, 0.15), new THREE.Vector3(0, 1, 0), 0.95, 0x10b981);
    addArrow(root, new THREE.Vector3(1.08, 2.18, 0.25), new THREE.Vector3(0, 1, 0), 0.78, 0x10b981);
  } else if (mode === 'cavitation') {
    buildSingleUnit(root, 1.05, true);
    pressureZoneMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.28,
      roughness: 0.14,
      clearcoat: 0.7,
      depthWrite: false,
    });
    const eyeRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.55, 28, 1, true),
      pressureZoneMat
    );
    eyeRing.rotation.x = Math.PI / 2;
    eyeRing.position.set(0, 0, 0.52);
    root.add(eyeRing);
  } else {
    const isSeries = combineMode === 'series';
    const suctionMat = new THREE.MeshPhysicalMaterial({
      color: sampleHydraulicColor(0.12, pipeColorSample).clone(),
      roughness: 0.24,
      metalness: 0.6,
      clearcoat: 0.4,
    });
    const interstageMat = new THREE.MeshPhysicalMaterial({
      color: sampleHydraulicColor(isSeries ? 0.52 : 0.58, pipeColorSample).clone(),
      roughness: 0.24,
      metalness: 0.6,
      clearcoat: 0.4,
    });
    const dischargeMat = new THREE.MeshPhysicalMaterial({
      color: sampleHydraulicColor(isSeries ? 0.94 : 0.62, pipeColorSample).clone(),
      roughness: 0.24,
      metalness: 0.6,
      clearcoat: 0.4,
    });

    const pumpA = buildSingleUnit(root, 0.72, false);
    pumpA.position.set(-2.1, -0.35, 0);
    const pumpB = buildSingleUnit(root, 0.72, false);
    pumpB.position.set(2.1, -0.35, 0);

    const addPipe = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 18, false), mat));
    };

    if (isSeries) {
      addPipe(
        [new THREE.Vector3(-4.2, -0.35, 1.4), new THREE.Vector3(-2.1, -0.35, 1.4)],
        0.2,
        suctionMat
      );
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
      addPipe(
        [
          new THREE.Vector3(2.99, 1.12, 0.11),
          new THREE.Vector3(2.99, 1.9, 0.11),
          new THREE.Vector3(4.5, 1.9, 0.11),
        ],
        0.2,
        dischargeMat
      );
      addArrow(root, new THREE.Vector3(3.6, 1.9, 0.11), new THREE.Vector3(1, 0, 0), 0.9, 0xef4444);
    } else {
      addPipe(
        [new THREE.Vector3(-4.2, -0.35, 1.4), new THREE.Vector3(2.1, -0.35, 1.4)],
        0.22,
        suctionMat
      );
      addPipe(
        [
          new THREE.Vector3(-1.21, 1.12, 0.11),
          new THREE.Vector3(-1.21, 1.85, 0.11),
          new THREE.Vector3(4.5, 1.85, 0.11),
        ],
        0.2,
        interstageMat
      );
      addPipe(
        [new THREE.Vector3(2.99, 1.12, 0.11), new THREE.Vector3(2.99, 1.85, 0.11)],
        0.2,
        interstageMat
      );
      const valveA = buildHandwheelValve(mats.castIron, mats.stainless, wheelRedMat);
      valveA.position.set(-1.21, 1.45, 0.11);
      valveA.rotation.z = Math.PI / 2;
      const valveB = buildHandwheelValve(mats.castIron, mats.stainless, wheelRedMat);
      valveB.position.set(2.99, 1.45, 0.11);
      valveB.rotation.z = Math.PI / 2;
      root.add(valveA, valveB);
      addArrow(root, new THREE.Vector3(3.5, 1.85, 0.11), new THREE.Vector3(1, 0, 0), 1.05, 0x10b981);
    }
  }

  // Recycled InstancedMesh for fluid particles
  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.1 }),
    FLOW_PARTICLE_COUNT
  );
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  const particles: FlowParticle[] = Array.from({ length: FLOW_PARTICLE_COUNT }, (_, i) => ({
    t: i / FLOW_PARTICLE_COUNT,
    lane: i % 2,
    theta0: (i * 2.39996) % (Math.PI * 2),
    rNorm: 0.2 + 0.7 * (((i * 37) % 100) / 100),
  }));

  // Recycled InstancedMesh for vapor cavitation bubbles
  const bubbleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.86,
      roughness: 0.1,
    }),
    BUBBLE_COUNT
  );
  bubbleMesh.frustumCulled = false;
  root.add(bubbleMesh);

  const bubbles: VaporBubble[] = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
    t: i / BUBBLE_COUNT,
    angle: (i * 2.39996) % (Math.PI * 2),
    rFrac: 0.35 + 0.55 * (((i * 19) % 100) / 100),
    size: 0.65 + 0.7 * (((i * 23) % 100) / 100),
  }));

  const updateAnimation = (dt: number, nowMs: number) => {
    const {
      activeMode: curMode,
      ratedRpm: curRpm,
      qDisplay: curQ,
      npshaM: curNpsha,
      npshrM: curNpshr,
      combineMode: curComb,
      diameterRatio = 1,
      wearRingWearPercent = 0,
      airIngressPercent = 0,
    } = liveParamsRef.current;

    const clampedTrim = Math.max(0.65, Math.min(1.2, diameterRatio));
    for (let i = 0; i < trimmableImpellers.length; i++) {
      trimmableImpellers[i].scale.set(clampedTrim, clampedTrim, 1);
    }

    const wearFrac = Math.max(0, Math.min(1, wearRingWearPercent / 100));
    const airFrac = Math.max(0, Math.min(1, airIngressPercent / 100));
    wearRingMat.emissive.setHex(wearFrac > 0.05 ? 0xdc2626 : 0x000000);
    wearRingMat.emissiveIntensity = wearFrac * 0.65;

    const omegaVisual = Math.min(8.5, Math.max(1.2, (curRpm / 1450) * 4.2));
    for (let i = 0; i < rotatingGroups.length; i++) {
      rotatingGroups[i].rotation.z -= omegaVisual * dt;
    }

    const flowSpeedFactor =
      Math.min(2.6, Math.max(0.15, curQ / 45)) * Math.max(0.15, 1 - 0.72 * airFrac);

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
            _pos.set(
              -1.21 + u * 3.31,
              1.65 - Math.sin(u * Math.PI) * 0.3 - u * 2.0,
              0.15 + u * 1.25
            );
            sampleHydraulicColor(0.55, _col);
          } else {
            const u = (p.t - 0.65) / 0.35;
            _pos.set(2.99 + u * 1.5, 1.9, 0.11);
            sampleHydraulicColor(0.92, _col);
          }
        } else {
          const isLaneA = p.lane === 0;
          if (p.t < 0.35) {
            const u = p.t / 0.35;
            const targetX = isLaneA ? -2.1 : 2.1;
            _pos.set(-4.1 + u * (targetX + 4.1), -0.35, 1.4);
            sampleHydraulicColor(0.15, _col);
          } else if (p.t < 0.65) {
            const u = (p.t - 0.35) / 0.3;
            _pos.set(isLaneA ? -1.21 : 2.99, -0.1 + u * 1.95, 0.11);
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
        const sc = curMode === 'cavitation' ? 1.05 : 1.0;
        const isWearLeakParticle =
          wearFrac > 0.05 && i % Math.max(3, Math.round(14 - 10 * wearFrac)) === 0;
        if (isWearLeakParticle) {
          const u = p.t;
          const rad = sc * (0.37 + 0.42 * (1 - u));
          const ang = p.theta0 + nowMs * 0.002;
          _pos.set(rad * Math.cos(ang), rad * Math.sin(ang), sc * (0.16 + 0.19 * u));
          _col.setHex(0xf97316);
          _scale.setScalar(0.85 + 0.45 * wearFrac);
        } else if (p.t < 0.36) {
          const u = p.t / 0.36;
          const r = 0.25 * p.rNorm;
          _pos.set(
            sc * r * Math.cos(p.theta0),
            sc * r * Math.sin(p.theta0),
            sc * (1.92 - u * 1.75)
          );
          sampleHydraulicColor(0.14, _col);
          _scale.setScalar(1.0);
        } else if (p.t < 0.72) {
          const u = (p.t - 0.36) / 0.36;
          const ang = p.theta0 + u * Math.PI * 1.45;
          const rad = sc * (0.28 + u * 0.92);
          _pos.set(rad * Math.cos(ang), rad * Math.sin(ang), sc * 0.15);
          sampleHydraulicColor(0.14 + u * 0.55, _col);
          _scale.setScalar(1.0);
        } else {
          const u = (p.t - 0.72) / 0.28;
          _pos.set(
            sc * (1.22 + 0.08 * Math.sin(p.theta0)),
            sc * (0.95 + u * 1.15),
            sc * 0.15
          );
          sampleHydraulicColor(0.75 + u * 0.18, _col);
          _scale.setScalar(1.0);
        }
      }

      _mat4.compose(_pos, _quat, _scale);
      particleMesh.setMatrixAt(i, _mat4);
      particleMesh.setColorAt(i, _col);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

    const cavMargin = curNpshr !== null ? curNpsha - curNpshr : 2.0;
    const cavSeverity =
      curMode === 'cavitation'
        ? cavMargin >= 0.8
          ? 0
          : Math.min(1, (0.8 - cavMargin) / 1.8)
        : 0;
    const bubbleSeverity = curMode === 'series_parallel' ? 0 : Math.max(cavSeverity, airFrac);

    if (curMode === 'cavitation' && pressureZoneMat) {
      if (cavMargin < 0 || airFrac >= 0.5) pressureZoneMat.color.setHex(0xef4444);
      else if (cavMargin < 0.5 || airFrac > 0.1) pressureZoneMat.color.setHex(0xf59e0b);
      else pressureZoneMat.color.setHex(0x0ea5e9);
    }

    if (bubbleSeverity > 0.02) {
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = bubbles[i];
        b.t += dt * (0.55 + 0.6 * bubbleSeverity);
        if (b.t > 1) b.t -= 1;
        const spin = b.angle - nowMs * 0.001 * omegaVisual * 0.65;
        const r =
          airFrac > cavSeverity
            ? b.rFrac * 0.34
            : 0.2 + b.rFrac * (0.28 + b.t * 0.58);
        const zPos = airFrac > cavSeverity ? 1.85 - b.t * 1.65 : 0.62 - b.t * 0.52;
        _pos.set(r * Math.cos(spin), r * Math.sin(spin), zPos);
        const growth =
          b.t < 0.72
            ? Math.sin((b.t / 0.72) * Math.PI * 0.5)
            : Math.max(0, 1 - (b.t - 0.72) / 0.2);
        _scale.setScalar(
          Math.max(0.0001, b.size * bubbleSeverity * growth * (0.65 + 0.85 * bubbleSeverity))
        );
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
  };

  return { root, updateAnimation };
}
