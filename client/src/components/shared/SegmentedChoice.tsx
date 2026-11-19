interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  value: T | '';
  onChange: (value: T) => void;
  options: Option<T>[];
  disabled?: boolean;
  'aria-label'?: string;
  /** Tailwind grid-cols class, e.g. "grid-cols-2 sm:grid-cols-4" */
  columns?: string;
  invalid?: boolean;
}

/** Big touch-friendly radio buttons, used instead of small dropdowns for 2-4 choices. */
export function SegmentedChoice<T extends string>({
  value,
  onChange,
  options,
  disabled,
  columns = 'grid-cols-2',
  invalid,
  ...rest
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={rest['aria-label']}
      aria-invalid={invalid || undefined}
      className={`grid gap-2 ${columns} ${disabled ? 'opacity-60' : ''}`}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed ${
              selected
                ? 'border-forest-600 bg-forest-50 text-forest-800 shadow-soft ring-1 ring-forest-600'
                : 'border-input bg-card text-foreground/80 hover:border-forest-300 hover:bg-forest-50/50'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
