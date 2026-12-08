import { motion } from 'motion/react';
import { MathText } from '../../components/scientific/MathFormula';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';

const STREAM_PARTICLES = [
  { id: 'p1', laneY: 20, radialFactor: 1.28, phase: 0, waveAmp: 4.5, radius: 2.3 },
  { id: 'p2', laneY: 20, radialFactor: 1.28, phase: 0.5, waveAmp: -4, radius: 2.1 },
  { id: 'p3', laneY: 34, radialFactor: 0.9, phase: 0.12, waveAmp: 5.5, radius: 2.8 },
  { id: 'p4', laneY: 34, radialFactor: 0.9, phase: 0.45, waveAmp: -5, radius: 2.6 },
  { id: 'p5', laneY: 34, radialFactor: 0.9, phase: 0.78, waveAmp: 4.5, radius: 2.7 },
  { id: 'p6', laneY: 48, radialFactor: 0.9, phase: 0.25, waveAmp: -5.5, radius: 2.8 },
  { id: 'p7', laneY: 48, radialFactor: 0.9, phase: 0.6, waveAmp: 5, radius: 2.6 },
  { id: 'p8', laneY: 48, radialFactor: 0.9, phase: 0.9, waveAmp: -4, radius: 2.7 },
  { id: 'p9', laneY: 62, radialFactor: 1.28, phase: 0.3, waveAmp: 4, radius: 2.2 },
  { id: 'p10', laneY: 62, radialFactor: 1.28, phase: 0.72, waveAmp: -4.5, radius: 2.3 },
];

interface DashboardLiveSimSectionProps {
  liveSim: {
    fVal: number;
    reVal: number;
    vVal: number;
    hfPer100m: number;
    regime: string;
    baseDurationSec: number;
  };
  simFluidId: string;
  onChangeSimFluidId: (id: string) => void;
  simRoughnessId: string;
  onChangeSimRoughnessId: (id: string) => void;
  simDiameterMm: number;
  onChangeSimDiameterMm: (val: number) => void;
  simFlowLs: number;
  onChangeSimFlowLs: (val: number) => void;
  useFrenchComma: boolean;
  prefersReducedMotion: boolean | null;
  fmt: (v: number, d?: number) => string;
}

