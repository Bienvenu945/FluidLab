import React from 'react';

interface LiquidFillLoaderProps {
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Hydraulic vessel liquid-fill loader tailored for FLUIDLAB.
 */
export function LiquidFillLoader({
  label = 'Chargement…',
  sublabel,
  size = 'md',
}: LiquidFillLoaderProps) {
  const dim = size === 'sm' ? 40 : size === 'lg' ? 68 : 54;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 text-center"
    >
      <div
        style={{ width: dim, height: dim }}
        className="relative rounded-full border border-cyan-500/40 bg-slate-950/90 dark:bg-slate-900 overflow-hidden shadow-[inset_0_0_14px_rgba(6,182,212,0.22)]"
      >
        <div className="fluid-liquid-wave absolute inset-x-[-50%] bottom-0 h-[135%] bg-gradient-to-t from-cyan-500 via-sky-400/90 to-cyan-300/80 opacity-85" />
        <div className="fluid-liquid-wave-slow absolute inset-x-[-50%] bottom-0 h-[130%] bg-sky-500/45" />
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/15 pointer-events-none"
        />
      </div>
      {label && (
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-[var(--label)]">{label}</p>
          {sublabel && <p className="text-xs text-[var(--label-2)]">{sublabel}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * Dual-ring precision engineering orbit loader for WebGL / 3D CAD initialization.
 */
export function OrbitLoader({ label = 'Initialisation de la scène 3D…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 text-center"
    >
      <div className="relative w-12 h-12 flex items-center justify-center" aria-hidden="true">
        <span className="fluid-pulse-ring absolute inset-0 rounded-full border border-cyan-400/35" />
        <span className="fluid-orbit-ring absolute inset-1 rounded-full border-2 border-transparent border-t-cyan-400 border-r-cyan-400/50" />
        <span className="w-2.5 h-2.5 rounded-[2px] border border-cyan-400 rotate-45" />
      </div>
      <p className="text-[13px] font-medium text-slate-300">{label}</p>
    </div>
  );
}

/**
 * Calibrated linear progress bar (determinate 0-100 or indeterminate sweep).
 */
export function PercentBar({
  value,
  label,
  className = '',
}: {
  value?: number;
  label?: string;
  className?: string;
}) {
  const isDeterminate = typeof value === 'number' && Number.isFinite(value);
  const clamped = isDeterminate ? Math.max(0, Math.min(100, value)) : 0;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || isDeterminate) && (
        <div className="flex items-center justify-between text-xs text-[var(--label-2)]">
          <span>{label || 'Progression'}</span>
          {isDeterminate && (
            <span className="font-mono tabular-nums font-semibold text-[var(--label)]">
              {Math.round(clamped)} %
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isDeterminate ? Math.round(clamped) : undefined}
        className="relative h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
      >
        {isDeterminate ? (
          <div
            style={{ transform: `scaleX(${clamped / 100})` }}
            className="h-full w-full origin-left rounded-full bg-[var(--tint)] transition-transform duration-300 ease-out"
          />
        ) : (
          <div className="fluid-indeterminate-bar h-full w-1/2 rounded-full bg-[var(--tint)]" />
        )}
      </div>
    </div>
  );
}

/**
 * Shimmering workspace skeleton for lazy-loaded engineering views.
 */
export function ModuleSkeletonFallback({
  label = 'Chargement du module d’ingénierie…',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[20px] border border-[var(--separator)] bg-[var(--surface)] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="skeleton-shimmer h-6 w-56 rounded-[8px]" />
          <div className="skeleton-shimmer h-4 w-80 max-w-full rounded-[6px]" />
        </div>
        <LiquidFillLoader size="sm" label="" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3 p-4 rounded-[14px] border border-[var(--separator)]">
          <div className="skeleton-shimmer h-4 w-36 rounded-[6px]" />
          <div className="skeleton-shimmer h-11 w-full rounded-[8px]" />
          <div className="skeleton-shimmer h-11 w-full rounded-[8px]" />
          <div className="skeleton-shimmer h-11 w-2/3 rounded-[8px]" />
        </div>
        <div className="lg:col-span-7 space-y-3 p-4 rounded-[14px] border border-[var(--separator)]">
          <div className="skeleton-shimmer h-10 w-44 rounded-[8px]" />
          <div className="skeleton-shimmer h-44 w-full rounded-[10px]" />
        </div>
      </div>

      <p className="text-xs font-medium text-[var(--label-2)] text-center">{label}</p>
    </div>
  );
}
