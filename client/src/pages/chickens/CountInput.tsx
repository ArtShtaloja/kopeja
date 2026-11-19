import { Input } from '@/components/ui/input';

interface Props {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
  invalid?: boolean;
  placeholder?: string;
}

/** Whole-number input (digits only). Empty is NaN so validation can say "Shkruani një numër". */
export function CountInput({ id, value, onChange, onBlur, invalid, placeholder }: Props) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={Number.isFinite(value) ? String(value) : ''}
      aria-invalid={invalid || undefined}
      onBlur={onBlur}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 7);
        onChange(digits === '' ? Number.NaN : Number(digits));
      }}
    />
  );
}
