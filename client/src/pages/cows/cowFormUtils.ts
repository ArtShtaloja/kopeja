import type { CowDetail, CowFormValues } from '@kopeja/shared';

export const moneyToText = (n: number | null): string =>
  n === null ? '' : (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace('.', ',');

export const emptyCowForm: CowFormValues = {
  earTag: '',
  name: '',
  category: 'COW',
  sex: 'FEMALE',
  breed: '',
  dateOfBirth: '',
  colorMarkings: '',
  purpose: 'MILK',
  locationId: null,
  origin: 'BORN_ON_FARM',
  purchaseDate: '',
  seller: '',
  purchasePrice: '',
  motherId: null,
  motherEarTag: '',
  fatherId: null,
  fatherEarTag: '',
  registrationNumber: '',
  notes: '',
  status: 'ACTIVE',
  statusDate: '',
  statusReason: '',
  salePrice: '',
};

/** Turns a server record into form values (nulls become empty strings). */
export function cowToForm(c: CowDetail): CowFormValues {
  return {
    earTag: c.earTag,
    name: c.name ?? '',
    category: c.category,
    sex: c.sex,
    breed: c.breed ?? '',
    dateOfBirth: c.dateOfBirth ?? '',
    colorMarkings: c.colorMarkings ?? '',
    purpose: c.purpose,
    locationId: c.locationId,
    origin: c.origin,
    purchaseDate: c.purchaseDate ?? '',
    seller: c.seller ?? '',
    purchasePrice: moneyToText(c.purchasePrice),
    motherId: c.mother?.id ?? null,
    motherEarTag: c.motherEarTag ?? '',
    fatherId: c.father?.id ?? null,
    fatherEarTag: c.fatherEarTag ?? '',
    registrationNumber: c.registrationNumber ?? '',
    notes: c.notes ?? '',
    status: c.status,
    statusDate: c.statusDate ?? '',
    statusReason: c.statusReason ?? '',
    salePrice: moneyToText(c.salePrice),
  };
}
