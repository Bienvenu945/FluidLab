import { solveFrictionFactor } from './engine';

export interface NetworkNodeSpec {
  id: string;
  label: string;
  x: number; // Schematic normalized X (10..90)
  y: number; // Schematic normalized Y (10..90)
  elevationM: number;
  demandLs: number; // Positive = outflow consumer demand; negative = external inflow
  isFixedHead?: boolean;
  fixedHeadM?: number; // Total piezometric head H_ref at reservoir/source
}

export interface NetworkPipeSpec {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  lengthM: number;
  diameterMm: number;
  roughnessMm: number;
  kSingular: number;
  seedFlowLs?: number;
}

export interface NetworkLoopSpec {
  id: string;
  name: string;
  members: Array<{ pipeId: string; sign: 1 | -1 }>;
}

export interface MeshedNetworkSpec {
  id: string;
  name: string;
  description: string;
  fluidName: string;
  fluidDensityKgM3: number;
  fluidViscosityPaS: number;
  gravity: number;
  nodes: NetworkNodeSpec[];
  pipes: NetworkPipeSpec[];
  loops: NetworkLoopSpec[];
}

export interface SolvedPipeResult {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  flowLs: number; // Signed along from -> to
  absFlowLs: number;
  velocityMs: number;
  reynolds: number;
  frictionFactor: number;
  headLossM: number; // Signed along from -> to
  absHeadLossM: number;
}

export interface SolvedNodeResult {
  id: string;
  label: string;
  x: number;
  y: number;
  elevationM: number;
  demandLs: number;
  isFixedHead: boolean;
  headM: number;
  pressureHeadM: number;
  pressureKpa: number;
  massResidualLs: number;
}

export interface HardyCrossIterationRow {
  iteration: number;
  maxDeltaQLs: number;
  maxLoopClosureM: number;
}

export interface HardyCrossSolveOutput {
  converged: boolean;
  iterations: number;
  maxDeltaQLs: number;
  maxLoopResidualM: number;
  maxMassResidualLs: number;
  totalSupplyLs: number;
  totalDemandLs: number;
  pipes: SolvedPipeResult[];
  nodes: SolvedNodeResult[];
  history: HardyCrossIterationRow[];
  warnings: string[];
}

