import { memo, useEffect, useState } from 'react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

export interface PickRow {
  id: number;
  primary: string;
  mono?: boolean;
  secondary: string;
  /** Shown as a small badge when the animal is not active. */
  inactiveLabel?: string | null;
}

interface Props {
  rows: PickRow[];
  selected: ReadonlySet<number>;
  onToggle: (id: number) => void;
  /** Changing this goes back to the first 100 rows (filters changed). */
  resetKey: string;
}

const PAGE = 100;

const Row = memo(function Row({ row, checked, onToggle }: { row: PickRow; checked: boolean; onToggle: (id: number) => void }) {
  return (
    <li>
      <label
        className={`flex min-h-12 cursor-pointer items-center gap-3 border-b px-3 py-2 last:border-b-0 ${
          checked ? 'bg-forest-50/60' : 'hover:bg-muted/40'
        }`}
      >
        <Checkbox checked={checked} onCheckedChange={() => onToggle(row.id)} className="size-5" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className={`truncate text-sm font-semibold ${row.mono ? 'font-mono' : ''}`}>{row.primary}</span>
            {row.inactiveLabel && (
              <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[0.7rem] font-semibold text-stone-700">{row.inactiveLabel}</span>
            )}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{row.secondary}</span>
        </span>
      </label>
    </li>
  );
});

/** Checkbox list of animals, 100 rows at a time ("Shfaq më shumë"), so 1,000+ animals stay quick. */
export function SelectionList({ rows, selected, onToggle, resetKey }: Props) {
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [resetKey]);
  const shown = rows.slice(0, limit);

  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{sq.print.list.none}</p>;
  }
  return (
    <div>
      <ul className="max-h-[26rem] overflow-y-auto rounded-2xl border bg-card">
        {shown.map((row) => (
          <Row key={row.id} row={row} checked={selected.has(row.id)} onToggle={onToggle} />
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{sq.print.list.showing(shown.length, rows.length)}</p>
        {rows.length > limit && (
          <Button type="button" variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
            {sq.print.list.showMore(rows.length - limit)}
          </Button>
        )}
      </div>
    </div>
  );
}
