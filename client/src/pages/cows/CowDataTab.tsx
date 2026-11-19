import type { ReactNode } from 'react';
import {
  COW_PURPOSE_LABELS,
  CATEGORY_LABELS,
  ORIGIN_LABELS,
  SEX_LABELS,
  STATUS_LABELS,
  formatAge,
  formatDate,
  formatMoney,
  sq,
  type CowDetail,
} from '@kopeja/shared';
import { FormSection } from '@/components/shared/FormSection';
import { QrCard } from '@/components/shared/QrCard';
import { FamilySection } from './breeding/FamilySection';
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

export function CowDataTab({ cow }: { cow: CowDetail }) {
  return (
    <div className="space-y-5">
      {cow.status !== 'ACTIVE' && (
        <FormSection title={sq.cows.data.statusTitle(STATUS_LABELS[cow.status])} description={sq.cows.data.statusDescription}>
          <Grid>
            <Info label={sq.cows.data.statusDate}>{formatDate(cow.statusDate)}</Info>
            <Info label={sq.cows.data.statusReason}>{cow.statusReason}</Info>
            {cow.status === 'SOLD' && <Info label={sq.cows.data.salePrice}>{formatMoney(cow.salePrice)}</Info>}
          </Grid>
        </FormSection>
      )}

      <FormSection title={sq.cows.data.basics}>
        <Grid>
          <Info label={sq.cows.data.earTag}>
            <span className="font-mono">{cow.earTag}</span>
          </Info>
          <Info label={sq.cows.data.name}>{cow.name}</Info>
          <Info label={sq.cows.data.category}>{CATEGORY_LABELS[cow.category]}</Info>
          <Info label={sq.cows.data.sex}>{SEX_LABELS[cow.sex]}</Info>
          <Info label={sq.cows.data.breed}>{cow.breed}</Info>
          <Info label={sq.cows.data.purpose}>{COW_PURPOSE_LABELS[cow.purpose]}</Info>
          <Info label={sq.cows.data.dateOfBirth}>
            {cow.dateOfBirth ? `${formatDate(cow.dateOfBirth)} (${formatAge(cow.dateOfBirth)})` : null}
          </Info>
          <Info label={sq.cows.data.color}>{cow.colorMarkings}</Info>
          <Info label={sq.cows.data.location}>{cow.locationName}</Info>
        </Grid>
      </FormSection>

      <FormSection title={sq.cows.data.origin}>
        <Grid>
          <Info label={sq.cows.data.origin}>{ORIGIN_LABELS[cow.origin]}</Info>
          {cow.origin === 'BOUGHT' && (
            <>
              <Info label={sq.cows.data.purchaseDate}>{cow.purchaseDate ? formatDate(cow.purchaseDate) : null}</Info>
              <Info label={sq.cows.data.seller}>{cow.seller}</Info>
              <Info label={sq.cows.data.purchasePrice}>{cow.purchasePrice !== null ? formatMoney(cow.purchasePrice) : null}</Info>
            </>
          )}
        </Grid>
      </FormSection>

      <FormSection title={sq.cows.data.official}>
        <Grid>
          <Info label={sq.cows.data.registration}>{cow.registrationNumber}</Info>
        </Grid>
      </FormSection>

      <FamilySection cowId={cow.id} />

      <QrCard kind="cow" id={cow.id} label={cow.name ? `${cow.name} · ${cow.earTag}` : cow.earTag} />

      <FormSection title={sq.cows.data.photos}>
        <CowPhotoManager cow={cow} />
      </FormSection>

      <FormSection title={sq.cows.data.notes}>
        {cow.notes ? (
          <p className="text-[0.95rem] leading-relaxed whitespace-pre-wrap">{cow.notes}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{sq.cows.data.noNotes}</p>
        )}
      </FormSection>
    </div>
  );
}
