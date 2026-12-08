import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
import { createIndustrialMaterials } from './cadMaterials';
import {
  createAirfoilBladeGeo,
  createBallBearing,
  createBoltedFlange,
  createCentrifugalBladeGeo,
  createPeltonDoubleBucketGeo,
  createSteppedShaftGeo,
  createVariableTubeGeo,
} from './cadPrimitives';
import type { ProceduralBuildOutput } from './loadMachineModel';

const STREAM_COUNT = 200;
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();

export interface TurbineLiveParams {
  speedRpm: number;
  openingPercent: number;
  headNetM: number;
  bladePitchDeg: number;
  deflectorCutPercent: number;
  cavitationRisk: boolean;
  u1Ms: number;
  c1Ms: number;
}

function makePart(id: string): THREE.Group {
  const g = new THREE.Group();
  g.name = `PART_${id}`;
  return g;
}

// ============================================================================
// 1. TURBINE PELTON (ANNEXE A.2)
// ============================================================================

export function buildPeltonTurbineRig(options: {
  isDark: boolean;
  liveParamsRef: { current: TurbineLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = 'pelton_turbine_root';

  // 1. Forged Stepped Pelton Disc Runner + Hub Bolts
  const runnerPart = makePart('runner');
  const wheelPivot = new THREE.Group();
  const discPts = [
    new THREE.Vector2(0.12, -0.14),
    new THREE.Vector2(0.32, -0.14),
    new THREE.Vector2(0.36, -0.07),
    new THREE.Vector2(0.76, -0.06),
    new THREE.Vector2(0.86, -0.09),
    new THREE.Vector2(0.86, 0.09),
    new THREE.Vector2(0.76, 0.06),
    new THREE.Vector2(0.36, 0.07),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.12, 0.14),
  ];
  const discGeo = new THREE.LatheGeometry(discPts, 36);
  discGeo.rotateX(Math.PI / 2);
  discGeo.computeVertexNormals();
  wheelPivot.add(new THREE.Mesh(discGeo, mats.forgedSteel));

  const boltGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6);
  boltGeo.rotateX(Math.PI / 2);
  const hubBolts = new THREE.InstancedMesh(boltGeo, mats.stainless, 8);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    dummy.position.set(0.24 * Math.cos(a), 0.24 * Math.sin(a), 0);
    dummy.updateMatrix();
    hubBolts.setMatrixAt(i, dummy.matrix);
  }
  hubBolts.instanceMatrix.needsUpdate = true;
  wheelPivot.add(hubBolts);
  runnerPart.add(wheelPivot);
  root.add(runnerPart);

  // 2. Sculpted Twin-Spoon Double-Ellipsoidal Pelton Buckets
  const bucketsPart = makePart('buckets');
  const bucketsPivot = new THREE.Group();
  const bucketCount = 18;
  const bucketGeo = createPeltonDoubleBucketGeo(1.0);
  const rootLugGeo = new THREE.BoxGeometry(0.08, 0.07, 0.12);
  for (let i = 0; i < bucketCount; i++) {
    const a = (i / bucketCount) * Math.PI * 2;
    const cup = new THREE.Mesh(bucketGeo, mats.bronze);
    cup.position.set(0.95 * Math.cos(a), 0.95 * Math.sin(a), 0);
    cup.rotation.z = a;
    const lug = new THREE.Mesh(rootLugGeo, mats.bronze);
    lug.position.set(0.86 * Math.cos(a), 0.86 * Math.sin(a), 0);
    lug.rotation.z = a;
    bucketsPivot.add(cup, lug);
  }
  bucketsPart.add(bucketsPivot);
  root.add(bucketsPart);

  // 3. Stepped Lathe Shaft & Deep-Groove Ball Bearings
  const shaftPart = makePart('shaft');
  const shaft = new THREE.Mesh(
    createSteppedShaftGeo([
      { r: 0.1, zStart: -1.42, zEnd: -0.45, chamfer: 0.012 },
      { r: 0.125, zStart: -0.45, zEnd: 0.26, chamfer: 0.012 },
    ]),
    mats.stainless
  );
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingsPart = makePart('bearings');
  const b1 = createBallBearing({
    innerR: 0.105,
    outerR: 0.21,
    width: 0.1,
    ballsCount: 12,
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  b1.position.set(0, 0, -0.55);
  const b2 = createBallBearing({
    innerR: 0.105,
    outerR: 0.21,
    width: 0.1,
    ballsCount: 12,
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  b2.position.set(0, 0, -1.05);
  bearingsPart.add(b1, b2);
  root.add(bearingsPart);

  // 4. Tapered Spear-Injector Nozzle + ANSI Penstock Flange
  const nozzlePart = makePart('injector_nozzle');
  const nozPts = [
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.23, 0.56),
    new THREE.Vector2(0.17, 0.78),
    new THREE.Vector2(0.125, 0.92),
    new THREE.Vector2(0.1, 0.92),
    new THREE.Vector2(0.14, 0.72),
    new THREE.Vector2(0.19, 0.52),
    new THREE.Vector2(0.19, 0),
  ];
  const nozGeo = new THREE.LatheGeometry(nozPts, 28);
  nozGeo.rotateZ(-Math.PI / 2);
  const nozzleBody = new THREE.Mesh(nozGeo, mats.castIron);
  nozzleBody.position.set(-1.82, -0.95, 0);
  const nozFlange = createBoltedFlange({
    innerR: 0.19,
    outerR: 0.34,
    thickness: 0.07,
    boltCount: 6,
    axis: 'x',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  nozFlange.rotation.y = -Math.PI / 2;
  nozFlange.position.set(-1.82, -0.95, 0);
  nozzlePart.add(nozzleBody, nozFlange);
  root.add(nozzlePart);

  // 5. Contoured Spear Needle Valve
  const needlePart = makePart('needle');
  const needleGroup = new THREE.Group();
  const needlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.042, 0.78),
    new THREE.Vector2(0.11, 0.88),
    new THREE.Vector2(0.08, 1.02),
    new THREE.Vector2(0.025, 1.14),
    new THREE.Vector2(0, 1.19),
  ];
  const needleGeo = new THREE.LatheGeometry(needlePts, 24);
  needleGeo.rotateZ(-Math.PI / 2);
  const needleMesh = new THREE.Mesh(needleGeo, mats.bronze);
  needleMesh.position.set(-1.95, -0.95, 0);
  needleGroup.add(needleMesh);
  needlePart.add(needleGroup);
  root.add(needlePart);

  // 6. Pivoted Contoured Jet Deflector Hood
  const deflectorPart = makePart('deflector');
  const defPivot = new THREE.Group();
  defPivot.position.set(-0.74, -0.74, 0);
  const defArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.24), mats.forgedSteel);
  defArm.position.set(0.06, -0.05, 0);
  const defBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.26, 16, 1, true, -0.8, 1.6),
    mats.bronze
  );
  defBlade.rotation.x = Math.PI / 2;
  defBlade.position.set(0.12, -0.13, 0);
  defPivot.add(defArm, defBlade);
  deflectorPart.add(defPivot);
  root.add(deflectorPart);

  // 7. Braking Counter-Jet Nozzle
  const brakePart = makePart('brake_jet');
  const brakeNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.085, 0.56, 18),
    mats.forgedSteel
  );
  brakeNozzle.rotation.z = Math.PI / 4;
  brakeNozzle.position.set(1.25, -0.45, 0);
  const brakeFlange = createBoltedFlange({
    innerR: 0.055,
    outerR: 0.15,
    thickness: 0.05,
    boltCount: 4,
    axis: 'y',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  brakeFlange.rotation.z = Math.PI / 4;
  brakeFlange.position.set(1.44, -0.64, 0);
  brakePart.add(brakeNozzle, brakeFlange);
  root.add(brakePart);

  // 8. Atmospheric Optical Casing + Bolted Frame Ring
  const casingPart = makePart('casing');
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.38, 0.85, 36, 1, true),
    mats.glass
  );
  shroud.rotation.x = Math.PI / 2;
  const frontRim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 10, 36), mats.castIron);
  frontRim.position.z = 0.42;
  const backRim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 10, 36), mats.castIron);
  backRim.position.z = -0.42;
  casingPart.add(shroud, frontRim, backRim);
  root.add(casingPart);

  const c1Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-0.78, -0.95, 0.26),
    0.75,
    0x0ea5e9,
    0.16,
    0.09
  );
  const uArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-0.78, -1.07, 0.26),
    0.36,
    0xf59e0b,
    0.13,
    0.08
  );
  root.add(c1Arrow, uArrow);

  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18 }),
    STREAM_COUNT
  );
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  const particles = Array.from({ length: STREAM_COUNT }, (_, i) => ({
    t: i / STREAM_COUNT,
    side: i % 2 === 0 ? 1 : -1,
    jitter: (((i * 31) % 100) / 100 - 0.5) * 0.14,
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, openingPercent, deflectorCutPercent, u1Ms, c1Ms } = liveParamsRef.current;
    const omega = Math.min(9.0, Math.max(0.8, (speedRpm / 500) * 3.8));
    wheelPivot.rotation.z += omega * dt;
    bucketsPivot.rotation.z += omega * dt;

    const openFrac = Math.max(0.05, Math.min(1, openingPercent / 100));
    needleGroup.position.x = -0.22 * openFrac;

    const defFrac = Math.max(0, Math.min(1, deflectorCutPercent / 100));
    defPivot.rotation.z = -defFrac * 0.72;

    const ratio = c1Ms > 0 ? Math.min(0.95, Math.max(0.1, u1Ms / c1Ms)) : 0.47;
    uArrow.setLength(Math.max(0.15, 0.75 * ratio), 0.14, 0.08);

    const jetSpeed = Math.min(2.4, Math.max(0.6, c1Ms / 65));
    for (let i = 0; i < STREAM_COUNT; i++) {
      const p = particles[i];
      p.t += dt * 0.65 * jetSpeed;
      if (p.t > 1) p.t -= 1;

      if (p.t < 0.42) {
        const u = p.t / 0.42;
        _pos.set(-0.9 + u * 0.9, -0.95 + p.jitter * 0.2, p.jitter * 0.2);
        sampleHydraulicColor(0.92, _col);
        _scale.setScalar(0.65 + 0.55 * openFrac);
      } else {
        const u = (p.t - 0.42) / 0.58;
        if (i / STREAM_COUNT < defFrac) {
          _pos.set(-0.55 + u * 0.7, -0.95 - u * 0.85, p.jitter * 0.4);
          _col.setHex(0xf59e0b);
        } else {
          _pos.set(
            u * 0.35 - u * u * 0.4,
            -0.95 - u * 0.75 + 0.12 * Math.sin(u * Math.PI),
            p.side * (0.04 + u * 0.55)
          );
          sampleHydraulicColor(0.85 - u * 0.7, _col);
        }
        _scale.setScalar(0.75);
      }
      _mat4.compose(_pos, _quat, _scale);
      particleMesh.setMatrixAt(i, _mat4);
      particleMesh.setColorAt(i, _col);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}

// ============================================================================
// 2 & 3. TURBINES FRANCIS & KAPLAN (ANNEXE A.2)
// ============================================================================

function buildReactionTurbineRig(options: {
  kind: 'francis' | 'kaplan';
  isDark: boolean;
  liveParamsRef: { current: TurbineLiveParams };
}): ProceduralBuildOutput {
  const { kind, isDark, liveParamsRef } = options;
  const mats = createIndustrialMaterials({ isDark });
  const root = new THREE.Group();
  root.name = `${kind}_turbine_root`;

  // 1. Variable-Radius Tapered Spiral Scroll Case + Penstock Inlet Flange
  const spiralPart = makePart('spiral_case');
  const scrollPts: THREE.Vector3[] = [new THREE.Vector3(1.58, 0.35, -1.55)];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ang = u * Math.PI * 1.9;
    const r = 1.48 - 0.56 * u;
    scrollPts.push(new THREE.Vector3(r * Math.cos(ang), 0.35, r * Math.sin(ang)));
  }
  const spiralGeo = createVariableTubeGeo(scrollPts, (u) => 0.42 - 0.25 * u, 52, 22);
  const spiralMesh = new THREE.Mesh(spiralGeo, mats.glass);
  spiralMesh.renderOrder = 4;

  const inletFlange = createBoltedFlange({
    innerR: 0.38,
    outerR: 0.56,
    thickness: 0.08,
    boltCount: 10,
    axis: 'z',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
    matGasket: mats.gasket,
  });
  inletFlange.rotation.y = Math.PI * 0.72;
  inletFlange.position.set(1.58, 0.35, -1.55);
  spiralPart.add(spiralMesh, inletFlange);
  root.add(spiralPart);

  // 2. Profiled Hydrofoil Stay Vanes
  const stayPart = makePart('stay_vanes');
  const stayGeo = createAirfoilBladeGeo({
    span: 0.36,
    chordHub: 0.22,
    chordTip: 0.22,
    thicknessRatio: 0.16,
    twistRad: 0.08,
  });
  stayGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sv = new THREE.Mesh(stayGeo, mats.castIron);
    sv.position.set(0.96 * Math.cos(a), 0.35, 0.96 * Math.sin(a));
    sv.rotation.y = -a + 0.38;
    stayPart.add(sv);
  }
  root.add(stayPart);

  // 3. Movable Airfoil Wicket Gates (Guide Vanes) with Operating Stems
  const guidePart = makePart('guide_vanes');
  const vanePivots: THREE.Group[] = [];
  const gvGeo = createAirfoilBladeGeo({
    span: 0.34,
    chordHub: 0.18,
    chordTip: 0.18,
    thicknessRatio: 0.14,
    twistRad: 0.05,
  });
  gvGeo.rotateZ(Math.PI / 2);
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.44, 10);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const gvAsm = new THREE.Group();
    gvAsm.add(new THREE.Mesh(gvGeo, mats.bronze));
    const stem = new THREE.Mesh(stemGeo, mats.stainless);
    stem.position.y = 0.12;
    gvAsm.add(stem);
    gvAsm.position.set(0.72 * Math.cos(a), 0.35, 0.72 * Math.sin(a));
    gvAsm.userData.baseAngle = -a;
    gvAsm.rotation.y = -a + 0.55;
    guidePart.add(gvAsm);
    vanePivots.push(gvAsm);
  }
  root.add(guidePart);

  // 4. Regulating Guide Ring & Stepped Head Cover
  const ringPart = makePart('guide_ring');
  const guideRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.042, 12, 36), mats.forgedSteel);
  guideRing.rotation.x = Math.PI / 2;
  guideRing.position.set(0, 0.65, 0);
  ringPart.add(guideRing);
  root.add(ringPart);

  const coverPart = makePart('head_cover');
  const cover = createBoltedFlange({
    innerR: 0.14,
    outerR: 0.74,
    neckR: 0.38,
    thickness: 0.1,
    boltCount: 12,
    axis: 'y',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  cover.position.set(0, 0.58, 0);
  coverPart.add(cover);
  root.add(coverPart);

  // 5. Runner / Kaplan Hub & Twisted Hydrofoil Blades
  const runnerPart = makePart('runner');
  const runnerSpin = new THREE.Group();
  runnerSpin.position.set(0, 0.25, 0);
  const kaplanBladeMeshes: THREE.Object3D[] = [];

  if (kind === 'francis') {
    const crownPts = [
      new THREE.Vector2(0.11, 0.2),
      new THREE.Vector2(0.28, 0.2),
      new THREE.Vector2(0.36, 0.04),
      new THREE.Vector2(0.54, -0.18),
      new THREE.Vector2(0.12, -0.18),
    ];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 32), mats.stainless);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.45, 0.36, 30, 1, true),
      mats.glass
    );
    runnerSpin.add(crown, band);

    const francisVaneGeo = createCentrifugalBladeGeo({
      rHub: 0.22,
      rTip: 0.53,
      widthInlet: 0.26,
      widthOutlet: 0.3,
      sweepAngleRad: 0.72,
      twistRad: 0.65,
      thickness: 0.026,
    });
    francisVaneGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const b = new THREE.Mesh(francisVaneGeo, mats.bronze);
      b.rotation.y = a;
      runnerSpin.add(b);
    }
    runnerPart.add(runnerSpin);
    root.add(runnerPart);
  } else {
    const shroudRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.42, 32, 1, true),
      mats.glass
    );
    runnerPart.add(shroudRing);
    runnerPart.position.set(0, 0.05, 0);
    root.add(runnerPart);

    const hubPart = makePart('hub');
    const hubGroup = new THREE.Group();
    const hubCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.42, 26), mats.stainless);
    const nosePts = [
      new THREE.Vector2(0, -0.34),
      new THREE.Vector2(0.09, -0.26),
      new THREE.Vector2(0.17, -0.05),
      new THREE.Vector2(0.17, 0),
    ];
    const nose = new THREE.Mesh(new THREE.LatheGeometry(nosePts, 24), mats.bronze);
    nose.position.y = -0.21;
    hubGroup.add(hubCyl, nose);
    hubPart.add(hubGroup);
    hubPart.position.set(0, 0.05, 0);
    root.add(hubPart);
    runnerSpin.add(hubGroup);

    const bladesPart = makePart('blades');
    const bladesSpin = new THREE.Group();
    const bladeGeo = createAirfoilBladeGeo({
      span: 0.34,
      chordHub: 0.24,
      chordTip: 0.2,
      thicknessRatio: 0.12,
      twistRad: 0.42,
    });
    for (let i = 0; i < 5; i++) {
      const piv = new THREE.Group();
      piv.rotation.y = (i / 5) * Math.PI * 2;
      const bAsm = new THREE.Group();
      const trunnion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16),
        mats.stainless
      );
      trunnion.rotation.z = Math.PI / 2;
      trunnion.position.x = -0.17;
      bAsm.add(new THREE.Mesh(bladeGeo, mats.bronze), trunnion);
      bAsm.position.set(0.35, 0, 0);
      piv.add(bAsm);
      bladesSpin.add(piv);
      kaplanBladeMeshes.push(bAsm);
    }
    bladesPart.add(bladesSpin);
    bladesPart.position.set(0, 0.05, 0);
    root.add(bladesPart);
    runnerSpin.add(bladesSpin);

    const servoPart = makePart('blade_servo');
    const servo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.3, 22),
      mats.bronze
    );
    servo.position.set(0, 1.38, 0);
    const servoCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.06, 22),
      mats.castIron
    );
    servoCap.position.set(0, 1.54, 0);
    servoPart.add(servo, servoCap);
    root.add(servoPart);
  }

  // 6. Vertical Stepped Shaft, Ball Bearing & Multi-Lip Seal
  const shaftPart = makePart('shaft');
  const vShaftGeo = createSteppedShaftGeo([
    { r: 0.095, zStart: -0.7, zEnd: 0.7, chamfer: 0.01 },
  ]);
  vShaftGeo.rotateX(Math.PI / 2);
  const shaft = new THREE.Mesh(vShaftGeo, mats.stainless);
  shaft.position.set(0, 0.92, 0);
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingPart = makePart('bearing');
  const brg = createBallBearing({
    innerR: 0.1,
    outerR: 0.2,
    width: 0.09,
    ballsCount: 10,
    axis: 'y',
    matSteel: mats.stainless,
    matBrass: mats.brass,
  });
  brg.position.set(0, 1.0, 0);
  bearingPart.add(brg);
  root.add(bearingPart);

  const sealPart = makePart('seal');
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.028, 12, 24), mats.epdm);
  sealRing.rotation.x = Math.PI / 2;
  sealRing.position.set(0, 0.68, 0);
  sealPart.add(sealRing);
  root.add(sealPart);

  // 7. Expanding Curved Elbow Draft Tube below Runner
  const draftPart = makePart('draft_tube');
  const draftCurvePts = [
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(0, -0.72, 0),
    new THREE.Vector3(0.45, -1.16, 0),
    new THREE.Vector3(1.5, -1.24, 0),
  ];
  const draftTube = new THREE.Mesh(
    createVariableTubeGeo(draftCurvePts, (u) => 0.44 + 0.22 * u, 30, 24),
    mats.dangerGlass
  );
  const draftFlange = createBoltedFlange({
    innerR: 0.62,
    outerR: 0.78,
    thickness: 0.08,
    boltCount: 10,
    axis: 'x',
    matFlange: mats.castIron,
    matBolt: mats.stainless,
  });
  draftFlange.position.set(1.5, -1.24, 0);
  draftPart.add(draftTube, draftFlange);
  root.add(draftPart);

  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
    STREAM_COUNT
  );
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  const states = Array.from({ length: STREAM_COUNT }, (_, i) => ({
    t: i / STREAM_COUNT,
    theta0: (i * 2.39996) % (Math.PI * 2),
    rNorm: 0.25 + 0.55 * (((i * 37) % 100) / 100),
  }));

  const updateAnimation = (dt: number) => {
    const { speedRpm, openingPercent, bladePitchDeg, cavitationRisk } = liveParamsRef.current;
    const omega = Math.min(8.0, Math.max(0.8, (speedRpm / 350) * 3.4));
    runnerSpin.rotation.y -= omega * dt;

    const openFrac = Math.max(0.15, Math.min(1, openingPercent / 100));
    const vaneSwing = 0.2 + 0.85 * openFrac;
    for (let i = 0; i < vanePivots.length; i++) {
      vanePivots[i].rotation.y = (vanePivots[i].userData.baseAngle as number) + vaneSwing;
    }

    const pitchRad = (bladePitchDeg * Math.PI) / 180;
    for (let i = 0; i < kaplanBladeMeshes.length; i++) {
      kaplanBladeMeshes[i].rotation.x = pitchRad;
    }

    mats.dangerGlass.color.setHex(cavitationRisk ? 0xef4444 : 0x0ea5e9);
    mats.dangerGlass.opacity = cavitationRisk ? 0.36 : 0.24;

    for (let i = 0; i < STREAM_COUNT; i++) {
      const p = states[i];
      p.t += dt * (0.28 + 0.42 * openFrac);
      if (p.t > 1) p.t -= 1;

      if (p.t < 0.38) {
        const u = p.t / 0.38;
        const ang = p.theta0 - u * Math.PI * 1.1;
        const r = 1.25 - u * 0.72;
        _pos.set(r * Math.cos(ang), 0.35, r * Math.sin(ang));
        sampleHydraulicColor(0.9 - u * 0.25, _col);
      } else if (p.t < 0.68) {
        const u = (p.t - 0.38) / 0.3;
        const ang = p.theta0 - Math.PI * 1.1 - u * Math.PI * 0.9;
        const r = 0.53 * p.rNorm;
        _pos.set(r * Math.cos(ang), 0.35 - u * 1.05, r * Math.sin(ang));
        sampleHydraulicColor(0.65 - u * 0.4, _col);
      } else {
        const u = (p.t - 0.68) / 0.32;
        _pos.set(u * 1.4, -0.7 - Math.sin(u * Math.PI * 0.5) * 0.55, (p.rNorm - 0.5) * 0.35);
        if (cavitationRisk && i % 4 === 0) _col.setHex(0xf8fafc);
        else sampleHydraulicColor(0.22, _col);
      }
      _scale.setScalar(cavitationRisk && p.t > 0.5 && i % 4 === 0 ? 1.45 : 1.0);
      _mat4.compose(_pos, _quat, _scale);
      particleMesh.setMatrixAt(i, _mat4);
      particleMesh.setColorAt(i, _col);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  };

  return { root, updateAnimation };
}

export function buildFrancisTurbineRig(options: {
  isDark: boolean;
  liveParamsRef: { current: TurbineLiveParams };
}): ProceduralBuildOutput {
  return buildReactionTurbineRig({ kind: 'francis', ...options });
}

export function buildKaplanTurbineRig(options: {
  isDark: boolean;
  liveParamsRef: { current: TurbineLiveParams };
}): ProceduralBuildOutput {
  return buildReactionTurbineRig({ kind: 'kaplan', ...options });
}
