import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  COW_PURPOSE_LABELS,
  CATEGORY_LABELS,
  ORIGIN_LABELS,
  SEX_LABELS,
  STATUS_LABELS,
  formatAge,
  formatDate,
  formatMoney,
  type CowDetail,
  type ParentRef,
} from '@kopeja/shared';
import { FormSection } from '@/components/shared/FormSection';
import { CowPhotoManager } from './CowPhotoManager';

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-0.5 text-[0.95rem] font-medium break-words text-foreground">
        {children === null || children === undefined || children === '' ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          children
        )}
      </dd>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>;
}

function Parent({ ref_, tag }: { ref_: ParentRef | null; tag: string | null }) {
  if (ref_) {
    return (
      <Link to={`/lopet/${ref_.id}`} className="font-semibold text-forest-700 underline-offset-4 hover:underline">
        {ref_.name ? `${ref_.name} · ${ref_.earTag}` : ref_.earTag}
      </Link>
    );
  }
  if (tag) {
    return (
      <>
        {tag} <span className="text-sm font-normal text-muted-foreground">(jo në fermë)</span>
      </>
    );
  }
  return <span className="text-muted-foreground">—</span>;
}

export function CowDataTab({ cow }: { cow: CowDetail }) {
  return (
    <div className="space-y-5">
      {cow.status !== 'ACTIVE' && (
        <FormSection title={`Statusi: ${STATUS_LABELS[cow.status]}`} description="Kjo lopë ndodhet në Arkivë.">
          <Grid>
            <Info label="Data">{formatDate(cow.statusDate)}</Info>
            <Info label="Arsyeja">{cow.statusReason}</Info>
            {cow.status === 'SOLD' && <Info label="Çmimi i shitjes">{formatMoney(cow.salePrice)}</Info>}
          </Grid>
        </FormSection>
      )}

      <FormSection title="Të dhënat bazë">
        <Grid>
          <Info label="Numri i vathës">
            <span className="font-mono">{cow.earTag}</span>
          </Info>
          <Info label="Emri">{cow.name}</Info>
          <Info label="Kategoria">{CATEGORY_LABELS[cow.category]}</Info>
          <Info label="Gjinia">{SEX_LABELS[cow.sex]}</Info>
          <Info label="Raca">{cow.breed}</Info>
          <Info label="Qëllimi">{COW_PURPOSE_LABELS[cow.purpose]}</Info>
          <Info label="Data e lindjes">
            {cow.dateOfBirth ? `${formatDate(cow.dateOfBirth)} (${formatAge(cow.dateOfBirth)})` : null}
          </Info>
          <Info label="Ngjyra dhe shenjat">{cow.colorMarkings}</Info>
          <Info label="Stalla / vendndodhja">{cow.locationName}</Info>
        </Grid>
      </FormSection>

      <FormSection title="Origjina">
        <Grid>
          <Info label="Origjina">{ORIGIN_LABELS[cow.origin]}</Info>
          {cow.origin === 'BOUGHT' && (
            <>
              <Info label="Data e blerjes">{cow.purchaseDate ? formatDate(cow.purchaseDate) : null}</Info>
              <Info label="Shitësi">{cow.seller}</Info>
              <Info label="Çmimi i blerjes">{cow.purchasePrice !== null ? formatMoney(cow.purchasePrice) : null}</Info>
            </>
          )}
        </Grid>
      </FormSection>

      <FormSection title="Prindërit dhe regjistrimi">
        <Grid>
          <Info label="Nëna">
            <Parent ref_={cow.mother} tag={cow.motherEarTag} />
          </Info>
          <Info label="Babai">
            <Parent ref_={cow.father} tag={cow.fatherEarTag} />
          </Info>
          <Info label="Nr. i regjistrimit / pasaportës">{cow.registrationNumber}</Info>
        </Grid>
      </FormSection>

      <FormSection title="Foto">
        <CowPhotoManager cow={cow} />
      </FormSection>

      <FormSection title="Shënime">
        {cow.notes ? (
          <p className="text-[0.95rem] leading-relaxed whitespace-pre-wrap">{cow.notes}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Nuk ka shënime. Mund t’i shtoni te “Ndrysho”.</p>
        )}
      </FormSection>
    </div>
  );
}
