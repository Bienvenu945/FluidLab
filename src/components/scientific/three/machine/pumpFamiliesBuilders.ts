import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
import { createIndustrialMaterials } from './cadMaterials';
import {
  createAirfoilBladeGeo,
  createBallBearing,
  createBoltedFlange,
  createInvoluteGearGeo,
  createSteppedShaftGeo,
  createVariableTubeGeo,
} from './cadPrimitives';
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

// ============================================================================
// 1. POMPE VOLUMÉTRIQUE À ENGRENAGES EXTÉRIEURS
// ============================================================================

export interface GearLiveParams {
  speedRpm: number;
  etaVolPct: number;
  deltaPBar: number;
}

export function buildGearPumpRig(options: {
  isDark: boolean;
  liveParamsRef: { current: GearLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'gear_pump_root';

  const centerOffset = 0.56;

  // 1. Machined Figure-8 Housing & Rear Plate
  const casingPart = makePart('gear_casing');
  const boreShape = new THREE.Shape();
  boreShape.absarc(0, centerOffset, 0.72, -0.35, Math.PI + 0.35, false);
  boreShape.absarc(0, -centerOffset, 0.72, Math.PI - 0.35, Math.PI * 2 + 0.35, false);
  boreShape.closePath();

  const innerCut = new THREE.Path();
  innerCut.absarc(0, centerOffset, 0.61, -0.3, Math.PI + 0.3, false);
  innerCut.absarc(0, -centerOffset, 0.61, Math.PI - 0.3, Math.PI * 2 + 0.3, false);
  innerCut.closePath();
  boreShape.holes.push(innerCut);

  const housingGeo = new THREE.ExtrudeGeometry(boreShape, {
    depth: 0.66,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 24,
  });
  housingGeo.translate(0, 0, -0.33);
  const housingRing = new THREE.Mesh(housingGeo, mats.glass);

  const backPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(
      (() => {
        const s = new THREE.Shape();
        s.absarc(0, centerOffset, 0.76, -0.25, Math.PI + 0.25, false);
        s.absarc(0, -centerOffset, 0.76, Math.PI - 0.25, Math.PI * 2 + 0.25, false);
        s.closePath();
        return s;
      })(),
      { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }
    ),
    mats.castIron
  );
  backPlate.position.z = -0.48;
  casingPart.add(housingRing, backPlate);
  root.add(casingPart);

  // 2. Front Bolted Optical Cover
  const coverPart = makePart('gear_cover');
  const coverShape = new THREE.Shape();
  coverShape.absarc(0, centerOffset, 0.75, -0.25, Math.PI + 0.25, false);
  coverShape.absarc(0, -centerOffset, 0.75, Math.PI - 0.25, Math.PI * 2 + 0.25, false);
  coverShape.closePath();
  const frontCover = new THREE.Mesh(
    new THREE.ExtrudeGeometry(coverShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    }),
    mats.glass
  );
  frontCover.position.z = 0.35;
  coverPart.add(frontCover);

  // Perimeter cover hex bolts
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 6);
  boltGeo.rotateX(Math.PI / 2);
  const coverBolts = new THREE.InstancedMesh(boltGeo, mats.stainless, 8);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    const isTop = i < 4;
    const a = ((i % 4) / 3) * Math.PI * 0.8 + Math.PI * 0.1 + (isTop ? 0 : Math.PI);
    dummy.position.set(
      0.69 * Math.cos(a),
      (isTop ? centerOffset : -centerOffset) + 0.69 * Math.sin(a),
      0.4
    );
    dummy.updateMatrix();
    coverBolts.setMatrixAt(i, dummy.matrix);
  }
  coverBolts.instanceMatrix.needsUpdate = true;
  coverPart.add(coverBolts);
  root.add(coverPart);

  // 3. Hobbed Involute Gears
  const drivingGeo = createInvoluteGearGeo({ pitchR: 0.54, teeth: 12, width: 0.54, boreR: 0.125 });
  const drivingPart = makePart('driving_gear');
  const drivingRotor = new THREE.Group();
  drivingRotor.add(new THREE.Mesh(drivingGeo, mats.forgedSteel));
  drivingPart.position.set(0, centerOffset, 0);
  drivingPart.add(drivingRotor);
  root.add(drivingPart);

  const drivenPart = makePart('driven_gear');
  const drivenRotor = new THREE.Group();
  drivenRotor.add(new THREE.Mesh(drivingGeo, mats.bronze));
  const drivenPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.85, 20),
    mats.stainless
  );
  drivenPin.rotation.x = Math.PI / 2;
  drivenPin.position.z = -0.1;
  drivenRotor.add(drivenPin);
  drivenRotor.rotation.z = Math.PI / 12;
  drivenPart.position.set(0, -centerOffset, 0);
  drivenPart.add(drivenRotor);
  root.add(drivenPart);

  // 4. Stepped Drive Shaft, Seal & Ball Bearings
  const shaftPart = makePart('gear_shaft');
  const shaftGeo = createSteppedShaftGeo([
    { r: 0.095, zStart: -1.32, zEnd: -0.62, chamfer: 0.012 },
    { r: 0.122, zStart: -0.62, zEnd: 0.3, chamfer: 0.012 },
  ]);
  const shaftMesh = new THREE.Mesh(shaftGeo, mats.stainless);
  shaftMesh.position.set(0, centerOffset, 0);
  shaftPart.add(shaftMesh);
  root.add(shaftPart);

  const sealPart = makePart('gear_seal');
  const sealLip = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 12, 26), mats.epdm);
  sealLip.position.set(0, centerOffset, -0.52);
  const sealGland = createBoltedFlange({
    innerR: 0.13,
    outerR: 0.25,
    thickness: 0.05,
    boltCount: 4,
    matFlange: mats.stainless,
    matBolt: mats.forgedSteel,
  });
  sealGland.position.set(0, centerOffset, -0.56);
  sealPart.add(sealLip, sealGland);
  root.add(sealPart);

  const bearingsPart = makePart('gear_bearings');
  const b1 = createBallBearing({
    innerR: 0.125,
    outerR: 0.22,
    width: 0.11,
    ballsCount: 10,
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  b1.position.set(0, centerOffset, -0.38);
  const b2 = createBallBearing({
    innerR: 0.115,
    outerR: 0.21,
    width: 0.11,
    ballsCount: 10,
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  b2.position.set(0, -centerOffset, -0.38);
  bearingsPart.add(b1, b2);
  root.add(bearingsPart);

  // 5. Suction & Discharge Flanged Ports
  const suctionPart = makePart('suction_port');
  const sucPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.8, 24), mats.castIron);
  sucPipe.rotation.z = Math.PI / 2;
  sucPipe.position.set(-1.05, 0, 0);
  const sucFlange = createBoltedFlange({
    innerR: 0.23,
    outerR: 0.38,
    thickness: 0.07,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  sucFlange.rotation.y = -Math.PI / 2;
  sucFlange.position.set(-1.45, 0, 0);
  suctionPart.add(sucPipe, sucFlange);
  root.add(suctionPart);

  const dischPart = makePart('discharge_port');
  const disPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.8, 24), mats.bronze);
  disPipe.rotation.z = Math.PI / 2;
  disPipe.position.set(1.05, 0, 0);
  const disFlange = createBoltedFlange({
    innerR: 0.21,
    outerR: 0.36,
    thickness: 0.07,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.bronze,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  disFlange.position.set(1.45, 0, 0);
  dischPart.add(disPipe, disFlange);
  root.add(dischPart);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22 }),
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
    shaftMesh.rotation.z -= omega * dt;

    const slipFactor = Math.max(0, Math.min(1, 1 - etaVolPct / 100));
    const pressureNorm = Math.min(1, Math.max(0.2, deltaPBar / 160));

    for (let i = 0; i < FLOW_COUNT; i++) {
      const p = states[i];
      p.t += dt * (0.28 + 0.14 * (omega / 3.8));
      if (p.t > 1) p.t -= 1;

      if (p.leak && slipFactor > 0.04) {
        const u = p.t;
        _pos.set(0.5 - u * 1.0, Math.sin(u * Math.PI * 2) * 0.06, 0);
        sampleHydraulicColor(0.95, _col);
        _scale.setScalar(0.55 + slipFactor * 0.8);
      } else if (p.t < 0.2) {
        const u = p.t / 0.2;
        _pos.set(-1.45 + u * 0.9, p.lane * 0.08, 0);
        sampleHydraulicColor(0.12, _col);
        _scale.setScalar(1);
      } else if (p.t < 0.8) {
        const u = (p.t - 0.2) / 0.6;
        const ang = p.lane > 0 ? Math.PI - u * Math.PI : -Math.PI + u * Math.PI;
        _pos.set(
          0.55 * Math.cos(ang),
          p.lane * (centerOffset + 0.54 * Math.abs(Math.sin(ang))),
          0
        );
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
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'piston_pump_root';

  // 1. Ribbed Cast Crankcase + Sight Glass
  const crankcasePart = makePart('crankcase');
  const ccBox = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.02, 0.98), mats.castIron);
  ccBox.position.set(0, -1.05, 0);
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.12), mats.castIron);
  footL.position.set(-0.62, -1.52, 0);
  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.12), mats.castIron);
  footR.position.set(0.62, -1.52, 0);
  const sightRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 10, 22), mats.brass);
  sightRim.position.set(0, -1.12, 0.5);
  const sightGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 18), mats.glass);
  sightGlass.rotation.x = Math.PI / 2;
  sightGlass.position.set(0, -1.12, 0.5);
  crankcasePart.add(ccBox, footL, footR, sightRim, sightGlass);
  root.add(crankcasePart);

  // 2. Forged Counterweighted Crankshaft
  const crankPart = makePart('crankshaft');
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0, -1.05, 0);
  const mainJournal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 1.38, 22),
    mats.forgedSteel
  );
  mainJournal.rotation.x = Math.PI / 2;
  const webShape = new THREE.Shape();
  webShape.absarc(0, 0, 0.24, Math.PI, Math.PI * 2, false);
  webShape.lineTo(0.12, 0.48);
  webShape.absarc(0, 0.44, 0.12, 0, Math.PI, false);
  webShape.closePath();
  const webGeo = new THREE.ExtrudeGeometry(webShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
  });
  webGeo.translate(0, 0, -0.06);
  const webFront = new THREE.Mesh(webGeo, mats.stainless);
  webFront.position.z = 0.17;
  const webBack = new THREE.Mesh(webGeo, mats.stainless);
  webBack.position.z = -0.17;
  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 18), mats.bronze);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(0, 0.42, 0);
  crankPivot.add(mainJournal, webFront, webBack, crankPin);
  crankPart.add(crankPivot);
  root.add(crankPart);

  // 3. Sculpted Connecting Rod
  const rodPart = makePart('connecting_rod');
  const rodMesh = new THREE.Group();
  const rodBeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.04, 0.11), mats.forgedSteel);
  const rodFlangeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.16), mats.forgedSteel);
  rodFlangeL.position.x = -0.06;
  const rodFlangeR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.16), mats.forgedSteel);
  rodFlangeR.position.x = 0.06;
  const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.18, 20), mats.bronze);
  bigEnd.rotation.x = Math.PI / 2;
  bigEnd.position.y = -0.52;
  const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 18), mats.bronze);
  smallEnd.rotation.x = Math.PI / 2;
  smallEnd.position.y = 0.52;
  rodMesh.add(rodBeam, rodFlangeL, rodFlangeR, bigEnd, smallEnd);
  rodPart.add(rodMesh);
  root.add(rodPart);

  // 4. Multi-Ring Grooved Piston Plunger
  const pistonPart = makePart('piston');
  const pistonPts = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(0.35, -0.22),
    new THREE.Vector2(0.36, -0.05),
    new THREE.Vector2(0.36, 0.06),
    new THREE.Vector2(0.33, 0.07),
    new THREE.Vector2(0.33, 0.1),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.33, 0.17),
    new THREE.Vector2(0.33, 0.2),
    new THREE.Vector2(0.35, 0.21),
    new THREE.Vector2(0, 0.21),
  ];
  const pistonBody = new THREE.Mesh(new THREE.LatheGeometry(pistonPts, 28), mats.aluminum);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.02, 10, 28), mats.epdm);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.185;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.02, 10, 28), mats.bronze);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.085;
  pistonPart.add(pistonBody, ring1, ring2);
  root.add(pistonPart);

  // 5. Cutaway Cylinder Liner + Tie-Rods + Bolted Head
  const cylPart = makePart('cylinder');
  const cylShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.44, 30, 1, true),
    mats.glass
  );
  cylShell.position.set(0, 0.78, 0);
  const cylHead = createBoltedFlange({
    innerR: 0.05,
    outerR: 0.49,
    neckR: 0.45,
    thickness: 0.11,
    boltCount: 8,
    axis: 'y',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  cylHead.position.set(0, 1.54, 0);
  cylPart.add(cylShell, cylHead);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.55, 8), mats.stainless);
    stud.position.set(0.45 * Math.cos(a), 0.78, 0.45 * Math.sin(a));
    cylPart.add(stud);
  }
  root.add(cylPart);

  // 6. Caged Spring Check Valves
  const sucValvePart = makePart('suction_valve');
  const sucBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mats.stainless);
  sucValvePart.position.set(-0.68, 1.32, 0);
  const sucSeat = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 12, 24), mats.epdm);
  sucSeat.rotation.x = Math.PI / 2;
  const sucCage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.28, 16, 1, true),
    mats.glass
  );
  sucCage.position.y = 0.14;
  sucValvePart.add(sucBall, sucSeat, sucCage);
  root.add(sucValvePart);

  const disValvePart = makePart('discharge_valve');
  const disBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mats.bronze);
  disValvePart.position.set(0.68, 1.32, 0);
  const disSeat = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 12, 24), mats.epdm);
  disSeat.rotation.x = Math.PI / 2;
  const disCage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.28, 16, 1, true),
    mats.glass
  );
  disCage.position.y = 0.14;
  disValvePart.add(disBall, disSeat, disCage);
  root.add(disValvePart);

  // 7. Flanged Manifolds
  const sucManifold = makePart('suction_manifold');
  const smPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.88, 22), mats.castIron);
  smPipe.rotation.z = Math.PI / 2;
  smPipe.position.set(-0.98, 1.32, 0);
  const smFlange = createBoltedFlange({
    innerR: 0.15,
    outerR: 0.29,
    thickness: 0.06,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  smFlange.rotation.y = -Math.PI / 2;
  smFlange.position.set(-1.42, 1.32, 0);
  sucManifold.add(smPipe, smFlange);
  root.add(sucManifold);

  const disManifold = makePart('discharge_manifold');
  const dmPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.88, 22), mats.bronze);
  dmPipe.rotation.z = Math.PI / 2;
  dmPipe.position.set(0.98, 1.32, 0);
  const dmFlange = createBoltedFlange({
    innerR: 0.15,
    outerR: 0.29,
    thickness: 0.06,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.bronze,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  dmFlange.position.set(1.42, 1.32, 0);
  disManifold.add(dmPipe, dmFlange);
  root.add(disManifold);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22 }),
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
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'axial_pump_root';

  // 1. Curved Hyperbolic Suction Bellmouth (+Z side)
  const bellPart = makePart('suction_bellmouth');
  const bellPts = [
    new THREE.Vector2(0.75, 1.14),
    new THREE.Vector2(0.76, 1.35),
    new THREE.Vector2(0.9, 1.62),
    new THREE.Vector2(1.08, 1.78),
    new THREE.Vector2(1.13, 1.78),
    new THREE.Vector2(1.13, 1.71),
    new THREE.Vector2(0.96, 1.56),
    new THREE.Vector2(0.82, 1.32),
    new THREE.Vector2(0.82, 1.14),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 36);
  bellGeo.rotateX(Math.PI / 2);
  bellGeo.computeVertexNormals();
  bellPart.add(new THREE.Mesh(bellGeo, mats.castIron));
  root.add(bellPart);

  // 2. Flanged Optical Tubular Casing
  const casingPart = makePart('tubular_casing');
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 2.3, 32, 1, true),
    mats.glass
  );
  tube.rotation.x = Math.PI / 2;
  const ringF = createBoltedFlange({
    innerR: 0.75,
    outerR: 0.92,
    thickness: 0.08,
    boltCount: 12,
    axis: 'z',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  ringF.position.z = 1.12;
  const ringB = createBoltedFlange({
    innerR: 0.75,
    outerR: 0.92,
    thickness: 0.08,
    boltCount: 12,
    axis: 'z',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  ringB.position.z = -1.12;
  casingPart.add(tube, ringF, ringB);
  root.add(casingPart);

  // 3. Rotor Spinning Group
  const rotorGroup = new THREE.Group();

  const nosePart = makePart('rotor_nose');
  const nosePts = [
    new THREE.Vector2(0, 0.44),
    new THREE.Vector2(0.11, 0.36),
    new THREE.Vector2(0.21, 0.2),
    new THREE.Vector2(0.26, 0),
    new THREE.Vector2(0, 0),
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, 28);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, mats.bronze);
  nose.position.set(0, 0, 0.74);
  nosePart.add(nose);
  rotorGroup.add(nosePart);

  const hubPart = makePart('axial_hub');
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.48, 28), mats.stainless);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 0, 0.5);
  hubPart.add(hub);
  rotorGroup.add(hubPart);

  const bladesPart = makePart('axial_blades');
  const bladeMeshes: THREE.Object3D[] = [];
  const bladeGeo = createAirfoilBladeGeo({
    span: 0.46,
    chordHub: 0.28,
    chordTip: 0.21,
    thicknessRatio: 0.13,
    twistRad: 0.48,
  });
  const bladeCount = 5;
  for (let i = 0; i < bladeCount; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / bladeCount) * Math.PI * 2;
    const bladeAsm = new THREE.Group();
    const trunnion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16),
      mats.stainless
    );
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(-0.22, 0, 0);
    const blade = new THREE.Mesh(bladeGeo, mats.bronze);
    bladeAsm.add(blade, trunnion);
    bladeAsm.position.set(0.48, 0, 0.5);
    pivot.add(bladeAsm);
    bladesPart.add(pivot);
    bladeMeshes.push(bladeAsm);
  }
  rotorGroup.add(bladesPart);
  root.add(rotorGroup);

  // 4. Stator Diffuser Airfoil Vanes
  const diffPart = makePart('diffuser_vanes');
  const statorHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.54, 24),
    mats.castIron
  );
  statorHub.rotation.x = Math.PI / 2;
  statorHub.position.set(0, 0, -0.2);
  diffPart.add(statorHub);
  const statorBladeGeo = createAirfoilBladeGeo({
    span: 0.48,
    chordHub: 0.34,
    chordTip: 0.32,
    thicknessRatio: 0.1,
    twistRad: 0.2,
  });
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(statorBladeGeo, mats.stainless);
    const a = (i / 6) * Math.PI * 2;
    v.position.set(0.48 * Math.cos(a), 0.48 * Math.sin(a), -0.2);
    v.rotation.z = a;
    v.rotation.x = 0.26;
    diffPart.add(v);
  }
  root.add(diffPart);

  // 5. Stepped Shaft & Ball Bearing
  const shaftPart = makePart('axial_shaft');
  const shaft = new THREE.Mesh(
    createSteppedShaftGeo([
      { r: 0.095, zStart: -1.65, zEnd: -1.1, chamfer: 0.01 },
      { r: 0.118, zStart: -1.1, zEnd: 0.32, chamfer: 0.01 },
    ]),
    mats.forgedSteel
  );
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingPart = makePart('axial_bearing');
  const brg = createBallBearing({
    innerR: 0.118,
    outerR: 0.22,
    width: 0.1,
    ballsCount: 10,
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  brg.position.set(0, 0, -1.05);
  bearingPart.add(brg);
  root.add(bearingPart);

  // 6. Variable-Radius Discharge Elbow + Top Flange
  const elbowPart = makePart('discharge_elbow');
  const elbowPts = [
    new THREE.Vector3(0, 0, -1.15),
    new THREE.Vector3(0, 0.35, -1.58),
    new THREE.Vector3(0, 1.08, -1.72),
  ];
  const elbowMesh = new THREE.Mesh(
    createVariableTubeGeo(elbowPts, (u) => 0.56 - 0.04 * u, 22, 24),
    mats.castIron
  );
  const disFlange = createBoltedFlange({
    innerR: 0.48,
    outerR: 0.66,
    thickness: 0.08,
    boltCount: 10,
    axis: 'y',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  disFlange.position.set(0, 1.09, -1.72);
  elbowPart.add(elbowMesh, disFlange);
  root.add(elbowPart);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 8, 8),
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