export function DashboardLiveSimSection({
  liveSim,
  simFluidId,
  onChangeSimFluidId,
  simRoughnessId,
  onChangeSimRoughnessId,
  simDiameterMm,
  onChangeSimDiameterMm,
  simFlowLs,
  onChangeSimFlowLs,
  useFrenchComma,
  prefersReducedMotion,
  fmt,
}: DashboardLiveSimSectionProps) {
  return (
    <section
      aria-label="Débit vivant — Simulateur hydraulique en direct"
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-[16px] overflow-hidden"
    >
      {/* Top Hero Readout + Live Telemetry */}
      <div className="p-5 sm:p-6 border-b border-[var(--separator)] flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--label-2)]">
            <span className="w-2 h-2 rounded-full bg-[var(--water)]" aria-hidden="true" />
            <span>Débit vivant · Darcy–Weisbach &amp; Colebrook–White (100 m)</span>
          </div>
          <div className="flex items-baseline gap-3 flex-wrap pt-1">
            <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-[var(--water)]">
              {fmt(liveSim.vVal, 2)}
            </span>
            <span className="text-xl font-mono text-[var(--label-2)]">m/s</span>
            <span className="text-[15px] font-medium text-[var(--label)]">
              · Régime {liveSim.regime.toLowerCase()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 font-mono tabular-nums shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--separator)]">
          <div>
            <div className="font-sans text-[12px] text-[var(--label-2)]">
              <MathText text={"Reynolds $Re$"} />
            </div>
            <div className="text-[19px] font-bold text-[var(--label)]">
              {Math.round(liveSim.reVal).toLocaleString('fr-FR')}
            </div>
          </div>
          <div>
            <div className="font-sans text-[12px] text-[var(--label-2)]">
              <MathText text={"Moody $f$"} />
            </div>
            <div className="text-[19px] font-bold text-[var(--label)]">
              {fmt(liveSim.fVal, 4)}
            </div>
          </div>
          <div>
            <div className="font-sans text-[12px] text-[var(--label-2)]">Perte 100 m</div>
            <div className="text-[19px] font-bold text-[var(--water)]">
              {fmt(liveSim.hfPer100m, 2)} <span className="text-[13px] font-normal">mCE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Motion Conduit */}
      <div className="px-4 sm:px-6 py-5 bg-[var(--surface-2)] border-b border-[var(--separator)]">
        <svg
          viewBox="0 0 400 82"
          className="w-full h-24 block"
          role="img"
          aria-label={`Écoulement ${liveSim.regime.toLowerCase()} à ${fmt(liveSim.vVal, 2)} mètres par seconde, Reynolds ${Math.round(liveSim.reVal)}`}
        >
          <rect
            x="4"
            y="10"
            width="392"
            height="62"
            rx="10"
            fill="var(--surface)"
            stroke="var(--separator)"
            strokeWidth="1.2"
          />
          <line x1="6" y1="12" x2="394" y2="12" stroke="var(--separator)" strokeWidth="1" />
          <line x1="6" y1="70" x2="394" y2="70" stroke="var(--separator)" strokeWidth="1" />

          {liveSim.regime === 'Laminaire' ? (
            <path
              d="M 18 14 Q 44 41 18 68"
              fill="none"
              stroke="var(--water)"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
          ) : (
            <path
              d="M 18 14 L 30 22 L 32 60 L 18 68"
              fill="none"
              stroke="var(--water)"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
          )}

          {liveSim.regime === 'Laminaire' ? (
            <>
              {[20, 34, 48, 62].map((yPos) => (
                <line
                  key={yPos}
                  x1="14"
                  y1={yPos}
                  x2="386"
                  y2={yPos}
                  stroke="var(--water)"
                  strokeOpacity="0.24"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                />
              ))}
            </>
          ) : (
            <>
              {[20, 34, 48, 62].map((yPos, idx) => {
                const amp = liveSim.regime === 'Transition' ? 2.5 : 5;
                const sign = idx % 2 === 0 ? 1 : -1;
                const d = `M 14 ${yPos} Q 54 ${yPos + amp * sign} 94 ${yPos} T 174 ${yPos} T 254 ${yPos} T 334 ${yPos} L 386 ${yPos}`;
                return (
                  <motion.path
                    key={yPos}
                    d={d}
                    fill="none"
                    stroke="var(--water)"
                    strokeOpacity={liveSim.regime === 'Transition' ? 0.3 : 0.36}
                    strokeWidth="1.3"
                    strokeDasharray="8 6"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { strokeDashoffset: [28, 0] }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : {
                            duration: Math.max(0.28, liveSim.baseDurationSec * 0.45),
                            repeat: Infinity,
                            ease: 'linear',
                          }
                    }
                  />
                );
              })}
            </>
          )}

          {STREAM_PARTICLES.map((pt) => {
            const isLaminar = liveSim.regime === 'Laminaire';
            const particleDuration = isLaminar
              ? liveSim.baseDurationSec * pt.radialFactor
              : liveSim.baseDurationSec;
            const staticX = 28 + pt.phase * 344;

            if (prefersReducedMotion) {
              return (
                <circle
                  key={pt.id}
                  cx={staticX}
                  cy={pt.laneY}
                  r={pt.radius}
                  fill="var(--water)"
                />
              );
            }

            const yKeyframes = isLaminar
              ? pt.laneY
              : [
                  pt.laneY,
                  pt.laneY + pt.waveAmp * (liveSim.regime === 'Transition' ? 0.45 : 1),
                  pt.laneY - pt.waveAmp * (liveSim.regime === 'Transition' ? 0.45 : 0.85),
                  pt.laneY,
                ];

            return (
              <motion.circle
                key={`${pt.id}-${liveSim.regime}-${liveSim.baseDurationSec.toFixed(2)}`}
                r={pt.radius}
                fill="var(--water)"
                initial={{ cx: 14, cy: pt.laneY, opacity: 0 }}
                animate={{
                  cx: [14, 386],
                  cy: yKeyframes,
                  opacity: [0, 1, 1, 0],
                }}
                transition={{
                  duration: particleDuration,
                  repeat: Infinity,
                  ease: 'linear',
                  delay: -pt.phase * particleDuration,
                  times: [0, 0.08, 0.92, 1],
                }}
              />
            );
          })}
        </svg>
      </div>

      {/* Interactive Conduit Controls in Grouped Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--separator)]">
        <div className="lg:col-span-6 divide-y divide-[var(--separator)]">
          <div className="group-row">
            <label htmlFor="sim-fluid" className="text-[15px] font-medium text-[var(--label)]">
              Fluide
            </label>
            <select
              id="sim-fluid"
              value={simFluidId}
              onChange={(e) => onChangeSimFluidId(e.target.value)}
              className="min-h-[44px] max-w-[230px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              {FLUID_PRESETS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div className="group-row">
            <label htmlFor="sim-roughness" className="text-[15px] font-medium text-[var(--label)]">
              Matériau
            </label>
            <select
              id="sim-roughness"
              value={simRoughnessId}
              onChange={(e) => onChangeSimRoughnessId(e.target.value)}
              className="min-h-[44px] max-w-[230px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              {ROUGHNESS_PRESETS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.material}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-6 divide-y divide-[var(--separator)]">
          <div className="px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sim-diameter" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Diamètre intérieur $D$"} />
              </label>
              <span className="font-mono tabular-nums text-[16px] font-semibold text-[var(--tint)]">
                {simDiameterMm} mm
              </span>
            </div>
            <input
              id="sim-diameter"
              type="range"
              min={25}
              max={300}
              step={5}
              value={simDiameterMm}
              onChange={(e) => onChangeSimDiameterMm(Number(e.target.value))}
              className="w-full min-h-[28px] accent-[var(--water)] cursor-pointer"
            />
          </div>

          <div className="px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sim-flow" className="text-[15px] font-medium text-[var(--label)]">
                <MathText text={"Débit volumique $Q$"} />
              </label>
              <span className="font-mono tabular-nums text-[16px] font-semibold text-[var(--tint)]">
                {simFlowLs.toFixed(1).replace('.', useFrenchComma ? ',' : '.')} L/s
              </span>
            </div>
            <input
              id="sim-flow"
              type="range"
              min={1}
              max={60}
              step={0.5}
              value={simFlowLs}
              onChange={(e) => onChangeSimFlowLs(Number(e.target.value))}
              className="w-full min-h-[28px] accent-[var(--water)] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
