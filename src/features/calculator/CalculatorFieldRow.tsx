import { getUnitsForQuantity } from '../../physics/units/units';
import { MathText, stripMathDelimiters } from '../../components/scientific/MathFormula';

type QuantityKind = Parameters<typeof getUnitsForQuantity>[0];
type EnterKeyHint = 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';

interface CalculatorNumberUnitRowProps {
  id: string;
  label: string;
  value: string;
  onChangeValue: (val: string) => void;
  unitValue: string;
  onChangeUnit: (unit: string) => void;
  quantity: QuantityKind;
  enterKeyHint?: EnterKeyHint;
}

export function CalculatorNumberUnitRow({
  id,
  label,
  value,
  onChangeValue,
  unitValue,
  onChangeUnit,
  quantity,
  enterKeyHint = 'next',
}: CalculatorNumberUnitRowProps) {
  const units = getUnitsForQuantity(quantity);

  return (
    <div className="group-row flex-wrap sm:flex-nowrap py-1.5">
      <label
        htmlFor={id}
        className="text-[15px] font-medium text-[var(--label)] min-w-0 flex-1 pr-2"
      >
        <MathText text={label} />
      </label>
      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChangeValue(e.target.value)}
          className="w-24 sm:w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg bg-[var(--surface-2)] text-[var(--label)] border border-[var(--separator)] focus:outline-none focus:border-[var(--tint)]"
        />
        <select
          aria-label={`Unité pour ${stripMathDelimiters(label)}`}
          value={unitValue}
          onChange={(e) => onChangeUnit(e.target.value)}
          className="min-h-[44px] px-2 text-[17px] sm:text-[15px] font-mono rounded-lg bg-[var(--surface-2)] text-[var(--label)] border border-[var(--separator)] focus:outline-none focus:border-[var(--tint)] cursor-pointer"
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.symbol}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface CalculatorNumberRowProps {
  id: string;
  label: string;
  unitHint?: string;
  value: string;
  onChangeValue: (val: string) => void;
  enterKeyHint?: EnterKeyHint;
}

export function CalculatorNumberRow({
  id,
  label,
  unitHint,
  value,
  onChangeValue,
  enterKeyHint = 'next',
}: CalculatorNumberRowProps) {
  return (
    <div className="group-row py-1.5">
      <label
        htmlFor={id}
        className="text-[15px] font-medium text-[var(--label)] min-w-0 flex-1 pr-2"
      >
        <MathText text={label} />
      </label>
      <div className="flex items-center gap-2 shrink-0">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChangeValue(e.target.value)}
          className="w-28 sm:w-32 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg bg-[var(--surface-2)] text-[var(--label)] border border-[var(--separator)] focus:outline-none focus:border-[var(--tint)]"
        />
        {unitHint && (
          <span className="text-[14px] font-mono text-[var(--label-2)] min-w-[24px]">
            {unitHint}
          </span>
        )}
      </div>
    </div>
  );
}

interface CalculatorSelectRowProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
}

export function CalculatorSelectRow({
  id,
  label,
  value,
  onChange,
  placeholder,
  options,
}: CalculatorSelectRowProps) {
  return (
    <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
      <label
        htmlFor={id}
        className="text-[15px] font-medium text-[var(--label)] shrink-0"
      >
        <MathText text={label} />
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full sm:w-auto sm:max-w-[260px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg bg-[var(--surface-2)] text-[var(--label)] border border-[var(--separator)] focus:outline-none focus:border-[var(--tint)] cursor-pointer"
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
