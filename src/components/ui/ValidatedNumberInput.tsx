import { useEffect, useId, useState } from 'react';

export interface ValidatedNumberInputProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: number;
  onValidChange: (val: number) => void;
  onValidityChange?: (isValid: boolean, errorMessage: string | null) => void;
  unit?: string;
  min?: number;
  max?: number;
  strictlyPositive?: boolean;
  nonNegative?: boolean;
  step?: string | number;
  placeholder?: string;
  className?: string;
  errorClassName?: string;
}

function parseLocaleDecimal(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') return NaN;
  return Number(trimmed.replace(',', '.'));
}

export function validateFiniteBounds(
  raw: string,
  options: {
    label?: string;
    min?: number;
    max?: number;
    strictlyPositive?: boolean;
    nonNegative?: boolean;
    unit?: string;
  }
): { valid: true; value: number } | { valid: false; message: string } {
  const fieldLabel = options.label || 'Valeur';
  if (raw.trim() === '') {
    return { valid: false, message: `${fieldLabel} requise.` };
  }
  const num = parseLocaleDecimal(raw);
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return { valid: false, message: 'Nombre invalide.' };
  }
  const uSuffix = options.unit ? ` ${options.unit}` : '';
  if (options.strictlyPositive && num <= 0) {
    return { valid: false, message: `Doit être > 0${uSuffix}.` };
  }
  if (options.nonNegative && num < 0) {
    return { valid: false, message: `Ne peut pas être négatif.` };
  }
  if (options.min !== undefined && num < options.min) {
    return { valid: false, message: `Min ${options.min}${uSuffix}.` };
  }
  if (options.max !== undefined && num > options.max) {
    return { valid: false, message: `Max ${options.max}${uSuffix}.` };
  }
  return { valid: true, value: num };
}

export function ValidatedNumberInput({
  id,
  label,
  ariaLabel,
  value,
  onValidChange,
  onValidityChange,
  unit,
  min,
  max,
  strictlyPositive,
  nonNegative,
  step,
  placeholder,
  className = '',
  errorClassName = '',
}: ValidatedNumberInputProps) {
  const autoId = useId();
  const errorId = `${id || autoId}-err`;
  const [text, setText] = useState<string>(() => (Number.isFinite(value) ? String(value) : ''));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const currentParsed = parseLocaleDecimal(text);
    if (!Number.isFinite(value)) {
      if (text !== '') {
        setText('');
        setError('Nombre invalide.');
      }
      return;
    }
    if (!Number.isFinite(currentParsed) || Math.abs(currentParsed - value) > 1e-12) {
      setText(String(value));
      setError(null);
      onValidityChange?.(true, null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (raw: string) => {
    setText(raw);
    const check = validateFiniteBounds(raw, {
      label: label || ariaLabel,
      min,
      max,
      strictlyPositive,
      nonNegative,
      unit,
    });
    if (check.valid) {
      setError(null);
      onValidityChange?.(true, null);
      onValidChange(check.value);
    } else {
      setError(check.message);
      onValidityChange?.(false, check.message);
    }
  };

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <input
        id={id}
        type="text"
        inputMode="decimal"
        data-step={step}
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className={`${className} ${
          error ? 'border-[var(--warn)] ring-1 ring-[var(--warn)]/40' : ''
        }`}
      />
      {error && (
        <span
          id={errorId}
          role="alert"
          className={`text-xs font-medium text-[var(--warn)] text-right leading-tight ${errorClassName}`}
        >
          {error}
        </span>
      )}
    </div>
  );
}
