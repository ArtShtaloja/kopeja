import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, MapPin } from 'lucide-react';
import { formatAge, type CowListItem, type CowSortField } from '@kopeja/shared';
import { CategoryBadge, StatusBadge } from '@/components/shared/badges';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cowPhotoUrl } from '@/lib/queries';

const photoOf = (c: CowListItem) => (c.mainPhotoId ? cowPhotoUrl(c.mainPhotoId, true) : null);
const titleOf = (c: CowListItem) => c.name || c.earTag;

interface TableProps {
  items: CowListItem[];
  sort: CowSortField;
  order: 'asc' | 'desc';
  onSort: (field: CowSortField) => void;
}

function SortHead({
  field,
  label,
  sort,
  order,
  onSort,
  className = '',
}: {
  field: CowSortField;
  label: string;
  sort: CowSortField;
  order: 'asc' | 'desc';
  onSort: (f: CowSortField) => void;
  className?: string;
}) {
  const active = sort === field;
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className} aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1.5 rounded-md py-1 font-semibold transition-colors hover:text-forest-700 ${
          active ? 'text-forest-800' : ''
        }`}
      >
        {label}
        <Icon className={`size-3.5 ${active ? '' : 'opacity-40'}`} />
      </button>
    </TableHead>
  );
}

/** Desktop view. */
export function CowTable({ items, sort, order, onSort }: TableProps) {
  const navigate = useNavigate();
  return (
    <div className="hidden overflow-hidden rounded-3xl border bg-card shadow-soft md:block">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="w-20">Foto</TableHead>
            <SortHead field="earTag" label="Numri i vathës" sort={sort} order={order} onSort={onSort} />
            <SortHead field="name" label="Emri" sort={sort} order={order} onSort={onSort} />
            <SortHead field="category" label="Kategoria" sort={sort} order={order} onSort={onSort} />
            <SortHead field="age" label="Mosha" sort={sort} order={order} onSort={onSort} />
            <TableHead className="hidden lg:table-cell">Vendndodhja</TableHead>
            <SortHead field="status" label="Statusi" sort={sort} order={order} onSort={onSort} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => (
            <TableRow key={c.id} className="cursor-pointer" onClick={() => navigate(`/lopet/${c.id}`)}>
              <TableCell className="py-2.5">
                <PhotoThumb src={photoOf(c)} alt={titleOf(c)} className="size-14" />
              </TableCell>
              <TableCell className="font-mono text-sm font-semibold">
                <Link
                  to={`/lopet/${c.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="rounded outline-none hover:text-forest-700 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {c.earTag}
                </Link>
              </TableCell>
              <TableCell className="font-medium">{c.name || <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell>
                <CategoryBadge category={c.category} />
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatAge(c.dateOfBirth)}</TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">{c.locationName ?? '—'}</TableCell>
              <TableCell>
                <StatusBadge status={c.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Phone view. */
export function CowCards({ items }: { items: CowListItem[] }) {
  return (
    <ul className="space-y-3 md:hidden">
      {items.map((c) => (
        <li key={c.id}>
          <Link
            to={`/lopet/${c.id}`}
            className="flex items-center gap-3.5 rounded-3xl border bg-card p-3 shadow-soft transition-colors active:bg-muted"
          >
            <PhotoThumb src={photoOf(c)} alt={titleOf(c)} className="size-20 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate font-heading text-lg leading-tight font-semibold text-forest-900">{titleOf(c)}</p>
                <StatusBadge status={c.status} />
              </div>
              <p className="mt-0.5 font-mono text-xs font-semibold text-muted-foreground">{c.earTag}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <CategoryBadge category={c.category} />
                <span className="text-sm text-muted-foreground">{formatAge(c.dateOfBirth)}</span>
              </div>
              {c.locationName && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" />
                  {c.locationName}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
