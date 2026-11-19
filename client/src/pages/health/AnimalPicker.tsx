import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { sq, type CowLookupItem } from '@kopeja/shared';
import { CategoryBadge } from '@/components/shared/badges';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebounced } from '@/hooks/useDebounced';
import { api } from '@/lib/api';
import { useFlockList } from '@/lib/queries';
import type { AnimalTarget } from './healthUtils';

const t = sq.health;

interface PickerProps {
  kind: 'cow' | 'flock';
  value: AnimalTarget | null;
  onChange: (value: AnimalTarget | null) => void;
  clearable?: boolean;
  invalid?: boolean;
  ariaLabel: string;
}

const cowLabel = (c: { earTag: string; name: string | null }) => (c.name ? `${c.name} · ${c.earTag}` : c.earTag);

/**
 * Search box for ONE kind of animal. Only active animals are offered:
 * cows that are not sold/dead/slaughtered, flocks that are not archived and still have hens.
 */
export function AnimalPicker({ kind, value, onChange, clearable, invalid, ariaLabel }: PickerProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term, 250);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setTerm(''); // a new search starts empty every time
  };

  const cows = useQuery({
    queryKey: ['cows', 'lookup', 'active', debounced],
    queryFn: () => api.get<CowLookupItem[]>('/cows/lookup', { q: debounced, activeOnly: '1' }),
    enabled: open && kind === 'cow',
    staleTime: 15_000,
  });
  const flocks = useFlockList({ status: 'ACTIVE', pageSize: 100 });

  const flockItems = (flocks.data?.items ?? []).filter(
    (f) => f.currentCount > 0 && f.name.toLowerCase().includes(term.trim().toLowerCase()),
  );
  const loading = kind === 'cow' ? cows.isPending : flocks.isPending;

  return (
    <div className="space-y-1">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            className="h-11 w-full justify-between bg-card px-3.5 font-normal aria-invalid:border-destructive"
          >
            <span className={`truncate ${value ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
              {value ? value.label : kind === 'cow' ? t.chooseCow : t.chooseFlock}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={kind === 'cow' ? t.searchCowPlaceholder : t.searchFlockPlaceholder}
              value={term}
              onValueChange={setTerm}
            />
            <CommandList>
              {loading ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t.searching}</p>
              ) : (
                <>
                  <CommandEmpty>{kind === 'cow' ? t.noAnimalFound : t.noFlockFound}</CommandEmpty>
                  <CommandGroup>
                    {kind === 'cow'
                      ? (cows.data ?? []).map((c) => (
                          <CommandItem
                            key={c.id}
                            value={String(c.id)}
                            onSelect={() => {
                              onChange({ kind: 'cow', id: c.id, label: cowLabel(c) });
                              handleOpenChange(false);
                            }}
                            className="min-h-11 gap-2"
                          >
                            <Check className={`size-4 ${value?.id === c.id ? 'opacity-100' : 'opacity-0'}`} />
                            <span className="flex-1 truncate">{cowLabel(c)}</span>
                            <CategoryBadge category={c.category} />
                          </CommandItem>
                        ))
                      : flockItems.map((f) => (
                          <CommandItem
                            key={f.id}
                            value={String(f.id)}
                            onSelect={() => {
                              onChange({ kind: 'flock', id: f.id, label: f.name });
                              handleOpenChange(false);
                            }}
                            className="min-h-11 gap-2"
                          >
                            <Check className={`size-4 ${value?.id === f.id ? 'opacity-100' : 'opacity-0'}`} />
                            <span className="flex-1 truncate">{f.name}</span>
                            <span className="text-xs text-muted-foreground">{f.currentCount}</span>
                          </CommandItem>
                        ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-destructive"
        >
          <X className="size-4" /> {t.clearSelection}
        </button>
      )}
    </div>
  );
}

interface FieldProps {
  value: AnimalTarget | null;
  onChange: (value: AnimalTarget | null) => void;
  error?: string;
}

/** Lopë / Tufë switch + search, used by the record dialog when no animal is preset. */
export function AnimalPickerField({ value, onChange, error }: FieldProps) {
  const [kind, setKind] = useState<'cow' | 'flock'>(value?.kind ?? 'cow');
  return (
    <FormField label={t.animal} required error={error} hint={t.onlyActiveNote}>
      <SegmentedChoice
        aria-label={t.animal}
        value={kind}
        onChange={(k) => {
          setKind(k);
          if (value && value.kind !== k) onChange(null);
        }}
        options={[
          { value: 'cow', label: t.cow },
          { value: 'flock', label: t.flock },
        ]}
      />
      <div className="mt-2">
        <AnimalPicker key={kind} kind={kind} value={value?.kind === kind ? value : null} onChange={onChange} invalid={!!error} ariaLabel={t.animal} />
      </div>
    </FormField>
  );
}
