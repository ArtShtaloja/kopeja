import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import type { RangeDays } from './chartUtils';

interface Props {
  value: RangeDays;
  onChange: (days: RangeDays) => void;
  labels: Record<RangeDays, string>;
  ariaLabel: string;
}

/** 30 / 90 / 365 day switch used above the charts. */
export function RangeTabs({ value, onChange, labels, ariaLabel }: Props) {
  return (
    <div className="w-full sm:w-72">
      <SegmentedChoice
        aria-label={ariaLabel}
        columns="grid-cols-3"
        value={String(value)}
        onChange={(v) => onChange(Number(v) as RangeDays)}
        options={[
          { value: '30', label: labels[30] },
          { value: '90', label: labels[90] },
          { value: '365', label: labels[365] },
        ]}
      />
    </div>
  );
}
