import { CATEGORY_LABELS, SEX_LABELS, STATUS_LABELS, toOptions } from '@kopeja/shared';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ListsDTO } from '@kopeja/shared';

export const ALL = '__all__';

export interface CowFilterValues {
  category: string;
  sex: string;
  breed: string;
  locationId: string;
  status: string;
}

interface Props {
  values: CowFilterValues;
  lists: ListsDTO | undefined;
  archive: boolean;
  onChange: (patch: Partial<CowFilterValues>) => void;
  /** Stack vertically (mobile sheet) or lay out in a row (desktop). */
  layout: 'row' | 'stack';
}

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  allLabel: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</Label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const ARCHIVE_STATUS_OPTIONS = [
  { value: 'SOLD', label: STATUS_LABELS.SOLD },
  { value: 'DEAD', label: STATUS_LABELS.DEAD },
  { value: 'SLAUGHTERED', label: STATUS_LABELS.SLAUGHTERED },
];

export function CowFilters({ values, lists, archive, onChange, layout }: Props) {
  const wrapper =
    layout === 'row' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-5' : 'grid grid-cols-1 gap-4';
  return (
    <div className={wrapper}>
      <FilterSelect
        label="Kategoria"
        value={values.category}
        onChange={(category) => onChange({ category })}
        allLabel="Të gjitha"
        options={toOptions(CATEGORY_LABELS)}
      />
      <FilterSelect
        label="Gjinia"
        value={values.sex}
        onChange={(sex) => onChange({ sex })}
        allLabel="Të dyja"
        options={toOptions(SEX_LABELS)}
      />
      <FilterSelect
        label="Raca"
        value={values.breed}
        onChange={(breed) => onChange({ breed })}
        allLabel="Të gjitha racat"
        options={(lists?.cowBreeds ?? []).map((b) => ({ value: b, label: b }))}
      />
      <FilterSelect
        label="Stalla / vendndodhja"
        value={values.locationId}
        onChange={(locationId) => onChange({ locationId })}
        allLabel="Të gjitha"
        options={(lists?.locations ?? []).map((l) => ({ value: String(l.id), label: l.name }))}
      />
      {archive && (
        <FilterSelect
          label="Statusi në arkivë"
          value={values.status === 'ARCHIVE' ? '' : values.status}
          onChange={(status) => onChange({ status: status || 'ARCHIVE' })}
          allLabel="Të gjitha në arkivë"
          options={ARCHIVE_STATUS_OPTIONS}
        />
      )}
    </div>
  );
}
