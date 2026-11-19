import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, MapPin, Minus } from 'lucide-react';
import { formatAge, sq, type CowListItem, type CowSortField } from '@kopeja/shared';
import { CategoryBadge, StatusBadge } from '@/components/shared/badges';
import { CowBadges } from '@/components/shared/CowBadges';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cowPhotoUrl } from '@/lib/queries';
import type { CowSelection } from './useCowSelection';

const photoOf = (c: CowListItem) => (c.mainPhotoId ? cowPhotoUrl(c.mainPhotoId, true) : null);
const titleOf = (c: CowListItem) => c.name || c.earTag;
/** Only active cows can be part of a bulk action. */
export const isSelectable = (c: CowListItem) => c.status === 'ACTIVE';

type SelectionApi = Pick<CowSelection, 'has' | 'toggle' | 'setMany'>;

/** Ear tag text: a generated placeholder tag is shown muted so it is clearly not the real tag. */
function EarTagText({ cow, className = '' }: { cow: CowListItem; className?: string }) {
  return cow.earTagIsTemporary ? (
    <span className={`font-normal text-muted-foreground italic ${className}`}>{cow.earTag}</span>
  ) : (
    <span className={className}>{cow.earTag}</span>
  );
}

/** A real checkbox look with a 44px touch area (also supports the "some selected" state). */
function SelectBox({
  state,
  onToggle,
  label,
}: {
  state: boolean | 'mixed';
  onToggle: () => void;
  label: string;
}) {
  // The whole 44px square is the tap target; the visible box inside it is 24px.
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onToggle();
      }}
      className="group grid size-11 shrink-0 place-items-center rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        className={`grid size-6 place-items-center rounded-md border-2 transition-colors group-hover:border-forest-400 ${
          state ? 'border-forest-700 bg-forest-700 text-white' : 'border-input bg-card'
        }`}
      >
        {state === 'mixed' ? <Minus className="size-4" strokeWidth={3} /> : state ? <Check className="size-4" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

interface TableProps {
  items: CowListItem[];
  sort: CowSortField;
  order: 'asc' | 'desc';
  onSort: (field: CowSortField) => void;
  selection: SelectionApi;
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
export function CowTable({ items, sort, order, onSort, selection }: TableProps) {
  const navigate = useNavigate();
  const selectableIds = items.filter(isSelectable).map((c) => c.id);
  const selectedOnPage = selectableIds.filter((id) => selection.has(id)).length;
  const headState: boolean | 'mixed' =
    selectableIds.length > 0 && selectedOnPage === selectableIds.length ? true : selectedOnPage > 0 ? 'mixed' : false;
  const showSelect = selectableIds.length > 0;

  return (
    <div className="hidden overflow-hidden rounded-3xl border bg-card shadow-soft md:block">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            {showSelect && (
              <TableHead className="w-14 pr-0 pl-1.5">
                <SelectBox
                  state={headState}
                  label={sq.cows.table.selectPage}
                  onToggle={() => selection.setMany(selectableIds, headState !== true)}
                />
              </TableHead>
            )}
            <TableHead className="w-20">{sq.cows.table.photo}</TableHead>
            <SortHead field="earTag" label={sq.cows.table.earTag} sort={sort} order={order} onSort={onSort} />
            <SortHead field="name" label={sq.cows.table.name} sort={sort} order={order} onSort={onSort} />
            <SortHead field="category" label={sq.cows.table.category} sort={sort} order={order} onSort={onSort} />
            <SortHead field="age" label={sq.cows.table.age} sort={sort} order={order} onSort={onSort} />
            <TableHead className="hidden lg:table-cell">{sq.cows.table.location}</TableHead>
            <SortHead field="status" label={sq.cows.table.status} sort={sort} order={order} onSort={onSort} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => {
            const selectable = isSelectable(c);
            const selected = selectable && selection.has(c.id);
            return (
              <TableRow
                key={c.id}
                className={`cursor-pointer ${selected ? 'bg-forest-50 hover:bg-forest-50' : ''}`}
                onClick={() => navigate(`/lopet/${c.id}`)}
              >
                {showSelect && (
                  <TableCell className="w-14 pr-0 pl-1.5">
                    {selectable && (
                      <SelectBox
                        state={selected}
                        label={sq.cows.table.select(titleOf(c))}
                        onToggle={() => selection.toggle(c.id)}
                      />
                    )}
                  </TableCell>
                )}
                <TableCell className="py-2.5">
                  <PhotoThumb src={photoOf(c)} alt={titleOf(c)} className="size-14" />
                </TableCell>
                <TableCell className="font-mono text-sm font-semibold">
                  <Link
                    to={`/lopet/${c.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded outline-none hover:text-forest-700 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <EarTagText cow={c} />
                  </Link>
                </TableCell>
                <TableCell className="font-medium">
                  {c.name || <span className="text-muted-foreground">—</span>}
                  <CowBadges data={c} compact className="mt-1.5 font-sans" />
                </TableCell>
                <TableCell>
                  <CategoryBadge category={c.category} />
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatAge(c.dateOfBirth)}</TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{c.locationName ?? '—'}</TableCell>
                <TableCell>
                  <StatusBadge status={c.status} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/** Phone view. */
export function CowCards({ items, selection }: { items: CowListItem[]; selection: SelectionApi }) {
  return (
    <ul className="space-y-3 md:hidden">
      {items.map((c) => {
        const selectable = isSelectable(c);
        const selected = selectable && selection.has(c.id);
        return (
          <li
            key={c.id}
            className={`flex items-center rounded-3xl border shadow-soft transition-colors ${
              selected ? 'border-forest-500 bg-forest-50' : 'bg-card'
            }`}
          >
            {selectable && (
              <div className="pl-1.5">
                <SelectBox state={selected} label={sq.cows.table.select(titleOf(c))} onToggle={() => selection.toggle(c.id)} />
              </div>
            )}
            <Link
              to={`/lopet/${c.id}`}
              className={`flex min-w-0 flex-1 items-center gap-3.5 rounded-3xl p-3 transition-colors active:bg-muted ${
                selectable ? 'pl-1.5' : ''
              }`}
            >
              <PhotoThumb src={photoOf(c)} alt={titleOf(c)} className="size-20 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-heading text-lg leading-tight font-semibold text-forest-900">{titleOf(c)}</p>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-0.5 font-mono text-xs font-semibold text-muted-foreground">
                  <EarTagText cow={c} />
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <CategoryBadge category={c.category} />
                  <span className="text-sm text-muted-foreground">{formatAge(c.dateOfBirth)}</span>
                </div>
                <CowBadges data={c} compact className="mt-1.5" />
                {c.locationName && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3" />
                    {c.locationName}
                  </p>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
