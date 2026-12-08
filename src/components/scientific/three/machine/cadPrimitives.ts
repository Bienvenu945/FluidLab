import * as THREE from 'three';

/**
 * Generates a seamless turned LatheGeometry shaft oriented along the Z axis,
 * supporting stepped diameters, 45-degree chamfers, and bearing shoulders.
 */
export function createSteppedShaftGeo(
  segments: Array<{ r: number; zStart: number; zEnd: number; chamfer?: number }>,
  radialSegments = 24
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  if (segments.length === 0) return new THREE.CylinderGeometry(0.1, 0.1, 1, radialSegments);

  pts.push(new THREE.Vector2(0, segments[0].zStart));
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const ch = Math.min(seg.chamfer ?? 0.015, Math.abs(seg.zEnd - seg.zStart) * 0.25, seg.r * 0.35);
    if (i === 0) {
      pts.push(new THREE.Vector2(Math.max(0.005, seg.r - ch), seg.zStart));
      pts.push(new THREE.Vector2(seg.r, seg.zStart + ch));
    } else {
      pts.push(new THREE.Vector2(seg.r, seg.zStart));
    }
    if (i === segments.length - 1) {
      pts.push(new THREE.Vector2(seg.r, seg.zEnd - ch));
      pts.push(new THREE.Vector2(Math.max(0.005, seg.r - ch), seg.zEnd));
      pts.push(new THREE.Vector2(0, seg.zEnd));
    } else {
      pts.push(new THREE.Vector2(seg.r, seg.zEnd));
    }
  }

  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ANSI/EN weld-neck raised-face (RF) flange with chamfered neck, optional gasket,
 * and an InstancedMesh ring of hexagonal bolts & nuts. Default normal axis is +Z.
 */
export function createBoltedFlange(opts: {
  innerR: number;
  outerR: number;
  neckR?: number;
  thickness?: number;
  boltCount?: number;
  axis?: 'x' | 'y' | 'z';
  matFlange: THREE.Material;
  matBolt: THREE.Material;
  matGasket?: THREE.Material;
}): THREE.Group {
  const {
    innerR,
    outerR,
    neckR = innerR + (outerR - innerR) * 0.36,
    thickness = 0.09,
    boltCount = 8,
    axis = 'z',
    matFlange,
    matBolt,
    matGasket,
  } = opts;

  const group = new THREE.Group();
  const rfRadius = innerR + (outerR - innerR) * 0.56;
  const rfDepth = thickness * 0.22;
  const neckLen = thickness * 1.15;

  // Profile along Y before rotating onto Z
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(innerR, -neckLen),
    new THREE.Vector2(neckR, -neckLen),
    new THREE.Vector2(neckR + (outerR - neckR) * 0.18, -thickness * 0.5),
    new THREE.Vector2(outerR - 0.012, -thickness * 0.5),
    new THREE.Vector2(outerR, -thickness * 0.5 + 0.012),
    new THREE.Vector2(outerR, thickness * 0.5 - 0.012),
    new THREE.Vector2(outerR - 0.012, thickness * 0.5),
    new THREE.Vector2(rfRadius, thickness * 0.5),
    new THREE.Vector2(rfRadius, thickness * 0.5 + rfDepth),
    new THREE.Vector2(innerR, thickness * 0.5 + rfDepth),
    new THREE.Vector2(innerR, -neckLen),
  ];

  const flangeGeo = new THREE.LatheGeometry(profile, 32);
  flangeGeo.rotateX(Math.PI / 2);
  flangeGeo.computeVertexNormals();
  const flangeMesh = new THREE.Mesh(flangeGeo, matFlange);
  group.add(flangeMesh);

  if (matGasket) {
    const gasketGeo = new THREE.TorusGeometry(
      (innerR + rfRadius) * 0.5,
      Math.max(0.012, (rfRadius - innerR) * 0.18),
      8,
      28
    );
    const gasket = new THREE.Mesh(gasketGeo, matGasket);
    gasket.position.z = thickness * 0.5 + rfDepth + 0.008;
    group.add(gasket);
  }

  const boltRadius = Math.max(0.018, (outerR - rfRadius) * 0.22);
  const boltCircleR = (rfRadius + outerR) * 0.52;
  const boltGeo = new THREE.CylinderGeometry(boltRadius, boltRadius, thickness * 1.65, 6);
  boltGeo.rotateX(Math.PI / 2);
  const bolts = new THREE.InstancedMesh(boltGeo, matBolt, boltCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    dummy.position.set(boltCircleR * Math.cos(a), boltCircleR * Math.sin(a), 0.01);
    dummy.rotation.set(0, 0, a);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  group.add(bolts);

  if (axis === 'y') group.rotation.x = -Math.PI / 2;
  else if (axis === 'x') group.rotation.y = Math.PI / 2;

  return group;
}

