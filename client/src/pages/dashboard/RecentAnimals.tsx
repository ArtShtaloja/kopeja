import { Link } from 'react-router-dom';
import { Bird, Plus } from 'lucide-react';
import { formatDate, type RecentAnimal } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cowPhotoUrl, flockPhotoUrl } from '@/lib/queries';

function photoOf(a: RecentAnimal): string | null {
  if (a.photoId === null) return null;
  return a.kind === 'cow' ? cowPhotoUrl(a.photoId, true) : flockPhotoUrl(a.photoId, true);
}

export function RecentAnimals({ items, className = '' }: { items: RecentAnimal[]; className?: string }) {
  return (
    <section className={`rounded-3xl border bg-card p-5 shadow-soft sm:p-6 ${className}`}>
      <h2 className="font-heading text-lg font-semibold text-forest-900">Të shtuarat së fundmi</h2>

      {items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed bg-cream-100/60 p-5 text-center">
          <p className="text-sm text-muted-foreground">Ende nuk keni shtuar asnjë kafshë. Filloni me një lopë ose një tufë pulash.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button asChild size="lg">
              <Link to="/lopet/e-re">
                <Plus /> Shto lopë
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/pulat/e-re">
                <Plus /> Shto tufë
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-border/70">
          {items.map((a) => (
            <li key={`${a.kind}-${a.id}`}>
              <Link
                to={a.kind === 'cow' ? `/lopet/${a.id}` : `/pulat/${a.id}`}
                className="-mx-2 flex min-h-16 items-center gap-3.5 rounded-2xl px-2 py-2.5 transition-colors hover:bg-cream-100 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <PhotoThumb src={photoOf(a)} alt="" Fallback={a.kind === 'cow' ? CowIcon : Bird} className="size-12" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest-900">{a.title}</p>
                  <p className="truncate text-sm text-muted-foreground">{a.subtitle}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge
                    variant="outline"
                    className={`rounded-full text-xs font-semibold ${
                      a.kind === 'cow' ? 'border-forest-200 bg-forest-50 text-forest-800' : 'border-earth-200 bg-earth-100 text-earth-700'
                    }`}
                  >
                    {a.kind === 'cow' ? 'Lopë' : 'Tufë'}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
