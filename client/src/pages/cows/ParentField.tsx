import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { sq, type CowLookupItem, type ParentRef, type Sex } from '@kopeja/shared';
import { CategoryBadge } from '@/components/shared/badges';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebounced } from '@/hooks/useDebounced';
import { api } from '@/lib/api';

interface Props {
  label: string;
  sex: Sex;
  excludeId?: number;
  selected: ParentRef | null;
  tag: string;
  error?: string;
  onSelect: (parent: ParentRef | null) => void;
  onTagChange: (tag: string) => void;
}

const labelOf = (p: { earTag: string; name: string | null }) => (p.name ? `${p.name} · ${p.earTag}` : p.earTag);

/**
 * Pick a parent from the animals on the farm, or type an ear tag when the parent is not on the farm.
 */
export function ParentField({ label, sex, excludeId, selected, tag, error, onSelect, onTagChange }: Props) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term, 250);

  const lookup = useQuery({
    queryKey: ['cows', 'lookup', sex, debounced, excludeId ?? null],
    queryFn: () => api.get<CowLookupItem[]>('/cows/lookup', { q: debounced, sex, excludeId }),
    enabled: open,
    staleTime: 15_000,
  });

  return (
    <FormField label={label} error={error}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-label={label}
            aria-expanded={open}
            className="h-11 w-full justify-between bg-card px-3.5 font-normal"
          >
            <span className={`truncate ${selected ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
              {selected ? labelOf(selected) : sq.cows.parent.pick}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder={sq.cows.parent.searchPlaceholder} value={term} onValueChange={setTerm} />
            <CommandList>
              {lookup.isPending ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">{sq.cows.parent.searching}</p>
              ) : (
                <>
                  <CommandEmpty>{sq.cows.parent.empty}</CommandEmpty>
                  <CommandGroup>
                    {(lookup.data ?? []).map((c) => (
                      <CommandItem
                        key={c.id}
                        value={String(c.id)}
                        onSelect={() => {
                          onSelect({ id: c.id, earTag: c.earTag, name: c.name });
                          onTagChange('');
                          setOpen(false);
                        }}
                        className="min-h-11 gap-2"
                      >
                        <Check className={`size-4 ${selected?.id === c.id ? 'opacity-100' : 'opacity-0'}`} />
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

      {selected ? (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-destructive"
        >
          <X className="size-4" /> {sq.cows.parent.clear}
        </button>
      ) : (
        <Input
          aria-label={sq.cows.parent.tagLabel(label)}
          placeholder={sq.cows.parent.tagPlaceholder}
          value={tag}
          maxLength={40}
          onChange={(e) => onTagChange(e.target.value)}
          className="mt-2"
        />
      )}
    </FormField>
  );
}