/**
 * Precision deep-groove ball bearing: inner/outer turned races, brass cage, and steel ball set.
 */
export function createBallBearing(opts: {
  innerR: number;
  outerR: number;
  width: number;
  ballsCount?: number;
  axis?: 'x' | 'y' | 'z';
  matSteel: THREE.Material;
  matBrass: THREE.Material;
}): THREE.Group {
  const {
    innerR,
    outerR,
    width,
    ballsCount = 12,
    axis = 'z',
    matSteel,
    matBrass,
  } = opts;
  const group = new THREE.Group();
  const hw = width * 0.5;
  const midR = (innerR + outerR) * 0.5;
  const raceThick = (outerR - innerR) * 0.26;
  const ballR = (outerR - innerR) * 0.24;

  // Inner race
  const innerPts = [
    new THREE.Vector2(innerR, -hw),
    new THREE.Vector2(innerR + raceThick, -hw),
    new THREE.Vector2(innerR + raceThick * 0.72, 0),
    new THREE.Vector2(innerR + raceThick, hw),
    new THREE.Vector2(innerR, hw),
    new THREE.Vector2(innerR, -hw),
  ];
  const innerGeo = new THREE.LatheGeometry(innerPts, 28);
  innerGeo.rotateX(Math.PI / 2);
  group.add(new THREE.Mesh(innerGeo, matSteel));

  // Outer race
  const outerPts = [
    new THREE.Vector2(outerR - raceThick, -hw),
    new THREE.Vector2(outerR, -hw),
    new THREE.Vector2(outerR, hw),
    new THREE.Vector2(outerR - raceThick, hw),
    new THREE.Vector2(outerR - raceThick * 0.72, 0),
    new THREE.Vector2(outerR - raceThick, -hw),
  ];
  const outerGeo = new THREE.LatheGeometry(outerPts, 28);
  outerGeo.rotateX(Math.PI / 2);
  group.add(new THREE.Mesh(outerGeo, matSteel));

  // Brass retainer ribbon
  const cage = new THREE.Mesh(
    new THREE.TorusGeometry(midR, ballR * 0.42, 8, 28),
    matBrass
  );
  group.add(cage);

  // Rolling chrome steel balls
  const ballGeo = new THREE.SphereGeometry(ballR, 12, 12);
  const balls = new THREE.InstancedMesh(ballGeo, matSteel, ballsCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ballsCount; i++) {
    const a = (i / ballsCount) * Math.PI * 2;
    dummy.position.set(midR * Math.cos(a), midR * Math.sin(a), 0);
    dummy.updateMatrix();
    balls.setMatrixAt(i, dummy.matrix);
  }
  balls.instanceMatrix.needsUpdate = true;
  group.add(balls);

  if (axis === 'y') group.rotation.x = Math.PI / 2;
  else if (axis === 'x') group.rotation.y = Math.PI / 2;

  return group;
}

/**
 * TEFC cast-iron industrial electric motor with radial cooling fins, domed end-bells,
 * rear slotted fan cowl, terminal box with cable gland, lifting lug, and mounting feet.
 */
