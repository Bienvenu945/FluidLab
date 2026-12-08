import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
import { createIndustrialMaterials } from './cadMaterials';
import {
  createAirfoilBladeGeo,
  createBallBearing,
  createBoltedFlange,
  createCentrifugalBladeGeo,
  createHelicalScrewGeo,
  createMachinedSkid,
  createSteppedShaftGeo,
  createVariableTubeGeo,
} from './cadPrimitives';
import type { ProceduralBuildOutput } from './loadMachineModel';

const GAS_PARTICLE_COUNT = 170;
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
// 1. COMPRESSEUR ALTERNATIF À PISTON (10 PIÈCES ANNEXE A.3)
// ============================================================================

export interface PistonCompressorLiveParams {
  speedRpm: number;
  pressureRatio: number;
  ringLeakFault: boolean;
  valveLeakFault: boolean;
  isPaused: boolean;
  manualThetaDeg: number;
  onCrankAngleSample?: (thetaRad: number) => void;
}

export function buildPistonCompressorRig(options: {
  isDark: boolean;
  liveParamsRef: { current: PistonCompressorLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'piston_compressor_root';

  // 1. Ribbed Cast-Iron Crankcase + Oil Sight Glass
  const crankcasePart = makePart('crankcase');
  const ccBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.02, 1.05), mats.castIron);
  ccBody.position.set(0, -1.05, 0);
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.2), mats.castIron);
  footL.position.set(-0.68, -1.52, 0);
  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.2), mats.castIron);
  footR.position.set(0.68, -1.52, 0);
  const sightRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 10, 24), mats.brass);
  sightRim.position.set(0, -1.12, 0.54);
  const sightWindow = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 20), mats.glass);
  sightWindow.rotation.x = Math.PI / 2;
  sightWindow.position.set(0, -1.12, 0.54);
  crankcasePart.add(ccBody, footL, footR, sightRim, sightWindow);
  root.add(crankcasePart);

  // 2. Forged Counterweighted Crankshaft
  const crankPart = makePart('crankshaft');
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0, -1.05, 0);
  const mainJournal = new THREE.Mesh(
    createSteppedShaftGeo([{ r: 0.14, zStart: -0.76, zEnd: 0.76, chamfer: 0.014 }]),
    mats.forgedSteel
  );
  const webShape = new THREE.Shape();
  webShape.absarc(0, 0, 0.26, Math.PI, Math.PI * 2, false);
  webShape.lineTo(0.13, 0.44);
  webShape.absarc(0, 0.4, 0.13, 0, Math.PI, false);
  webShape.closePath();
  const webGeo = new THREE.ExtrudeGeometry(webShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
  });
  webGeo.translate(0, 0, -0.065);
  const webFront = new THREE.Mesh(webGeo, mats.titanium);
  webFront.position.z = 0.16;
  const webBack = new THREE.Mesh(webGeo, mats.titanium);
  webBack.position.z = -0.16;
  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 18), mats.bronze);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(0, 0.4, 0);
  crankPivot.add(mainJournal, webFront, webBack, crankPin);
  crankPart.add(crankPivot);
  root.add(crankPart);

  // 3. Turned Spoked Flywheel
  const flywheelPart = makePart('flywheel');
  const flywheelPivot = new THREE.Group();
  flywheelPivot.position.set(0, -1.05, -0.74);
  const fwPts = [
    new THREE.Vector2(0.54, -0.1),
    new THREE.Vector2(0.72, -0.1),
    new THREE.Vector2(0.74, -0.07),
    new THREE.Vector2(0.74, 0.07),
    new THREE.Vector2(0.72, 0.1),
    new THREE.Vector2(0.54, 0.1),
  ];
  const fwRimGeo = new THREE.LatheGeometry(fwPts, 36);
  fwRimGeo.rotateX(Math.PI / 2);
  const fwRim = new THREE.Mesh(fwRimGeo, mats.castIron);
  const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 22), mats.forgedSteel);
  fwHub.rotation.x = Math.PI / 2;
  flywheelPivot.add(fwRim, fwHub);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.12, 0.06), mats.forgedSteel);
    spoke.rotation.z = (i * Math.PI) / 3;
    flywheelPivot.add(spoke);
  }
  flywheelPart.add(flywheelPivot);
  root.add(flywheelPart);

  // 4. H-Beam Forged Connecting Rod
  const rodPart = makePart('connecting_rod');
  const rodGroup = new THREE.Group();
  const rodBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.02, 0.09), mats.forgedSteel);
  const rodFlL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.96, 0.15), mats.forgedSteel);
  rodFlL.position.x = -0.055;
  const rodFlR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.96, 0.15), mats.forgedSteel);
  rodFlR.position.x = 0.055;
  const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 20), mats.bronze);
  bigEnd.rotation.x = Math.PI / 2;
  bigEnd.position.y = -0.52;
  const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 18), mats.bronze);
  smallEnd.rotation.x = Math.PI / 2;
  smallEnd.position.y = 0.52;
  rodGroup.add(rodBeam, rodFlL, rodFlR, bigEnd, smallEnd);
  rodPart.add(rodGroup);
  root.add(rodPart);

  // 5. CNC Aluminum Grooved Piston & Wrist Pin
  const pistonPart = makePart('piston');
  const pistonPts = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(0.39, -0.22),
    new THREE.Vector2(0.4, -0.04),
    new THREE.Vector2(0.37, -0.02),
    new THREE.Vector2(0.37, 0.01),
    new THREE.Vector2(0.4, 0.03),
    new THREE.Vector2(0.37, 0.05),
    new THREE.Vector2(0.37, 0.08),
    new THREE.Vector2(0.4, 0.1),
    new THREE.Vector2(0.37, 0.13),
    new THREE.Vector2(0.37, 0.16),
    new THREE.Vector2(0.4, 0.18),
    new THREE.Vector2(0.39, 0.22),
    new THREE.Vector2(0, 0.22),
  ];
  const pistonCrown = new THREE.Mesh(new THREE.LatheGeometry(pistonPts, 32), mats.aluminum);
  const wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 18), mats.titanium);
  wristPin.rotation.z = Math.PI / 2;
  wristPin.position.y = -0.06;
  pistonPart.add(pistonCrown, wristPin);
  root.add(pistonPart);

  // 6. Piston Rings (3)
  const ringsPart = makePart('piston_rings');
  const ringMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.408, 0.02, 10, 32),
      i === 2 ? mats.bronze : mats.epdm
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.145 - i * 0.075;
    ringMeshes.push(ring);
    ringsPart.add(ring);
  }
  root.add(ringsPart);

  // 7. Optical Cylinder Sleeve + Radial Annular Cooling Fins + Tie Studs
  const cylinderPart = makePart('cylinder');
  const cylSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.38, 32, 1, true),
    mats.glass
  );
  cylSleeve.position.set(0, 0.56, 0);
  cylinderPart.add(cylSleeve);
  for (let i = 0; i < 6; i++) {
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.96), mats.castIron);
    finL.position.set(-0.56, 0.06 + i * 0.19, 0);
    const finR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.96), mats.castIron);
    finR.position.set(0.56, 0.06 + i * 0.19, 0);
    cylinderPart.add(finL, finR);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.48, 8), mats.stainless);
    stud.position.set(0.49 * Math.cos(a), 0.58, 0.49 * Math.sin(a));
    cylinderPart.add(stud);
  }
  root.add(cylinderPart);

  // 8. Finned Aluminum Cylinder Head + ANSI Flanged Ports
  const headPart = makePart('cylinder_head');
  const headBlock = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.06), mats.aluminum);
  headBlock.position.set(0, 1.4, 0);
  const headFlangeTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 1.12), mats.castIron);
  headFlangeTop.position.set(0, 1.56, 0);
  const sucPort = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 20), mats.forgedSteel);
  sucPort.rotation.z = Math.PI / 2;
  sucPort.position.set(-0.78, 1.42, 0);
  const sucFlange = createBoltedFlange({
    innerR: 0.14,
    outerR: 0.27,
    thickness: 0.06,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.forgedSteel,
    matBolt: mats.stainless,
  });
  sucFlange.rotation.y = -Math.PI / 2;
  sucFlange.position.set(-1.06, 1.42, 0);
  const disPort = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 20), mats.bronze);
  disPort.rotation.z = Math.PI / 2;
  disPort.position.set(0.78, 1.42, 0);
  const disFlange = createBoltedFlange({
    innerR: 0.14,
    outerR: 0.27,
    thickness: 0.06,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.bronze,
    matBolt: mats.stainless,
  });
  disFlange.position.set(1.06, 1.42, 0);
  headPart.add(headBlock, headFlangeTop, sucPort, sucFlange, disPort, disFlange);
  root.add(headPart);

  // 9 & 10. Suction & Discharge Reed Valves
  const sucValvePart = makePart('valve_suction');
  sucValvePart.position.set(-0.22, 1.24, 0);
  const sucSeat = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 22), mats.epdm);
  sucSeat.rotation.x = Math.PI / 2;
  const sucPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.035, 20),
    mats.valveSteel
  );
  sucValvePart.add(sucSeat, sucPlate);
  root.add(sucValvePart);

  const disValvePart = makePart('valve_discharge');
  disValvePart.position.set(0.22, 1.28, 0);
  const disSeat = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 22), mats.epdm);
  disSeat.rotation.x = Math.PI / 2;
  const disPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 20), mats.bronze);
  disValvePart.add(disSeat, disPlate);
  root.add(disValvePart);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 }),
    GAS_PARTICLE_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  const states = Array.from({ length: GAS_PARTICLE_COUNT }, (_, i) => ({
    u: i / GAS_PARTICLE_COUNT,
    rFrac: ((i * 37) % 100) / 100,
    zOff: (((i * 19) % 100) / 100 - 0.5) * 0.28,
    leakSlot: i % 8 === 0,
  }));

  let crankTheta = 0;
  let lastEmitMs = 0;

  const updateAnimation = (dt: number, nowMs: number) => {
    const {
      speedRpm,
      pressureRatio,
      ringLeakFault,
      valveLeakFault,
      isPaused,
      manualThetaDeg,
      onCrankAngleSample,
    } = liveParamsRef.current;

    if (isPaused) {
      crankTheta = (((manualThetaDeg % 360) + 360) % 360) * (Math.PI / 180);
    } else {
      const visualOmega = Math.min(4.8, Math.max(1.1, (speedRpm / 900) * 2.4));
      crankTheta = (crankTheta + visualOmega * dt) % (Math.PI * 2);
    }

    if (onCrankAngleSample && nowMs - lastEmitMs >= 50) {
      lastEmitMs = nowMs;
      onCrankAngleSample(crankTheta);
    }

    const r = 0.4;
    const lRod = 1.12;
    const pinX = r * Math.sin(crankTheta);
    const pinY = -1.05 + r * Math.cos(crankTheta);
    const wristY = pinY + Math.sqrt(Math.max(0.02, lRod * lRod - pinX * pinX));
    const pistonCenterY = wristY + 0.08;

    crankPivot.rotation.z = -crankTheta;
    flywheelPivot.rotation.z = -crankTheta;

    rodGroup.position.set(pinX * 0.5, (pinY + wristY) * 0.5, 0);
    rodGroup.rotation.z = Math.atan2(pinX, wristY - pinY);

    pistonPart.position.set(0, pistonCenterY, 0);
    ringsPart.position.set(0, pistonCenterY, 0);

    ringMeshes.forEach((rm, idx) => {
      rm.material = ringLeakFault ? mats.faultGlow : idx === 2 ? mats.bronze : mats.epdm;
    });

    const rEff = Math.max(1.5, pressureRatio);
    const thetaOpenSuc = Math.min(Math.PI * 0.55, 0.25 + 0.14 * Math.log(rEff));
    const thetaOpenDis = Math.max(Math.PI * 1.35, Math.PI * 2 - 0.58 / Math.pow(rEff, 0.25));

    const isSuction = crankTheta >= thetaOpenSuc && crankTheta < Math.PI;
    const isDischarge = crankTheta >= thetaOpenDis;
    const isCompression = crankTheta >= Math.PI && crankTheta < thetaOpenDis;

    sucPlate.position.y = isSuction ? -0.11 : valveLeakFault ? -0.035 : 0;
    disPlate.position.y = isDischarge ? 0.11 : valveLeakFault ? 0.035 : 0;
    disPlate.material = valveLeakFault ? mats.faultGlow : mats.bronze;

    const strokeFrac = Math.max(0, Math.min(1, (1.2 - (pistonCenterY + 0.22)) / 0.8));
    const chamberScalar = isSuction
      ? 0.14
      : isCompression
        ? 0.18 + 0.72 * (1 - strokeFrac)
        : isDischarge
          ? 0.92
          : Math.max(0.16, 0.92 * Math.pow(1 - crankTheta / thetaOpenSuc, 1.2));

    const ratioNorm = Math.min(1, Math.max(0.25, (pressureRatio - 1) / 7));

    for (let i = 0; i < GAS_PARTICLE_COUNT; i++) {
      const p = states[i];
      const flowSpeed = isPaused ? 0.08 : 0.42;
      p.u += dt * flowSpeed;
      if (p.u > 1) p.u -= 1;

      if (p.leakSlot && ringLeakFault && (isCompression || isDischarge)) {
        const leakProgress = (p.u * 2) % 1;
        _pos.set(
          p.rFrac > 0.5 ? 0.39 : -0.39,
          pistonCenterY + 0.18 - leakProgress * 0.75,
          p.zOff
        );
        sampleHydraulicColor(0.95, _col);
        _scale.setScalar(0.85);
      } else if (i % 3 === 0) {
        _pos.set(-1.1 + p.u * 0.88, 1.42 + (p.rFrac - 0.5) * 0.12, p.zOff * 0.5);
        sampleHydraulicColor(0.12, _col);
        _scale.setScalar(isSuction ? 1.05 : 0.7);
      } else if (i % 3 === 1) {
        const topY = 1.21;
        const botY = Math.min(topY - 0.05, pistonCenterY + 0.24);
        const y = botY + p.rFrac * Math.max(0.05, topY - botY);
        const ang = p.u * Math.PI * 2;
        const rad = 0.08 + ((i * 13) % 10) * 0.032;
        _pos.set(rad * Math.cos(ang), y, rad * Math.sin(ang));
        sampleHydraulicColor(chamberScalar, _col);
        _scale.setScalar(0.9 + 0.3 * chamberScalar);
      } else {
        _pos.set(0.22 + p.u * 0.92, 1.42 + (p.rFrac - 0.5) * 0.12, p.zOff * 0.5);
        sampleHydraulicColor(0.45 + 0.52 * ratioNorm, _col);
        _scale.setScalar(isDischarge || valveLeakFault ? 1.08 : 0.75);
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
// 2. COMPRESSEUR VOLUMÉTRIQUE À VIS (7 PIÈCES ANNEXE A.3)
// ============================================================================

export interface ScrewCompressorLiveParams {
  speedRpm: number;
  slideValveLoadPercent: number;
  pressureRatio: number;
  rotorClearanceFault: boolean;
}

export function buildScrewCompressorRig(options: {
  isDark: boolean;
  liveParamsRef: { current: ScrewCompressorLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'screw_compressor_root';

  const offset = 0.42;

  // 1. Continuous Swept Helical Male Rotor (4 lobes)
  const malePart = makePart('rotor_male');
  malePart.position.set(-offset, 0, 0);
  const maleRotor = new THREE.Group();
  const maleScrewMesh = new THREE.Mesh(
    createHelicalScrewGeo({
      lobes: 4,
      pitchR: 0.36,
      depthR: 0.18,
      length: 1.9,
      twistTurns: 0.75,
      isFemale: false,
    }),
    mats.forgedSteel
  );
  const maleShaft = new THREE.Mesh(
    createSteppedShaftGeo([
      { r: 0.105, zStart: -1.35, zEnd: -0.95, chamfer: 0.012 },
      { r: 0.135, zStart: -0.95, zEnd: 1.35, chamfer: 0.012 },
    ]),
    mats.stainless
  );
  maleRotor.add(maleScrewMesh, maleShaft);
  malePart.add(maleRotor);
  root.add(malePart);

  // 2. Continuous Swept Helical Female Rotor (6 flutes)
  const femalePart = makePart('rotor_female');
  femalePart.position.set(offset, 0, 0);
  const femaleRotor = new THREE.Group();
  const femaleScrewMesh = new THREE.Mesh(
    createHelicalScrewGeo({
      lobes: 6,
      pitchR: 0.36,
      depthR: 0.15,
      length: 1.9,
      twistTurns: -0.5,
      isFemale: true,
    }),
    mats.bronze
  );
  const femaleShaft = new THREE.Mesh(
    createSteppedShaftGeo([{ r: 0.12, zStart: -1.28, zEnd: 1.28, chamfer: 0.012 }]),
    mats.stainless
  );
  femaleRotor.add(femaleScrewMesh, femaleShaft);
  femalePart.add(femaleRotor);
  root.add(femalePart);

  // 3. Twin-Bore Optical Casing + Machined Base Skid
  const casingPart = makePart('casing');
  const boreL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 2.02, 28, 1, true),
    mats.glass
  );
  boreL.rotation.x = Math.PI / 2;
  boreL.position.set(-offset, 0, 0);
  const boreR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 2.02, 28, 1, true),
    mats.glass
  );
  boreR.rotation.x = Math.PI / 2;
  boreR.position.set(offset, 0, 0);
  const baseSkid = createMachinedSkid({
    width: 1.92,
    height: 0.2,
    length: 2.25,
    matIron: mats.castIron,
    matSteel: mats.stainless,
  });
  baseSkid.position.set(0, -0.62, 0);
  casingPart.add(boreL, boreR, baseSkid);
  root.add(casingPart);

  // 4. Four Deep-Groove Ball Bearings
  const bearingsPart = makePart('bearings');
  for (const zPos of [-1.08, 1.08]) {
    for (const xPos of [-offset, offset]) {
      const b = createBallBearing({
        innerR: 0.125,
        outerR: 0.22,
        width: 0.1,
        ballsCount: 10,
        matSteel: mats.stainless,
        matBrass: mats.brass,
      });
      b.position.set(xPos, 0, zPos);
      bearingsPart.add(b);
    }
  }
  root.add(bearingsPart);

  // 5. Flanged Inlet Port (+Z suction)
  const inletPart = makePart('inlet_port');
  const inPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.68, 24), mats.forgedSteel);
  inPipe.position.set(0, 0.54, 0.72);
  const inFlange = createBoltedFlange({
    innerR: 0.26,
    outerR: 0.42,
    thickness: 0.07,
    boltCount: 8,
    axis: 'y',
    matFlange: mats.forgedSteel,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  inFlange.position.set(0, 0.89, 0.72);
  inletPart.add(inPipe, inFlange);
  root.add(inletPart);

  // 6. Flanged Outlet Port (-Z discharge)
  const outletPart = makePart('outlet_port');
  const outPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.68, 24), mats.bronze);
  outPipe.position.set(0, 0.5, -0.78);
  const outFlange = createBoltedFlange({
    innerR: 0.2,
    outerR: 0.35,
    thickness: 0.07,
    boltCount: 8,
    axis: 'y',
    matFlange: mats.bronze,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  outFlange.position.set(0, 0.85, -0.78);
  outletPart.add(outPipe, outFlange);
  root.add(outletPart);

  // 7. Capacity Control Slide Valve
  const slidePart = makePart('slide_valve');
  const slideBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.18), mats.aluminum);
  slideBlock.position.set(0, -0.42, 0);
  slidePart.add(slideBlock);
  root.add(slidePart);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 }),
    GAS_PARTICLE_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  const states = Array.from({ length: GAS_PARTICLE_COUNT }, (_, i) => ({
    t: i / GAS_PARTICLE_COUNT,
    lane: i % 2 === 0 ? -1 : 1,
    rad: 0.2 + ((i * 23) % 10) * 0.022,
    leak: i % 10 === 0,
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, slideValveLoadPercent, pressureRatio, rotorClearanceFault } =
      liveParamsRef.current;
    const omega = Math.min(8, Math.max(1.2, (speedRpm / 3000) * 4.2));
    maleRotor.rotation.z -= omega * dt;
    femaleRotor.rotation.z += omega * (4 / 6) * dt;

    const unloadFrac = 1 - Math.max(0.3, Math.min(1, slideValveLoadPercent / 100));
    slideBlock.position.z = unloadFrac * 0.55;
    slideBlock.material = rotorClearanceFault ? mats.faultGlow : mats.aluminum;

    const rNorm = Math.min(1, Math.max(0.25, (pressureRatio - 1) / 8));
    for (let i = 0; i < GAS_PARTICLE_COUNT; i++) {
      const p = states[i];
      p.t += dt * 0.46;
      if (p.t > 1) p.t -= 1;

      if (p.leak && rotorClearanceFault) {
        _pos.set(Math.sin(p.t * Math.PI * 4) * 0.08, 0.06, -0.9 + p.t * 1.8);
        sampleHydraulicColor(0.95, _col);
        _scale.setScalar(1.05);
      } else {
        const z = 0.95 - p.t * 1.9;
        const ang = p.t * Math.PI * 5 * p.lane;
        _pos.set(p.lane * offset + p.rad * Math.cos(ang), p.rad * Math.sin(ang), z);
        sampleHydraulicColor(0.12 + p.t * 0.82 * rNorm, _col);
        _scale.setScalar(0.85);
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
// 3. COMPRESSEUR CENTRIFUGE (7 PIÈCES ANNEXE A.3)
// ============================================================================

export interface CentrifugalCompressorLiveParams {
  speedRpm: number;
  igvAngleDeg: number;
  pressureRatio: number;
  isSurging: boolean;
}

export function buildCentrifugalCompressorRig(options: {
  isDark: boolean;
  liveParamsRef: { current: CentrifugalCompressorLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'centrifugal_compressor_root';

  // 1. Stepped Forged Shaft along Z
  const shaftPart = makePart('shaft');
  const shaftMesh = new THREE.Mesh(
    createSteppedShaftGeo([
      { r: 0.1, zStart: -1.52, zEnd: -0.95, chamfer: 0.012 },
      { r: 0.132, zStart: -0.95, zEnd: 0.45, chamfer: 0.012 },
      { r: 0.095, zStart: 0.45, zEnd: 0.72, chamfer: 0.015 },
    ]),
    mats.forgedSteel
  );
  shaftPart.add(shaftMesh);
  root.add(shaftPart);

  // 2. Titanium Inducer-Exducer Impeller (Main + Splitter 3D Swept Blades)
  const impellerPart = makePart('impeller');
  const impellerGroup = new THREE.Group();
  const hubPts = [
    new THREE.Vector2(0.12, -0.14),
    new THREE.Vector2(0.88, -0.14),
    new THREE.Vector2(0.88, -0.08),
    new THREE.Vector2(0.56, -0.02),
    new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.12, 0.34),
  ];
  const backDisc = new THREE.Mesh(
    (() => {
      const g = new THREE.LatheGeometry(hubPts, 36);
      g.rotateX(Math.PI / 2);
      g.computeVertexNormals();
      return g;
    })(),
    mats.titanium
  );
  impellerGroup.add(backDisc);

  const mainBladeGeo = createCentrifugalBladeGeo({
    rHub: 0.22,
    rTip: 0.85,
    widthInlet: 0.26,
    widthOutlet: 0.14,
    sweepAngleRad: 0.76,
    twistRad: 0.56,
    thickness: 0.024,
  });
  const splitterBladeGeo = createCentrifugalBladeGeo({
    rHub: 0.45,
    rTip: 0.85,
    widthInlet: 0.18,
    widthOutlet: 0.14,
    sweepAngleRad: 0.48,
    twistRad: 0.3,
    thickness: 0.02,
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const bMain = new THREE.Mesh(mainBladeGeo, mats.aluminum);
    bMain.position.z = 0.06;
    bMain.rotation.z = a;
    const bSplit = new THREE.Mesh(splitterBladeGeo, mats.titanium);
    bSplit.position.z = 0.04;
    bSplit.rotation.z = a + Math.PI / 9;
    impellerGroup.add(bMain, bSplit);
  }
  impellerPart.add(impellerGroup);
  root.add(impellerPart);

  // 3. Radial Airfoil Vaned Diffuser
  const diffuserPart = makePart('diffuser');
  const diffRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.048, 12, 40),
    mats.forgedSteel
  );
  diffRing.position.z = 0.04;
  diffuserPart.add(diffRing);
  const diffVanes: THREE.Mesh[] = [];
  const dVaneGeo = createAirfoilBladeGeo({
    span: 0.28,
    chordHub: 0.22,
    chordTip: 0.22,
    thicknessRatio: 0.12,
    twistRad: 0.08,
  });
  dVaneGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const v = new THREE.Mesh(dVaneGeo, mats.bronze);
    v.position.set(1.08 * Math.cos(a), 1.08 * Math.sin(a), 0.12);
    v.rotation.z = a + 0.65;
    diffVanes.push(v);
    diffuserPart.add(v);
  }
  root.add(diffuserPart);

  // 4. Variable-Radius Compressor Volute + Discharge Flange
  const volutePart = makePart('volute');
  const volPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ang = u * Math.PI * 1.92;
    const r = 1.26 + 0.24 * u;
    volPts.push(new THREE.Vector3(r * Math.cos(ang), r * Math.sin(ang), 0.12));
  }
  volPts.push(new THREE.Vector3(1.48, 0.55, 0.12));
  volPts.push(new THREE.Vector3(1.48, 1.18, 0.12));
  const voluteGeo = createVariableTubeGeo(
    volPts,
    (u) => 0.14 + 0.2 * u,
    48,
    20
  );
  const voluteMesh = new THREE.Mesh(voluteGeo, mats.glass);
  const disFlange = createBoltedFlange({
    innerR: 0.28,
    outerR: 0.44,
    thickness: 0.08,
    boltCount: 8,
    axis: 'y',
    matFlange: mats.bronze,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  disFlange.position.set(1.48, 1.2, 0.12);
  volutePart.add(voluteMesh, disFlange);
  root.add(volutePart);

  // 5. Stepped Multi-Tooth Labyrinth Seal
  const sealPart = makePart('labyrinth_seal');
  const labPts: THREE.Vector2[] = [new THREE.Vector2(0.14, -0.62), new THREE.Vector2(0.22, -0.62)];
  for (let i = 0; i < 5; i++) {
    const z0 = -0.6 + i * 0.075;
    labPts.push(new THREE.Vector2(0.22, z0));
    labPts.push(new THREE.Vector2(0.16, z0 + 0.025));
    labPts.push(new THREE.Vector2(0.22, z0 + 0.05));
  }
  labPts.push(new THREE.Vector2(0.22, -0.22), new THREE.Vector2(0.14, -0.22));
  const labGeo = new THREE.LatheGeometry(labPts, 28);
  labGeo.rotateX(Math.PI / 2);
  sealPart.add(new THREE.Mesh(labGeo, mats.bronze));
  root.add(sealPart);

  // 6. Dual Deep-Groove Ball Bearings in Cast Housings
  const bearingsPart = makePart('bearings');
  for (const zPos of [-0.68, -1.16]) {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.22, 24, 1, true),
      mats.castIron
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.z = zPos;
    const brg = createBallBearing({
      innerR: 0.132,
      outerR: 0.25,
      width: 0.12,
      ballsCount: 12,
      matSteel: mats.stainless,
      matBrass: mats.brass,
    });
    brg.position.z = zPos;
    bearingsPart.add(housing, brg);
  }
  root.add(bearingsPart);

  // 7. Articulated Airfoil Inlet Guide Vanes (IGV)
  const igvPart = makePart('inlet_guide_vanes');
  const igvShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.36, 30, 1, true),
    mats.glass
  );
  igvShroud.rotation.x = Math.PI / 2;
  igvShroud.position.z = 0.68;
  const igvFlange = createBoltedFlange({
    innerR: 0.61,
    outerR: 0.78,
    thickness: 0.07,
    boltCount: 10,
    axis: 'z',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  igvFlange.position.z = 0.85;
  igvPart.add(igvShroud, igvFlange);

  const igvBlades: THREE.Mesh[] = [];
  const igvGeo = createAirfoilBladeGeo({
    span: 0.28,
    chordHub: 0.18,
    chordTip: 0.16,
    thicknessRatio: 0.11,
    twistRad: 0.1,
  });
  igvGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const gVane = new THREE.Mesh(igvGeo, mats.valveSteel);
    gVane.position.set(0.36 * Math.cos(a), 0.36 * Math.sin(a), 0.66);
    gVane.rotation.z = a;
    igvBlades.push(gVane);
    igvPart.add(gVane);
  }
  root.add(igvPart);

  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 }),
    GAS_PARTICLE_COUNT
  );
  particlesMesh.frustumCulled = false;
  root.add(particlesMesh);

  const states = Array.from({ length: GAS_PARTICLE_COUNT }, (_, i) => ({
    t: i / GAS_PARTICLE_COUNT,
    ang0: (i / GAS_PARTICLE_COUNT) * Math.PI * 2,
    rJit: (((i * 17) % 100) / 100 - 0.5) * 0.14,
  }));

  let swirlPhase = 0;
  let surgeClock = 0;

  const updateAnimation = (dt: number) => {
    const { speedRpm, igvAngleDeg, pressureRatio, isSurging } = liveParamsRef.current;
    const omega = Math.min(9.5, Math.max(1.5, (speedRpm / 14000) * 5.2));
    impellerGroup.rotation.z -= omega * dt;
    shaftMesh.rotation.z -= omega * dt;
    swirlPhase += omega * dt * 0.45;
    surgeClock += dt * 7.5;

    const pitchRad = (igvAngleDeg * Math.PI) / 180;
    igvBlades.forEach((b) => {
      b.rotation.y = pitchRad * 0.75;
    });

    diffVanes.forEach((v) => {
      v.material = isSurging ? mats.faultGlow : mats.bronze;
    });

    const surgeOsc = isSurging ? Math.sin(surgeClock) : 0;
    const ratioNorm = Math.min(1, Math.max(0.25, (pressureRatio - 1) / 3.5));

    for (let i = 0; i < GAS_PARTICLE_COUNT; i++) {
      const p = states[i];
      const stepScale = isSurging ? 0.32 + surgeOsc * 0.65 : 0.52;
      p.t = (((p.t + dt * stepScale) % 1) + 1) % 1;

      if (p.t < 0.26) {
        const u = p.t / 0.26;
        const z = 1.15 - u * 0.92;
        const r = 0.24 + u * 0.18 + p.rJit * 0.4;
        const ang = p.ang0 + u * (pitchRad * 0.8);
        _pos.set(r * Math.cos(ang), r * Math.sin(ang), z);
        sampleHydraulicColor(isSurging ? 0.75 : 0.14, _col);
      } else if (p.t < 0.7) {
        const u = (p.t - 0.26) / 0.44;
        const r = 0.42 + u * 0.88 + (isSurging ? surgeOsc * 0.14 : 0);
        const ang = p.ang0 - swirlPhase - u * Math.PI * 1.15;
        _pos.set(r * Math.cos(ang), r * Math.sin(ang), 0.12 + p.rJit * 0.35);
        sampleHydraulicColor(isSurging ? 0.92 : 0.2 + u * 0.72 * ratioNorm, _col);
      } else {
        const u = (p.t - 0.7) / 0.3;
        _pos.set(1.42 + p.rJit * 0.6, 0.2 + u * 0.95, 0.12 + p.rJit * 0.5);
        sampleHydraulicColor(0.45 + 0.5 * ratioNorm, _col);
      }
      _scale.setScalar(isSurging ? 1.05 : 0.9);
      _mat4.compose(_pos, _quat, _scale);
      particlesMesh.setMatrixAt(i, _mat4);
      particlesMesh.setColorAt(i, _col);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}
