import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, isValidIsoDate, todayIso } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';

interface Props {
  date: string;
  onChange: (iso: string) => void;
  label: string;
  prevLabel: string;
  nextLabel: string;
}

/** Date with ◀ ▶ day buttons for the fast entry screens (never allows future days). */
export function DayPicker({ date, onChange, label, prevLabel, nextLabel }: Props) {
  const today = todayIso();
  return (
    <div className="flex items-end gap-2">
      <Button type="button" variant="outline" size="icon" aria-label={prevLabel} onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeft />
      </Button>
      <FormField label={label} htmlFor="entry-date" className="flex-1">
        <DateInput
          id="entry-date"
          value={date}
          max={today}
          onChange={(v) => {
            if (isValidIsoDate(v) && v <= today) onChange(v);
          }}
        />
      </FormField>
      <Button type="button" variant="outline" size="icon" aria-label={nextLabel} disabled={date >= today} onClick={() => onChange(addDays(date, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}
