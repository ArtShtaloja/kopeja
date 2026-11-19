import { Link } from 'react-router-dom';
import { Bird } from 'lucide-react';
import { sq, type AnimalRef } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { animalHref, animalPhoto } from './feedingUtils';

/** Row of small animal photos linking to their profiles (first N, then "+X të tjera"). */
export function AnimalAvatars({ animals, total }: { animals: AnimalRef[]; total: number }) {
  const t = sq.feeding.plans;
  if (total === 0) return <p className="text-sm text-muted-foreground">{t.noAnimals}</p>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {animals.map((a) => (
        <Link
          key={`${a.kind}-${a.id}`}
          to={animalHref(a)}
          title={a.label}
          aria-label={a.label}
          className="rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <PhotoThumb src={animalPhoto(a)} alt={a.label} className="size-11" Fallback={a.kind === 'cow' ? CowIcon : Bird} />
        </Link>
      ))}
      {total > animals.length && <span className="text-sm font-medium text-muted-foreground">{t.moreAnimals(total - animals.length)}</span>}
    </div>
  );
}
