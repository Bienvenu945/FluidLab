import type { CSSProperties } from 'react';
import { formatScientific } from '../../physics/units/units';

function flowDurationFromVelocity(vMs: number): string {
  const safeV = Math.max(0.15, Math.min(8, Math.abs(vMs)));
  const sec = Math.max(0.35, Math.min(2.8, 2.2 / Math.sqrt(safeV)));
  return `${sec.toFixed(2)}s`;
}

export function PipeFlowSchematic({
  diameterMm,
  lengthM,
  velocityMs,
  reynolds,
  headLossM,
  isGas = false,
  useFrenchComma = true,
}: {
  diameterMm: number;
  lengthM: number;
  velocityMs: number;
  reynolds: number;
  headLossM: number;
  isGas?: boolean;
  useFrenchComma?: boolean;
}) {
  const fmt = (v: number, d = 2) => formatScientific(v, d, useFrenchComma);
  const pipeH = Math.max(38, Math.min(96, diameterMm * 0.48));
  const pipeTop = 128 - pipeH / 2;
  const pipeBottom = 128 + pipeH / 2;
  const isTurb = reynolds >= 4000;
  const isTrans = reynolds >= 2300 && reynolds < 4000;

  const dropPx = Math.min(44, Math.max(4, headLossM * 3.2));
  const lctY1 = 26;
  const lctY2 = 26 + dropPx;
  const dynHeadPx = Math.min(18, Math.max(3, (velocityMs * velocityMs) / (2 * 9.81) * 8));
  const lpY1 = lctY1 + dynHeadPx;
  const lpY2 = lctY2 + dynHeadPx;

  const profilePts = Array.from({ length: 15 }, (_, idx) => {
    const r = -1 + (idx / 14) * 2;
    const absR = Math.abs(r);
    const ratio = isTurb ? Math.pow(Math.max(0, 1 - absR), 1 / 7) * 1.22 : (1 - absR * absR) * 1.95;
    const y = 128 + r * (pipeH / 2);
    const dx = Math.min(76, ratio * Math.max(12, Math.min(34, velocityMs * 11)));
    return { x: 215 + dx, y };
  });

  const streamYs = [-0.65, -0.32, 0, 0.32, 0.65].map((r) => 128 + r * (pipeH / 2));
  const duration = flowDurationFromVelocity(velocityMs);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Schéma animé · Lignes de charge & profil de vitesse (L = {fmt(lengthM, 1)} m, D = {fmt(diameterMm, 0)} mm)
        </h2>
        <span
          className={`text-xs font-medium ${
            isTurb
              ? 'text-amber-600 dark:text-amber-400'
              : isTrans
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {isTurb
            ? '▲ Régime turbulent (profil 1/7)'
            : isTrans
              ? '◆ Zone de transition'
              : '● Régime laminaire (Poiseuille)'}
        </span>
      </div>

      <svg
        viewBox="0 0 600 225"
        role="img"
        aria-label="Schéma hydraulique animé de conduite avec ligne de charge totale et ligne piézométrique"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        {/* Total Energy Line (LCT) */}
        <line x1="50" y1={lctY1} x2="550" y2={lctY2} stroke="#0369a1" strokeWidth="2" />
        <text x="54" y="16" fontSize="10.5" fill="#0369a1" className="font-mono">
          LCT (charge totale) · ΔH = {fmt(headLossM, 3)} m
        </text>

        {/* Piezometric Line (LP) */}
        <line
          x1="50"
          y1={lpY1}
          x2="550"
          y2={lpY2}
          stroke="#0ea5e9"
          strokeWidth="1.75"
          strokeDasharray="6 4"
        />
        <text x="380" y={lpY2 + 13} fontSize="10" fill="#0284c7" className="font-mono">
          LP (p/ρg + z) · v²/2g
        </text>

        {/* Pipe body */}
        <rect
          x="50"
          y={pipeTop}
          width="500"
          height={pipeH}
          fill={isGas ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.14)'}
          stroke="#475569"
          strokeWidth="2"
        />
        <line x1="50" y1="128" x2="550" y2="128" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 4" />

        {/* Animated flow streamlines */}
        {streamYs.map((y, idx) => (
          <line
            key={idx}
            x1="60"
            y1={y}
            x2="540"
            y2={y}
            stroke="#0284c7"
            strokeOpacity={idx === 2 ? 0.85 : 0.45}
            strokeWidth={idx === 2 ? 1.8 : 1.2}
            className="fluid-stream-line"
            style={{ '--flow-duration': duration } as CSSProperties}
          />
        ))}

        {/* Velocity Profile Envelope */}
        <path
          d={profilePts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')}
          fill="rgba(2, 132, 199, 0.18)"
          stroke="#0284c7"
          strokeWidth="2"
        />
        <line x1="215" y1={pipeTop} x2="215" y2={pipeBottom} stroke="#64748b" strokeWidth="1" />

        {/* Annotations */}
        <text x="58" y="212" fontSize="10.5" fill="#64748b" className="font-mono">
          v = {fmt(velocityMs, 2)} m/s · Re = {fmt(reynolds, 0)}
        </text>
        <text x="415" y="212" fontSize="10.5" fill="#64748b" className="font-mono">
          Profil théorique 1D
        </text>
      </svg>
    </div>
  );
}

export function BernoulliSchematic({
  d1Mm,
  d2Mm,
  z2M,
  v1Ms,
  v2Ms,
  p1Kpa,
  p2Kpa,
  headLossM,
  useFrenchComma = true,
}: {
  d1Mm: number;
  d2Mm: number;
  z2M: number;
  v1Ms: number;
  v2Ms: number;
  p1Kpa: number;
  p2Kpa: number;
  headLossM: number;
  useFrenchComma?: boolean;
}) {
  const fmt = (v: number, d = 2) => formatScientific(v, d, useFrenchComma);
  const r1 = Math.max(16, Math.min(40, d1Mm * 0.25));
  const r2 = Math.max(10, Math.min(38, d2Mm * 0.25));
  const y1 = 152;
  const y2 = Math.max(70, Math.min(182, 152 - z2M * 11));
  const lossPx = Math.min(28, Math.max(2, headLossM * 6));
  const duration1 = flowDurationFromVelocity(v1Ms);
  const duration2 = flowDurationFromVelocity(v2Ms);

  const upperPath = `M 55 ${y1 - r1} L 205 ${y1 - r1} C 285 ${y1 - r1}, 315 ${y2 - r2}, 395 ${y2 - r2} L 545 ${y2 - r2}`;
  const lowerPath = `M 55 ${y1 + r1} L 205 ${y1 + r1} C 285 ${y1 + r1}, 315 ${y2 + r2}, 395 ${y2 + r2} L 545 ${y2 + r2}`;
  const fillPath = `${upperPath} L 545 ${y2 + r2} L 395 ${y2 + r2} C 315 ${y2 + r2}, 285 ${y1 + r1}, 205 ${y1 + r1} L 55 ${y1 + r1} Z`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Schéma animé · Bilan de Bernoulli (1 → 2)
        </h2>
        <span className="text-xs font-mono text-sky-700 dark:text-sky-400">
          Δz = {fmt(z2M, 2)} m · ΔH = {fmt(headLossM, 2)} m
        </span>
      </div>

      <svg
        viewBox="0 0 600 225"
        role="img"
        aria-label="Schéma animé du théorème de Bernoulli entre deux sections"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        {/* Datum reference */}
        <line x1="35" y1={y1} x2="565" y2={y1} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 4" />

        {/* Total Energy Line */}
        <line x1="55" y1="24" x2="545" y2={24 + lossPx} stroke="#0369a1" strokeWidth="2" />
        <text x="58" y="16" fontSize="10" fill="#0369a1" className="font-mono">
          LCT (H₁ → H₂ = H₁ − ΔH)
        </text>

        {/* Pipe fluid fill & walls */}
        <path d={fillPath} fill="rgba(2, 132, 199, 0.14)" />
        <path d={upperPath} fill="none" stroke="#475569" strokeWidth="2.2" />
        <path d={lowerPath} fill="none" stroke="#475569" strokeWidth="2.2" />

        {/* Centerline streamline animated at inlet & outlet rates */}
        <path
          d={`M 60 ${y1} L 230 ${y1}`}
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.8"
          className="fluid-stream-line"
          style={{ '--flow-duration': duration1 } as CSSProperties}
        />
        <path
          d={`M 230 ${y1} C 295 ${y1}, 315 ${y2}, 395 ${y2} L 540 ${y2}`}
          fill="none"
          stroke="#0284c7"
          strokeWidth="2"
          className="fluid-stream-line"
          style={{ '--flow-duration': duration2 } as CSSProperties}
        />

        {/* Section markers */}
        <text x="65" y={y1 + r1 + 18} fontSize="10.5" fill="#475569" className="font-mono">
          Section 1 · v₁ = {fmt(v1Ms, 2)} m/s · p₁ = {fmt(p1Kpa, 1)} kPa
        </text>
        <text x="355" y={Math.min(212, y2 + r2 + 18)} fontSize="10.5" fill="#0369a1" className="font-mono">
          Section 2 · v₂ = {fmt(v2Ms, 2)} m/s · p₂ = {fmt(p2Kpa, 1)} kPa
        </text>
      </svg>
    </div>
  );
}

export function VenturiSchematic({
  d1Mm,
  d2Mm,
  v1Ms,
  v2Ms,
  dpKpa,
  dhWaterM,
  useFrenchComma = true,
}: {
  d1Mm: number;
  d2Mm: number;
  v1Ms: number;
  v2Ms: number;
  dpKpa: number;
  dhWaterM: number;
  useFrenchComma?: boolean;
}) {
  const fmt = (v: number, d = 2) => formatScientific(v, d, useFrenchComma);
  const r1 = 36;
  const r2 = Math.max(12, Math.min(30, (d2Mm / Math.max(1, d1Mm)) * r1));
  const dhPx = Math.min(42, Math.max(4, dhWaterM * 16));
  const duration = flowDurationFromVelocity(v2Ms);

  const upper = `M 45 ${78 - r1} L 175 ${78 - r1} L 270 ${78 - r2} L 325 ${78 - r2} L 435 ${78 - r1} L 555 ${78 - r1}`;
  const lower = `M 45 ${78 + r1} L 175 ${78 + r1} L 270 ${78 + r2} L 325 ${78 + r2} L 435 ${78 + r1} L 555 ${78 + r1}`;
  const fill = `${upper} L 555 ${78 + r1} L 435 ${78 + r1} L 325 ${78 + r2} L 270 ${78 + r2} L 175 ${78 + r1} L 45 ${78 + r1} Z`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Schéma animé · Venturimètre & Manomètre différentiel
        </h2>
        <span className="text-xs font-mono text-sky-700 dark:text-sky-400">
          β = D₂/D₁ = {fmt(d2Mm / Math.max(1, d1Mm), 2)} · Δp = {fmt(dpKpa, 2)} kPa
        </span>
      </div>

      <svg
        viewBox="0 0 600 230"
        role="img"
        aria-label="Schéma animé du tube de Venturi avec manomètre en U"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        {/* Venturi body */}
        <path d={fill} fill="rgba(2, 132, 199, 0.14)" />
        <path d={upper} fill="none" stroke="#475569" strokeWidth="2.2" />
        <path d={lower} fill="none" stroke="#475569" strokeWidth="2.2" />

        {/* Streamlines accelerating through throat */}
        {[-12, 0, 12].map((off, i) => (
          <path
            key={i}
            d={`M 55 ${78 + off} L 175 ${78 + off} L 270 ${78 + off * (r2 / r1)} L 325 ${78 + off * (r2 / r1)} L 435 ${78 + off} L 545 ${78 + off}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth={i === 1 ? 1.8 : 1.15}
            strokeOpacity={i === 1 ? 0.9 : 0.5}
            className="fluid-stream-line"
            style={{ '--flow-duration': duration } as CSSProperties}
          />
        ))}

        {/* Differential Manometer U-tube connecting section 1 (x=135) & throat (x=298) */}
        <path
          d={`M 135 ${78 + r1} L 135 208 L 298 208 L 298 ${78 + r2}`}
          fill="none"
          stroke="#64748b"
          strokeWidth="9"
          strokeLinejoin="round"
        />
        <path
          d={`M 135 ${78 + r1} L 135 208 L 298 208 L 298 ${78 + r2}`}
          fill="none"
          stroke="#f8fafc"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        {/* Manometer mercury/gauge fluid levels shifted by dhPx */}
        <path
          d={`M 135 ${175 + dhPx * 0.4} L 135 208 L 298 208 L 298 ${175 - dhPx * 0.4}`}
          fill="none"
          stroke="#0284c7"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />

        <text x="330" y="168" fontSize="10.5" fill="#0369a1" className="font-mono">
          Δh colonne eau = {fmt(dhWaterM, 2)} m
        </text>
        <text x="330" y="185" fontSize="10" fill="#64748b" className="font-mono">
          v₁ = {fmt(v1Ms, 2)} m/s → v₂ = {fmt(v2Ms, 2)} m/s
        </text>
      </svg>
    </div>
  );
}

