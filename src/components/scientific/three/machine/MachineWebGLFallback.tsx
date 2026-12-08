import { AlertTriangle, RefreshCw } from 'lucide-react';

interface MachineWebGLFallbackProps {
  title: string;
  reason?: string;
  height: number;
  onRetry?: () => void;
}

/**
 * Displays a crisp scientific 2D cross-section fallback and clear French diagnostic
 * whenever WebGL initialization fails or the GPU context is lost.
 */
export function MachineWebGLFallback({
  title,
  reason,
  height,
  onRetry,
}: MachineWebGLFallbackProps) {
  return (
    <div
      style={{ minHeight: height }}
      className="w-full h-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4"
      role="alert"
    >
      <svg
        viewBox="0 0 280 150"
        className="w-60 h-32 text-sky-400"
        aria-hidden="true"
      >
        <rect x="20" y="108" width="240" height="12" rx="3" fill="currentColor" opacity="0.22" />
        <rect x="165" y="48" width="70" height="52" rx="6" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.6" />
        <line x1="95" y1="74" x2="165" y2="74" stroke="currentColor" strokeWidth="5" opacity="0.7" />
        <circle cx="80" cy="74" r="34" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="80" cy="74" r="14" fill="currentColor" opacity="0.25" stroke="currentColor" strokeWidth="2" />
        <path d="M80 60 Q98 54 108 66 M80 88 Q62 94 52 82 M66 74 Q60 56 72 46 M94 74 Q100 92 88 102" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M108 40 L108 16 L124 16 L124 62" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <line x1="18" y1="74" x2="46" y2="74" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 3" />
        <line x1="116" y1="14" x2="116" y2="2" stroke="#10b981" strokeWidth="2.5" />
      </svg>

      <div className="max-w-md space-y-1.5">
        <div className="inline-flex items-center gap-2 text-amber-400 text-[13px] font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Contexte WebGL indisponible — {title}</span>
        </div>
        <p className="text-[12px] text-slate-300 leading-relaxed">
          {reason ||
            'Le rendu 3D matériel ou logiciel a été suspendu par le navigateur. Les calculs physiques et courbes 2D restent pleinement actifs.'}
        </p>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[40px] px-3.5 text-[12px] font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Réinitialiser le moteur 3D</span>
        </button>
      )}
    </div>
  );
}
