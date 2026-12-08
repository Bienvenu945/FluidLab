import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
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

function makeMaterials(isDark: boolean) {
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
      metalness: 0.85,
      roughness: 0.22,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.78,
      roughness: 0.24,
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
      opacity: 0.26,
      roughness: 0.14,
      metalness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    dangerGlass: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.28,
      roughness: 0.2,
      depthWrite: false,
    }),
  };
}

// ============================================================================
// 1. TURBINE PELTON (ANNEXE A.2)
// ============================================================================

export function buildPeltonTurbineRig(options: {
  isDark: boolean;
  liveParamsRef: { current: TurbineLiveParams };
}): ProceduralBuildOutput {
  const { isDark, liveParamsRef } = options;
  const mats = makeMaterials(isDark);
  const root = new THREE.Group();
  root.name = 'pelton_turbine_root';

  // Wheel & buckets spinning groups around Z
  const runnerPart = makePart('runner');
  const wheelPivot = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.16, 32), mats.steel);
  disc.rotation.x = Math.PI / 2;
  wheelPivot.add(disc);
  runnerPart.add(wheelPivot);
  root.add(runnerPart);

  const bucketsPart = makePart('buckets');
  const bucketsPivot = new THREE.Group();
  const bucketCount = 18;
  const cupGeo = new THREE.BoxGeometry(0.24, 0.12, 0.28);
  for (let i = 0; i < bucketCount; i++) {
    const a = (i / bucketCount) * Math.PI * 2;
    const cup = new THREE.Mesh(cupGeo, mats.bronze);
    cup.position.set(0.95 * Math.cos(a), 0.95 * Math.sin(a), 0);
    cup.rotation.z = a;
    bucketsPivot.add(cup);
  }
  bucketsPart.add(bucketsPivot);
  root.add(bucketsPart);

  // Shaft & bearings
  const shaftPart = makePart('shaft');
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.9, 20), mats.inox);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0, -0.45);
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingsPart = makePart('bearings');
  const b1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 22), mats.bronze);
  b1.position.set(0, 0, -0.55);
  const b2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 22), mats.bronze);
  b2.position.set(0, 0, -1.05);
  bearingsPart.add(b1, b2);
  root.add(bearingsPart);

  // Injector nozzle aiming tangentially at bottom of wheel (y = -0.95) from left (-X)
  const nozzlePart = makePart('injector_nozzle');
  const nozzleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.9, 22), mats.metalDark);
  nozzleBody.rotation.z = -Math.PI / 2;
  nozzleBody.position.set(-1.35, -0.95, 0);
  nozzlePart.add(nozzleBody);
  root.add(nozzlePart);

  // Needle valve translating axially inside nozzle
  const needlePart = makePart('needle');
  const needleGroup = new THREE.Group();
  const needleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 14), mats.inox);
  needleStem.rotation.z = Math.PI / 2;
  needleStem.position.set(-1.45, -0.95, 0);
  const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 18), mats.bronze);
  needleTip.rotation.z = -Math.PI / 2;
  needleTip.position.set(-0.92, -0.95, 0);
  needleGroup.add(needleStem, needleTip);
  needlePart.add(needleGroup);
  root.add(needlePart);

  // Deflector hood pivoted near nozzle exit
  const deflectorPart = makePart('deflector');
  const defPivot = new THREE.Group();
  defPivot.position.set(-0.72, -0.75, 0);
  const defPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.24), mats.bronze);
  defPlate.position.set(0.12, -0.1, 0);
  defPivot.add(defPlate);
  deflectorPart.add(defPivot);
  root.add(deflectorPart);

  // Brake jet on opposite side
  const brakePart = makePart('brake_jet');
  const brakeNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 14), mats.steel);
  brakeNozzle.rotation.z = Math.PI / 4;
  brakeNozzle.position.set(1.25, -0.45, 0);
  brakePart.add(brakeNozzle);
  root.add(brakePart);

  // Atmospheric inspection casing
  const casingPart = makePart('casing');
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.38, 0.85, 32, 1, true),
    mats.glass
  );
  shroud.rotation.x = Math.PI / 2;
  casingPart.add(shroud);
  root.add(casingPart);

  // Velocity triangle arrows near impact point (c1 horizontal, u tangential)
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

  // Jet & splash fluid particles
  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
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

    // Needle moves backward (left) as opening increases
    const openFrac = Math.max(0.05, Math.min(1, openingPercent / 100));
    needleGroup.position.x = -0.22 * openFrac;

    // Deflector swings down into jet
    const defFrac = Math.max(0, Math.min(1, deflectorCutPercent / 100));
    defPivot.rotation.z = -defFrac * 0.72;

    // Update velocity vector arrow lengths proportionally to u/c1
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
          // Deflected straight downward into tailrace
          _pos.set(-0.55 + u * 0.7, -0.95 - u * 0.85, p.jitter * 0.4);
          _col.setHex(0xf59e0b);
        } else {
          // Symmetric double-bucket deflection backward and downward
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
  const mats = makeMaterials(isDark);
  const root = new THREE.Group();
  root.name = `${kind}_turbine_root`;

  // 1. Spiral case (horizontal XZ scroll around vertical Y axis)
  const spiralPart = makePart('spiral_case');
  const scrollPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const ang = u * Math.PI * 1.9;
    const r = 1.48 - 0.52 * u;
    scrollPts.push(new THREE.Vector3(r * Math.cos(ang), 0.35, r * Math.sin(ang)));
  }
  scrollPts.unshift(new THREE.Vector3(1.6, 0.35, -1.6));
  const spiralMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scrollPts), 48, 0.3, 18, false),
    mats.glass
  );
  spiralPart.add(spiralMesh);
  root.add(spiralPart);

  // 2. Stay vanes
  const stayPart = makePart('stay_vanes');
  const stayGeo = new THREE.BoxGeometry(0.18, 0.36, 0.04);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sv = new THREE.Mesh(stayGeo, mats.metalDark);
    sv.position.set(0.95 * Math.cos(a), 0.35, 0.95 * Math.sin(a));
    sv.rotation.y = -a + 0.35;
    stayPart.add(sv);
  }
  root.add(stayPart);

  // 3. Movable guide vanes (wicket gates)
  const guidePart = makePart('guide_vanes');
  const vanePivots: THREE.Mesh[] = [];
  const gvGeo = new THREE.BoxGeometry(0.16, 0.34, 0.035);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const gv = new THREE.Mesh(gvGeo, mats.bronze);
    gv.position.set(0.72 * Math.cos(a), 0.35, 0.72 * Math.sin(a));
    gv.userData.baseAngle = -a;
    gv.rotation.y = -a + 0.55;
    guidePart.add(gv);
    vanePivots.push(gv);
  }
  root.add(guidePart);

  // 4. Guide ring & head cover
  const ringPart = makePart('guide_ring');
  const guideRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 10, 32), mats.steel);
  guideRing.rotation.x = Math.PI / 2;
  guideRing.position.set(0, 0.65, 0);
  ringPart.add(guideRing);
  root.add(ringPart);

  const coverPart = makePart('head_cover');
  const cover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.74, 0.12, 28),
    mats.metalDark
  );
  cover.position.set(0, 0.58, 0);
  coverPart.add(cover);
  root.add(coverPart);

  // 5. Runner / Kaplan hub & blades
  const runnerPart = makePart('runner');
  const runnerSpin = new THREE.Group();
  runnerSpin.position.set(0, 0.25, 0);
  const kaplanBladeMeshes: THREE.Mesh[] = [];

  if (kind === 'francis') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.54, 0.36, 26), mats.inox);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.44, 0.36, 26, 1, true),
      mats.glass
    );
    runnerSpin.add(crown, band);
    const vaneGeo = new THREE.BoxGeometry(0.26, 0.3, 0.03);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const b = new THREE.Mesh(vaneGeo, mats.bronze);
      b.position.set(0.4 * Math.cos(a), 0, 0.4 * Math.sin(a));
      b.rotation.y = -a + 0.6;
      b.rotation.x = 0.25;
      runnerSpin.add(b);
    }
    runnerPart.add(runnerSpin);
    root.add(runnerPart);
  } else {
    // Francis-style base runner ring for Annexe A.2 compatibility
    const shroudRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.42, 28, 1, true),
      mats.glass
    );
    runnerPart.add(shroudRing);
    runnerPart.position.set(0, 0.05, 0);
    root.add(runnerPart);

    const hubPart = makePart('hub');
    const hubGroup = new THREE.Group();
    const hubCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.42, 22), mats.inox);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 20), mats.bronze);
    nose.rotation.x = Math.PI;
    nose.position.y = -0.32;
    hubGroup.add(hubCyl, nose);
    hubPart.add(hubGroup);
    hubPart.position.set(0, 0.05, 0);
    root.add(hubPart);
    runnerSpin.add(hubGroup);

    const bladesPart = makePart('blades');
    const bladesSpin = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(0.32, 0.035, 0.19);
    for (let i = 0; i < 5; i++) {
      const piv = new THREE.Group();
      piv.rotation.y = (i / 5) * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, mats.bronze);
      b.position.set(0.35, 0, 0);
      piv.add(b);
      bladesSpin.add(piv);
      kaplanBladeMeshes.push(b);
    }
    bladesPart.add(bladesSpin);
    bladesPart.position.set(0, 0.05, 0);
    root.add(bladesPart);
    runnerSpin.add(bladesSpin);

    const servoPart = makePart('blade_servo');
    const servo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 18), mats.bronze);
    servo.position.set(0, 1.38, 0);
    servoPart.add(servo);
    root.add(servoPart);
  }

  // 6. Vertical shaft, bearing, seal
  const shaftPart = makePart('shaft');
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.35, 18), mats.steel);
  shaft.position.set(0, 0.92, 0);
  shaftPart.add(shaft);
  root.add(shaftPart);

  const bearingPart = makePart('bearing');
  const brg = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 22), mats.bronze);
  brg.rotation.x = Math.PI / 2;
  brg.position.set(0, 1.0, 0);
  bearingPart.add(brg);
  root.add(bearingPart);

  const sealPart = makePart('seal');
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 20), mats.seal);
  sealRing.rotation.x = Math.PI / 2;
  sealRing.position.set(0, 0.68, 0);
  sealPart.add(sealRing);
  root.add(sealPart);

  // 7. Elbow draft tube below runner
  const draftPart = makePart('draft_tube');
  const draftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0),
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.45, -1.18, 0),
    new THREE.Vector3(1.45, -1.25, 0),
  ]);
  const draftTube = new THREE.Mesh(
    new THREE.TubeGeometry(draftCurve, 26, 0.48, 22, false),
    mats.dangerGlass
  );
  draftPart.add(draftTube);
  root.add(draftPart);

  // Streamline particles moving from spiral case -> guide vanes -> runner -> draft tube
  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 8, 8),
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

    // Open guide vanes cleanly with openingPercent
    const openFrac = Math.max(0.15, Math.min(1, openingPercent / 100));
    const vaneSwing = 0.2 + 0.85 * openFrac;
    for (let i = 0; i < vanePivots.length; i++) {
      vanePivots[i].rotation.y = (vanePivots[i].userData.baseAngle as number) + vaneSwing;
    }

    // Kaplan blade pitch angle
    const pitchRad = (bladePitchDeg * Math.PI) / 180;
    for (let i = 0; i < kaplanBladeMeshes.length; i++) {
      kaplanBladeMeshes[i].rotation.x = pitchRad;
    }

    // Color draft tube amber/red if Thoma cavitation risk is active
    mats.dangerGlass.color.setHex(cavitationRisk ? 0xef4444 : 0x0ea5e9);
    mats.dangerGlass.opacity = cavitationRisk ? 0.36 : 0.25;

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
