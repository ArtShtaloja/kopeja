import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';

interface Props {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
  invalid?: boolean;
  placeholder?: string;
  /** Text shown at the right edge of the field (e.g. "kg"). */
  suffix?: string;
  'aria-label'?: string;
  maxDecimals?: number;
}

const format = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '');
const parse = (t: string) => (t.trim() === '' ? Number.NaN : Number(t.replace(',', '.')));

/**
 * Decimal number input that accepts a comma or a dot ("0,115"). Keeps what the person typed while they
 * type, and reports NaN when empty so validation can say "Shkruani sasinë".
 */
export function DecimalInput({ id, value, onChange, onBlur, invalid, placeholder, suffix, maxDecimals = 3, ...rest }: Props) {
  const [text, setText] = useState(format(value));

  // Follow outside changes (form reset / editing a different row) but never fight the person typing.
  useEffect(() => {
    setText((prev) => {
      const parsed = parse(prev);
      const same = Number.isNaN(parsed) ? Number.isNaN(value) : parsed === value;
      return same ? prev : format(value);
    });
  }, [value]);

  const pattern = new RegExp(`^\\d*([.,]\\d{0,${maxDecimals}})?$`);

  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        aria-label={rest['aria-label']}
        aria-invalid={invalid || undefined}
        className={suffix ? 'pr-14' : undefined}
        onBlur={onBlur}
        onChange={(e) => {
          const t = e.target.value;
          if (!pattern.test(t)) return;
          setText(t);
          onChange(parse(t));
        }}
      />
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}