export const NETWORK_PRESETS: MeshedNetworkSpec[] = [
  {
    id: 'net_two_loops',
    name: 'Réseau urbain à 2 mailles (distribution AEP)',
    description:
      'Réseau maillé alimenté par un réservoir amont A (H = 42 m) desservant 5 nœuds de consommation répartis sur deux boucles hydrauliques.',
    fluidName: 'Eau pure (20 °C)',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 1.002e-3,
    gravity: 9.81,
    nodes: [
      { id: 'A', label: 'Réservoir A', x: 14, y: 22, elevationM: 12, demandLs: -65, isFixedHead: true, fixedHeadM: 42 },
      { id: 'B', label: 'Nœud B', x: 50, y: 22, elevationM: 8, demandLs: 15 },
      { id: 'C', label: 'Nœud C', x: 86, y: 22, elevationM: 6, demandLs: 18 },
      { id: 'D', label: 'Nœud D', x: 14, y: 78, elevationM: 9, demandLs: 12 },
      { id: 'E', label: 'Nœud E', x: 50, y: 78, elevationM: 7, demandLs: 10 },
      { id: 'F', label: 'Nœud F', x: 86, y: 78, elevationM: 5, demandLs: 10 },
    ],
    pipes: [
      { id: 'T1', fromNodeId: 'A', toNodeId: 'B', lengthM: 220, diameterMm: 200, roughnessMm: 0.1, kSingular: 1.5, seedFlowLs: 42 },
      { id: 'T2', fromNodeId: 'B', toNodeId: 'C', lengthM: 260, diameterMm: 150, roughnessMm: 0.1, kSingular: 1.0, seedFlowLs: 16 },
      { id: 'T3', fromNodeId: 'A', toNodeId: 'D', lengthM: 180, diameterMm: 180, roughnessMm: 0.1, kSingular: 1.2, seedFlowLs: 23 },
      { id: 'T4', fromNodeId: 'B', toNodeId: 'E', lengthM: 180, diameterMm: 150, roughnessMm: 0.1, kSingular: 1.0, seedFlowLs: 11 },
      { id: 'T5', fromNodeId: 'C', toNodeId: 'F', lengthM: 180, diameterMm: 125, roughnessMm: 0.1, kSingular: 1.0, seedFlowLs: -2 },
      { id: 'T6', fromNodeId: 'D', toNodeId: 'E', lengthM: 220, diameterMm: 150, roughnessMm: 0.1, kSingular: 0.8, seedFlowLs: 11 },
      { id: 'T7', fromNodeId: 'E', toNodeId: 'F', lengthM: 260, diameterMm: 125, roughnessMm: 0.1, kSingular: 0.8, seedFlowLs: 12 },
    ],
    loops: [
      {
        id: 'M1',
        name: 'Maille Ouest (A-B-E-D)',
        members: [
          { pipeId: 'T1', sign: 1 },
          { pipeId: 'T4', sign: 1 },
          { pipeId: 'T6', sign: -1 },
          { pipeId: 'T3', sign: -1 },
        ],
      },
      {
        id: 'M2',
        name: 'Maille Est (B-C-F-E)',
        members: [
          { pipeId: 'T2', sign: 1 },
          { pipeId: 'T5', sign: 1 },
          { pipeId: 'T7', sign: -1 },
          { pipeId: 'T4', sign: -1 },
        ],
      },
    ],
  },
  {
    id: 'net_single_loop',
    name: 'Boucle simple pédagogique (1 maille · 4 nœuds)',
    description:
      'Boucle fermée simple permettant d’observer l’inversion de débit et le rééquilibrage des deux branches parallèles selon les diamètres.',
    fluidName: 'Eau pure (20 °C)',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 1.002e-3,
    gravity: 9.81,
    nodes: [
      { id: 'A', label: 'Source A', x: 18, y: 24, elevationM: 10, demandLs: -40, isFixedHead: true, fixedHeadM: 32 },
      { id: 'B', label: 'Poste B', x: 82, y: 24, elevationM: 10, demandLs: 14 },
      { id: 'C', label: 'Poste C', x: 82, y: 76, elevationM: 10, demandLs: 16 },
      { id: 'D', label: 'Poste D', x: 18, y: 76, elevationM: 10, demandLs: 10 },
    ],
    pipes: [
      { id: 'C1', fromNodeId: 'A', toNodeId: 'B', lengthM: 150, diameterMm: 150, roughnessMm: 0.045, kSingular: 1.5, seedFlowLs: 24 },
      { id: 'C2', fromNodeId: 'B', toNodeId: 'C', lengthM: 120, diameterMm: 125, roughnessMm: 0.045, kSingular: 1.0, seedFlowLs: 10 },
      { id: 'C3', fromNodeId: 'D', toNodeId: 'C', lengthM: 150, diameterMm: 125, roughnessMm: 0.045, kSingular: 1.0, seedFlowLs: 6 },
      { id: 'C4', fromNodeId: 'A', toNodeId: 'D', lengthM: 120, diameterMm: 150, roughnessMm: 0.045, kSingular: 1.5, seedFlowLs: 16 },
    ],
    loops: [
      {
        id: 'M1',
        name: 'Boucle unique (A-B-C-D)',
        members: [
          { pipeId: 'C1', sign: 1 },
          { pipeId: 'C2', sign: 1 },
          { pipeId: 'C3', sign: -1 },
          { pipeId: 'C4', sign: -1 },
        ],
      },
    ],
  },
];

/**
 * Computes an exact Kirchhoff mass-conserving initial flow assignment on all pipes
 * using a spanning tree rooted at the reference head node plus chord seed flows.
 */