export function HydrostaticsSchematic({
  depthM,
  p0Kpa,
  pBottomKpa,
  densityKgM3,
  useFrenchComma = true,
}: {
  depthM: number;
  p0Kpa: number;
  pBottomKpa: number;
  densityKgM3: number;
  useFrenchComma?: boolean;
}) {
  const fmt = (v: number, d = 2) => formatScientific(v, d, useFrenchComma);
  const liquidTopY = Math.max(46, Math.min(155, 168 - Math.min(20, depthM) * 6));
  const bottomY = 186;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Schéma calibré · Cuve graduée & Diagramme des pressions
        </h2>
        <span className="text-xs font-mono text-sky-700 dark:text-sky-400">
          h = {fmt(depthM, 2)} m · ρ = {fmt(densityKgM3, 1)} kg/m³
        </span>
      </div>

      <svg
        viewBox="0 0 600 220"
        role="img"
        aria-label="Schéma hydrostatique de cuve et profil linéaire de pression"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        {/* Tank fluid */}
        <rect
          x="120"
          y={liquidTopY}
          width="190"
          height={bottomY - liquidTopY}
          fill="rgba(2, 132, 199, 0.18)"
        />
        <line x1="120" y1={liquidTopY} x2="310" y2={liquidTopY} stroke="#0284c7" strokeWidth="2.5" />
        {/* Tank walls */}
        <polyline
          points="120,30 120,186 310,186 310,30"
          fill="none"
          stroke="#475569"
          strokeWidth="2.5"
        />

        {/* Linear hydrostatic pressure profile on right side of tank */}
        <polygon
          points={`340,${liquidTopY} 365,${liquidTopY} 445,${bottomY} 340,${bottomY}`}
          fill="rgba(14, 165, 233, 0.16)"
          stroke="#0284c7"
          strokeWidth="1.8"
        />
        <text x="135" y={Math.max(20, liquidTopY - 8)} fontSize="10.5" fill="#0369a1" className="font-mono">
          Surface libre : p₀ = {fmt(p0Kpa, 2)} kPa
        </text>
        <text x="350" y={bottomY + 18} fontSize="10.5" fill="#0369a1" className="font-mono">
          Fond : p = {fmt(pBottomKpa, 2)} kPa
        </text>
        <text x="462" y="115" fontSize="10" fill="#64748b" className="font-mono">
          Δp = ρ·g·h = {fmt(pBottomKpa - p0Kpa, 2)} kPa
        </text>
      </svg>
    </div>
  );
}

