import { ChevronLeft, ChevronRight } from 'lucide-react';

interface RangeWithSteppersProps {
  id?: string;
  ariaLabel?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
  accentClassName?: string;
  className?: string;
  compact?: boolean;
}

function getStepDecimals(step: number): number {
  const s = step.toString().toLowerCase();
  if (s.includes('e-')) {
    const exp = Number(s.split('e-')[1]);
    return Number.isFinite(exp) ? exp : 2;
  }
  const dotIdx = s.indexOf('.');
  return dotIdx >= 0 ? s.length - dotIdx - 1 : 0;
}

function snapAndClamp(val: number, min: number, max: number, step: number): number {
  const clamped = Math.max(min, Math.min(max, val));
  const decimals = getStepDecimals(step);
  return Number(clamped.toFixed(decimals));
}

export function RangeWithSteppers({
  id,
  ariaLabel,
  min,
  max,
  step = 1,
  value,
  onChange,
  disabled = false,
  accentClassName = 'accent-[#0066CC] dark:accent-[var(--tint)]',
  className = '',
  compact = false,
}: RangeWithSteppersProps) {
  const btnSize = compact ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg';
  const iconSize = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';

  const handleStep = (direction: -1 | 1) => {
    if (disabled) return;
    const next = snapAndClamp(value + direction * step, min, max, step);
    if (next !== value) {
      onChange(next);
    }
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => handleStep(-1)}
        disabled={disabled || value <= min + 1e-12}
        aria-label={ariaLabel ? `Diminuer ${ariaLabel}` : 'Diminuer la valeur'}
        title="Diminuer"
        className={`press shrink-0 ${btnSize} inline-flex items-center justify-center border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] hover:border-[var(--tint)] hover:text-[var(--tint)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer`}
      >
        <ChevronLeft className={iconSize} aria-hidden="true" />
      </button>

      <input
        id={id}
        aria-label={ariaLabel}
        type="range"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`flex-1 min-w-[60px] cursor-pointer disabled:opacity-50 ${accentClassName}`}
      />

      <button
        type="button"
        onClick={() => handleStep(1)}
        disabled={disabled || value >= max - 1e-12}
        aria-label={ariaLabel ? `Augmenter ${ariaLabel}` : 'Augmenter la valeur'}
        title="Augmenter"
        className={`press shrink-0 ${btnSize} inline-flex items-center justify-center border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] hover:border-[var(--tint)] hover:text-[var(--tint)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer`}
      >
        <ChevronRight className={iconSize} aria-hidden="true" />
      </button>
    </div>
  );
}