function buildMassBalancedInitialFlowsM3S(network: MeshedNetworkSpec): Map<string, number> {
  const flows = new Map<string, number>();
  if (network.nodes.length === 0 || network.pipes.length === 0) return flows;

  const refNode =
    network.nodes.find((n) => n.isFixedHead) || network.nodes[0];

  // Build adjacency list
  const adj = new Map<string, Array<{ pipe: NetworkPipeSpec; neighborId: string; dir: 1 | -1 }>>();
  network.nodes.forEach((n) => adj.set(n.id, []));
  network.pipes.forEach((p) => {
    adj.get(p.fromNodeId)?.push({ pipe: p, neighborId: p.toNodeId, dir: 1 });
    adj.get(p.toNodeId)?.push({ pipe: p, neighborId: p.fromNodeId, dir: -1 });
  });

  // BFS spanning tree from refNode
  const visited = new Set<string>([refNode.id]);
  const parentEdge = new Map<string, { pipe: NetworkPipeSpec; parentId: string; dirFromParent: 1 | -1 }>();
  const bfsOrder: string[] = [refNode.id];
  const treePipeIds = new Set<string>();

  for (let i = 0; i < bfsOrder.length; i++) {
    const u = bfsOrder[i];
    const edges = adj.get(u) || [];
    for (const edge of edges) {
      if (!visited.has(edge.neighborId)) {
        visited.add(edge.neighborId);
        treePipeIds.add(edge.pipe.id);
        parentEdge.set(edge.neighborId, {
          pipe: edge.pipe,
          parentId: u,
          dirFromParent: edge.dir,
        });
        bfsOrder.push(edge.neighborId);
      }
    }
  }

  // Track net outflow required from each node after placing chord flows
  const residualOutflowM3S = new Map<string, number>();
  network.nodes.forEach((n) => {
    residualOutflowM3S.set(n.id, n.id === refNode.id ? 0 : n.demandLs / 1000);
  });

  // Place chord pipes at their seed flows (or 0.002 m3/s)
  for (const pipe of network.pipes) {
    if (!treePipeIds.has(pipe.id)) {
      const qChord = (pipe.seedFlowLs ?? 2) / 1000;
      flows.set(pipe.id, qChord);
      // qChord leaves fromNodeId and enters toNodeId
      residualOutflowM3S.set(
        pipe.fromNodeId,
        (residualOutflowM3S.get(pipe.fromNodeId) ?? 0) + qChord
      );
      residualOutflowM3S.set(
        pipe.toNodeId,
        (residualOutflowM3S.get(pipe.toNodeId) ?? 0) - qChord
      );
    }
  }

  // Bottom-up accumulation along spanning tree from leaves toward root
  for (let i = bfsOrder.length - 1; i >= 1; i--) {
    const nodeId = bfsOrder[i];
    const link = parentEdge.get(nodeId);
    if (!link) continue;
    const neededIntoNode = residualOutflowM3S.get(nodeId) ?? 0;
    // If dirFromParent === 1, pipe goes parentId -> nodeId, so Q_pipe = neededIntoNode
    // If dirFromParent === -1, pipe goes nodeId -> parentId, so Q_pipe = -neededIntoNode
    const qPipe = link.dirFromParent === 1 ? neededIntoNode : -neededIntoNode;
    flows.set(link.pipe.id, qPipe);
    residualOutflowM3S.set(
      link.parentId,
      (residualOutflowM3S.get(link.parentId) ?? 0) + neededIntoNode
    );
  }

  return flows;
}