export function PumpSystemSchematic({
  pumpName,
  qDisplay,
  qUnit,
  hOpM,
  ratedRpm,
  npshaM,
  npshrM,
  zSuctionM,
  useFrenchComma = true,
}: {
  pumpName: string;
  qDisplay: number | null;
  qUnit: string;
  hOpM: number | null;
  ratedRpm: number | null;
  npshaM: number | null;
  npshrM: number | null;
  zSuctionM: number;
  useFrenchComma?: boolean;
}) {
  const fmt = (v: number, d = 2) => formatScientific(v, d, useFrenchComma);
  const margin = npshaM !== null && npshrM !== null ? npshaM - npshrM : null;
  const cavitationAlert = margin !== null && margin < 0.5;
  const spinDur = `${Math.max(0.7, Math.min(3.5, 2800 / Math.max(600, ratedRpm || 1450))).toFixed(2)}s`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Synoptique aspiration & refoulement · {pumpName}
        </h2>
        <span
          className={`text-xs font-medium ${
            cavitationAlert
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {cavitationAlert
            ? '▲ Marge NPSH critique (< 0,5 m)'
            : margin !== null
              ? `● Cavitation maîtrisée (+${fmt(margin, 2)} m)`
              : '● Synoptique station'}
        </span>
      </div>

      <svg
        viewBox="0 0 600 180"
        role="img"
        aria-label="Synoptique animé pompe centrifuge aspiration et refoulement"
        className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        {/* Suction Tank */}
        <rect x="35" y={zSuctionM >= 0 ? 78 : 112} width="85" height={zSuctionM >= 0 ? 68 : 42} fill="rgba(2, 132, 199, 0.16)" />
        <polyline points="35,66 35,154 120,154 120,66" fill="none" stroke="#475569" strokeWidth="2" />
        <line x1="35" y1={zSuctionM >= 0 ? 78 : 112} x2="120" y2={zSuctionM >= 0 ? 78 : 112} stroke="#0284c7" strokeWidth="2" />

        {/* Suction pipe */}
        <line x1="120" y1="118" x2="255" y2="118" stroke="#475569" strokeWidth="12" />
        <line
          x1="122"
          y1="118"
          x2="255"
          y2="118"
          stroke="#38bdf8"
          strokeWidth="6"
          className="fluid-stream-line"
          style={{ '--flow-duration': '1.2s' } as CSSProperties}
        />

        {/* Centrifugal Pump Casing & Spinning Impeller */}
        <circle cx="285" cy="115" r="30" fill="#0f172a" stroke="#0284c7" strokeWidth="2.5" />
        <g className="impeller-spin" style={{ '--spin-duration': spinDur } as CSSProperties}>
          <circle cx="285" cy="115" r="7" fill="#38bdf8" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x2 = 285 + Math.cos(rad) * 21;
            const y2 = 115 + Math.sin(rad) * 21;
            return <line key={deg} x1="285" y1="115" x2={x2} y2={y2} stroke="#bae6fd" strokeWidth="2.2" />;
          })}
        </g>

        {/* Discharge pipe */}
        <polyline points="285,85 285,42 535,42" fill="none" stroke="#475569" strokeWidth="12" strokeLinejoin="round" />
        <polyline
          points="285,85 285,42 535,42"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="6"
          strokeLinejoin="round"
          className="fluid-stream-line"
          style={{ '--flow-duration': '1.0s' } as CSSProperties}
        />

        <text x="36" y="55" fontSize="10" fill="#475569" className="font-mono">
          Aspiration (z = {fmt(zSuctionM, 1)} m)
        </text>
        <text x="135" y="148" fontSize="10" fill="#0369a1" className="font-mono">
          NPSHa = {npshaM !== null ? `${fmt(npshaM, 2)} m` : 'N/C'}
        </text>
        <text x="330" y="28" fontSize="10.5" fill="#0369a1" className="font-mono">
          Refoulement · Q = {qDisplay !== null ? `${fmt(qDisplay, 2)} ${qUnit}` : 'N/C'} · H = {hOpM !== null ? `${fmt(hOpM, 2)} m` : 'N/C'}
        </text>
      </svg>
    </div>
  );
}
