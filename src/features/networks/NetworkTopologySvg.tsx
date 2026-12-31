import type { CSSProperties } from 'react';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { MeshedNetworkSpec, solveHardyCrossNetwork } from '../../physics/calculations/hardyCross';

interface NetworkTopologySvgProps {
  network: MeshedNetworkSpec;
  solved: ReturnType<typeof solveHardyCrossNetwork>;
  gravity: number;
  fmt: (val: number, d?: number) => string;
}

export function NetworkTopologySvg({
  network,
  solved,
  gravity,
  fmt,
}: NetworkTopologySvgProps) {
  const toSvgX = (x: number) => 55 + ((x - 10) / 80) * 490;
  const toSvgY = (y: number) => 46 + ((y - 10) / 80) * 208;
  const nodeById = new Map(solved.nodes.map((n) => [n.id, n]));

  return (
    <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Schéma topologique équilibré — {network.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <MathText text={"Sens d’écoulement réel après équilibrage, débits $Q$ (L/s) et pression nodale (mCE)"} />
          </p>
        </div>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono text-sky-700 dark:text-sky-400">
          <span>{network.fluidName}</span>
          <span><MathFormula latex="g" /> = {gravity} m/s²</span>
        </span>
      </div>

      <svg
        viewBox="0 0 600 300"
        role="img"
        aria-label="Schéma hydraulique du réseau maillé équilibré par Hardy-Cross"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        <defs>
          <marker
            id="hc-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0284c7" />
          </marker>
        </defs>

        {solved.pipes.map((p) => {
          const from = nodeById.get(p.fromNodeId);
          const to = nodeById.get(p.toNodeId);
          if (!from || !to) return null;
          const x1 = toSvgX(from.x);
          const y1 = toSvgY(from.y);
          const x2 = toSvgX(to.x);
          const y2 = toSvgY(to.y);
          const forward = p.flowLs >= 0;
          const sx = forward ? x1 : x2;
          const sy = forward ? y1 : y2;
          const ex = forward ? x2 : x1;
          const ey = forward ? y2 : y1;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const arrowEndX = sx + (ex - sx) * 0.62;
          const arrowEndY = sy + (ey - sy) * 0.62;
          const dur = `${Math.max(0.45, Math.min(2.6, 2.2 / Math.max(0.25, p.velocityMs))).toFixed(2)}s`;

          return (
            <g key={p.id}>
              <line
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke="#cbd5e1"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <line
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke="#0284c7"
                strokeWidth="2.4"
                className="fluid-stream-line"
                style={{ '--flow-duration': dur } as CSSProperties}
              />
              <line
                x1={sx + (ex - sx) * 0.45}
                y1={sy + (ey - sy) * 0.45}
                x2={arrowEndX}
                y2={arrowEndY}
                stroke="#0284c7"
                strokeWidth="2"
                markerEnd="url(#hc-arrow)"
              />
              <rect
                x={mx - 36}
                y={my - 11}
                width="72"
                height="20"
                rx="4"
                fill="#ffffff"
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <text
                x={mx}
                y={my + 2.5}
                textAnchor="middle"
                fontSize="9.5"
                fill="#0f172a"
                className="font-mono font-semibold"
              >
                {p.id}: {fmt(p.absFlowLs, 1)} L/s
              </text>
            </g>
          );
        })}

        {solved.nodes.map((n) => {
          const cx = toSvgX(n.x);
          const cy = toSvgY(n.y);
          const isAlert = n.pressureHeadM < 0;
          const fill = n.isFixedHead
            ? '#0284c7'
            : isAlert
              ? '#dc2626'
              : '#0f172a';
          return (
            <g key={n.id}>
              <circle
                cx={cx}
                cy={cy}
                r={n.isFixedHead ? 15 : 13}
                fill={fill}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
              <text
                x={cx}
                y={cy + 3.5}
                textAnchor="middle"
                fontSize="10.5"
                fill="#ffffff"
                className="font-mono font-bold"
              >
                {n.id}
              </text>
              <text
                x={cx}
                y={cy - 20}
                textAnchor="middle"
                fontSize="9.5"
                fill={isAlert ? '#dc2626' : '#0369a1'}
                className="font-mono font-semibold"
              >
                p = {fmt(n.pressureHeadM, 1)} mCE
              </text>
              <text
                x={cx}
                y={cy + 27}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
                className="font-mono"
              >
                {n.isFixedHead ? `H₀=${fmt(n.headM, 1)} m` : `q=${fmt(n.demandLs, 1)} L/s`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