function evaluatePipeDarcy(
  pipe: NetworkPipeSpec,
  flowM3S: number,
  density: number,
  viscosity: number,
  gravity: number
): {
  velocity: number;
  reynolds: number;
  f: number;
  headLossSigned: number;
  dhDq: number;
} {
  const D = Math.max(1e-3, pipe.diameterMm / 1000);
  const L = Math.max(0.01, pipe.lengthM);
  const eps = Math.max(0, pipe.roughnessMm / 1000);
  const A = (Math.PI * D * D) / 4;
  const absQ = Math.abs(flowM3S);
  const velocity = absQ / A;
  const reynolds = (density * velocity * D) / Math.max(1e-8, viscosity);
  const { f } = solveFrictionFactor(Math.max(reynolds, 1), eps / D);
  const resistanceK = (f * (L / D) + Math.max(0, pipe.kSingular)) / (2 * gravity * A * A);

  // Smooth linear floor below 1e-6 m3/s so derivative remains strictly positive
  const minQ = 1e-6;
  const effQ = Math.max(absQ, minQ);
  const headLossSigned =
    absQ < minQ
      ? flowM3S * resistanceK * minQ
      : Math.sign(flowM3S) * resistanceK * absQ * absQ;
  const dhDq = Math.max(1e-4, 2 * resistanceK * effQ);

  return { velocity, reynolds, f, headLossSigned, dhDq };
}

/**
 * Solves a meshed pipe network via Hardy-Cross iteration using Darcy-Weisbach + Colebrook-White.
 */