export function createFinnedMotor(opts: {
  radius: number;
  length: number;
  matBody: THREE.Material;
  matFin: THREE.Material;
  matDark: THREE.Material;
  matSteel: THREE.Material;
  matCopper: THREE.Material;
  isSoftwareGl?: boolean;
}): THREE.Group {
  const { radius, length, matBody, matFin, matDark, matSteel, matCopper, isSoftwareGl } = opts;
  const g = new THREE.Group();

  // Turned stator + chamfered DE/NDE end-shields
  const half = length * 0.5;
  const motorProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.12, -half - 0.14),
    new THREE.Vector2(radius * 0.72, -half - 0.14),
    new THREE.Vector2(radius * 0.96, -half - 0.04),
    new THREE.Vector2(radius, -half + 0.04),
    new THREE.Vector2(radius, half - 0.08),
    new THREE.Vector2(radius * 0.92, half),
    new THREE.Vector2(radius * 0.65, half + 0.08),
    new THREE.Vector2(0.14, half + 0.08),
  ];
  const bodyGeo = new THREE.LatheGeometry(motorProfile, 32);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, matBody);
  body.castShadow = !isSoftwareGl;
  g.add(body);

  // 24 longitudinal radial cooling fins around stator
  const finCount = 24;
  const finGeo = new THREE.BoxGeometry(0.025, radius * 0.14, length * 0.76);
  const fins = new THREE.InstancedMesh(finGeo, matFin, finCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    const rFin = radius + radius * 0.055;
    dummy.position.set(rFin * Math.cos(a), rFin * Math.sin(a), 0.02);
    dummy.rotation.set(0, 0, a - Math.PI / 2);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  g.add(fins);

  // Rear fan cowl shroud + grille rings
  const cowlGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.02, length * 0.28, 28);
  cowlGeo.rotateX(Math.PI / 2);
  const cowl = new THREE.Mesh(cowlGeo, matDark);
  cowl.position.z = -half - length * 0.04;
  g.add(cowl);

  // Terminal conduit box + brass gland + nameplate
  const tBox = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 0.56, radius * 0.34, radius * 0.62),
    matDark
  );
  tBox.position.set(radius * 0.42, radius * 0.92, 0.05);
  const tLid = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 0.6, radius * 0.06, radius * 0.66),
    matSteel
  );
  tLid.position.set(radius * 0.42, radius * 1.11, 0.05);
  const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), matCopper);
  gland.rotation.z = Math.PI / 2;
  gland.position.set(radius * 0.75, radius * 0.92, 0.05);
  g.add(tBox, tLid, gland);

  // Top forged lifting eye-bolt
  const lug = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 10, 18), matSteel);
  lug.position.set(0, radius * 1.14, 0.16);
  const lugCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.08, 12), matDark);
  lugCollar.position.set(0, radius * 1.03, 0.16);
  g.add(lug, lugCollar);

  // Brass motor nameplate on side
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.32), matCopper);
  plate.position.set(-radius * 1.03, 0.1, 0.1);
  g.add(plate);

  return g;
}

/**
 * Heavy fabricated C-channel structural steel baseplate skid with gussets and anchor bolts.
 */
export function createMachinedSkid(opts: {
  width: number;
  height: number;
  length: number;
  matIron: THREE.Material;
  matSteel: THREE.Material;
  isSoftwareGl?: boolean;
}): THREE.Group {
  const { width, height, length, matIron, matSteel, isSoftwareGl } = opts;
  const g = new THREE.Group();

  // Main welded top deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.36, length), matIron);
  deck.position.y = height * 0.32;
  deck.castShadow = !isSoftwareGl;
  deck.receiveShadow = !isSoftwareGl;
  g.add(deck);

  // Dual side C-channel rails
  const railW = width * 0.12;
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railW, height, length), matIron);
    rail.position.set(sx * (width * 0.5 - railW * 0.5), 0, 0);
    rail.castShadow = !isSoftwareGl;
    g.add(rail);

    const flangeBot = new THREE.Mesh(new THREE.BoxGeometry(railW * 1.45, height * 0.18, length), matIron);
    flangeBot.position.set(sx * (width * 0.5 - railW * 0.45), -height * 0.41, 0);
    g.add(flangeBot);
  }

  // 4 corner anchor bolts + washers
  const boltGeo = new THREE.CylinderGeometry(0.045, 0.045, height * 0.65, 6);
  const bolts = new THREE.InstancedMesh(boltGeo, matSteel, 4);
  const dummy = new THREE.Object3D();
  const dx = width * 0.44;
  const dz = length * 0.44;
  const corners: [number, number][] = [
    [-dx, -dz],
    [dx, -dz],
    [-dx, dz],
    [dx, dz],
  ];
  corners.forEach(([cx, cz], i) => {
    dummy.position.set(cx, height * 0.52, cz);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  });
  bolts.instanceMatrix.needsUpdate = true;
  g.add(bolts);

  return g;
}

/**
 * Flexible 6-lobe elastomeric jaw coupling assembly.
 */
