import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { TurbineCommonMetrics } from '../../physics/machines/turbines';
import { FluidLabSettings } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

interface TurbineVelocityTriangleCardProps {
  metrics: TurbineCommonMetrics;
  settings: FluidLabSettings;
}

export function TurbineVelocityTriangleCard({
  metrics,
  settings,
}: TurbineVelocityTriangleCardProps) {
  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const { triangle } = metrics;
  const maxVel = Math.max(1, triangle.c1Ms, triangle.u1Ms, triangle.w1Ms, triangle.c2Ms, triangle.u2Ms);
  const scale = 115 / maxVel;

  const ix0 = 28;
  const iy0 = 132;
  const iUx = ix0 + triangle.u1Ms * scale;
  const iUy = iy0;
  const iCx = ix0 + triangle.cu1Ms * scale;
  const iCy = iy0 - Math.max(8, triangle.cm1Ms * scale);

  const ox0 = 28;
  const oy0 = 132;
  const oUx = ox0 + triangle.u2Ms * scale;
  const oUy = oy0;
  const oCx = ox0 + triangle.cu2Ms * scale;
  const oCy = oy0 - Math.max(10, triangle.cm2Ms * scale);

  const balanceResidual = Math.abs(
    metrics.hydraulicPowerKw - metrics.totalLossesKw - metrics.shaftPowerKw
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
      <div className="xl:col-span-7 bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--label)]">
              Triangles des vitesses &amp; Équation d’Euler
            </h3>
            <p className="text-xs text-[var(--label-2)]">
              Vecteurs absolu <MathText text="$\vec{c}$" />, d’entraînement{' '}
              <MathText text="$\vec{u}$" /> et relatif <MathText text="$\vec{w} = \vec{c} - \vec{u}$" />
            </p>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label)]">
            <MathText text={`$H_{\\text{Euler}} = ${fmt(metrics.eulerHeadM, 2)}\\text{ m}$`} />
          </span>
        </div>

        <MathFormula
          latex="H_{\text{Euler}} = \frac{u_1 c_{u1} - u_2 c_{u2}}{g}, \qquad \vec{c} = \vec{u} + \vec{w}"
          block
          align="left"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--label)]">
              <span>Entrée roue (indice 1)</span>
              <span className="font-mono text-[var(--label-2)]">
                <MathText text={`$\\alpha_1 = ${fmt(triangle.alpha1Deg, 1)}^\\circ$`} />
              </span>
            </div>
            <svg viewBox="0 0 220 150" className="w-full h-36" role="img" aria-label="Triangle des vitesses à l'entrée">
              <defs>
                <marker id="arr-u1" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#0284c7" />
                </marker>
                <marker id="arr-c1" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#10b981" />
                </marker>
                <marker id="arr-w1" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
                </marker>
              </defs>
              <line x1={12} y1={iy0} x2={208} y2={iy0} stroke="currentColor" strokeOpacity={0.18} strokeDasharray="3 3" />
              <line x1={ix0} y1={iy0} x2={iUx} y2={iUy} stroke="#0284c7" strokeWidth="2.5" markerEnd="url(#arr-u1)" />
              <line x1={ix0} y1={iy0} x2={iCx} y2={iCy} stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arr-c1)" />
              <line x1={iUx} y1={iUy} x2={iCx} y2={iCy} stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="4 2" markerEnd="url(#arr-w1)" />
              <text x={(ix0 + iUx) / 2} y={iy0 + 13} fill="#0284c7" fontSize="11" fontWeight="600" textAnchor="middle">
                u₁ = {fmt(triangle.u1Ms, 1)}
              </text>
              <text x={(ix0 + iCx) / 2 - 6} y={(iy0 + iCy) / 2 - 4} fill="#10b981" fontSize="11" fontWeight="600">
                c₁ = {fmt(triangle.c1Ms, 1)}
              </text>
              <text x={(iUx + iCx) / 2 + 6} y={(iUy + iCy) / 2 - 4} fill="#f59e0b" fontSize="11" fontWeight="600">
                w₁ = {fmt(triangle.w1Ms, 1)}
              </text>
            </svg>
            <div className="grid grid-cols-2 gap-1 text-xs font-mono text-[var(--label-2)]">
              <span>
                <MathText text={`$c_{u1} = ${fmt(triangle.cu1Ms, 2)}\\text{ m/s}$`} />
              </span>
              <span>
                <MathText text={`$c_{m1} = ${fmt(triangle.cm1Ms, 2)}\\text{ m/s}$`} />
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--label)]">
              <span>Sortie roue (indice 2)</span>
              <span className="font-mono text-[var(--label-2)]">
                <MathText text={`$\\beta_2 = ${fmt(triangle.beta2Deg, 1)}^\\circ$`} />
              </span>
            </div>
            <svg viewBox="0 0 220 150" className="w-full h-36" role="img" aria-label="Triangle des vitesses à la sortie">
              <defs>
                <marker id="arr-u2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#0284c7" />
                </marker>
                <marker id="arr-c2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#10b981" />
                </marker>
                <marker id="arr-w2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
                </marker>
              </defs>
              <line x1={12} y1={oy0} x2={208} y2={oy0} stroke="currentColor" strokeOpacity={0.18} strokeDasharray="3 3" />
              <line x1={ox0} y1={oy0} x2={oUx} y2={oUy} stroke="#0284c7" strokeWidth="2.5" markerEnd="url(#arr-u2)" />
              <line x1={ox0} y1={oy0} x2={oCx} y2={oCy} stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arr-c2)" />
              <line x1={oUx} y1={oUy} x2={oCx} y2={oCy} stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="4 2" markerEnd="url(#arr-w2)" />
              <text x={(ox0 + oUx) / 2} y={oy0 + 13} fill="#0284c7" fontSize="11" fontWeight="600" textAnchor="middle">
                u₂ = {fmt(triangle.u2Ms, 1)}
              </text>
              <text x={(ox0 + oCx) / 2 + 4} y={(oy0 + oCy) / 2 - 4} fill="#10b981" fontSize="11" fontWeight="600">
                c₂ = {fmt(triangle.c2Ms, 1)}
              </text>
              <text x={(oUx + oCx) / 2} y={(oUy + oCy) / 2 - 6} fill="#f59e0b" fontSize="11" fontWeight="600">
                w₂ = {fmt(triangle.w2Ms, 1)}
              </text>
            </svg>
            <div className="grid grid-cols-2 gap-1 text-xs font-mono text-[var(--label-2)]">
              <span>
                <MathText text={`$c_{u2} = ${fmt(triangle.cu2Ms, 2)}\\text{ m/s}$`} />
              </span>
              <span>
                <MathText text={`$c_{m2} = ${fmt(triangle.cm2Ms, 2)}\\text{ m/s}$`} />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grévesse power/head cascade + Draft Tube / Pelton Jet + Thoma */}
      <div className="xl:col-span-5 bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--label)]">
              <MathText text="Cascade Grévesse ($H \to H_n \to H_u$) &amp; Bilan" />
            </h3>
            <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
              <MathText text={`$\\Delta = ${balanceResidual.toExponential(1)}\\text{ kW}$`} />
            </span>
          </div>

          <div className="group-list">
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">
                <MathText text="Chutes $H$ / $H_n$ / $H_u$ (m)" />
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--label)]">
                {fmt(metrics.grossHeadM, 1)} / {fmt(metrics.headNetM, 1)} / {fmt(metrics.usefulHeadM, 1)} m
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">
                <MathText text="Rendements $\eta_h \cdot \eta_m = \eta_g$" />
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--tint)]">
                {fmt(metrics.hydraulicEfficiencyPercent, 1)} × {fmt(metrics.mechanicalEfficiencyPercent, 1)} ={' '}
                {fmt(metrics.efficiencyPercent, 1)} %
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">
                <MathText text="Puissance nette $P_{\text{th}} = \rho g Q_v H_n$" />
              </span>
              <span className="font-mono font-bold text-[var(--water)]">
                {fmt(metrics.hydraulicPowerKw, 1)} kW
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">Pertes (hydrauliques + mécaniques)</span>
              <span className="font-mono text-amber-600 dark:text-amber-400">
                −{fmt(metrics.totalLossesKw, 1)} kW
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] font-semibold text-[var(--label)]">
                <MathText text="Puissance utile $P_u = \pi n M / 30$" />
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {fmt(metrics.shaftPowerKw, 1)} kW
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">
                <MathText text="Vitesse d’emballement $N_{\text{emb}}$" />
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--label)]">
                {fmt(metrics.runawaySpeedRpm, 0)} tr/min
              </span>
            </div>
            <div className="group-row">
              <span className="text-[13px] text-[var(--label-2)]">
                <MathText text="Rendement installation $\eta_{\text{inst}}$" />
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--label)]">
                {fmt(metrics.installEfficiencyPercent, 1)} %
              </span>
            </div>
          </div>

          {metrics.peltonDetails && (
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-xs space-y-1">
              <div className="font-semibold text-[var(--label)]">Cinématique Pelton (Grévesse pp. 163–169)</div>
              <div className="grid grid-cols-2 gap-1 font-mono text-xs text-[var(--label-2)]">
                <span>
                  <MathText text={`$v_3 = ${fmt(metrics.triangle.c1Ms, 1)}\\text{ m/s}$`} />
                </span>
                <span>
                  <MathText text={`$U_{\\text{opt}} = ${fmt(metrics.peltonDetails.uOptMs, 1)}\\text{ m/s}$`} />
                </span>
                <span>
                  <MathText text={`Section $S = ${fmt(metrics.peltonDetails.jetSectionCm2, 1)}\\text{ cm}^2$`} />
                </span>
                <span>
                  <MathText text={`$W = ${fmt(metrics.peltonDetails.specificWorkJKg, 0)}\\text{ J/kg}$`} />
                </span>
              </div>
            </div>
          )}

          {metrics.francisDetails && (
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-xs space-y-1">
              <div className="font-semibold text-[var(--label)]">
                Diffuseur Francis (Grévesse pp. 172–174)
              </div>
              <div className="grid grid-cols-2 gap-1 font-mono text-xs text-[var(--label-2)]">
                <span>
                  <MathText text={`$W_{2\\text{–}3} = ${fmt(metrics.francisDetails.draftTubeRecoveryJKg, 1)}\\text{ J/kg}$`} />
                </span>
                <span>
                  <MathText text={`$v_3 = ${fmt(metrics.francisDetails.diffuserExitVelMs, 2)}\\text{ m/s}$`} />
                </span>
                <span>
                  <MathText text={`$\\Delta p_{\\text{asp}} = ${fmt(metrics.francisDetails.suctionDepressionKpa, 1)}\\text{ kPa}$`} />
                </span>
                <span>
                  <MathText text={`$p_{2,\\text{abs}} = ${fmt(metrics.francisDetails.runnerExitAbsPressureKpa, 1)}\\text{ kPa}$`} />
                </span>
              </div>
            </div>
          )}
        </div>

        {metrics.type === 'pelton' ? (
          <div className="p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Jet libre atmosphérique (Pelton) :</strong>{' '}
              <MathText
                text={`angle de fuite $\\alpha = ${fmt(metrics.peltonDetails?.devAngleAlphaDeg ?? 7, 1)}^\\circ$ ($[5^\\circ ; 10^\\circ]$), sans cavitation à l’aspiration.`}
              />
            </div>
          </div>
        ) : metrics.cavitationSafe ? (
          <div className="p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">
                <MathText
                  text={`Cavitation maîtrisée : $\\sigma_{\\text{inst}} (${fmt(metrics.thomaSigmaPlant, 3)}) \\ge \\sigma_{\\text{crit}} (${fmt(metrics.thomaSigmaCritical, 3)})$`}
                />
              </div>
              <div>Marge de sécurité Thoma respectée à l’entrée du diffuseur (Df).</div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
            {metrics.thomaSigmaPlant < 0 ? (
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-semibold">
                <MathText
                  text={`Alerte cavitation Thoma : $\\sigma_{\\text{inst}} (${fmt(metrics.thomaSigmaPlant, 3)}) < \\sigma_{\\text{crit}} (${fmt(metrics.thomaSigmaCritical, 3)})$`}
                />
              </div>
              <div>
                <MathText text={'Abaissez la cote $H_{\\text{AV}}$ ($H_s$) sous le bief aval pour remonter $p_2$.'} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