export function solveHardyCrossNetwork(
  network: MeshedNetworkSpec,
  options?: { maxIterations?: number; toleranceLs?: number }
): HardyCrossSolveOutput {
  const maxIter = options?.maxIterations ?? 80;
  const tolM3S = (options?.toleranceLs ?? 1e-4) / 1000;
  const warnings: string[] = [];

  const pipeMap = new Map(network.pipes.map((p) => [p.id, p]));
  const flowsM3S = buildMassBalancedInitialFlowsM3S(network);
  const history: HardyCrossIterationRow[] = [];

  let converged = false;
  let finalMaxDeltaQ = 0;
  let finalMaxLoopRes = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    let maxDeltaQ = 0;
    let maxLoopRes = 0;

    for (const loop of network.loops) {
      let sumHf = 0;
      let sumDeriv = 0;

      for (const member of loop.members) {
        const pipe = pipeMap.get(member.pipeId);
        if (!pipe) continue;
        const q = flowsM3S.get(pipe.id) ?? 0;
        const evalRes = evaluatePipeDarcy(
          pipe,
          q,
          network.fluidDensityKgM3,
          network.fluidViscosityPaS,
          network.gravity
        );
        sumHf += member.sign * evalRes.headLossSigned;
        sumDeriv += evalRes.dhDq;
      }

      maxLoopRes = Math.max(maxLoopRes, Math.abs(sumHf));
      const deltaQ = sumDeriv > 0 ? -sumHf / sumDeriv : 0;
      // Gentle damping on very large initial steps for numerical stability
      const clampedDelta = Math.max(-0.5, Math.min(0.5, deltaQ));
      maxDeltaQ = Math.max(maxDeltaQ, Math.abs(clampedDelta));

      for (const member of loop.members) {
        const prev = flowsM3S.get(member.pipeId) ?? 0;
        flowsM3S.set(member.pipeId, prev + member.sign * clampedDelta);
      }
    }

    finalMaxDeltaQ = maxDeltaQ;
    finalMaxLoopRes = maxLoopRes;
    history.push({
      iteration: iter,
      maxDeltaQLs: maxDeltaQ * 1000,
      maxLoopClosureM: maxLoopRes,
    });

    if (maxDeltaQ < tolM3S && maxLoopRes < 1e-4) {
      converged = true;
      break;
    }
  }

  if (!converged && network.loops.length > 0) {
    warnings.push(
      `Convergence partielle après ${history.length} itérations (écart de boucle résiduel : ${finalMaxLoopRes.toFixed(4)} m).`
    );
  }

  const solvedPipes: SolvedPipeResult[] = network.pipes.map((pipe) => {
    const qM3S = flowsM3S.get(pipe.id) ?? 0;
    const ev = evaluatePipeDarcy(
      pipe,
      qM3S,
      network.fluidDensityKgM3,
      network.fluidViscosityPaS,
      network.gravity
    );
    return {
      id: pipe.id,
      fromNodeId: pipe.fromNodeId,
      toNodeId: pipe.toNodeId,
      flowLs: qM3S * 1000,
      absFlowLs: Math.abs(qM3S * 1000),
      velocityMs: ev.velocity,
      reynolds: ev.reynolds,
      frictionFactor: ev.f,
      headLossM: ev.headLossSigned,
      absHeadLossM: Math.abs(ev.headLossSigned),
    };
  });

  // Compute nodal piezometric heads from fixed-head reference node via BFS
  const refNode =
    network.nodes.find((n) => n.isFixedHead) || network.nodes[0];
  const nodeHeadMap = new Map<string, number>();
  if (refNode) {
    nodeHeadMap.set(refNode.id, refNode.fixedHeadM ?? refNode.elevationM + 25);
    const queue = [refNode.id];
    const pipeResultMap = new Map(solvedPipes.map((p) => [p.id, p]));
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i];
      const hU = nodeHeadMap.get(u)!;
      for (const pipe of network.pipes) {
        const pRes = pipeResultMap.get(pipe.id);
        if (!pRes) continue;
        if (pipe.fromNodeId === u && !nodeHeadMap.has(pipe.toNodeId)) {
          nodeHeadMap.set(pipe.toNodeId, hU - pRes.headLossM);
          queue.push(pipe.toNodeId);
        } else if (pipe.toNodeId === u && !nodeHeadMap.has(pipe.fromNodeId)) {
          nodeHeadMap.set(pipe.fromNodeId, hU + pRes.headLossM);
          queue.push(pipe.fromNodeId);
        }
      }
    }
  }

  // Compute Kirchhoff mass residuals & pressures at every node
  let maxMassResidualLs = 0;
  let totalDemandLs = 0;
  let totalSupplyLs = 0;

  const solvedNodes: SolvedNodeResult[] = network.nodes.map((node) => {
    let netPipeInLs = 0;
    for (const pRes of solvedPipes) {
      if (pRes.toNodeId === node.id) netPipeInLs += pRes.flowLs;
      if (pRes.fromNodeId === node.id) netPipeInLs -= pRes.flowLs;
    }

    const effectiveDemand = node.isFixedHead ? netPipeInLs : node.demandLs;
    const massResidualLs = node.isFixedHead ? 0 : netPipeInLs - node.demandLs;
    maxMassResidualLs = Math.max(maxMassResidualLs, Math.abs(massResidualLs));

    if (effectiveDemand > 0) totalDemandLs += effectiveDemand;
    else totalSupplyLs += Math.abs(effectiveDemand);

    const headM = nodeHeadMap.get(node.id) ?? node.elevationM;
    const pressureHeadM = headM - node.elevationM;
    const pressureKpa =
      (network.fluidDensityKgM3 * network.gravity * pressureHeadM) / 1000;

    if (pressureHeadM < 0) {
      warnings.push(
        `Pression négative au nœud ${node.label} (${pressureHeadM.toFixed(2)} mCE) : risque de dépression ou charge source insuffisante.`
      );
    }

    return {
      id: node.id,
      label: node.label,
      x: node.x,
      y: node.y,
      elevationM: node.elevationM,
      demandLs: node.isFixedHead ? Number(effectiveDemand.toFixed(2)) : node.demandLs,
      isFixedHead: Boolean(node.isFixedHead),
      headM,
      pressureHeadM,
      pressureKpa,
      massResidualLs,
    };
  });

  return {
    converged,
    iterations: history.length,
    maxDeltaQLs: finalMaxDeltaQ * 1000,
    maxLoopResidualM: finalMaxLoopRes,
    maxMassResidualLs,
    totalSupplyLs,
    totalDemandLs,
    pipes: solvedPipes,
    nodes: solvedNodes,
    history,
    warnings,
  };
}
