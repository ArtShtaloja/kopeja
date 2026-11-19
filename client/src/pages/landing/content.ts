/** Section anchors (ids) used by the header, footer and in-page links. */
export const SECTIONS = {
  features: 'funksionet',
  how: 'si-funksionon',
  cows: 'lopet',
  chickens: 'pulat',
  faq: 'pyetje',
  contact: 'kontakti',
} as const;

export const NAV_LINKS = [
  { id: SECTIONS.features, label: 'Funksionet' },
  { id: SECTIONS.how, label: 'Si funksionon' },
  { id: SECTIONS.cows, label: 'Lopët' },
  { id: SECTIONS.chickens, label: 'Pulat' },
  { id: SECTIONS.faq, label: 'Pyetje' },
  { id: SECTIONS.contact, label: 'Kontakti' },
] as const;

/** Placeholder contact details. Replace before launch. */
export const CONTACT = {
  phone: '+383 4X XXX XXX',
  email: 'info@kopeja.example',
  location: 'Rr. Shembull nr. 1, Kosovë',
} as const;
