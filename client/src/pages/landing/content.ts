import { sq } from '@kopeja/shared';

/** Section anchors (ids) used by the header, footer and in-page links. */
export const SECTIONS = {
  features: 'funksionet',
  how: 'si-funksionon',
  cows: 'lopet',
  chickens: 'pulat',
  farm: 'ferma',
  faq: 'pyetje',
  contact: 'kontakti',
} as const;

/** Labels come from the central text file (sq.landing.nav). */
export const NAV_LINKS = [
  { id: SECTIONS.features, label: sq.landing.nav.features },
  { id: SECTIONS.how, label: sq.landing.nav.how },
  { id: SECTIONS.cows, label: sq.landing.nav.cows },
  { id: SECTIONS.chickens, label: sq.landing.nav.chickens },
  { id: SECTIONS.faq, label: sq.landing.nav.faq },
  { id: SECTIONS.contact, label: sq.landing.nav.contact },
] as const;

/** Placeholder contact details. Replace before launch (sq.landing.contact.placeholders). */
export const CONTACT = sq.landing.contact.placeholders;