export function createJawCoupling(opts: {
  radius: number;
  length: number;
  matSteel: THREE.Material;
  matElastomer: THREE.Material;
}): THREE.Group {
  const { radius, length, matSteel, matElastomer } = opts;
  const g = new THREE.Group();
  const hubL = length * 0.38;

  const hubGeo = new THREE.CylinderGeometry(radius, radius * 0.94, hubL, 24);
  hubGeo.rotateX(Math.PI / 2);
  const hub1 = new THREE.Mesh(hubGeo, matSteel);
  hub1.position.z = -length * 0.3;
  const hub2 = new THREE.Mesh(hubGeo, matSteel);
  hub2.position.z = length * 0.3;

  const spider = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, length * 0.24, 6),
    matElastomer
  );
  spider.rotation.x = Math.PI / 2;

  const collarGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, length * 0.92, 20);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, matSteel);

  g.add(hub1, hub2, spider, collar);
  return g;
}

/**
 * Parallel-transport variable-radius curved pipe / spiral volute / expanding draft tube geometry.
 */
export function createVariableTubeGeo(
  points: THREE.Vector3[],
  radiusFn: (u: number) => number,
  tubularSegs = 48,
  radialSegs = 22
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const vertCount = (tubularSegs + 1) * (radialSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  let vIdx = 0;
  let uvIdx = 0;
  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, pt);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);
    const r = Math.max(0.01, radiusFn(u));

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      vertex.copy(pt).addScaledVector(n, r * cos).addScaledVector(b, r * sin);
      positions[vIdx++] = vertex.x;
      positions[vIdx++] = vertex.y;
      positions[vIdx++] = vertex.z;
      uvs[uvIdx++] = u;
      uvs[uvIdx++] = v;
    }
  }

  for (let j = 1; j <= tubularSegs; j++) {
    for (let i = 1; i <= radialSegs; i++) {
      const a = (radialSegs + 1) * (j - 1) + (i - 1);
      const bIdx = (radialSegs + 1) * j + (i - 1);
      const c = (radialSegs + 1) * j + i;
      const d = (radialSegs + 1) * (j - 1) + i;
      indices.push(a, bIdx, d);
      indices.push(bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Swept 3D double-curved hydraulic impeller vane with tapered thickness and axial-radial twist.
 */
export function createCentrifugalBladeGeo(opts: {
  rHub: number;
  rTip: number;
  widthInlet: number;
  widthOutlet: number;
  sweepAngleRad?: number;
  twistRad?: number;
  thickness?: number;
}): THREE.BufferGeometry {
  const {
    rHub,
    rTip,
    widthInlet,
    widthOutlet,
    sweepAngleRad = 0.85,
    twistRad = 0.42,
    thickness = 0.032,
  } = opts;

  const spanSegs = 12;
  const chordSegs = 8;
  const cols = chordSegs + 1;
  const rows = spanSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Two surfaces (pressure & suction) stitched along leading/trailing edges
  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    for (let i = 0; i <= spanSegs; i++) {
      const u = i / spanSegs;
      const r = THREE.MathUtils.lerp(rHub, rTip, u);
      const width = THREE.MathUtils.lerp(widthInlet, widthOutlet, u);
      const baseTheta = u * u * sweepAngleRad;
      const twist = (1 - u) * twistRad;

      for (let j = 0; j <= chordSegs; j++) {
        const v = j / chordSegs; // 0 = leading/front, 1 = trailing/back
        const zBase = (v - 0.5) * width;
        const tProfile = Math.sin(v * Math.PI) * thickness * (1 - 0.35 * u);
        const theta = baseTheta + (v - 0.5) * twist * 0.45 + sign * (tProfile / Math.max(0.15, r));
        const x = r * Math.cos(theta);
        const y = r * Math.sin(theta);
        const z = zBase + sign * tProfile * 0.25;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }

  const surfOffset = rows * cols;
  for (let i = 0; i < spanSegs; i++) {
    for (let j = 0; j < chordSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);

      const a2 = surfOffset + a;
      const b2 = surfOffset + b;
      const c2 = surfOffset + c;
      const d2 = surfOffset + d;
      indices.push(a2, d2, b2, b2, d2, c2);
    }
  }

  // Stitch leading (j=0) and trailing (j=chordSegs) edges
  for (let i = 0; i < spanSegs; i++) {
    const f0 = i * cols;
    const f1 = (i + 1) * cols;
    const b0 = surfOffset + f0;
    const b1 = surfOffset + f1;
    indices.push(f0, b0, f1, f1, b0, b1);

    const tf0 = i * cols + chordSegs;
    const tf1 = (i + 1) * cols + chordSegs;
    const tb0 = surfOffset + tf0;
    const tb1 = surfOffset + tf1;
    indices.push(tf0, tf1, tb0, tf1, tb1, tb0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted twin-spoon double-ellipsoidal Pelton turbine bucket with sharp central splitter edge.
 * Local orientation: +X radially outward, +Y tangential rotation direction (concave face toward -Y),
 * ±Z symmetric double cups.
 */
export function createPeltonDoubleBucketGeo(scale = 1): THREE.BufferGeometry {
  const uSegs = 12; // radial root -> outer tip
  const vSegs = 16; // z-span left cup -> splitter -> right cup
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 2; side++) {
    const isOuterBack = side === 1;
    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs; // 0 = root, 1 = outer tip
      // Tapered spoon width along radial span
      const widthEnv = Math.sin(u * Math.PI * 0.85 + 0.25);
      const halfSpanZ = 0.16 * widthEnv * scale;
      const x = (-0.06 + u * 0.24) * scale;

      for (let j = 0; j <= vSegs; j++) {
        const vNorm = (j / vSegs) * 2 - 1; // -1 .. 0 (splitter) .. +1
        const z = vNorm * halfSpanZ;
        const absV = Math.abs(vNorm);

        // Twin concave bowls peaking at |v| = 0.52, sharp splitter ridge at v = 0
        const cupDepth = Math.sin(absV * Math.PI) * Math.sin(u * Math.PI);
        const splitterRidge = Math.exp(-Math.pow(absV / 0.14, 2)) * 0.045;
        const yInner = (0.09 * cupDepth - splitterRidge - 0.03 * u) * scale;
        const wallThick = (0.022 + 0.018 * (1 - u) + 0.012 * (1 - absV)) * scale;
        const y = isOuterBack ? yInner + wallThick : yInner;

        positions.push(x, y, z);
        uvs.push(u, j / vSegs);
      }
    }
  }

  const cols = vSegs + 1;
  const rows = uSegs + 1;
  const offset = rows * cols;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);

      const a2 = offset + a;
      const b2 = offset + b;
      const c2 = offset + c;
      const d2 = offset + d;
      indices.push(a2, d2, b2, b2, d2, c2);
    }
  }

  // Stitch perimeter edges cleanly
  for (let i = 0; i < uSegs; i++) {
    const l0 = i * cols;
    const l1 = (i + 1) * cols;
    indices.push(l0, offset + l0, l1, l1, offset + l0, offset + l1);
    const r0 = i * cols + vSegs;
    const r1 = (i + 1) * cols + vSegs;
    indices.push(r0, r1, offset + r0, r1, offset + r1, offset + r0);
  }
  for (let j = 0; j < vSegs; j++) {
    const t0 = uSegs * cols + j;
    const t1 = uSegs * cols + j + 1;
    indices.push(t0, offset + t0, t1, t1, offset + t0, offset + t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous swept helical screw compressor rotor BufferGeometry (smooth convex lobes or concave flutes).
 */
export function createHelicalScrewGeo(opts: {
  lobes: number;
  pitchR: number;
  depthR: number;
  length: number;
  twistTurns: number;
  isFemale?: boolean;
}): THREE.BufferGeometry {
  const { lobes, pitchR, depthR, length, twistTurns, isFemale = false } = opts;
  const zSegs = 44;
  const thetaSegs = lobes * 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= zSegs; iz++) {
    const u = iz / zSegs;
    const z = -length * 0.5 + u * length;
    const twistAngle = u * twistTurns * Math.PI * 2;
    // Slight end bevel at faces
    const endCapScale = Math.min(1, Math.min(u, 1 - u) * 28 + 0.85);

    for (let it = 0; it <= thetaSegs; it++) {
      const v = it / thetaSegs;
      const theta = v * Math.PI * 2;
      const phase = lobes * (theta - twistAngle);
      const lobeProfile = isFemale
        ? -Math.pow(Math.max(0, Math.cos(phase)), 1.55)
        : Math.pow(Math.max(0, Math.cos(phase)), 0.72) * 2 - 1;
      const r = (pitchR + depthR * 0.5 * lobeProfile) * endCapScale;
      positions.push(r * Math.cos(theta), r * Math.sin(theta), z);
      uvs.push(u * 2, v);
    }
  }

  const cols = thetaSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let it = 0; it < thetaSegs; it++) {
      const a = iz * cols + it;
      const b = (iz + 1) * cols + it;
      const c = (iz + 1) * cols + (it + 1);
      const d = iz * cols + (it + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // Front & back cap centers
  const centerBackIdx = positions.length / 3;
  positions.push(0, 0, -length * 0.5);
  uvs.push(0.5, 0.5);
  for (let it = 0; it < thetaSegs; it++) {
    indices.push(centerBackIdx, it + 1, it);
  }

  const centerFrontIdx = positions.length / 3;
  positions.push(0, 0, length * 0.5);
  uvs.push(0.5, 0.5);
  const frontStart = zSegs * cols;
  for (let it = 0; it < thetaSegs; it++) {
    indices.push(centerFrontIdx, frontStart + it, frontStart + it + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofted NACA-style twisted hydrofoil/airfoil blade extending along +X from r=0 to spanLength.
 */
export function createAirfoilBladeGeo(opts: {
  span: number;
  chordHub: number;
  chordTip: number;
  thicknessRatio?: number;
  twistRad?: number;
}): THREE.BufferGeometry {
  const { span, chordHub, chordTip, thicknessRatio = 0.14, twistRad = 0.45 } = opts;
  const spanSegs = 8;
  const chordSegs = 10;
  const cols = chordSegs + 1;
  const rows = spanSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    for (let i = 0; i <= spanSegs; i++) {
      const u = i / spanSegs;
      const x = (u - 0.5) * span;
      const chord = THREE.MathUtils.lerp(chordHub, chordTip, u);
      const twist = (u - 0.5) * twistRad;
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);

      for (let j = 0; j <= chordSegs; j++) {
        const v = j / chordSegs;
        const cPos = (v - 0.42) * chord;
        // NACA-00xx thickness distribution
        const halfT =
          5 *
          thicknessRatio *
          chord *
          (0.2969 * Math.sqrt(Math.max(0.0001, v)) -
            0.126 * v -
            0.3516 * v * v +
            0.2843 * v * v * v -
            0.1015 * v * v * v * v);
        const camber = 0.06 * chord * Math.sin(v * Math.PI);
        const yLocal = camber + sign * halfT;
        const z = cPos * cosT - yLocal * sinT;
        const y = cPos * sinT + yLocal * cosT;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }

  const offset = rows * cols;
  for (let i = 0; i < spanSegs; i++) {
    for (let j = 0; j < chordSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);
      indices.push(offset + a, offset + d, offset + b, offset + b, offset + d, offset + c);
    }
  }
  // Tip cap
  for (let j = 0; j < chordSegs; j++) {
    const t0 = spanSegs * cols + j;
    const t1 = spanSegs * cols + j + 1;
    indices.push(t0, offset + t0, t1, t1, offset + t0, offset + t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Precision hobbed spur gear extruded with chamfered bevel edges and central shaft bore.
 */
export function createInvoluteGearGeo(opts: {
  pitchR: number;
  teeth: number;
  width: number;
  boreR: number;
}): THREE.BufferGeometry {
  const { pitchR, teeth, width, boreR } = opts;
  const addendum = (pitchR * 1.9) / teeth;
  const dedendum = addendum * 1.18;
  const rRoot = pitchR - dedendum;
  const rTip = pitchR + addendum * 0.88;

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.64;

    if (i === 0) shape.moveTo(rRoot * Math.cos(a0), rRoot * Math.sin(a0));
    else shape.lineTo(rRoot * Math.cos(a0), rRoot * Math.sin(a0));
    shape.lineTo(rRoot * Math.cos(a1), rRoot * Math.sin(a1));
    shape.lineTo(rTip * Math.cos(a2), rTip * Math.sin(a2));
    shape.lineTo(rTip * Math.cos(a3), rTip * Math.sin(a3));
    shape.lineTo(rRoot * Math.cos(a4), rRoot * Math.sin(a4));
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, Math.max(0.04, boreR), 0, Math.PI * 2, true);
  shape.holes.push(bore);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: Math.min(0.02, width * 0.06),
    bevelSize: Math.min(0.016, pitchR * 0.04),
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  return geo;
}
