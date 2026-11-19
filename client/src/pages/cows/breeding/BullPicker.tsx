import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { sq, type CowLookupItem } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebounced } from '@/hooks/useDebounced';
import { api } from '@/lib/api';

const t = sq.breeding.form;

export interface BullRef {
  id: number;
  label: string;
}

interface Props {
  selected: BullRef | null;
  bullName: string;
  error?: string;
  onSelect: (bull: BullRef | null) => void;
  onBullNameChange: (name: string) => void;
}

const labelOf = (b: { earTag: string; name: string | null }) => (b.name ? `${b.name} · ${b.earTag}` : b.earTag);

/** An active bull from the farm (searchable), or just a typed name when the bull is not on the farm. */
export function BullPicker({ selected, bullName, error, onSelect, onBullNameChange }: Props) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term, 250);

  const lookup = useQuery({
    queryKey: ['cows', 'lookup', 'bulls', debounced],
    queryFn: () => api.get<CowLookupItem[]>('/cows/lookup', { q: debounced, sex: 'MALE', activeOnly: '1' }),
    enabled: open,
    staleTime: 15_000,
  });

  return (
    <FormField label={t.bull} error={error}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-label={t.bull}
            aria-expanded={open}
            className="h-11 w-full justify-between bg-card px-3.5 font-normal"
          >
            <span className={`truncate ${selected ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
              {selected ? selected.label : t.bullPick}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder={t.bullSearch} value={term} onValueChange={setTerm} />
            <CommandList>
              {lookup.isPending ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t.bullSearching}</p>
              ) : (
                <>
                  <CommandEmpty>{t.bullNone}</CommandEmpty>
                  <CommandGroup>
                    {(lookup.data ?? []).map((b) => (
                      <CommandItem
                        key={b.id}
                        value={String(b.id)}
                        onSelect={() => {
                          onSelect({ id: b.id, label: labelOf(b) });
                          onBullNameChange('');
                          setOpen(false);
                        }}
                        className="min-h-11 gap-2"
                      >
                        <Check className={`size-4 ${selected?.id === b.id ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="flex-1 truncate">{labelOf(b)}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected ? (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="mt-1 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-destructive"
        >
          <X className="size-4" /> {t.bullClear}
        </button>
      ) : (
        <Input
          aria-label={t.bullNameLabel}
          placeholder={t.bullNamePlaceholder}
          value={bullName}
          maxLength={120}
          onChange={(e) => onBullNameChange(e.target.value)}
          className="mt-2"
        />
      )}
    </FormField>
  );
}
