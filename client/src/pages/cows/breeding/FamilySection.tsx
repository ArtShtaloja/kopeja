import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { formatAge, sq, type FamilyMember } from '@kopeja/shared';
import { CategoryBadge, StatusBadge } from '@/components/shared/badges';
import { ErrorState } from '@/components/shared/ErrorState';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Skeleton } from '@/components/ui/skeleton';
import { cowPhotoUrl, useCowFamily } from '@/lib/queries';

const t = sq.breeding.family;

function MemberCard({ member, role, roleTitle }: { member: FamilyMember; role?: string; roleTitle?: string }) {
  const inactive = member.status !== 'ACTIVE';
  return (
    <Link
      to={`/lopet/${member.id}`}
      className={`flex items-center gap-3 rounded-2xl border bg-background p-3 transition-colors hover:border-forest-300 hover:bg-forest-50/40 ${
        inactive ? 'opacity-70' : ''
      }`}
    >
      <PhotoThumb
        src={member.photoId ? cowPhotoUrl(member.photoId, true) : null}
        alt={member.name ?? member.earTag}
        className="size-14 rounded-2xl"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate font-semibold text-forest-900">{member.name ?? member.earTag}</p>
          {role && (
            <span title={roleTitle} className="rounded-full bg-forest-100 px-2 py-0.5 text-[0.7rem] font-bold text-forest-800">
              {role}
            </span>
          )}
        </div>
        <p className="font-mono text-xs font-semibold text-muted-foreground">{member.earTag}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <CategoryBadge category={member.category} />
          <span className="text-xs text-muted-foreground">{formatAge(member.dateOfBirth)}</span>
          {inactive && <StatusBadge status={member.status} />}
        </div>
      </div>
    </Link>
  );
}

function Parent({ label, member, tag }: { label: string; member: FamilyMember | null; tag: string | null }) {
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</h3>
      {member ? (
        <MemberCard member={member} />
      ) : tag ? (
        <p className="rounded-2xl border border-dashed bg-background p-3.5 text-sm">
          <span className="font-mono font-semibold">{tag}</span> <span className="text-muted-foreground">{t.notOnFarm}</span>
        </p>
      ) : (
        <p className="rounded-2xl border border-dashed bg-background p-3.5 text-sm text-muted-foreground">{t.unknown}</p>
      )}
    </div>
  );
}

/** Mother, father and children of a cow. Everything links to the profile of that animal. */
export function FamilySection({ cowId }: { cowId: number }) {
  const family = useCowFamily(cowId);

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-forest-50 text-forest-700">
          <Users className="size-5" />
        </span>
        <div>
          <h2 className="font-heading text-xl font-semibold text-forest-900">{t.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t.description}</p>
        </div>
      </header>

      {family.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : family.isError ? (
        <ErrorState message={t.loadError} onRetry={() => family.refetch()} />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Parent label={t.mother} member={family.data.mother} tag={family.data.motherEarTag} />
            <Parent label={t.father} member={family.data.father} tag={family.data.fatherEarTag} />
          </div>
          <div>
            <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t.children} {family.data.children.length > 0 && `(${family.data.children.length})`}
            </h3>
            {family.data.children.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-background p-3.5 text-sm text-muted-foreground">{t.noChildren}</p>
            ) : (
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {family.data.children.map((c) => (
                  <li key={c.id}>
                    <MemberCard
                      member={c}
                      role={c.role === 'mother' ? t.roleMother : t.roleFather}
                      roleTitle={c.role === 'mother' ? t.roleMotherTitle : t.roleFatherTitle}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
