import * as THREE from 'three';
import { sampleHydraulicColor } from '../threeUtils';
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

/**
 * Builds an anatomical 21-part centrifugal pump assembly matching Annexe A.1 `PART_<id>` names
 * (compatible with `PartRegistry`, `ExplodedController`, and `SectionPlaneController`), plus
 * flow vectors, recycled liquid particle `InstancedMesh`, cavitation vapor bubbles, and optional
 * dual-pump series/parallel test bench.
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
  const inoxMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.22,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.76,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.2,
    roughness: 0.65,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.15,
    roughness: 0.3,
  });
  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    metalness: 0.05,
    roughness: 0.8,
  });
  const motorBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.45,
    roughness: 0.42,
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

  const wearRingMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.72,
    roughness: 0.28,
    emissive: new THREE.Color(0x000000),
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
    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 3.25), metalDarkMat);
    skid.position.set(0, -1.25, -0.35);
    skid.castShadow = !isSoftwareGl;
    const pumpLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), metalDarkMat);
    pumpLeg.position.set(0, -0.92, 0.15);
    const motorFoot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 1.0), metalDarkMat);
    motorFoot.position.set(0, -1.0, -1.35);
    baseplate.add(skid, pumpLeg, motorFoot);

    // 2. Motor body (PART_motor)
    const motorPart = wrapPart('motor');
    const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.25, 24), motorBlueMat);
    motorBody.rotation.x = Math.PI / 2;
    motorBody.position.set(0, -0.05, -1.45);
    motorBody.castShadow = !isSoftwareGl;
    const terminalBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.36), metalDarkMat);
    terminalBox.position.set(0, 0.58, -1.45);
    motorPart.add(motorBody, terminalBox);

    // 3. Coupling (PART_coupling)
    const couplingPart = wrapPart('coupling');
    const couplingHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20), steelMat);
    couplingHub.rotation.x = Math.PI / 2;
    couplingHub.position.set(0, 0, -0.78);
    const couplingSpider = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 12), bronzeMat);
    couplingSpider.rotation.x = Math.PI / 2;
    couplingSpider.position.set(0, 0, -0.78);
    couplingPart.add(couplingHub, couplingSpider);
    rotatingGroups.push(couplingPart);

    // 4. Drive shaft (PART_shaft)
    const shaftPart = wrapPart('shaft');
    const shaftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 1.4, 18), steelMat);
    shaftMesh.rotation.x = Math.PI / 2;
    shaftMesh.position.set(0, 0, -0.2);
    shaftPart.add(shaftMesh);
    rotatingGroups.push(shaftPart);

    // 5. Bearing housing & bearings (PART_bearing_housing, PART_bearing_drive, PART_bearing_thrust)
    const bearingHousingPart = wrapPart('bearing_housing');
    const bHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.55, 22, 1, true), metalDarkMat);
    bHousing.rotation.x = Math.PI / 2;
    bHousing.position.set(0, 0, -0.45);
    const bFoot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.38), metalDarkMat);
    bFoot.position.set(0, -0.72, -0.45);
    bearingHousingPart.add(bHousing, bFoot);

    const bearingDrivePart = wrapPart('bearing_drive');
    const bDrive = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 24), steelMat);
    bDrive.position.set(0, 0, -0.24);
    bearingDrivePart.add(bDrive);

    const bearingThrustPart = wrapPart('bearing_thrust');
    const bThrust = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 24), steelMat);
    bThrust.position.set(0, 0, -0.62);
    bearingThrustPart.add(bThrust);

    // 6. Gland housing, Mechanical seal, O-ring, Gasket, Shaft sleeve
    const glandPart = wrapPart('gland_housing');
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 20), inoxMat);
    gland.rotation.x = Math.PI / 2;
    gland.position.set(0, 0, -0.14);
    glandPart.add(gland);

    const mechSealPart = wrapPart('mechanical_seal');
    const sealRing = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 20), ceramicMat);
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.set(0, 0, -0.04);
    mechSealPart.add(sealRing);

    const oRingPart = wrapPart('o_ring');
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 24), sealMat);
    oRing.position.set(0, 0, -0.09);
    oRingPart.add(oRing);

    const sleevePart = wrapPart('shaft_sleeve');
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.32, 18), inoxMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0, -0.05);
    sleevePart.add(sleeve);

    const gasketPart = wrapPart('gasket');
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.022, 8, 32), gasketMat);
    gasket.position.set(0, 0, 0.0);
    gasketPart.add(gasket);

    // 7. Back & Front Wear rings
    const wearBackPart = wrapPart('wear_ring_back');
    const wrBack = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 28), wearRingMat);
    wrBack.position.set(0, 0, 0.02);
    wearBackPart.add(wrBack);

    const wearFrontPart = wrapPart('wear_ring_front');
    const wrFront = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.034, 10, 28), wearRingMat);
    wrFront.position.set(0, 0, 0.31);
    wearFrontPart.add(wrFront);

    // 8. Key & Impeller nut (PART_key, PART_impeller_nut)
    const keyPart = wrapPart('key');
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), steelMat);
    keyMesh.position.set(0, 0.11, 0.15);
    keyPart.add(keyMesh);

    const nutPart = wrapPart('impeller_nut');
    const nutMesh = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 6), inoxMat);
    nutMesh.rotation.x = Math.PI / 2;
    nutMesh.position.set(0, 0, 0.34);
    nutPart.add(nutMesh);

    // 9. Impeller (PART_impeller)
    const impellerPart = wrapPart('impeller');
    const impellerRotor = new THREE.Group();
    impellerRotor.position.set(0, 0, 0.15);

    const backShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 32), bronzeMat);
    backShroud.rotation.x = Math.PI / 2;
    backShroud.position.z = -0.14;
    impellerRotor.add(backShroud);

    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 20), bronzeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.05;
    impellerRotor.add(hub);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.24, -0.02);
    bladeShape.quadraticCurveTo(0.55, 0.12, 0.82, 0.38);
    bladeShape.lineTo(0.79, 0.44);
    bladeShape.quadraticCurveTo(0.50, 0.19, 0.22, 0.04);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.24, bevelEnabled: false });
    bladeGeo.translate(0, 0, -0.12);
    const bladeCount = 7;
    for (let i = 0; i < bladeCount; i++) {
      const blade = new THREE.Mesh(bladeGeo, bronzeMat);
      blade.rotation.z = (i / bladeCount) * Math.PI * 2;
      impellerRotor.add(blade);
    }
    impellerPart.add(impellerRotor);
    rotatingGroups.push(impellerRotor);
    if (tagParts) trimmableImpellers.push(impellerRotor);

    // 10. Spiral volute casing (PART_casing_volute)
    const volutePart = wrapPart('casing_volute');
    const volutePts: THREE.Vector3[] = [];
    const nArc = 36;
    for (let i = 0; i <= nArc; i++) {
      const u = i / nArc;
      const ang = u * Math.PI * 1.9;
      const rad = 0.92 + 0.34 * u;
      volutePts.push(new THREE.Vector3(rad * Math.cos(ang), rad * Math.sin(ang), 0.15));
    }
    volutePts.push(new THREE.Vector3(1.24, 1.35, 0.15));
    volutePts.push(new THREE.Vector3(1.24, 2.02, 0.15));
    const voluteCurve = new THREE.CatmullRomCurve3(volutePts);
    const voluteShell = new THREE.Mesh(
      new THREE.TubeGeometry(voluteCurve, 44, 0.28, 18, false),
      glassVoluteMat
    );
    volutePart.add(voluteShell);

    // 11. Discharge Flange (PART_discharge_flange)
    const dischFlangePart = wrapPart('discharge_flange');
    const dischFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 24), metalDarkMat);
    dischFlange.position.set(1.24, 2.05, 0.15);
    dischFlangePart.add(dischFlange);

    // 12. Front Casing Cover & Suction Pipe (PART_casing_cover)
    const coverPart = wrapPart('casing_cover');
    const suctionPipe = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 1.92), new THREE.Vector3(0, 0, 0.38)]),
        12,
        0.38,
        22,
        false
      ),
      glassVoluteMat
    );
    const frontRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 10, 32), glassVoluteMat);
    frontRing.position.set(0, 0, 0.35);
    coverPart.add(suctionPipe, frontRing);

    // 13. Suction Flange (PART_suction_flange)
    const suctionFlangePart = wrapPart('suction_flange');
    const suctionFlange = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 24), metalDarkMat);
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
  let pressureZoneMat: THREE.MeshStandardMaterial | null = null;

  if (mode === 'cutaway') {
    buildSingleUnit(root, 1.0, true);
    addArrow(root, new THREE.Vector3(0, 0.08, 2.35), new THREE.Vector3(0, 0, -1), 0.85, 0x0ea5e9);
    addArrow(root, new THREE.Vector3(-0.14, -0.08, 2.35), new THREE.Vector3(0, 0, -1), 0.72, 0x0ea5e9);
    addArrow(root, new THREE.Vector3(1.24, 2.15, 0.15), new THREE.Vector3(0, 1, 0), 0.95, 0x10b981);
    addArrow(root, new THREE.Vector3(1.08, 2.15, 0.25), new THREE.Vector3(0, 1, 0), 0.78, 0x10b981);
  } else if (mode === 'cavitation') {
    buildSingleUnit(root, 1.05, true);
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
    root.add(eyeRing);
  } else {
    const isSeries = combineMode === 'series';
    const suctionMat = new THREE.MeshStandardMaterial({
      color: sampleHydraulicColor(0.12, pipeColorSample).clone(),
      roughness: 0.3,
      metalness: 0.35,
    });
    const interstageMat = new THREE.MeshStandardMaterial({
      color: sampleHydraulicColor(isSeries ? 0.52 : 0.58, pipeColorSample).clone(),
      roughness: 0.3,
      metalness: 0.35,
    });
    const dischargeMat = new THREE.MeshStandardMaterial({
      color: sampleHydraulicColor(isSeries ? 0.94 : 0.62, pipeColorSample).clone(),
      roughness: 0.3,
      metalness: 0.35,
    });

    const pumpA = buildSingleUnit(root, 0.72, false);
    pumpA.position.set(-2.1, -0.35, 0);
    const pumpB = buildSingleUnit(root, 0.72, false);
    pumpB.position.set(2.1, -0.35, 0);

    const addPipe = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 16, false), mat));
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
      const valveGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.22, 16);
      const valveA = new THREE.Mesh(valveGeo, metalDarkMat);
      valveA.position.set(-1.21, 1.45, 0.11);
      const valveB = new THREE.Mesh(valveGeo, metalDarkMat);
      valveB.position.set(2.99, 1.45, 0.11);
      root.add(valveA, valveB);
      addArrow(root, new THREE.Vector3(3.5, 1.85, 0.11), new THREE.Vector3(1, 0, 0), 1.05, 0x10b981);
    }
  }

  // Recycled InstancedMesh for fluid particles
  const particleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.1 }),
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
        const isWearLeakParticle = wearFrac > 0.05 && i % Math.max(3, Math.round(14 - 10 * wearFrac)) === 0;
        if (isWearLeakParticle) {
          // Recirculation loop leaking back across front wear ring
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
