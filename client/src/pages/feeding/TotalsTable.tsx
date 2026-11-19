import { sq, type FeedingOverviewDTO } from '@kopeja/shared';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fmtKg, fmtPrice } from './feedingUtils';

const t = sq.feeding.totals;

const money = (n: number | null) => (n === null ? '—' : fmtPrice(n));

/** Estimated feed the whole farm needs per day / month (active animals that have a plan). */
export function TotalsTable({ overview }: { overview: FeedingOverviewDTO }) {
  const rows = overview.totals;
  const sumDay = rows.reduce((s, r) => s + r.kgPerDay, 0);
  const sumMonth = rows.reduce((s, r) => s + r.kgPerMonth, 0);

  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">{t.empty}</p>;
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-3xl border bg-card shadow-soft md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              <TableHead>{t.feed}</TableHead>
              <TableHead className="text-right">{t.kgDay}</TableHead>
              <TableHead className="text-right">{t.kgMonth}</TableHead>
              <TableHead className="text-right">{t.costDay}</TableHead>
              <TableHead className="text-right">{t.costMonth}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.feedTypeId}>
                <TableCell className="font-medium">{r.feedTypeName}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtKg(r.kgPerDay)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtKg(r.kgPerMonth)}</TableCell>
                <TableCell className="text-right tabular-nums">{money(r.costPerDay)}</TableCell>
                <TableCell className="text-right tabular-nums">{money(r.costPerMonth)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">{t.total}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{fmtKg(sumDay)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{fmtKg(sumMonth)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{money(overview.dailyCost)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{money(overview.monthlyCost)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      {/* Phone */}
      <ul className="space-y-2.5 md:hidden">
        {rows.map((r) => (
          <li key={r.feedTypeId} className="rounded-2xl border bg-card p-3.5 shadow-soft">
            <p className="font-heading text-lg font-semibold text-forest-900">{r.feedTypeName}</p>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{t.kgDay}</dt>
              <dd className="text-right font-semibold tabular-nums">{fmtKg(r.kgPerDay)}</dd>
              <dt className="text-muted-foreground">{t.kgMonth}</dt>
              <dd className="text-right font-semibold tabular-nums">{fmtKg(r.kgPerMonth)}</dd>
              <dt className="text-muted-foreground">{t.costMonth}</dt>
              <dd className="text-right font-semibold tabular-nums">{money(r.costPerMonth)}</dd>
            </dl>
          </li>
        ))}
        <li className="rounded-2xl bg-forest-900 p-3.5 text-cream-100">
          <p className="font-heading text-lg font-semibold">{t.total}</p>
          <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-cream-200/80">{t.kgDay}</dt>
            <dd className="text-right font-semibold tabular-nums">{fmtKg(sumDay)}</dd>
            <dt className="text-cream-200/80">{t.costMonth}</dt>
            <dd className="text-right font-semibold tabular-nums">{money(overview.monthlyCost)}</dd>
          </dl>
        </li>
      </ul>
    </>
  );
}
