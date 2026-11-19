import { Link } from 'react-router-dom';
import { Bird, Check, Clock, Syringe } from 'lucide-react';
import { sq, type ReminderDTO } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cowPhotoUrl, flockPhotoUrl } from '@/lib/queries';
import { SEVERITY_STYLES, openTarget, reminderText } from './reminderMeta';

const t = sq.reminders;

interface Props {
  reminder: ReminderDTO;
  onDone: (key: string) => void;
  onSnooze: (key: string, days: 1 | 3 | 7) => void;
  /** Opens the vaccination dialog prefilled for this animal and vaccine. */
  onRegisterVaccine: (r: ReminderDTO) => void;
}

/** One reminder: who, what, and the actions "Regjistro vaksinën", "Hap", "U krye", "Shtyje". */
export function ReminderRow({ reminder: r, onDone, onSnooze, onRegisterVaccine }: Props) {
  const style = SEVERITY_STYLES[r.severity];
  const open = openTarget(r);
  const isVaccine = r.type === 'VACCINE_OVERDUE' || r.type === 'VACCINE_SOON';
  const profile = r.animal.kind === 'cow' ? `/lopet/${r.animal.id}` : `/pulat/${r.animal.id}`;
  const photo = r.animal.photoId
    ? r.animal.kind === 'cow'
      ? cowPhotoUrl(r.animal.photoId, true)
      : flockPhotoUrl(r.animal.photoId, true)
    : null;

  return (
    <li className={`relative overflow-hidden rounded-2xl border p-3 pl-4 sm:p-3.5 sm:pl-5 ${style.row}`}>
      <span className={`absolute inset-y-0 left-0 w-1.5 ${style.bar}`} aria-hidden="true" />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <PhotoThumb src={photo} alt="" Fallback={r.animal.kind === 'cow' ? CowIcon : Bird} className="size-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <Link
              to={profile}
              className="-my-3 block truncate rounded py-3 text-[0.95rem] font-semibold text-forest-900 underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {r.animal.label}
            </Link>
            <p className="mt-0.5 text-sm leading-snug text-foreground/80">{reminderText(r)}</p>
          </div>
        </div>

        {/* Phone: primary button full width, then three equal buttons. Desktop: one line on the right. */}
        <div className="grid grid-cols-3 gap-2 lg:flex lg:shrink-0 lg:items-center">
          {isVaccine && (
            <Button size="sm" className="col-span-3 h-10 lg:col-span-1" onClick={() => onRegisterVaccine(r)}>
              <Syringe /> {t.actions.registerVaccine}
            </Button>
          )}
          <Button asChild size="sm" variant="outline" className="h-10 bg-card px-2">
            <Link to={open.to}>{open.label}</Link>
          </Button>
          <Button size="sm" variant="outline" className="h-10 bg-card px-2" onClick={() => onDone(r.key)}>
            <Check /> {t.actions.done}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="h-10 bg-card px-2" aria-label={`${t.actions.snoozeMenu}: ${r.animal.label}`}>
                <Clock /> {t.actions.snooze}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {([1, 3, 7] as const).map((d) => (
                <DropdownMenuItem key={d} className="min-h-11" onSelect={() => onSnooze(r.key, d)}>
                  {t.actions.snoozeFor(d)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </li>
  );
}
