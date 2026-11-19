import { useEffect, useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { parseDecimal, toInput } from './milkUtils';

interface Props extends Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> {
  /** null = empty, NaN = text that is not a number (validation reports it). */
  value: number | null;
  onChange: (value: number | null) => void;
}

/** Text field for numbers with a decimal comma: the person types "585,5", the form gets 585.5. */
export function DecimalInput({ value, onChange, ...rest }: Props) {
  const [text, setText] = useState(Number.isNaN(value) ? '' : toInput(value));
  useEffect(() => {
    // Keep the text when it already means `value`; otherwise (form reset / edit load) show the new value.
    setText((prev) => {
      const parsed = parseDecimal(prev);
      const same = parsed === value || (Number.isNaN(parsed) && Number.isNaN(value));
      return same ? prev : Number.isNaN(value) ? '' : toInput(value);
    });
  }, [value]);
  return (
    <Input
      {...rest}
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseDecimal(e.target.value));
      }}
    />
  );
}
