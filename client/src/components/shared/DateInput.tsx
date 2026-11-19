import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatDate, parseDisplayDate, sq } from '@kopeja/shared';
import { Input } from '@/components/ui/input';

interface Props {
  id?: string;
  /** ISO "YYYY-MM-DD" or "" */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  max?: string;
  disabled?: boolean;
}

const toDisplay = (iso: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? formatDate(iso) : iso);

/** Masks typing as DD.MM.YYYY; the calendar button opens the phone's native date picker. */
export function DateInput({ id, value, onChange, onBlur, invalid, max, disabled }: Props) {
  const [text, setText] = useState(toDisplay(value));
  const pickerRef = useRef<HTMLInputElement>(null);

  // Keep the text in sync when the form value changes from outside (reset, picker, edit load).
  useEffect(() => {
    setText((prev) => (parseDisplayDate(prev) === value ? prev : toDisplay(value)));
  }, [value]);

  function handleType(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let masked = digits;
    if (digits.length > 4) masked = `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
    else if (digits.length > 2) masked = `${digits.slice(0, 2)}.${digits.slice(2)}`;
    setText(masked);
    if (masked === '') return onChange('');
    // A complete valid date becomes ISO; anything else is passed through so validation can flag it.
    onChange(parseDisplayDate(masked) ?? masked);
  }

  function openPicker() {
    const el = pickerRef.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder={sq.common.dateInput.placeholder}
        value={text}
        maxLength={10}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(e) => handleType(e.target.value)}
        onBlur={onBlur}
        className="pr-12"
      />
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        aria-label={sq.common.dateInput.openCalendar}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-forest-700 disabled:opacity-50"
      >
        <CalendarDays className="size-5" />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        max={max}
        value={/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="pointer-events-none absolute right-0 bottom-0 size-0 opacity-0"
      />
    </div>
  );
}
