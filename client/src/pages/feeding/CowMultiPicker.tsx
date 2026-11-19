import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { sq, type CowLookupItem } from '@kopeja/shared';
import { CategoryBadge } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebounced } from '@/hooks/useDebounced';
import { api } from '@/lib/api';

export interface PickedCow {
  id: number;
  label: string;
}

const labelOf = (c: { earTag: string; name: string | null }) => (c.name ? `${c.name} · ${c.earTag}` : c.earTag);

/** Search active cows (never sold/dead/slaughtered ones) and pick several; picked cows show as removable chips. */
export function CowMultiPicker({ value, onChange }: { value: PickedCow[]; onChange: (v: PickedCow[]) => void }) {
  const t = sq.feeding.assign;
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term, 250);
  const picked = new Set(value.map((c) => c.id));

  const lookup = useQuery({
    queryKey: ['cows', 'lookup', 'feeding-multi', debounced],
    queryFn: () => api.get<CowLookupItem[]>('/cows/lookup', { q: debounced, activeOnly: '1' }),
    enabled: open,
    staleTime: 15_000,
  });

  function toggle(c: CowLookupItem) {
    onChange(picked.has(c.id) ? value.filter((v) => v.id !== c.id) : [...value, { id: c.id, label: labelOf(c) }]);
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-label={t.cowsLabel} aria-expanded={open} className="h-11 w-full justify-between bg-card px-3.5 font-normal">
            <span className="truncate text-muted-foreground">{value.length ? `${value.length} të zgjedhura` : t.cowsPlaceholder}</span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder={t.cowsSearch} value={term} onValueChange={setTerm} />
            <CommandList>
              {lookup.isPending ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t.cowsSearching}</p>
              ) : (
                <>
                  <CommandEmpty>{t.cowsEmpty}</CommandEmpty>
                  <CommandGroup>
                    {(lookup.data ?? []).map((c) => (
                      <CommandItem key={c.id} value={String(c.id)} onSelect={() => toggle(c)} className="min-h-11 gap-2">
                        <Check className={`size-4 ${picked.has(c.id) ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="flex-1 truncate">{labelOf(c)}</span>
                        <CategoryBadge category={c.category} />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((c) => (
            <li
              key={c.id}
              className="flex min-h-10 items-center gap-1 rounded-full border border-forest-200 bg-forest-50 pr-1 pl-3.5 text-sm font-semibold text-forest-800"
            >
              {c.label}
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v.id !== c.id))}
                aria-label={t.removeSelected(c.label)}
                className="grid size-8 place-items-center rounded-full text-forest-700 hover:bg-forest-100 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
