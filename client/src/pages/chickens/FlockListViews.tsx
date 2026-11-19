import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Bird, MapPin } from 'lucide-react';
import {
  FLOCK_PURPOSE_LABELS,
  formatDate,
  formatNumber,
  sq,
  type FlockDTO,
  type FlockSortField,
} from '@kopeja/shared';
import { FlockStatusBadge } from '@/components/shared/badges';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { flockPhotoUrl } from '@/lib/queries';

/** Shown when every bird of a flock is gone: such flocks are treated as inactive in the work lists. */
function NoBirdsBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 ${className}`}
    >
      {sq.flocks.table.noBirds}
    </span>
  );
}

const thumb = (f: FlockDTO) => (f.hasPhoto ? flockPhotoUrl(f.id, true) : null);
const subtitle = (f: FlockDTO) => [f.breed, FLOCK_PURPOSE_LABELS[f.purpose]].filter(Boolean).join(' · ');

/** Phone layout: one tappable card per flock with the live bird count on the right. */
export function FlockCards({ items }: { items: FlockDTO[] }) {
  return (
    <ul className="space-y-3 md:hidden">
      {items.map((f) => (
        <li key={f.id}>
          <Link
            to={`/pulat/${f.id}`}
            className="flex items-center gap-3.5 rounded-2xl border bg-card p-3.5 shadow-soft transition-shadow hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <PhotoThumb src={thumb(f)} alt="" Fallback={Bird} className="size-16" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-lg font-semibold text-forest-900">{f.name}</p>
              <p className="truncate text-sm text-muted-foreground">{subtitle(f) || '—'}</p>
              {f.locationName && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" />
                  <span className="truncate">{f.locationName}</span>
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 text-right">
              <p className="font-heading text-2xl leading-none font-semibold text-forest-800">{formatNumber(f.currentCount)}</p>
              <p className="text-xs text-muted-foreground">{sq.flocks.table.outOf(formatNumber(f.startingCount))}</p>
              {f.currentCount === 0 && <NoBirdsBadge />}
              {f.status === 'ARCHIVED' && <FlockStatusBadge status={f.status} />}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

interface TableProps {
  items: FlockDTO[];
  sort: FlockSortField;
  order: 'asc' | 'desc';
  onSort: (field: FlockSortField) => void;
}

function SortHead({
  label,
  field,
  sort,
  order,
  onSort,
  className = '',
}: {
  label: string;
  field: FlockSortField;
  sort: FlockSortField;
  order: 'asc' | 'desc';
  onSort: (f: FlockSortField) => void;
  className?: string;
}) {
  const active = sort === field;
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className} aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md font-semibold transition-colors hover:text-forest-800 ${
          active ? 'text-forest-800' : ''
        }`}
      >
        {label}
        <Icon className="size-3.5" />
      </button>
    </TableHead>
  );
}

/** Desktop layout: a clean table; the whole row opens the flock. */
export function FlockTable({ items, sort, order, onSort }: TableProps) {
  const navigate = useNavigate();
  return (
    <div className="hidden overflow-hidden rounded-3xl border bg-card shadow-soft md:block">
      <Table>
        <TableHeader>
          <TableRow className="bg-cream-100 hover:bg-cream-100">
            <SortHead label={sq.flocks.table.flock} field="name" sort={sort} order={order} onSort={onSort} className="pl-5" />
            <TableHead>{sq.flocks.table.purpose}</TableHead>
            <SortHead label={sq.flocks.table.currentCount} field="currentCount" sort={sort} order={order} onSort={onSort} />
            <TableHead>{sq.flocks.table.location}</TableHead>
            <SortHead label={sq.flocks.table.acquired} field="acquiredDate" sort={sort} order={order} onSort={onSort} />
            <TableHead className="pr-5">{sq.flocks.table.status}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((f) => (
            <TableRow key={f.id} className="cursor-pointer" onClick={() => navigate(`/pulat/${f.id}`)}>
              <TableCell className="py-3 pl-5">
                <Link
                  to={`/pulat/${f.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-3 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <PhotoThumb src={thumb(f)} alt="" Fallback={Bird} className="size-12" />
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-base font-semibold text-forest-900">{f.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{f.breed || sq.flocks.table.noBreed}</span>
                  </span>
                </Link>
              </TableCell>
              <TableCell>{FLOCK_PURPOSE_LABELS[f.purpose]}</TableCell>
              <TableCell>
                <span className="font-heading text-lg font-semibold text-forest-800">{formatNumber(f.currentCount)}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">{sq.flocks.table.outOf(formatNumber(f.startingCount))}</span>
                {f.currentCount === 0 && <NoBirdsBadge className="ml-2" />}
              </TableCell>
              <TableCell>{f.locationName ?? '—'}</TableCell>
              <TableCell>{formatDate(f.acquiredDate)}</TableCell>
              <TableCell className="pr-5">
                <FlockStatusBadge status={f.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
