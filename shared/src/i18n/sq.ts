/**
 * ALL Albanian text of the app in ONE file: UI labels, validation messages, API messages, enum labels,
 * landing page copy, PDF/Excel texts. Fix wording here and it changes everywhere.
 *
 * Use it as `import { sq } from '@kopeja/shared'` and read `sq.health.title`, `sq.errors.cows.notFound`, ...
 * Sections: app, common, nav, auth, landing, cows, flocks, settings, validation, labels, errors, health,
 * documents, feeding, milk, eggs, weight, breeding, dashboard, reminders, search, print, reports, backup.
 *
 * This file must not import anything at runtime (other shared files import it).
 */
import type {
  AnimalStatus,
  BreedingDisplayStatus,
  BreedingKind,
  CalvingOutcome,
  CheckResult,
  CowCategory,
  CowEventType,
  CowPurpose,
  DocType,
  FlockPurpose,
  FlockStatus,
  HealthKind,
  InseminationType,
  Origin,
  ReminderType,
  Sex,
  Species,
  WithdrawalProduct,
} from '../enums';

/** DD.MM.YYYY from an ISO date (local copy: this file cannot import dates.ts without a cycle). */
const formatDate = (iso: string | null | undefined): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '—';
};

// ======================================================================
// app
// ======================================================================
/** Albanian text of the app shell: not-found page and the unexpected-error screen. Read as `sq.app.*`. */
const app = {
  notFound: {
    title: 'Faqja nuk u gjet',
    description: 'Adresa që hapët nuk ekziston ose është zhvendosur.',
    back: 'Ktheuni te Paneli',
  },

  /** Last-resort screen shown when something unexpected crashes the page. */
  errorBoundary: {
    title: 'Ndodhi një gabim i papritur',
    description:
      'Na vjen keq, diçka nuk shkoi mirë. Të dhënat tuaja janë të sigurta. Provoni të rifreskoni faqen ose të ktheheni te Paneli.',
    reload: 'Rifreskoni faqen',
    home: 'Ktheuni te Paneli',
  },
};

// ======================================================================
// common
// ======================================================================
/**
 * Albanian text shared by dates/ages, helper functions, defaults and the generated reports
 * (PDF record of an animal and the Excel export). Plain data and functions only.
 */
const pdfLabels = {
  fileName: { cow: (tag: string) => `kafsha-${tag}.pdf`, flock: (id: number) => `tufa-${id}.pdf` },
  title: (name: string) => `Raport – ${name}`,
  cowSubtitle: (name: string) => `Raport i plotë i kafshës · ${name}`,
  flockSubtitle: (name: string) => `Raport i tufës · ${name}`,
  createdOn: (dateTime: string) => `Krijuar më ${dateTime}`,
  footerBrand: (farm: string) => `Kopeja · ${farm}`,
  page: (n: number, total: number) => `Faqja ${n} nga ${total}`,
  temporaryTag: ' (vathë e përkohshme)',
  notes: (text: string) => `Shënime: ${text}`,

  sections: {
    data: 'Të dhënat',
    vaccines: 'Vaksinat',
    treatments: 'Trajtimet dhe vizitat te veterineri',
    breeding: 'Riprodhimi',
    weight: 'Pesha',
    milk30: 'Qumështi (30 ditët e fundit)',
    mortality: 'Ngordhjet',
    health: 'Vaksinat dhe trajtimet',
    eggs30: 'Vezët (30 ditët e fundit)',
  },
  fields: {
    earTag: 'Numri i vathës',
    name: 'Emri',
    category: 'Kategoria',
    sex: 'Gjinia',
    breed: 'Raca',
    birthDate: 'Data e lindjes',
    purpose: 'Qëllimi',
    location: 'Stalla / vendndodhja',
    color: 'Ngjyra dhe shenjat',
    origin: 'Origjina',
    mother: 'Nëna',
    father: 'Babai',
    registration: 'Nr. i regjistrimit / pasaportës',
    status: 'Statusi',
    purchaseDate: 'Data e blerjes',
    seller: 'Shitësi',
    purchasePrice: 'Çmimi i blerjes',
    acquiredDate: 'Data e marrjes',
    startingCount: 'Numri fillestar',
    currentCount: 'Numri aktual',
    flockLocation: 'Vendndodhja',
    entries: 'Regjistrime',
    averageDaily: 'Mesatarja ditore',
    bestDay: 'Dita më e mirë',
    eggsTotal: 'Vezë gjithsej',
    eggsBroken: 'Vezë të thyera / të ndyra',
    averageRate: 'Prodhimtaria mesatare',
  },
  columns: {
    date: 'Data',
    vaccine: 'Vaksina',
    dose: 'Doza',
    batch: 'Seria',
    vet: 'Veterineri',
    nextDue: 'Afati i radhës',
    kind: 'Lloji',
    problem: 'Problemi / trajtimi',
    medicine: 'Ilaçi / doza',
    withdrawal: 'Karenca',
    event: 'Ngjarja',
    details: 'Detaje',
    weight: 'Pesha',
    estimated: 'E vlerësuar',
    gain: 'Shtimi (kg/ditë)',
    hens: 'Pula',
    reason: 'Arsyeja',
    dueOrWithdrawal: 'Afati / karenca',
  },
  empty: {
    vaccines: 'Nuk ka vaksina të regjistruara.',
    treatments: 'Nuk ka trajtime ose vizita të regjistruara.',
    breeding: 'Nuk ka ngjarje riprodhimi.',
    weight: 'Nuk ka peshime të regjistruara.',
    milk: 'Nuk ka regjistrime qumështi në 30 ditët e fundit.',
    mortality: 'Nuk ka ngordhje të regjistruara.',
    health: 'Nuk ka vaksina ose trajtime.',
    eggs: 'Nuk ka regjistrime vezësh në 30 ditët e fundit.',
  },
  words: {
    milkUntil: (d: string) => `qumësht deri më ${d}`,
    meatUntil: (d: string) => `mish deri më ${d}`,
    eggsUntil: (d: string) => `vezë deri më ${d}`,
    until: (d: string) => `deri më ${d}`,
    bull: (n: string) => `dem ${n}`,
    semen: (c: string) => `sperma ${c}`,
    technician: (t: string) => `teknik ${t}`,
    pregnancyCheck: (result: string) => `kontrolli i barrës: ${result}`,
    calving: (outcome: string) => `pjellje ${outcome}`,
    batch: (b: string) => `seria ${b}`,
    calves: (n: number, list: string) => `${n} ${n === 1 ? 'viç' : 'viça'} (${list})`,
    female: 'femër',
    male: 'mashkull',
    stillborn: 'ngordhur',
    yes: 'po',
    no: 'jo',
  },
};

const xlsxLabels = {
  fileName: (from: string, to: string) => `kopeja-eksport-${from}_${to}.xlsx`,
  sheets: {
    animals: 'Kafshët',
    flocks: 'Tufat',
    vaccines: 'Vaksinat',
    treatments: 'Trajtimet',
    milk: 'Qumështi',
    milkFarm: 'Qumështi (ferma)',
    eggs: 'Vezët',
    breeding: 'Riprodhimi',
  },
  cols: {
    earTag: 'Numri i vathës',
    name: 'Emri',
    category: 'Kategoria',
    sex: 'Gjinia',
    breed: 'Raca',
    birthDate: 'Data e lindjes',
    age: 'Mosha',
    stall: 'Stalla',
    purpose: 'Qëllimi',
    status: 'Statusi',
    statusDate: 'Data e statusit',
    salePrice: 'Çmimi i shitjes (€)',
    origin: 'Origjina',
    mother: 'Nëna',
    father: 'Babai',
    registration: 'Nr. i regjistrimit',
    notes: 'Shënime',
    acquiredDate: 'Data e marrjes',
    startingCount: 'Numri fillestar',
    currentCount: 'Numri aktual',
    location: 'Vendndodhja',
    date: 'Data',
    animal: 'Kafsha / tufa',
    vaccine: 'Vaksina',
    dose: 'Doza',
    batch: 'Seria',
    vet: 'Veterineri',
    nextDue: 'Afati i radhës',
    cost: 'Kosto (€)',
    kind: 'Lloji',
    problem: 'Problemi',
    treatment: 'Trajtimi',
    medicine: 'Ilaçi',
    milkUntil: 'Karencë qumështi deri',
    eggsUntil: 'Karencë vezësh deri',
    meatUntil: 'Karencë mishi deri',
    cow: 'Lopa',
    morning: 'Mëngjes (L)',
    evening: 'Mbrëmje (L)',
    total: 'Gjithsej (L)',
    farmTotal: 'Totali i fermës (L)',
    source: 'Burimi',
    cowsRecorded: 'Lopë të regjistruara',
    flock: 'Tufa',
    eggs: 'Vezë gjithsej',
    broken: 'Vezë të thyera / të ndyra',
    hens: 'Pula',
    rate: 'Prodhimtaria (%)',
    event: 'Ngjarja',
  },
  sources: { MANUAL: 'Totali i shkruar për fermën', COWS: 'Shuma e lopëve' },
};

const common = {
  /** Shown instead of an empty value. */
  dash: '—',
  brand: 'Kopeja',

  /** Buttons used all over the app. */
  actions: {
    cancel: 'Anulo',
    delete: 'Fshij',
    save: 'Ruaj',
    add: 'Shto',
    retry: 'Provo përsëri',
  },

  /** Default texts of the loading / error / "coming soon" states. */
  states: {
    loading: 'Duke ngarkuar',
    errorTitle: 'Ndodhi një gabim',
    loadFailed: 'Të dhënat nuk u ngarkuan.',
  },

  /** Messages shown when the server cannot be reached or gives no message of its own. */
  network: {
    offline: 'Nuk ka lidhje me serverin. Kontrolloni internetin dhe provoni përsëri.',
    genericError: 'Ndodhi një gabim. Provoni përsëri.',
  },

  /** Browser tab title: "Lopët · Kopeja". */
  pageTitle: (title: string) => `${title} · Kopeja`,

  /** Accessible name of the toast area. */
  notifications: 'Njoftimet',

  pagination: {
    defaultNoun: 'rezultate',
    range: (from: string, to: string, total: string, noun: string) => `${from}–${to} nga ${total} ${noun}`,
    previous: 'E mëparshmja',
    next: 'Tjetra',
    page: (page: number, total: number) => `Faqja ${page} nga ${total}`,
  },

  dateInput: {
    placeholder: 'DD.MM.VVVV',
    openCalendar: 'Zgjidh datën nga kalendari',
  },

  /** Small status pills next to a cow. The breeding states use `BREEDING_DISPLAY_LABELS`. */
  badges: {
    listLabel: 'Etiketat e lopës',
    noEarTag: 'Pa vathë',
    vaccineOverdue: 'Vaksinë e vonuar',
    milkWithdrawalShort: (until: string) => `Karencë qumështi deri më ${until}`,
    meatWithdrawalShort: (until: string) => `Karencë mishi deri më ${until}`,
  },

  /** Pieces of an age text: "2 vjeç 3 muaj", "7 muaj", "12 ditë". */
  age: {
    years: (n: number) => `${n} vjeç`,
    months: (n: number) => `${n} muaj`,
    oneDay: '1 ditë',
    days: (n: number) => `${n} ditë`,
  },

  /** Counts with the right Albanian plural. */
  count: {
    hens: (n: number) => (n === 1 ? '1 pulë' : `${n} pula`),
    animals: (n: number) => (n === 1 ? '1 kafshë' : `${n} kafshë`),
    plans: (n: number) => (n === 1 ? '1 plan' : `${n} plane`),
  },

  /** "Mos e shit qumështin deri më 03.12.2026" (wording from the spec; eggs take "i": "Mos i shit vezët"). */
  withdrawalSentence: (what: string, until: string, plural = false) => `Mos ${plural ? 'i' : 'e'} shit ${what} deri më ${until}`,

  /** Names used when a record has no name of its own. */
  defaults: { vaccine: 'Vaksinë', treatment: 'Trajtim', document: 'Dokument' },

  /** Dashboard "recently added" line of a flock. */
  flockSubtitle: (hens: string, purpose: string) => `${hens} · ${purpose}`,

  report: { pdf: pdfLabels, xlsx: xlsxLabels },
};

// ======================================================================
// nav
// ======================================================================
/** Albanian text of the main navigation (sidebar and bottom bar). */
const nav = {
  items: {
    dashboard: 'Paneli',
    cows: 'Lopët',
    flocks: 'Pulat',
    health: 'Shëndeti',
    feeding: 'Ushqimi',
    settings: 'Cilësimet',
  },
};

// ======================================================================
// auth
// ======================================================================
/** Albanian text of the login page ("/hyr"). Components read it as `sq.auth.*`. */
const auth = {
  pageTitle: 'Hyr',

  /** Green brand panel next to the form (desktop only). */
  brandPanel: {
    headline: 'Të gjitha kafshët e fermës, në një vend.',
    subtitle: 'Lopët, pulat, vaksinat dhe dokumentet — gjithmonë pranë jush, edhe në stallë.',
    copyright: (year: number) => `© ${year} Kopeja`,
  },

  login: {
    title: 'Mirë se u kthyet',
    intro: 'Shkruani email-in dhe fjalëkalimin për të hyrë në fermën tuaj.',
    emailLabel: 'Email',
    emailPlaceholder: 'emri@shembull.com',
    passwordLabel: 'Fjalëkalimi',
    passwordPlaceholder: '••••••••',
    showPassword: 'Shfaq fjalëkalimin',
    hidePassword: 'Fshih fjalëkalimin',
    remember: 'Më mbaj të kyçur',
    submit: 'Hyr',
    submitting: 'Duke hyrë…',
    /** Shown when the server gives no message of its own. */
    failed: 'Hyrja nuk u krye. Provoni përsëri.',
    noAccess: 'Nuk keni qasje? Kontaktoni administratorin e fermës.',
    backHome: '← Ktheuni në faqen kryesore',
  },
};

// ======================================================================
// landing
// ======================================================================
/**
 * Albanian text of the public landing page ("/"). Components read it as `sq.landing.*`.
 * Demo data shown in the dashboard / cow / flock mock-ups is part of the copy and lives under `mock`
 * and the `cows` / `chickens` sections.
 */
const landing = {
  meta: {
    title: 'Kopeja – Menaxhimi i fermës për lopë dhe pula',
  },

  header: {
    homeLabel: 'Kopeja, kreu i faqes',
    navLabel: 'Seksionet e faqes',
    login: 'Hyr',
    openMenu: 'Hap menynë',
    closeMenu: 'Mbyll menynë',
    menuTitle: 'Menyja',
    menuDescription: 'Lidhjet për seksionet e faqes',
  },

  /** Section links (header, mobile menu, footer). Keys match the anchor ids in content.ts. */
  nav: {
    features: 'Funksionet',
    how: 'Si funksionon',
    cows: 'Lopët',
    chickens: 'Pulat',
    faq: 'Pyetje',
    contact: 'Kontakti',
  },

  hero: {
    title: 'Të gjitha kafshët e fermës, në një vend',
    subtitle:
      'Kopeja ju ndihmon të ndiqni çdo lopë dhe çdo tufë pulash: vaksinat, ushqimin, qumështin dhe vezët. Pa fletore që humbasin, pa data që harrohen.',
    login: 'Hyr',
    seeHow: 'Shihni si funksionon',
    assurances: ['Punon në telefon, në stallë', 'Të dhënat tuaja janë private', 'Gjithçka në shqip'],
  },

  problem: {
    title: 'Fletorja e fermës nuk mjafton më',
    intro:
      'Sa më shumë kafshë, aq më shumë shënime. Letra dhe kujtesa nuk mjaftojnë më, dhe kjo ndodh në shumë ferma.',
    solution: 'Kopeja i bashkon të gjitha shënimet në një vend të rregullt dhe të sigurt.',
    slips: [
      {
        title: 'Fletorja humbet ose laget',
        text: 'Një shi, një faqe e grisur ose një fletore e harruar në stallë, dhe shënimet e viteve nuk kthehen më.',
        scribble: 'Vatha 0412: kur ka pjellë?',
      },
      {
        title: 'Data e vaksinës harrohet',
        text: 'Me 30 lopë është e lehtë të harrohet cila lopë duhet vaksinuar këtë javë. Një vaksinë e vonuar mund të kushtojë shtrenjtë.',
        scribble: 'Vaksina e dytë, data??',
      },
      {
        title: 'Dokumentet janë kudo',
        text: 'Pasaporta në një sirtar, receta e veterinerit në çantë, fotot në telefon. Kur duhen, nuk gjenden.',
        scribble: 'Pasaporta e Zanës, ku e kam lënë?',
      },
    ],
  },

  features: {
    title: 'Gjithçka që ju duhet për fermën',
    intro: 'Nga numri i vathës te raporti vjetor: çdo gjë ka vendin e vet dhe gjendet me pak prekje.',
    profiles: {
      title: 'Profilet e kafshëve',
      text: 'Çdo lopë ka profilin e vet me foto, numrin e vathës, racën, datën e lindjes, nënën dhe babanë. Pulat ndiqen si tufa, me numrin aktual dhe regjistrin e ngordhjeve.',
      sampleName: 'Bora',
      sampleLine: 'Lopë · Simental · 5 vjeç 8 muaj',
    },
    reminders: {
      title: 'Kujtesat në panel',
      text: 'Paneli tregon çfarë duhet bërë sot dhe këtë javë.',
    },
    health: {
      title: 'Vaksinat dhe shëndeti',
      text: 'Regjistroni vaksinat, trajtimet dhe vizitat te veterineri. Bashkëngjitni dokumentet dhe fotot te kafsha përkatëse.',
    },
    feeding: {
      title: 'Planet e ushqimit',
      text: 'Caktoni çfarë dhe sa ha çdo grup kafshësh, dhe ndryshoni planin kur ndryshon stina.',
    },
    production: {
      title: 'Qumështi dhe vezët',
      text: 'Shënoni litrat e qumështit për çdo lopë dhe vezët e mbledhura për çdo tufë. Shihni ecurinë në grafikë.',
    },
    breeding: {
      title: 'Riprodhimi dhe pjellja',
      text: 'Inseminimet, datat e pritshme të pjelljes dhe viçat e lindur lidhen automatikisht me nënën.',
    },
    qr: {
      title: 'Kodi QR për çdo kafshë',
      text: 'Printoni kodin QR për vathën ose stallën. Skanojeni me telefon dhe profili i kafshës hapet menjëherë.',
    },
    reports: {
      title: 'Raportet PDF',
      text: 'Shkarkoni raporte të gatshme për veterinerin, inspektorin ose kërkesat për subvencione.',
    },
  },

  how: {
    title: 'Si funksionon',
    intro: 'Tri hapa dhe jeni gati.',
    steps: [
      {
        title: 'Hyni në llogarinë tuaj',
        text: 'Llogarinë e krijojmë ne për ju. Shkruani email-in dhe fjalëkalimin dhe hyni nga telefoni ose kompjuteri.',
      },
      {
        title: 'Shtoni kafshët',
        text: 'Shkruani numrin e vathës, shtoni një foto dhe datën e lindjes. Një lopë shtohet për më pak se një minutë.',
      },
      {
        title: 'Ndiqni fermën çdo ditë',
        text: 'Regjistroni vaksinat, qumështin dhe vezët. Kujtesat në panel ju tregojnë çfarë duhet bërë.',
      },
    ],
  },

  cows: {
    title: 'Lopët: çdo kafshë me historinë e vet',
    intro:
      'Çdo lopë, mëshqerrë, viç dhe dem ka profilin e vet. Prekni një skedë për të parë çfarë mund të ndiqni.',
    points: [
      'Gjeni çdo kafshë me kërkim, filtra dhe renditje, edhe kur ka qindra.',
      'Kafshët e shitura ose të ngordhura shkojnë në arkivë. Asnjë kafshë nuk fshihet përgjithmonë.',
      'Bëni foto drejtpërdrejt nga kamera e telefonit.',
    ],
    tabsLabel: 'Skedat e profilit të lopës',
    profile: { name: 'Bora', category: 'Lopë', age: '5 vjeç 8 muaj', status: 'Aktive' },
    chips: { ok: 'E kryer', soon: 'Së shpejti' },
    /** Sample data for each tab of the cow profile. Tab names match the real app. */
    tabs: [
      {
        id: 'te-dhenat',
        label: 'Të dhënat',
        title: 'Identiteti i kafshës',
        rows: [
          { label: 'Numri i vathës', value: '0412' },
          { label: 'Raca', value: 'Simental' },
          { label: 'Data e lindjes', value: '14.03.2021' },
          { label: 'Nëna', value: '0188' },
          { label: 'Qëllimi', value: 'Qumësht' },
          { label: 'Stalla', value: 'Stalla 2' },
        ],
      },
      {
        id: 'shendeti',
        label: 'Shëndeti',
        title: 'Vaksinat, trajtimet dhe vizitat',
        rows: [
          { label: 'Vaksina BVD', value: '12.10.2026', chip: 'ok' },
          { label: 'Vaksina kundër etheve aftoze', value: '24.11.2026', chip: 'soon' },
          { label: 'Trajtim për mastitin', value: '03.08.2026' },
          { label: 'Vizita te veterineri', value: '20.05.2026' },
          { label: 'Dokumente të bashkëngjitura', value: '3 skedarë' },
        ],
      },
      {
        id: 'ushqimi',
        label: 'Ushqimi',
        title: 'Plani i ushqimit',
        rows: [
          { label: 'Sanë', value: '8 kg në ditë' },
          { label: 'Silazh', value: '20 kg në ditë' },
          { label: 'Koncentrat', value: '6 kg në ditë' },
          { label: 'Plani i ri fillon', value: '01.12.2026' },
        ],
      },
      {
        id: 'qumeshti',
        label: 'Qumështi',
        title: 'Prodhimi i qumështit',
        rows: [
          { label: 'Sot', value: '24 litra' },
          { label: 'Mesatarja e 7 ditëve', value: '22,5 litra' },
          { label: 'Java e kaluar', value: '158 litra' },
        ],
      },
      {
        id: 'riprodhimi',
        label: 'Riprodhimi',
        title: 'Inseminimi dhe pjellja',
        rows: [
          { label: 'Inseminimi i fundit', value: '25.03.2026' },
          { label: 'Pjellja e pritshme', value: '02.01.2027', chip: 'soon' },
          { label: 'Pjellje të mëparshme', value: '3' },
          { label: 'Viçat', value: '0301, 0356, 0398' },
        ],
      },
      {
        id: 'pesha',
        label: 'Pesha',
        title: 'Peshimet',
        rows: [
          { label: '10.11.2026', value: '612 kg' },
          { label: '10.10.2026', value: '598 kg' },
          { label: '10.09.2026', value: '585 kg' },
        ],
      },
      {
        id: 'dokumentet',
        label: 'Dokumentet',
        title: 'Dokumentet dhe fotot',
        rows: [
          { label: 'Pasaporta e lopës', value: 'PDF' },
          { label: 'Receta e veterinerit', value: '12.10.2026' },
          { label: 'Certifikata e vaksinimit', value: 'PDF' },
          { label: 'Foto', value: '6 foto' },
        ],
      },
      {
        id: 'historia',
        label: 'Historia',
        title: 'Çdo ngjarje në një vijë kohore',
        rows: [
          { label: '10.11.2026', value: 'U regjistrua pesha: 612 kg' },
          { label: '12.10.2026', value: 'Vaksina BVD' },
          { label: '03.08.2026', value: 'Trajtim për mastitin' },
          { label: '25.03.2026', value: 'Inseminim' },
        ],
      },
    ],
  },

  chickens: {
    title: 'Pulat: ndiqni tufën, jo çdo pulë',
    intro:
      'Për pulat nuk ju duhen numra individualë. Çdo tufë ka numrin e vet, vendin ku mbahet dhe regjistrin e ngordhjeve.',
    tracked: [
      { title: 'Tufa', text: 'Emri, raca dhe qëllimi: vezë, mish ose të dyja.' },
      { title: 'Numri i pulave', text: 'Numri fillestar dhe aktual, që përditësohet vetë.' },
      { title: 'Regjistri i ngordhjeve', text: 'Data, sa pula ngordhën dhe shkaku.' },
      { title: 'Vezët', text: 'Vezët e mbledhura çdo ditë dhe ecuria javore.' },
      { title: 'Ushqimi dhe vaksinat', text: 'Plani i ushqimit dhe vaksinat e tufës.' },
      { title: 'Koteci', text: 'Ku mbahet tufa, me foto dhe shënime.' },
    ],
    /** Decorative flock profile card. */
    card: {
      name: 'Tufa 1 · Kotec A',
      meta: 'Lohmann Brown · Vezë · blerë më 02.03.2026',
      currentLabel: 'Numri aktual',
      currentNote: 'nga 420 në fillim',
      deadLabel: 'Ngordhje gjithsej',
      deadNote: '1,4 % e tufës',
      eggsTitle: 'Vezë të mbledhura, 7 ditët e fundit',
      /** Monday to Sunday */
      weekdays: ['H', 'M', 'M', 'E', 'P', 'S', 'D'],
      mortalityTitle: 'Regjistri i ngordhjeve',
      mortality: [
        { date: '17.11.2026', cause: 'Sëmundje' },
        { date: '09.11.2026', cause: 'Grabitqar' },
        { date: '28.10.2026', cause: 'Sëmundje' },
      ],
    },
  },

  /** Photo section between the chickens and the benefits (photos: Farma Imas, Cermjan). */
  farm: {
    title: 'Ndërtuar për një fermë të vërtetë',
    intro:
      'Mëngjeset e hershme në stallë, kullotat, traktorët dhe puna që nuk pret. Kopeja është menduar për ritmin e përditshëm të fermës, jo për zyrën.',
    text: 'Çdo ekran është bërë për telefonin: butona të mëdhenj, pak shkrim dhe rezultat të menjëhershëm, pikërisht aty ku ndodh puna.',
    credit: 'Fotografitë: Farma Imas, Cermjan',
    captions: {
      aerial: 'Farma nga lart',
      night: 'Oborri në mbrëmje',
    },
  },

  /** Alt texts of the landing page photos (sq.landing.images). Decorative avatars use an empty alt (the name sits next to them). */
  images: {
    hero: 'Stalla e lopëve me çati druri, ku lopët hanë sanë',
    aerial: 'Pamje nga lart e ndërtesave dhe makinerive të fermës',
    night: 'Oborri i fermës i ndriçuar natën, me stallën në të djathtë',
    logo: 'Logoja e Farma Imas, Cermjan',
  },

  benefits: {
    title: 'Më pak shqetësim, më shumë kohë për fermën',
    intro: 'Rregulli nuk është qëllim në vetvete. Qëllimi është të dini gjithmonë ku është çdo gjë.',
    items: [
      {
        title: 'fletore të humbura',
        text: 'Të dhënat ruhen në llogarinë tuaj. Nuk lagen, nuk grisen dhe nuk harrohen në stallë.',
      },
      {
        title: 'e dokumenteve në një vend',
        text: 'Pasaportat, recetat dhe fotot janë të lidhura me kafshën përkatëse.',
      },
      {
        title: 'për të gjetur një lopë',
        text: 'Shkruani numrin e vathës ose emrin dhe profili hapet menjëherë, edhe kur keni shumë kafshë.',
      },
      {
        title: 'nga telefoni',
        text: 'Në stallë, në fushë ose në shtëpi. Mjafton interneti.',
      },
    ],
    /** Unit shown after the animated number of the 3rd benefit ("3 sek"). */
    secondsUnit: ' sek',
  },

  faq: {
    title: 'Pyetje të shpeshta',
    introBefore: 'Nuk e gjeni përgjigjen? ',
    introLink: 'Na kontaktoni',
    introAfter: ' dhe do t’ju përgjigjemi.',
    items: [
      {
        q: 'Për kë është Kopeja?',
        a: 'Për fermerët që mbajnë lopë dhe pula dhe duan t’i kenë shënimet të rregullta: nga ferma familjare me pak lopë deri te ferma me qindra kafshë.',
      },
      {
        q: 'A punon në telefon?',
        a: 'Po. Kopeja është ndërtuar së pari për telefon: butona të mëdhenj, meny në fund të ekranit dhe mundësi për të bërë foto drejtpërdrejt nga kamera. Në kompjuter shfaqet me meny anësore.',
      },
      {
        q: 'A janë të dhënat e mia të sigurta?',
        a: 'Të dhënat tuaja janë private dhe i shihni vetëm ju, pasi të hyni me email dhe fjalëkalim. Fotot dhe dokumentet nuk janë të hapura për askënd tjetër.',
      },
      {
        q: 'A mund të bashkëngjis dokumente dhe foto?',
        a: 'Po. Mund të ngarkoni foto (JPG, PNG, HEIC) dhe dokumente PDF deri në 15 MB për skedar, p.sh. pasaportën e lopës, recetën e veterinerit ose certifikatën e vaksinimit.',
      },
      {
        q: 'Si mund të marr një llogari?',
        a: 'Kopeja nuk ka regjistrim publik. Llogarinë e krijojmë ne për ju. Na kontaktoni me telefon ose email dhe do t’ju japim të dhënat e hyrjes. Nëse harroni fjalëkalimin, na kontaktoni dhe e rivendosim.',
      },
      {
        q: 'A mund të nxjerr raporte?',
        a: 'Po. Çdo lopë dhe çdo tufë ka raportin e vet në PDF, ndërsa lista e kafshëve, vaksinat, qumështi dhe vezët mund të shkarkohen në Excel. Mund t’i printoni, p.sh. për veterinerin ose për kërkesat për subvencione.',
      },
    ],
  },

  contact: {
    title: 'Dëshironi të filloni me Kopejën?',
    intro: 'Llogaritë i krijojmë ne. Na kontaktoni dhe do t’ju krijojmë llogarinë me të dhënat e hyrjes.',
    haveAccount: 'Keni tashmë llogari?',
    login: 'Hyr',
    phoneLabel: 'Telefon',
    emailLabel: 'Email',
    locationLabel: 'Vendndodhja',
    /** Placeholder contact details. Replace before launch. */
    placeholders: {
      phone: '+383 4X XXX XXX',
      email: 'info@kopeja.example',
      location: 'Rr. Shembull nr. 1, Kosovë',
    },
  },

  footer: {
    tagline: 'Menaxhimi i fermës për lopët dhe pulat tuaja, në një vend.',
    navLabel: 'Lidhjet në fund të faqes',
    login: 'Hyr',
    rights: (year: number) => `© ${year} Kopeja. Të gjitha të drejtat e rezervuara.`,
  },

  /** Decorative dashboard shown in the phone + laptop mock-up in the hero. */
  mock: {
    deviceLabel: 'Paneli i Kopejës në kompjuter dhe në telefon',
    nav: ['Paneli', 'Lopët', 'Pulat', 'Shëndeti', 'Ushqimi', 'Cilësimet'],
    phoneNav: ['Paneli', 'Lopët', 'Pulat', 'Shëndeti', 'Më shumë'],
    categories: ['Lopë', 'Mëshqerra', 'Viça', 'Dema'],
    farmName: 'Ferma Dukagjini',
    farmInitials: 'FD',
    farmDate: '19.11.2026',
    dashboardTitle: 'Paneli',
    dashboardSubtitle: 'Çfarë ndodh sot në fermë',
    searchPlaceholder: 'Kërko vathën ose emrin',
    activeCows: 'Lopë aktive',
    chickens: 'Pula',
    inFlocks: 'në 3 tufa',
    flockRows: [
      ['Tufa 1 · Kotec A', '420'],
      ['Tufa 2 · Kotec B', '410'],
      ['Tufa 3 · Kotec A', '410'],
    ],
    milkToday: 'Qumështi sot',
    liters: 'litra',
    last7Days: '7 ditët e fundit',
    remindersTitle: 'Kujtesat',
    recentTitle: 'Të shtuarat së fundmi',
    reminders: [
      { title: 'Vaksina BVD për 6 lopë', when: 'Nesër' },
      { title: 'Pjellje e pritshme: Zana (0388)', when: '02.12.2026' },
      { title: 'Kontrolli i veterinerit', when: '24.11.2026' },
      { title: 'Ushqim i ri për tufën 2', when: 'Sot' },
    ],
    recent: [
      { tag: '0431', title: 'Dielli', sub: 'Viç · Simental · 3 muaj' },
      { tag: '0429', title: 'Lule', sub: 'Mëshqerrë · Holstein · 1 vjeç 2 muaj' },
      { tag: 'Tufa 3', title: 'Lohmann Brown', sub: '420 pula · Kotec A' },
      { tag: '0425', title: 'Mira', sub: 'Lopë · Brown Swiss · 4 vjeç' },
    ],
  },
};

// ======================================================================
// cows
// ======================================================================
/** Albanian UI text for the cow pages. */
const cows = {
  list: {
    title: 'Lopët',
    description: (total: string, archive: boolean) => `${total} ${archive ? 'lopë në arkivë' : 'lopë aktive'}`,
    descriptionFallback: 'Të gjitha lopët e fermës suaj',
    addCow: 'Shto lopë',
    addFirstCow: 'Shto lopën e parë',
    noun: 'lopë',
    tabs: { label: 'Lopët aktive ose të arkivuara', active: 'Aktive', archive: 'Arkiva' },
    search: {
      placeholder: 'Kërko sipas numrit të vathës ose emrit',
      label: 'Kërko lopë',
      clear: 'Pastro kërkimin',
    },
    filtersButton: 'Filtra',
    sortBy: 'Rendit sipas:',
    sortOptions: {
      'earTag:asc': 'Numri i vathës (A → Z)',
      'earTag:desc': 'Numri i vathës (Z → A)',
      'name:asc': 'Emri (A → Z)',
      'name:desc': 'Emri (Z → A)',
      'age:asc': 'Mosha (më të rinjtë)',
      'age:desc': 'Mosha (më të vjetrit)',
      'category:asc': 'Kategoria',
      'createdAt:desc': 'Të shtuarat së fundmi',
    },
    clearFilters: 'Pastro filtrat',
    loadError: 'Lopët nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
    empty: {
      archiveTitle: 'Arkiva është e zbrazët',
      archiveDescription: 'Lopët e shitura, të ngordhura ose të therura do të shfaqen këtu.',
      noResultsTitle: 'Asnjë lopë nuk u gjet',
      noResultsDescription: 'Provoni një kërkim tjetër ose hiqni disa filtra.',
      searchArchive: 'Kërko edhe në arkivë',
      noneTitle: 'Ende nuk keni asnjë lopë',
      noneDescription: 'Shtoni lopën e parë për të filluar: numri i vathës, foto, raca dhe më shumë.',
    },
    bulk: {
      region: 'Veprime për lopët e zgjedhura',
      selectedOne: '1 lopë e zgjedhur',
      selectedMany: (n: string) => `${n} lopë të zgjedhura`,
      vaccinate: 'Regjistro vaksinë',
      printLabels: 'Printo etiketat',
      clear: 'Pastro zgjedhjen',
    },
    sheet: {
      title: 'Filtra',
      description: 'Zgjidhni çfarë dëshironi të shihni në listë.',
      clear: 'Pastro',
      show: (total?: string) => (total ? `Shfaq (${total})` : 'Shfaq'),
    },
  },

  filters: {
    category: 'Kategoria',
    sex: 'Gjinia',
    breed: 'Raca',
    location: 'Stalla / vendndodhja',
    archiveStatus: 'Statusi në arkivë',
    all: 'Të gjitha',
    both: 'Të dyja',
    allBreeds: 'Të gjitha racat',
    allArchive: 'Të gjitha në arkivë',
  },

  table: {
    photo: 'Foto',
    earTag: 'Numri i vathës',
    name: 'Emri',
    category: 'Kategoria',
    age: 'Mosha',
    location: 'Vendndodhja',
    status: 'Statusi',
    selectPage: 'Zgjidh ose hiq të gjitha lopët e kësaj faqeje',
    select: (title: string) => `Zgjidh ${title}`,
  },


  form: {
    titleNew: 'Shto lopë',
    titleEdit: 'Ndrysho lopën',
    descriptionNew: 'Plotësoni të dhënat e lopës. Vetëm numri i vathës është i detyrueshëm.',
    backToProfile: 'Ktheuni te profili',
    backToList: 'Të gjitha lopët',
    notFound: 'Kjo lopë nuk u gjet.',
    loadError: 'Lopa nuk u ngarkua.',
    toasts: {
      photosFailed: 'Lopa u ruajt, por fotot nuk u ngarkuan. Provoni t’i shtoni përsëri.',
      saved: 'Ndryshimet u ruajtën.',
      created: 'Lopa u shtua me sukses.',
      checkMarked: 'Kontrolloni fushat e shënuara.',
      fixFields: 'Disa fusha duhen korrigjuar.',
    },
    sections: {
      basics: 'Të dhënat bazë',
      origin: 'Origjina',
      parents: 'Prindërit',
      parentsDescription: 'Zgjidhni nga kafshët e fermës, ose shkruani numrin e vathës nëse prindi nuk është në fermë.',
      official: 'Regjistrimi zyrtar',
      photos: 'Foto',
      photosDescription: 'Fotoja e parë është fotoja kryesore. Mund të bëni foto drejtpërdrejt me telefon.',
      notes: 'Shënime',
      status: 'Statusi',
    },
    fields: {
      earTag: {
        label: 'Numri i vathës',
        placeholder: 'P.sh. XK-10420031',
        temporaryHint: 'Vathë e përkohshme. Shkruani vathën e vërtetë kur ta merrni.',
      },
      name: { label: 'Emri', placeholder: 'P.sh. Bardha' },
      category: 'Kategoria',
      sex: {
        label: 'Gjinia',
        hintAuto: 'Caktohet automatikisht nga kategoria.',
        hintCalf: 'Zgjidhni gjininë e viçit.',
      },
      purpose: 'Qëllimi',
      breed: 'Raca',
      none: '— Pa zgjedhur —',
      dateOfBirth: {
        label: 'Data e lindjes',
        hintAge: (age: string) => `Mosha: ${age}`,
        hintAuto: 'Mosha llogaritet automatikisht.',
      },
      color: { label: 'Ngjyra dhe shenjat', placeholder: 'P.sh. e bardhë me njolla të zeza' },
      location: {
        label: 'Stalla / vendndodhja',
        addHintBefore: 'Shtoni stalla te ',
        addHintLink: 'Cilësimet',
        addHintAfter: '.',
      },
      origin: { label: 'Si erdhi në fermë?', aria: 'Origjina' },
      purchaseDate: 'Data e blerjes',
      seller: { label: 'Shitësi', placeholder: 'Emri i shitësit' },
      purchasePrice: 'Çmimi i blerjes',
      mother: 'Nëna',
      father: 'Babai',
      registration: { label: 'Numri i regjistrimit / pasaportës', hint: 'Opsional.' },
      notes: { label: 'Shënime', placeholder: 'Çdo gjë tjetër që dëshironi të mbani mend…' },
    },
    actions: {
      cancel: 'Anulo',
      saving: 'Duke ruajtur…',
      saveChanges: 'Ruaj ndryshimet',
      save: 'Ruaj',
    },
  },

  status: {
    label: 'Statusi',
    noteBefore: 'Kur një lopë nuk është më aktive, ajo kalon në ',
    noteStrong: 'Arkivë',
    noteAfter: ' (nuk fshihet kurrë).',
    date: { SOLD: 'Data e shitjes', DEAD: 'Data e ngordhjes', SLAUGHTERED: 'Data e therjes' },
    salePrice: 'Çmimi i shitjes',
    reason: 'Arsyeja',
    reasonPlaceholder: {
      SOLD: 'P.sh. shitur te blegtori…',
      DEAD: 'P.sh. sëmundje, aksident…',
      SLAUGHTERED: 'P.sh. për mish, festë…',
    },
    dialog: {
      title: 'Ndrysho statusin',
      description: (label: string) => `${label}. Lopët jo aktive ruhen në Arkivë dhe nuk fshihen kurrë.`,
      cancel: 'Anulo',
      save: 'Ruaj',
      reactivated: 'Lopa u riaktivizua.',
      archived: 'Statusi u ndryshua. Lopa kaloi në Arkivë.',
    },
  },

  parent: {
    pick: 'Zgjidh nga ferma',
    searchPlaceholder: 'Kërko sipas vathës ose emrit…',
    searching: 'Duke kërkuar…',
    empty: 'Asnjë kafshë nuk u gjet.',
    clear: 'Hiq zgjedhjen',
    tagLabel: (label: string) => `${label} – numri i vathës (nëse nuk është në fermë)`,
    tagPlaceholder: 'Ose shkruani numrin e vathës',
  },

  photos: {
    gallery: 'Zgjidh foto',
    camera: 'Bëj foto',
    main: 'Kryesore',
    makeMain: 'Bëje kryesore',
    makeMainAria: 'Bëje foto kryesore',
    removeAria: 'Hiq foton',
    deleteAria: 'Fshij foton',
    openAria: (n: number) => `Hap foton ${n}`,
    hint: 'Fotoja e parë është fotoja kryesore. Formatet: JPG, PNG, HEIC (deri në 15 MB secila).',
    tooManyPending: (max: number) => `Mund të shtoni deri në ${max} foto.`,
    tooManyCow: (max: number) => `Mund të ngarkoni deri në ${max} foto për një lopë.`,
    empty: 'Ende nuk ka foto.',
    emptyEditableHint: ' Shtoni foto me butonat më poshtë.',
    uploading: 'Duke ngarkuar fotot…',
    uploaded: 'Fotot u ngarkuan.',
    uploadFailed: 'Fotot nuk u ngarkuan.',
    mainChanged: 'Fotoja kryesore u ndryshua.',
    deleted: 'Fotoja u fshi.',
    viewerTitle: 'Foto e lopës',
    viewerDescription: 'Pamje e zmadhuar e fotos',
    previous: 'Foto e mëparshme',
    next: 'Foto tjetër',
    confirmDeleteTitle: 'Të fshihet kjo foto?',
    confirmDeleteDescription: 'Fotoja do të hiqet përgjithmonë nga profili i lopës.',
    notAllowed: (name: string) => `"${name}" nuk lejohet. Lejohen vetëm foto JPG, PNG ose HEIC.`,
    tooBig: (name: string) => `"${name}" është shumë e madhe (maksimumi 15 MB).`,
  },


  profile: {
    titleFallback: 'Lopa',
    backToList: 'Të gjitha lopët',
    notFound: 'Kjo lopë nuk u gjet. Ndoshta adresa është e gabuar.',
    loadError: 'Lopa nuk u ngarkua.',
    edit: 'Ndrysho',
    changeStatus: 'Ndrysho statusin',
    tabs: {
      'te-dhenat': 'Të dhënat',
      shendeti: 'Shëndeti',
      ushqimi: 'Ushqimi',
      qumeshti: 'Qumështi',
      riprodhimi: 'Riprodhimi',
      pesha: 'Pesha',
      dokumentet: 'Dokumentet',
      historia: 'Historia',
    },
  },

  data: {
    statusTitle: (label: string) => `Statusi: ${label}`,
    statusDescription: 'Kjo lopë ndodhet në Arkivë.',
    statusDate: 'Data',
    statusReason: 'Arsyeja',
    salePrice: 'Çmimi i shitjes',
    basics: 'Të dhënat bazë',
    earTag: 'Numri i vathës',
    name: 'Emri',
    category: 'Kategoria',
    sex: 'Gjinia',
    breed: 'Raca',
    purpose: 'Qëllimi',
    dateOfBirth: 'Data e lindjes',
    color: 'Ngjyra dhe shenjat',
    location: 'Stalla / vendndodhja',
    origin: 'Origjina',
    purchaseDate: 'Data e blerjes',
    seller: 'Shitësi',
    purchasePrice: 'Çmimi i blerjes',
    official: 'Regjistrimi zyrtar',
    registration: 'Nr. i regjistrimit / pasaportës',
    photos: 'Foto',
    notes: 'Shënime',
    noNotes: 'Nuk ka shënime. Mund t’i shtoni te “Ndrysho”.',
  },


  history: {
    loadError: 'Historia nuk u ngarkua.',
    emptyTitle: 'Ende nuk ka ngjarje',
    emptyDescription: 'Çdo gjë që ndodh me këtë lopë do të shfaqet këtu.',
    unknownField: '—',
    fields: {
      earTag: 'numri i vathës',
      name: 'emri',
      sex: 'gjinia',
      breed: 'raca',
      dateOfBirth: 'data e lindjes',
      colorMarkings: 'ngjyra dhe shenjat',
      purpose: 'qëllimi',
      origin: 'origjina',
      purchaseDate: 'data e blerjes',
      seller: 'shitësi',
      purchasePrice: 'çmimi i blerjes',
      motherId: 'nëna',
      motherEarTag: 'nëna',
      fatherId: 'babai',
      fatherEarTag: 'babai',
      registrationNumber: 'numri i regjistrimit',
      notes: 'shënimet',
    } as Record<string, string>,
    events: {
      birth: { title: 'Lindja', bornOnFarm: 'Lindur në fermë', bornElsewhere: 'Lindur jashtë fermës' },
      purchase: {
        title: 'Blerja',
        from: (seller: string) => `Nga ${seller}`,
        forPrice: (price: string) => `për ${price}`,
      },
      registered: 'U shtua në sistem',
      updated: {
        title: 'U ndryshuan të dhënat',
        detail: (fields: string) => `U ndryshuan: ${fields}.`,
      },
      status: {
        title: (label: string) => `Statusi: ${label}`,
        reactivated: 'U riaktivizua',
        sold: 'E shitur',
        soldFor: (price: string) => `E shitur për ${price}`,
        dead: 'Ngordhi',
        slaughtered: 'U ther',
      },
      location: { title: 'Ndryshim vendndodhjeje', none: 'Pa vendndodhje' },
      category: { title: 'Ndryshim kategorie' },
      photo: { one: 'U shtua një foto', many: (n: number) => `U shtuan ${n} foto` },
      vaccination: {
        title: (name: string) => `Vaksinë: ${name}`,
        dose: (dose: string) => `doza ${dose}`,
        nextDue: (date: string) => `afati i radhës ${date}`,
      },
      treatment: { title: (diagnosis: string) => `Trajtim: ${diagnosis}` },
      vetVisit: { title: (diagnosis: string) => `Vizitë te veterineri: ${diagnosis}` },
      withdrawal: {
        milk: (date: string) => `karenca e qumështit deri më ${date}`,
        meat: (date: string) => `karenca e mishit deri më ${date}`,
      },
      document: { title: (title: string) => `U shtua dokument: ${title}` },
      feedingPlan: {
        title: (name: string) => `Plan ushqimi: ${name}`,
        until: (date: string) => `deri më ${date}`,
        active: 'aktiv',
      },
      weight: {
        title: (kg: string) => `Peshimi: ${kg} kg`,
        estimated: 'e vlerësuar',
      },
      heat: 'Ngrohja',
      insemination: { title: 'Inseminimi', bull: (name: string) => `dem ${name}` },
      pregnancyCheck: 'Kontrolli i barrës',
      calving: {
        title: 'Pjellja',
        female: 'femër',
        male: 'mashkull',
        dead: ' (ngordhur)',
        calves: (n: number, list: string) => `${n} ${n === 1 ? 'viç' : 'viça'}: ${list}`,
      },
    },
  },

};

// ======================================================================
// flocks
// ======================================================================
/** Albanian UI text for the flock pages. */
const flocks = {
  list: {
    title: 'Pulat',
    description: 'Tufat e pulave të fermës suaj, me numrin aktual dhe ngordhjet.',
    addFlock: 'Shto tufë',
    noun: 'tufa',
    search: { placeholder: 'Kërko tufë sipas emrit', label: 'Kërko tufë sipas emrit' },
    filtersButton: 'Filtra',
    filterLabels: {
      breed: 'Raca',
      purpose: 'Qëllimi',
      location: 'Vendndodhja',
      status: 'Statusi',
      sort: 'Rendit sipas',
    },
    all: { breeds: 'Të gjitha racat', purposes: 'Çdo qëllim', locations: 'Çdo vendndodhje' },
    clearFilters: 'Pastro filtrat',
    loadError: 'Tufat nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
    empty: {
      noResultsTitle: 'Asnjë tufë nuk u gjet',
      noResultsDescription: 'Provoni një emër tjetër ose hiqni disa filtra.',
      noneTitle: 'Ende nuk keni asnjë tufë',
      noneDescription: 'Shtoni tufën e parë të pulave për të ndjekur numrin, ngordhjet dhe vezët.',
    },
  },

  status: {
    ACTIVE: 'Aktive',
    ARCHIVED: 'Të arkivuara',
    ALL: 'Të gjitha',
  },

  sortOptions: {
    'name:asc': 'Emri (A–Z)',
    'name:desc': 'Emri (Z–A)',
    'currentCount:desc': 'Më shumë pula',
    'currentCount:asc': 'Më pak pula',
    'acquiredDate:desc': 'Marrë së fundmi',
    'acquiredDate:asc': 'Marrë më herët',
    'createdAt:desc': 'Shtuar së fundmi',
  },

  birds: {
    one: '1 pulë',
    many: (n: string) => `${n} pula`,
  },

  table: {
    flock: 'Tufa',
    purpose: 'Qëllimi',
    currentCount: 'Pula aktuale',
    location: 'Vendndodhja',
    acquired: 'Marrë më',
    status: 'Statusi',
    noBreed: 'Pa racë të caktuar',
    outOf: (n: string) => `nga ${n}`,
    noBirds: 'Pa pula',
  },

  form: {
    titleNew: 'Shto tufë',
    pageTitleNew: 'Tufë e re',
    titleEdit: 'Ndrysho tufën',
    backToFlock: 'Ktheuni te tufa',
    backToList: 'Pulat',
    loading: 'Duke ngarkuar',
    notFound: 'Tufa nuk u gjet.',
    loadError: 'Tufa nuk u ngarkua. Provoni përsëri.',
    toasts: {
      photoFailed: 'Tufa u ruajt, por fotoja nuk u ngarkua. Provoni ta shtoni përsëri me “Ndrysho”.',
      saved: 'Ndryshimet u ruajtën.',
      created: 'Tufa u shtua.',
    },
    sections: {
      data: 'Të dhënat e tufës',
      count: 'Numri i pulave',
      countDescription: 'Numri aktual fillon i barabartë me numrin fillestar dhe zvogëlohet kur regjistroni ngordhje.',
      photo: 'Foto',
      notes: 'Shënime',
    },
    fields: {
      name: { label: 'Emri i tufës', placeholder: 'P.sh. Koteci 1 – Pula për vezë' },
      breed: { label: 'Raca', placeholder: 'Zgjidhni racën' },
      none: 'Pa zgjedhur',
      purpose: 'Qëllimi',
      acquiredDate: 'Data e marrjes',
      location: {
        label: 'Vendndodhja (koteci)',
        placeholder: 'Zgjidhni vendndodhjen',
        noneHint: 'Ende nuk keni vendndodhje. ',
        addLink: 'Shtoni te Cilësimet',
      },
      startingCount: { label: 'Numri fillestar', placeholder: 'P.sh. 300' },
      currentCount: {
        label: 'Numri aktual',
        hint: 'Përditësohet vetë kur regjistroni ngordhje. Ndryshojeni këtu vetëm për korrigjim (p.sh. pas shitjes së pulave).',
      },
      notes: { label: 'Shënime', placeholder: 'Çdo gjë e rëndësishme për këtë tufë…' },
    },
    actions: { cancel: 'Anulo', save: 'Ruaj' },
  },

  photo: {
    alt: 'Fotoja e tufës',
    chosen: 'Fotoja u zgjodh',
    none: 'Ende pa foto',
    gallery: 'Zgjidh foto',
    camera: 'Bëj foto',
    remove: 'Hiq foton',
    wrongType: 'Lejohen vetëm foto JPG, PNG ose HEIC.',
    tooBig: 'Fotoja është shumë e madhe. Madhësia maksimale është 15 MB.',
  },

  info: {
    breed: 'Raca',
    purpose: 'Qëllimi',
    acquired: 'Data e marrjes',
    ago: (age: string) => `(${age} më parë)`,
    startingCount: 'Numri fillestar',
    currentCount: 'Numri aktual',
    location: 'Vendndodhja',
    createdAt: 'Shtuar në sistem',
    notes: 'Shënime',
    noNotes: 'Nuk ka shënime për këtë tufë.',
  },

  profile: {
    back: 'Pulat',
    loading: 'Duke ngarkuar',
    titleFallback: 'Tufa',
    notFound: 'Kjo tufë nuk ekziston ose nuk është e juaja.',
    loadError: 'Tufa nuk u ngarkua. Provoni përsëri.',
    photoAlt: (name: string) => `Foto e tufës ${name}`,
    countCaption: (count: number, starting: string) =>
      `${count === 1 ? 'pulë' : 'pula'} nga ${starting} në fillim`,
    noBirds: 'Pa pula. Kjo tufë nuk numërohet në kujtesat dhe listat e punës.',
    aliveAria: (percent: number) => `${percent} % e pulave fillestare janë ende në tufë`,
    edit: 'Ndrysho',
    archive: 'Arkivo',
    restore: 'Riaktivizo',
    toasts: { restored: 'Tufa u riaktivizua.', archived: 'Tufa u arkivua.' },
    confirm: {
      restoreTitle: 'Të riaktivizohet tufa?',
      archiveTitle: 'Të arkivohet tufa?',
      restoreDescription: (name: string) =>
        `“${name}” do të kthehet te tufat aktive dhe do të numërohet përsëri në Panel.`,
      archiveDescription: (name: string) =>
        `“${name}” nuk fshihet. Do ta gjeni te filtri “Të arkivuara” dhe mund ta riaktivizoni kurdo. Pulat e saj nuk numërohen më në Panel.`,
    },
    tabsAria: 'Pjesët e profilit të tufës',
    tabs: {
      'te-dhenat': 'Të dhënat',
      shendeti: 'Shëndeti',
      ushqimi: 'Ushqimi',
      vezet: 'Vezët',
      dokumentet: 'Dokumentet',
      historia: 'Historia',
    },
  },

  mortality: {
    stats: {
      current: 'Numri aktual',
      starting: 'Numri fillestar',
      total: 'Ngordhur gjithsej',
      rate: 'Ngordhshmëria',
    },
    title: 'Regjistri i ngordhjeve',
    add: 'Regjistro ngordhje',
    loadError: 'Regjistri nuk u ngarkua.',
    emptyTitle: 'Asnjë ngordhje e regjistruar',
    emptyDescription:
      'Kur ngordh një pulë, regjistroni datën, numrin dhe shkakun. Numri aktual i tufës përditësohet vetë.',
    noCause: 'Pa shkak të shënuar',
    deleteAria: (date: string) => `Fshij regjistrimin e ${date}`,
    deleted: 'Regjistrimi u fshi dhe numri aktual u përditësua.',
    confirmDeleteTitle: 'Të fshihet ky regjistrim?',
    confirmDeleteDescription: (date: string, birds: string, count: number) =>
      `Regjistrimi i ${date} (${birds}) do të fshihet dhe numri aktual i tufës do të rritet me ${count}.`,
    causes: ['Sëmundje', 'Grabitqar', 'Të ftohtit', 'Nxehtësia', 'Lëndim', 'Shkaqe të panjohura'],
    dialog: {
      title: 'Regjistro ngordhje',
      description: (birds: string) => `Aktualisht në tufë: ${birds}. Numri aktual zvogëlohet vetë.`,
      date: 'Data',
      count: { label: 'Sa pula ngordhën', placeholder: 'P.sh. 3' },
      cause: { label: 'Shkaku (opsional)', placeholder: 'Shkruani ose zgjidhni më poshtë' },
      cancel: 'Anulo',
      save: 'Ruaj',
      saved: (birds: string, current: number) =>
        `U regjistrua: ${birds}. Numri aktual tani është ${current}.`,
    },
  },

  history: {
    loading: 'Duke ngarkuar',
    loadError: 'Historia nuk u ngarkua.',
    emptyTitle: 'Ende nuk ka ngjarje',
    emptyDescription: 'Çdo gjë që ndodh me këtë tufë do të shfaqet këtu.',
    unknownField: '—',
    fields: {
      name: 'emri',
      breed: 'raca',
      purpose: 'qëllimi',
      acquiredDate: 'data e marrjes',
      startingCount: 'numri fillestar',
      locationId: 'vendndodhja',
      notes: 'shënimet',
    } as Record<string, string>,
    events: {
      acquired: { title: 'Tufa u mor', bought: (birds: string) => `U blenë ${birds}` },
      registered: 'U shtua në sistem',
      updated: {
        title: 'U ndryshuan të dhënat',
        detail: (fields: string) => `U ndryshuan: ${fields}.`,
      },
      countChanged: {
        title: 'Ndryshim i numrit të pulave',
        detail: (from: string, to: string) => `Numri i pulave u ndryshua nga ${from} në ${to}`,
      },
      archived: 'Tufa u arkivua',
      restored: 'Tufa u riaktivizua',
      photo: { removed: 'Fotoja u hoq', changed: 'U ndryshua fotoja' },
      mortality: {
        one: 'Ngordhi 1 pulë',
        many: (n: string) => `Ngordhën ${n} pula`,
      },
      vaccination: {
        title: (name: string) => `Vaksinë: ${name}`,
        dose: (dose: string) => `doza ${dose}`,
        nextDue: (date: string) => `afati i radhës ${date}`,
      },
      treatment: { title: (diagnosis: string) => `Trajtim: ${diagnosis}` },
      vetVisit: { title: (diagnosis: string) => `Vizitë te veterineri: ${diagnosis}` },
      withdrawal: {
        eggs: (date: string) => `karenca e vezëve deri më ${date}`,
        meat: (date: string) => `karenca e mishit deri më ${date}`,
      },
      document: { title: (title: string) => `U shtua dokument: ${title}` },
      feedingPlan: {
        title: (name: string) => `Plan ushqimi: ${name}`,
        until: (date: string) => `deri më ${date}`,
        active: 'aktiv',
      },
    },
  },

};

// ======================================================================
// settings
// ======================================================================
/** Albanian text of the Settings (Cilësimet) cards: farm, locations, breeds, password. */
const settings = {
  farm: {
    title: 'Ferma',
    description: 'Emri i fermës dhe i pronarit shfaqen në meny dhe në Panel.',
    farmName: 'Emri i fermës',
    ownerName: 'Emri i pronarit',
    loginEmail: 'Email-i i hyrjes:',
    saved: 'Të dhënat e fermës u ruajtën.',
  },

  locations: {
    title: 'Vendndodhjet',
    description: 'Stallat dhe kotecet e fermës. I zgjidhni kur shtoni një lopë ose një tufë.',
    addLabel: 'Shto vendndodhje të re',
    addPlaceholder: 'p.sh. Stalla 3 ose Koteci 2',
    added: (name: string) => `"${name}" u shtua.`,
    loadFailed: 'Vendndodhjet nuk u ngarkuan.',
    empty: 'Ende nuk keni asnjë vendndodhje. Shtoni të parën më sipër, p.sh. "Stalla 1".',
    usage: {
      cows: (n: number) => `${n} lopë`,
      flocks: (n: number) => (n === 1 ? '1 tufë' : `${n} tufa`),
      free: 'E lirë',
    },
    rename: {
      title: 'Ndrysho emrin',
      description: 'Kafshët dhe tufat që janë këtu do të mbeten në të njëjtin vend, me emrin e ri.',
      label: 'Emri',
      aria: (name: string) => `Ndrysho emrin e "${name}"`,
      done: 'Emri u ndryshua.',
    },
    remove: {
      aria: (name: string) => `Fshij "${name}"`,
      /** Same rule as the server: a place that still has animals cannot be removed. */
      inUse: (name: string, n: number) => `"${name}" përdoret nga ${n} kafshë/tufa. Zhvendosini ato më parë, pastaj fshijeni.`,
      confirmTitle: (name: string) => `Të fshihet "${name}"?`,
      confirmTitleFallback: 'Të fshihet vendndodhja?',
      confirmDescription: 'Vendndodhja hiqet nga lista. Asnjë kafshë ose tufë nuk preket, sepse askush nuk e përdor.',
      done: 'Vendndodhja u fshi.',
    },
  },

  breeds: {
    title: 'Racat tuaja',
    description: 'Shtoni racat që nuk janë në listën e gatshme. Do të shfaqen te formularët dhe filtrat.',
    speciesAria: 'Lloji i kafshës',
    species: { cows: 'Lopë', chickens: 'Pula' },
    addLabel: 'Shto racë të re',
    placeholder: { cows: 'p.sh. Limousin', chickens: 'p.sh. Ross 308' },
    added: (name: string) => `Raca "${name}" u shtua.`,
    mineHeading: 'Racat tuaja',
    emptyMine: { cows: 'Nuk keni shtuar asnjë racë lopësh.', chickens: 'Nuk keni shtuar asnjë racë pulash.' },
    loadFailed: 'Racat nuk u ngarkuan.',
    removeAria: (name: string) => `Hiq racën "${name}"`,
    builtInHeading: 'Racat e gatshme',
    builtInNote: 'Këto janë gjithmonë në listë dhe nuk mund të hiqen.',
    confirmTitle: (name: string) => `Të hiqet raca "${name}"?`,
    confirmTitleFallback: 'Të hiqet raca?',
    confirmDescription: 'Kafshët që e kanë këtë racë nuk ndryshojnë. Raca thjesht hiqet nga lista e zgjedhjes.',
    confirmLabel: 'Hiq',
    removed: 'Raca u hoq nga lista.',
  },

  password: {
    title: 'Ndrysho fjalëkalimin',
    description: 'Përdorni të paktën 8 karaktere. Pas ndryshimit, pajisjet e tjera do të duhet të hyjnë përsëri.',
    current: 'Fjalëkalimi aktual',
    next: 'Fjalëkalimi i ri',
    confirm: 'Përsëritni fjalëkalimin e ri',
    submit: 'Ndrysho fjalëkalimin',
    done: 'Fjalëkalimi u ndryshua. Pajisjet e tjera u shkëputën nga llogaria.',
    show: 'Shfaq fjalëkalimin',
    hide: 'Fshih fjalëkalimin',
  },
};

// ======================================================================
// validation
// ======================================================================
/**
 * Albanian validation messages (zod), shown under form fields on the phone and in the API's `fieldErrors`.
 * Plain data and functions only (no imports), so schemas, the server and the client can all read them.
 */
const validation = {
  // ----- generic fallbacks (used when a schema gives no message of its own)
  required: 'Kjo fushë është e detyrueshme',
  invalidValue: 'Vlera nuk është e vlefshme',
  number: 'Shkruani një numër të vlefshëm',
  integer: 'Shkruani një numër të plotë',
  tooShort: (n: number) => `Duhet të ketë të paktën ${n} shkronja`,
  tooLong: (n: number) => `Mund të ketë më së shumti ${n} shkronja`,
  numberMin: (n: number) => `Vlera duhet të jetë të paktën ${n}`,
  numberMax: (n: number) => `Vlera nuk mund të jetë më e madhe se ${n}`,
  tooSmall: 'Vlera është shumë e vogël',
  tooBig: 'Vlera është shumë e madhe',
  email: 'Email-i nuk është i vlefshëm',
  format: 'Formati nuk është i vlefshëm',
  choose: 'Zgjidhni një vlerë të vlefshme',

  // ----- dates and money
  date: {
    invalid: 'Shkruani një datë të vlefshme',
    enter: 'Shkruani datën',
    enterStart: 'Shkruani datën e fillimit',
    future: 'Data nuk mund të jetë në të ardhmen',
  },
  money: 'Shkruani një shumë të vlefshme, p.sh. 1250 ose 1250,50',
  maxChars: (n: number) => `Mund të ketë më së shumti ${n} shkronja`,
  nameMaxChars: (n: number) => `Emri mund të ketë më së shumti ${n} shkronja`,

  // ----- login, profile, password
  auth: {
    enterEmail: 'Shkruani email-in',
    enterPassword: 'Shkruani fjalëkalimin',
    farmName: 'Shkruani emrin e fermës',
    ownerName: 'Shkruani emrin e pronarit',
    currentPassword: 'Shkruani fjalëkalimin aktual',
    newPasswordMin: (n: number) => `Fjalëkalimi i ri duhet të ketë të paktën ${n} karaktere`,
    newPasswordMax: (n: number) => `Fjalëkalimi mund të ketë më së shumti ${n} karaktere`,
    repeatPassword: 'Përsëritni fjalëkalimin e ri',
    mismatch: 'Fjalëkalimet nuk përputhen',
  },

  // ----- cows
  cow: {
    earTagRequired: 'Numri i vathës është i detyrueshëm',
    earTagMax: (n: number) => `Numri i vathës mund të ketë më së shumti ${n} karaktere`,
    category: 'Zgjidhni kategorinë',
    sex: 'Zgjidhni gjininë',
    purpose: 'Zgjidhni qëllimin',
    origin: 'Zgjidhni origjinën',
    status: 'Zgjidhni statusin',
    birthDateFuture: 'Data e lindjes nuk mund të jetë në të ardhmen',
    femaleOnly: 'Kjo kategori është vetëm për femra',
    maleOnly: 'Kjo kategori është vetëm për meshkuj',
  },

  // ----- flocks
  flock: {
    name: 'Shkruani emrin e tufës',
    purpose: 'Zgjidhni qëllimin',
    startingCount: 'Shkruani numrin e pulave',
    startingCountMin: 'Numri fillestar duhet të jetë të paktën 1',
    currentCount: 'Shkruani numrin aktual',
    notNegative: 'Numri nuk mund të jetë negativ',
    deadCount: 'Shkruani sa pula ngordhën',
    deadCountMin: 'Numri duhet të jetë të paktën 1',
  },

  // ----- stalls and breeds in Cilësimet
  settings: {
    enterName: 'Shkruani emrin',
    breedName: 'Shkruani emrin e racës',
  },

  // ----- health records, vaccines, documents
  health: {
    daysCount: 'Shkruani numrin e ditëve',
    daysNotNegative: 'Numri nuk mund të jetë negativ',
    daysMax: 'Maksimumi është 365 ditë',
    kind: 'Zgjidhni llojin',
    animal: 'Zgjidhni një lopë ose një tufë',
    vaccineName: 'Zgjidhni ose shkruani vaksinën',
    nextDueBeforeGiven: 'Afati i radhës nuk mund të jetë para datës së dhënies',
    diagnosis: 'Shkruani problemin ose diagnozën',
    chooseCow: 'Zgjidhni të paktën një lopë',
    chooseCategory: 'Zgjidhni kategorinë',
    chooseStall: 'Zgjidhni stallën',
    templateName: 'Shkruani emrin e vaksinës',
    templateNameMax: (n: number) => `Emri mund të ketë më së shumti ${n} shkronja`,
    intervalDays: 'Shkruani numrin e ditëve',
    intervalMin: 'Minimumi është 1 ditë',
    intervalMax: 'Maksimumi është 3650 ditë',
    documentTitle: 'Shkruani titullin',
    documentTitleMax: (n: number) => `Titulli mund të ketë më së shumti ${n} shkronja`,
  },

  // ----- breeding
  breeding: {
    kind: 'Zgjidhni llojin',
    maxCalves: (n: number) => `Maksimumi është ${n} viça`,
    inseminationType: 'Zgjidhni llojin e inseminimit',
    checkResult: 'Zgjidhni rezultatin',
    calvingOutcome: 'Zgjidhni si shkoi pjellja',
    addCalf: 'Shtoni të paktën një viç',
    chooseCalf: 'Zgjidhni të paktën një viç',
    snoozeDays: 'Zgjidhni 1, 3 ose 7 ditë',
  },

  // ----- feeding, milk, eggs, weight
  production: {
    feedName: 'Shkruani emrin e ushqimit',
    feedNameMax: (n: number) => `Emri mund të ketë më së shumti ${n} shkronja`,
    feedPrice: 'Shkruani një çmim të vlefshëm, p.sh. 0,25',
    planName: 'Shkruani emrin e planit',
    planNameMax: (n: number) => `Emri mund të ketë më së shumti ${n} shkronja`,
    planSpecies: 'Zgjidhni nëse plani është për lopë ose për pula',
    planItems: 'Shtoni të paktën një lloj ushqimi',
    amount: 'Shkruani sasinë',
    amountPositive: 'Sasia duhet të jetë më e madhe se 0',
    amountTooBig: 'Sasia është shumë e madhe',
    feedDuplicate: 'Ky ushqim është shtuar tashmë',
    chooseCow: 'Zgjidhni të paktën një lopë',
    chooseCategory: 'Zgjidhni kategorinë',
    chooseStall: 'Zgjidhni stallën',
    chooseFlock: 'Zgjidhni të paktën një tufë',
    chooseAnimal: 'Zgjidhni një lopë ose një tufë',
    chooseFeed: 'Zgjidhni ushqimin',
    amountOrNote: 'Shkruani një sasi ose një shënim',
    liters: 'Shkruani një numër',
    litersNegative: 'Litrat nuk mund të jenë negativë',
    litersMax: (n: number) => `Vlera duket shumë e madhe (maksimumi ${n} litra)`,
    oneDecimal: 'Përdorni vetëm një shifër pas presjes',
    eggsNumber: 'Shkruani një numër',
    brokenMoreThanTotal: 'Vezët e thyera nuk mund të jenë më shumë se vezët gjithsej',
    weight: 'Shkruani peshën',
    weightPositive: 'Pesha duhet të jetë më e madhe se 0',
    weightTooBig: 'Pesha duket shumë e madhe',
    periodDays: 'Periudha duhet të jetë 30, 90 ose 365 ditë',
  },
};

// ======================================================================
// labels
// ======================================================================
/**
 * Albanian labels for every enum value (animal categories, statuses, event types...).
 * Plain data: `labels.ts` in the parent folder re-exports these under the old constant names.
 */

const labels = {
  category: { COW: 'Lopë', HEIFER: 'Mëshqerrë', CALF: 'Viç', BULL: 'Dem' } satisfies Record<CowCategory, string>,
  categoryPlural: { COW: 'Lopë', HEIFER: 'Mëshqerra', CALF: 'Viça', BULL: 'Dema' } satisfies Record<CowCategory, string>,
  sex: { FEMALE: 'Femër', MALE: 'Mashkull' } satisfies Record<Sex, string>,
  cowPurpose: { MILK: 'Qumësht', MEAT: 'Mish', BOTH: 'Të dyja' } satisfies Record<CowPurpose, string>,
  flockPurpose: { EGGS: 'Vezë', MEAT: 'Mish', BOTH: 'Të dyja' } satisfies Record<FlockPurpose, string>,
  origin: { BORN_ON_FARM: 'Lindur në fermë', BOUGHT: 'Blerë' } satisfies Record<Origin, string>,
  status: { ACTIVE: 'Aktive', SOLD: 'E shitur', DEAD: 'Ngordhur', SLAUGHTERED: 'Therur' } satisfies Record<AnimalStatus, string>,
  flockStatus: { ACTIVE: 'Aktive', ARCHIVED: 'E arkivuar' } satisfies Record<FlockStatus, string>,
  species: { COW: 'Lopë', CHICKEN: 'Pula' } satisfies Record<Species, string>,

  /** Timeline (Historia) titles of a cow. */
  event: {
    BIRTH: 'Lindja',
    PURCHASE: 'Blerja',
    REGISTERED: 'U shtua në sistem',
    UPDATED: 'U ndryshuan të dhënat',
    STATUS_CHANGED: 'Ndryshim statusi',
    LOCATION_CHANGED: 'Ndryshim vendndodhjeje',
    CATEGORY_CHANGED: 'Ndryshim kategorie',
    PHOTO_ADDED: 'U shtua foto',
  } satisfies Record<CowEventType | 'BIRTH' | 'PURCHASE', string>,

  /** Options of the status filter in the cow list. */
  statusFilter: {
    ACTIVE: 'Aktive',
    ARCHIVE: 'Arkiva (të gjitha)',
    SOLD: 'Të shitura',
    DEAD: 'Të ngordhura',
    SLAUGHTERED: 'Të therura',
    ALL: 'Të gjitha',
  },

  healthKind: { VACCINATION: 'Vaksinë', TREATMENT: 'Trajtim', VET_VISIT: 'Vizitë te veterineri' } satisfies Record<HealthKind, string>,
  healthKindPlural: { VACCINATION: 'Vaksina', TREATMENT: 'Trajtime', VET_VISIT: 'Vizita te veterineri' } satisfies Record<HealthKind, string>,
  docType: {
    PASSPORT: 'Pasaportë',
    REGISTRATION: 'Regjistrim',
    PURCHASE: 'Dokument blerjeje',
    HEALTH: 'Dokument shëndetësor',
    OTHER: 'Tjetër',
  } satisfies Record<DocType, string>,
  /** "Mos e shit ___ deri më ...": the product in the accusative. */
  withdrawal: { MILK: 'qumështin', EGGS: 'vezët', MEAT: 'mishin' } satisfies Record<WithdrawalProduct, string>,

  breedingKind: {
    HEAT: 'Ngrohja',
    INSEMINATION: 'Inseminimi',
    PREGNANCY_CHECK: 'Kontrolli i barrës',
    CALVING: 'Pjellja',
  } satisfies Record<BreedingKind, string>,
  inseminationType: { ARTIFICIAL: 'Artificial', NATURAL: 'Natyral' } satisfies Record<InseminationType, string>,
  checkResult: { POSITIVE: 'Pozitive', NEGATIVE: 'Negative' } satisfies Record<CheckResult, string>,
  calvingOutcome: { NORMAL: 'Normale', DIFFICULT: 'E vështirë', VET_ASSISTED: 'Me ndihmë veterinari' } satisfies Record<CalvingOutcome, string>,
  breedingDisplay: {
    PREGNANT: 'E mbarsur',
    INSEMINATED: 'E inseminuar',
    NOT_PREGNANT: 'Jo e mbarsur',
    IN_HEAT: 'Në ngrohje',
    DRY: 'E thatë',
  } satisfies Record<BreedingDisplayStatus, string>,
  reminderType: {
    VACCINE_OVERDUE: 'Vaksinë e vonuar',
    VACCINE_SOON: 'Vaksinë e afërt',
    CALVING_SOON: 'Pjellje e afërt',
    DRY_OFF: 'Tharje e lopës',
    HEAT_SOON: 'Ngrohje e pritshme',
    WITHDRAWAL: 'Karencë',
    NO_EAR_TAG: 'Pa vathë',
  } satisfies Record<ReminderType, string>,
};

// ======================================================================
// errors
// ======================================================================
/**
 * Albanian messages the API sends back (`message`, and the texts under `fieldErrors`). Short, friendly,
 * "ju" form. Functions are used where a number or name is part of the sentence.
 */

const errors = {
  generic: {
    /** Heading above the per-field messages of a rejected form. */
    invalidData: 'Të dhënat nuk janë plotësuar saktë.',
    badRequest: 'Kërkesa nuk është e vlefshme.',
    requestTooLarge: 'Kërkesa është shumë e madhe.',
    serverError: 'Ndodhi një gabim në server. Provoni përsëri.',
    pageNotFound: 'Faqja nuk u gjet.',
    tooManyRequests: 'Shumë kërkesa. Prisni pak dhe provoni përsëri.',
    forbidden: 'Kërkesa u refuzua.',
    forbiddenOrigin: 'Kërkesa u refuzua: origjina nuk lejohet.',
    recordExists: 'Ky regjistrim ekziston tashmë.',
    recordNotFound: 'Regjistrimi nuk u gjet.',
    invalidRange: 'Data "nga" nuk mund të jetë pas datës "deri".',
    rangeTooLong: 'Zgjidhni një periudhë më të shkurtër (maksimumi rreth 2 vjet).',
  },

  auth: {
    required: 'Duhet të hyni në llogari për të vazhduar.',
    wrongCredentials: 'Email-i ose fjalëkalimi nuk është i saktë.',
    tooManyLogins: 'Shumë përpjekje për hyrje. Provoni përsëri pas 15 minutash.',
    currentPasswordWrong: 'Fjalëkalimi aktual nuk është i saktë.',
    currentPasswordWrongField: 'Fjalëkalimi aktual nuk është i saktë',
  },

  files: {
    notFound: 'Skedari nuk u gjet.',
    tooLarge: 'Skedari është shumë i madh. Madhësia maksimale është 15 MB.',
    uploadFailed: 'Skedari nuk mund të ngarkohet.',
    badImage: 'Lejohen vetëm foto JPG, PNG ose HEIC.',
    badDocument: 'Lejohen vetëm foto JPG, PNG, HEIC ose skedarë PDF.',
    imageUnreadable: 'Fotoja nuk mund të lexohet. Provoni një foto tjetër.',
    chooseFile: 'Zgjidhni të paktën një skedar.',
    choosePhotos: 'Zgjidhni të paktën një foto.',
    choosePhoto: 'Zgjidhni një foto.',
    photoNotFound: 'Fotoja nuk u gjet.',
    noThumbnail: 'Ky dokument nuk ka miniaturë.',
    documentNotFound: 'Dokumenti nuk u gjet.',
  },

  cows: {
    notFound: 'Lopa nuk u gjet.',
    earTagTaken: 'Ky numër vathe ekziston tashmë.',
    earTagTakenField: 'Ky numër vathe ekziston tashmë',
    locationNotFound: 'Vendndodhja nuk u gjet.',
    locationNotFoundField: 'Zgjidhni një vendndodhje të vlefshme',
    ownParent: 'Kafsha nuk mund të jetë prind i vetvetes.',
    ownParentField: 'Zgjidhni një kafshë tjetër',
    parentNotFound: 'Prindi nuk u gjet.',
    parentNotFoundField: 'Zgjidhni një kafshë të vlefshme',
    maxPhotos: (n: number) => `Mund të ngarkoni deri në ${n} foto për një lopë.`,
  },

  flocks: {
    notFound: 'Tufa nuk u gjet.',
    notValid: 'Tufa nuk është e vlefshme.',
    tooManyDead: (current: number) =>
      `Numri i pulave të ngordhura është më i madh se numri aktual në tufë (${current}).`,
    tooManyDeadField: (current: number) => `Në tufë ka vetëm ${common.count.hens(current)}`,
  },

  health: {
    animalNotFoundCow: 'Lopa nuk u gjet.',
    animalNotFoundCowField: 'Zgjidhni një lopë të vlefshme',
    animalNotFoundFlock: 'Tufa nuk u gjet.',
    animalNotFoundFlockField: 'Zgjidhni një tufë të vlefshme',
    vaccineNotFound: 'Vaksina nuk u gjet.',
    vaccineNotFoundField: 'Zgjidhni një vaksinë të vlefshme',
    vaccineWrongSpecies: 'Kjo vaksinë është për një specie tjetër.',
    vaccineForChickensField: 'Kjo vaksinë është për pula, jo për lopë',
    vaccineForCowsField: 'Kjo vaksinë është për lopë, jo për pula',
    animalLocked: 'Kafsha e regjistrimit nuk mund të ndryshohet.',
    noActiveCows: 'Nuk u gjet asnjë lopë aktive për këtë zgjedhje.',
    bulkNotFound: 'Vaksinimi në grup nuk u gjet.',
  },

  feeding: {
    planNotFound: 'Plani nuk u gjet.',
    feedNotFound: 'Një nga ushqimet nuk u gjet.',
    feedNotFoundField: 'Zgjidhni ushqime të vlefshme',
    planNameTaken: 'Ekziston tashmë një plan me këtë emër.',
    planNameTakenField: 'Ky emër ekziston tashmë',
    speciesLocked: 'Specia e një plani në përdorim nuk mund të ndryshohet.',
    speciesLockedField: 'Hiqni së pari kafshët nga plani',
    planHasHistory: 'Ky plan ka histori përdorimi. Arkivojeni në vend që ta fshini.',
    planArchived: 'Ky plan është i arkivuar.',
    planForCows: 'Ky plan është për lopë, jo për pula.',
    planForChickens: 'Ky plan është për pula, jo për lopë.',
    noActiveAnimals: 'Nuk u gjet asnjë kafshë aktive për këtë zgjedhje.',
    chooseAnimal: 'Zgjidhni të paktën një kafshë.',
    animalNotFound: 'Kafsha nuk u gjet.',
    logNotFound: 'Regjistrimi nuk u gjet.',
  },

  milk: {
    cowNotFound: 'Një nga lopët nuk u gjet.',
    inactiveCows: 'Qumështi nuk regjistrohet për lopë jo aktive.',
  },

  eggs: {
    flockNotFound: 'Një nga tufat nuk u gjet.',
    inactiveFlocks: 'Vezët nuk regjistrohen për tufa jo aktive ose pa pula.',
  },

  weights: {
    notFound: 'Peshimi nuk u gjet.',
  },

  breeding: {
    femaleOnly: 'Riprodhimi regjistrohet vetëm për femra.',
    bullNotFound: 'Dema nuk u gjet.',
    bullNotFoundField: 'Zgjidhni një dem të vlefshëm',
    notABull: 'Kafsha e zgjedhur nuk është dem.',
    notABullField: 'Zgjidhni një dem',
    kindLocked: 'Lloji i regjistrimit nuk mund të ndryshohet.',
    cannotRemoveProfiledCalves: 'Nuk mund të hiqni viça që kanë tashmë profil.',
    cannotRemoveProfiledCalvesField: 'Numri i viçave është më i vogël se ata me profil',
    calvingNotFound: 'Pjellja nuk u gjet.',
    calfNotFound: 'Një nga viçat nuk u gjet.',
    stillbornNoProfile: 'Për një viç që ka lindur i ngordhur nuk krijohet profil.',
    calfHasProfile: 'Një nga viçat ka tashmë profil.',
    duplicateTags: 'Dy viça kanë të njëjtën vathë.',
    duplicateTagsField: 'Numrat e vathëve duhet të jenë të ndryshëm',
    tagTaken: (tag: string) => `Vatha ${tag} ekziston tashmë.`,
    tagTakenField: (tag: string) => `Vatha ${tag} ekziston tashmë`,
  },

  reminders: {
    invalidKey: 'Kujtesa nuk është e vlefshme.',
    chooseDays: 'Zgjidhni për sa ditë ta shtyni.',
    chooseDaysField: 'Zgjidhni 1, 3 ose 7 ditë',
  },

  settings: {
    nameTaken: 'Ky emër ekziston tashmë.',
    nameTakenField: 'Ky emër ekziston tashmë',
    locationNotFound: 'Vendndodhja nuk u gjet.',
    locationInUse: (n: number) =>
      `Kjo vendndodhje përdoret nga ${n} kafshë ose tufa. Zhvendosini ato më parë, pastaj fshijeni.`,
    breedTaken: 'Kjo racë ekziston tashmë në listë.',
    breedNotFound: 'Raca nuk u gjet.',
    templateTaken: 'Kjo vaksinë ekziston tashmë.',
    templateTakenField: 'Kjo vaksinë ekziston tashmë',
    templateNotFound: 'Vaksina nuk u gjet.',
    feedTaken: 'Ky ushqim ekziston tashmë.',
    feedTakenField: 'Ky ushqim ekziston tashmë',
    feedNotFound: 'Ushqimi nuk u gjet.',
    feedInUse: (n: number) =>
      `Ky ushqim përdoret në ${common.count.plans(n)}. Hiqeni nga planet më parë, pastaj fshijeni.`,
  },

  reports: {
    noSheets: 'Zgjidhni të paktën një fletë për eksport.',
  },
};

// ======================================================================
// health
// ======================================================================
/** Albanian UI text for the "health" area (vaccines, treatments, vet visits, withdrawal periods). */
const health = {
  // ---- kinds
  kind: {
    VACCINATION: 'Vaksinë',
    TREATMENT: 'Trajtim',
    VET_VISIT: 'Vizitë te veterineri',
  },
  kindPlural: {
    VACCINATION: 'Vaksina',
    TREATMENT: 'Trajtime',
    VET_VISIT: 'Vizita te veterineri',
  },
  allKinds: 'Të gjitha llojet',

  // ---- add buttons
  addVaccine: 'Regjistro vaksinë',
  addTreatment: 'Regjistro trajtim',
  addVisit: 'Vizitë te veterineri',
  addRecord: 'Regjistro',
  bulkVaccination: 'Vaksinim në grup',
  registerThisVaccine: 'Regjistro vaksinën',

  // ---- animals
  cow: 'Lopë',
  flock: 'Tufë',
  allAnimals: 'Të gjitha',
  animal: 'Kafsha ose tufa',
  animalRequired: 'Zgjidhni një lopë ose një tufë',
  chooseCow: 'Zgjidhni lopën…',
  chooseFlock: 'Zgjidhni tufën…',
  searchCowPlaceholder: 'Kërko sipas vathës ose emrit…',
  searchFlockPlaceholder: 'Kërko tufën…',
  searching: 'Duke kërkuar…',
  noAnimalFound: 'Asnjë kafshë aktive nuk u gjet.',
  noFlockFound: 'Asnjë tufë aktive nuk u gjet.',
  clearSelection: 'Hiq zgjedhjen',
  onlyActiveNote: 'Shfaqen vetëm kafshët aktive.',

  // ---- dialog
  dialog: {
    addTitle: 'Regjistrim i ri shëndetësor',
    editTitle: 'Ndrysho regjistrimin',
    addVaccineTitle: 'Regjistro vaksinë',
    addTreatmentTitle: 'Regjistro trajtim',
    addVisitTitle: 'Regjistro vizitën te veterineri',
    description: 'Plotësoni të dhënat. Mund të bashkëngjitni dokumente ose foto.',
    kind: 'Lloji i regjistrimit',
    save: 'Ruaj',
    saveChanges: 'Ruaj ndryshimet',
    saving: 'Duke ruajtur…',
    cancel: 'Anulo',
    savedAdd: 'Regjistrimi u ruajt.',
    savedEdit: 'Ndryshimet u ruajtën.',
    savedFilesFailed: 'Regjistrimi u ruajt, por dokumentet nuk u ngarkuan. Provoni t’i shtoni përsëri.',
    fixFields: 'Disa fusha duhen korrigjuar.',
    animalLocked: 'Kafsha e një regjistrimi nuk mund të ndryshohet.',
  },

  // ---- fields
  field: {
    vaccine: 'Vaksina',
    vaccineChoose: 'Zgjidhni vaksinën',
    vaccineOther: 'Vaksinë tjetër (shkruani emrin)…',
    vaccineNone: 'Nuk keni vaksina të ruajtura. Shkruani emrin e vaksinës.',
    vaccineName: 'Emri i vaksinës',
    vaccineNamePlaceholder: 'P.sh. BVD, Newcastle…',
    saveAsTemplate: 'Ruaj si vaksinë të re te Cilësimet',
    saveAsTemplateHint: 'Herën tjetër mund ta zgjidhni nga lista.',
    dateGiven: 'Data e dhënies',
    date: 'Data',
    dose: 'Doza',
    dosePlaceholder: 'P.sh. 2 ml',
    batch: 'Numri i serisë (lot)',
    givenBy: 'E dha (veterineri)',
    vet: 'Veterineri',
    vetPlaceholder: 'Emri i veterinerit',
    nextDue: 'Afati i radhës',
    nextDueHint: 'Plotësohet automatikisht nga vaksina e zgjedhur, por mund ta ndryshoni.',
    nextDueFilled: (days: number) => `Plotësuar automatikisht: çdo ${days} ditë.`,
    cost: 'Kostoja',
    notes: 'Shënime',
    diagnosis: 'Problemi / diagnoza',
    diagnosisPlaceholder: 'P.sh. mastit, çalim, kollë…',
    treatment: 'Trajtimi',
    treatmentPlaceholder: 'Çfarë u bë ose si jepet',
    medicine: 'Ilaçi',
    duration: 'Kohëzgjatja',
    durationPlaceholder: 'P.sh. 5 ditë',
    withdrawal: 'Karenca (periudha pa shitje)',
    withdrawalHint: 'Numri i ditëve që nuk lejohet shitja. Lëreni bosh nëse nuk ka karencë.',
    withdrawalMilkDays: 'Karencë qumështi (ditë)',
    withdrawalEggsDays: 'Karencë vezësh (ditë)',
    withdrawalMeatDays: 'Karencë mishi (ditë)',
    days: 'ditë',
  },
  withdrawalSentence: {
    MILK: (date: string) => `Mos e shit qumështin deri më ${date}`,
    EGGS: (date: string) => `Mos i shit vezët deri më ${date}`,
    MEAT: (date: string) => `Mos e shit mishin deri më ${date}`,
  },
  withdrawalEnded: {
    MILK: (date: string) => `Karenca e qumështit mbaroi më ${date}`,
    EGGS: (date: string) => `Karenca e vezëve mbaroi më ${date}`,
    MEAT: (date: string) => `Karenca e mishit mbaroi më ${date}`,
  },
  product: {
    MILK: 'Qumësht',
    EGGS: 'Vezë',
    MEAT: 'Mish',
  },
  daysLeft: (n: number) => (n === 0 ? 'edhe sot' : n === 1 ? 'edhe 1 ditë' : `edhe ${n} ditë`),
  withdrawalBannerTitle: 'Kafshë nën karencë',
  withdrawalFlockBannerTitle: 'Tufë nën karencë',

  // ---- documents inside the dialog
  docs: {
    title: 'Dokumente dhe foto',
    existing: 'Dokumentet e ngarkuara',
    delete: 'Fshij dokumentin',
    deleteTitle: 'Të fshihet ky dokument?',
    deleteDescription: 'Dokumenti do të hiqet nga ky regjistrim. Nëse nuk përdoret diku tjetër, skedari fshihet.',
    deleted: 'Dokumenti u fshi.',
    open: 'Hap dokumentin',
  },

  // ---- template saving
  templateSaved: 'Vaksina u ruajt në listën tuaj.',

  // ---- record card
  card: {
    edit: 'Ndrysho regjistrimin',
    delete: 'Fshij regjistrimin',
    deleteTitle: 'Të fshihet ky regjistrim?',
    deleteDescription: (what: string) => `“${what}” do të fshihet përgjithmonë bashkë me dokumentet e tij.`,
    deleted: 'Regjistrimi u fshi.',
    batch: 'Seria',
    dose: 'Doza',
    vet: 'Veterineri',
    cost: 'Kostoja',
    treatment: 'Trajtimi',
    medicine: 'Ilaçi',
    duration: 'Kohëzgjatja',
    notes: 'Shënime',
    bulk: 'Vaksinim në grup',
    nextDue: (date: string) => `Afati i radhës: ${date}`,
    overdue: (days: number) => (days === 1 ? 'E vonuar 1 ditë' : `E vonuar ${days} ditë`),
    dueToday: 'Afati është sot',
    dueIn: (days: number) => (days === 1 ? 'Afati: pas 1 dite' : `Afati: pas ${days} ditësh`),
    openDocument: 'Hap dokumentin',
    documents: 'Dokumente',
    untitled: 'Regjistrim',
  },

  // ---- animal tab
  tab: {
    summaryTitle: 'Vaksinat e kësaj kafshe',
    allUpToDate: 'Të gjitha vaksinat janë në rregull.',
    noVaccinesYet: 'Nuk ka vaksina të regjistruara ende.',
    recordsTitle: 'Historiku shëndetësor',
    emptyTitle: 'Ende nuk ka regjistrime shëndetësore',
    emptyCow: 'Regjistroni vaksinat, trajtimet dhe vizitat te veterineri për këtë lopë.',
    emptyFlock: 'Regjistroni vaksinat dhe trajtimet për këtë tufë.',
    errorLoading: 'Regjistrimet shëndetësore nuk u ngarkuan.',
    onlyLatest: (n: number) => `Po shfaqen ${n} regjistrimet e fundit.`,
    overdueChip: (name: string, days: number) => `${name}: e vonuar ${days} ditë`,
    dueChip: (name: string, days: number) => `${name}: pas ${days} ditësh`,
    okChip: (name: string, date: string) => `${name}: deri më ${date}`,
  },

  // ---- page
  page: {
    title: 'Shëndeti',
    description: 'Vaksinat, trajtimet dhe vizitat te veterineri për gjithë fermën.',
    overdue: 'Vaksina të vonuara',
    overdueEmpty: 'Asnjë vaksinë e vonuar. Shkëlqyeshëm!',
    upcoming: 'Vaksina në 30 ditët e ardhshme',
    upcomingEmpty: 'Nuk ka vaksina të planifikuara për 30 ditët e ardhshme.',
    withdrawals: 'Kafshë nën karencë',
    withdrawalsEmpty: 'Asnjë kafshë nuk është nën karencë tani.',
    daysLate: (n: number) => (n === 1 ? '1 ditë vonesë' : `${n} ditë vonesë`),
    inDays: (n: number) => (n === 0 ? 'sot' : n === 1 ? 'nesër' : `pas ${n} ditësh`),
    dueDate: (date: string) => `afati ${date}`,
    until: (date: string) => `deri më ${date}`,
    showAll: (n: number) => `Shfaq të gjitha (${n})`,
    showLess: 'Shfaq më pak',
    allRecords: 'Të gjitha regjistrimet',
    summaryError: 'Përmbledhja nuk u ngarkua.',
    listError: 'Regjistrimet nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
    retry: 'Provo përsëri',
    emptyTitle: 'Ende nuk ka regjistrime shëndetësore',
    emptyDescription: 'Regjistroni vaksinën e parë ose trajtimin e parë për të filluar.',
    noResultsTitle: 'Asnjë regjistrim nuk u gjet',
    noResultsDescription: 'Provoni të ndryshoni ose hiqni disa filtra.',
    clearFilters: 'Pastro filtrat',
    filters: 'Filtra',
    searchPlaceholder: 'Kërko vaksinën, diagnozën ose ilaçin',
    from: 'Nga data',
    to: 'Deri më datën',
    type: 'Lloji',
    animalType: 'Kafsha',
    vet: 'Veterineri',
    allVets: 'Të gjithë veterinerët',
    count: (n: number) => (n === 1 ? '1 regjistrim' : `${n} regjistrime`),
    noun: 'regjistrime',
  },

  // ---- bulk vaccination
  bulk: {
    title: 'Vaksinim në grup',
    description: 'Regjistroni të njëjtën vaksinë për shumë lopë njëherësh. Vetëm lopët aktive përfshihen.',
    who: 'Për cilat lopë?',
    modeIds: (n: number) => `Lopët e zgjedhura (${n})`,
    modeCategory: 'E gjithë kategoria',
    modeLocation: 'E gjithë stalla',
    category: 'Kategoria',
    location: 'Stalla / vendndodhja',
    chooseLocation: 'Zgjidhni stallën…',
    noLocations: 'Nuk keni stalla. Shtoni stalla te Cilësimet.',
    preview: (n: number) => (n === 1 ? 'Do të regjistrohet për 1 lopë aktive.' : `Do të regjistrohet për ${n} lopë aktive.`),
    previewNone: 'Asnjë lopë aktive nuk u gjet për këtë zgjedhje.',
    previewLoading: 'Duke numëruar lopët…',
    skipped: (n: number) => (n === 1 ? 'U la jashtë 1 kafshë jo aktive.' : `U lanë jashtë ${n} kafshë jo aktive.`),
    costPerAnimal: 'Kostoja për kafshë',
    submit: (n: number | null) => (n ? `Regjistro për ${n} lopë` : 'Regjistro'),
    done: (n: number) => (n === 1 ? 'U regjistrua vaksina për 1 lopë.' : `U regjistrua vaksina për ${n} lopë.`),
    doneFilesFailed: 'Vaksina u regjistrua, por dokumenti nuk u ngarkua. Shtojeni nga profili i lopës.',
    documents: 'Dokumenti i përbashkët (opsional)',
    documentsHint: 'Skedari ruhet një herë dhe shfaqet te Dokumentet e çdo lope.',
  },
} as const;

// ======================================================================
// documents
// ======================================================================
/**
 * Albanian UI text for the "documents" area (Dokumentet tab, upload / edit dialogs) and for the
 * vaccine templates card in Cilësimet. Add strings here, never inline in components.
 */
const documents = {
  panel: {
    title: 'Dokumentet',
    descriptionCow: 'Të gjithë skedarët e kësaj lope në një vend: pasaporta, regjistrimi, dokumentet e blerjes dhe fletët e vaksinave dhe të trajtimeve.',
    descriptionFlock: 'Të gjithë skedarët e kësaj tufe në një vend: dokumente të përgjithshme dhe fletët e vaksinave dhe të trajtimeve.',
    add: 'Shto dokument',
    archivedNote: 'Kjo kafshë është në arkivë. Dokumentet e saj ruhen dhe mund të shtoni ende të reja.',
    loadError: 'Dokumentet nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
    retry: 'Provo përsëri',
    emptyTitle: 'Ende nuk ka dokumente',
    emptyText: 'Shtoni pasaportën, regjistrimin, dokumentet e blerjes ose foto të fletëve shëndetësore. Mund të bëni foto drejtpërdrejt me telefon.',
    emptyFilteredTitle: 'Asnjë dokument i këtij lloji',
    emptyFilteredText: 'Zgjidhni “Të gjitha” për të parë çdo dokument.',
    filtersLabel: 'Filtro sipas llojit',
    filterAll: 'Të gjitha',
    countLabel: (n: number) => (n === 1 ? '1 dokument' : `${n} dokumente`),
    dropTitle: 'Lëshoni skedarët këtu',
    dropText: 'JPG, PNG, HEIC ose PDF. Do t’i shtoni te dokumentet e kësaj kafshe.',
  },
  card: {
    pdfLabel: 'PDF',
    view: (title: string) => `Hap dokumentin “${title}”`,
    download: 'Shkarko',
    downloadLabel: (title: string) => `Shkarko “${title}”`,
    edit: 'Ndrysho',
    editLabel: (title: string) => `Ndrysho “${title}”`,
    remove: 'Fshij',
    removeLabel: (title: string) => `Fshij “${title}”`,
    noDate: 'Pa datë',
    fromVaccine: (label: string, date: string) => `Nga vaksina: ${label} · ${date}`,
    fromTreatment: (label: string, date: string) => `Nga trajtimi: ${label} · ${date}`,
    fromVisit: (label: string, date: string) => `Nga vizita te veterineri: ${label} · ${date}`,
  },
  upload: {
    title: 'Shto dokument',
    description: 'Zgjidhni skedarët ose bëni foto me telefon. Mund të shtoni disa skedarë njëherësh.',
    filesLabel: 'Skedarët',
    filesRequired: 'Zgjidhni të paktën një skedar.',
    titleLabel: 'Titulli',
    titleHint: 'Opsional. Nëse e lini bosh, përdoret emri i skedarit.',
    titlePlaceholder: 'P.sh. Pasaporta e lopës',
    typeLabel: 'Lloji i dokumentit',
    dateLabel: 'Data e dokumentit',
    dateHint: 'Opsionale.',
    notesLabel: 'Shënime',
    notesPlaceholder: 'Çdo gjë që ju ndihmon ta gjeni më vonë…',
    cancel: 'Anulo',
    submit: 'Ngarko',
    submitting: 'Duke ngarkuar…',
    uploadingHint: 'Duke ngarkuar skedarët. Fotot e mëdha mund të marrin pak kohë.',
    success: (n: number) => (n === 1 ? 'Dokumenti u shtua.' : `${n} dokumente u shtuan.`),
    error: 'Skedarët nuk u ngarkuan. Provoni përsëri.',
  },
  edit: {
    title: 'Ndrysho dokumentin',
    description: 'Ndryshoni titullin, llojin, datën ose shënimet. Skedari vetë nuk ndryshon.',
    titleLabel: 'Titulli',
    typeLabel: 'Lloji i dokumentit',
    dateLabel: 'Data e dokumentit',
    notesLabel: 'Shënime',
    cancel: 'Anulo',
    save: 'Ruaj',
    saved: 'Dokumenti u ruajt.',
  },
  remove: {
    title: (title: string) => `Të fshihet “${title}”?`,
    textGeneral: 'Skedari do të fshihet përgjithmonë nga dokumentet e kësaj kafshe.',
    textFromHealth:
      'Ky skedar është lidhur me një vaksinë ose trajtim. Do të hiqet vetëm nga ky regjistrim; nëse e njëjta kopje është lidhur edhe me kafshë të tjera (vaksinim në grup), ajo mbetet te ato.',
    confirm: 'Fshij',
    done: 'Dokumenti u fshi.',
  },
  templates: {
    title: 'Vaksinat',
    description:
      'Ruani vaksinat që përdorni më shpesh. Kur zgjidhni një vaksinë të ruajtur gjatë regjistrimit, data e radhës plotësohet automatikisht (mund ta ndryshoni).',
    tabsLabel: 'Lloji i kafshës',
    tabCow: 'Lopë',
    tabChicken: 'Pula',
    addTitle: 'Shto vaksinë të re',
    nameLabel: 'Emri i vaksinës',
    namePlaceholderCow: 'P.sh. BVD ose Antraks',
    namePlaceholderChicken: 'P.sh. Newcastle ose Gumboro',
    speciesLabel: 'Për',
    intervalLabel: 'Përsëritet çdo (ditë)',
    intervalHint: 'Opsionale. Përdoret për të llogaritur datën e radhës.',
    intervalPlaceholder: 'P.sh. 365',
    intervalNone: 'Pa përsëritje',
    intervalChip: (days: number) => `${days} ditë`,
    notesLabel: 'Shënime',
    notesPlaceholder: 'Opsionale: doza, mënyra…',
    add: 'Shto',
    listTitle: 'Vaksinat e ruajtura',
    loadError: 'Vaksinat nuk u ngarkuan.',
    emptyCow: 'Ende nuk keni ruajtur asnjë vaksinë për lopë. Shtoni të parën më sipër, p.sh. “BVD”.',
    emptyChicken: 'Ende nuk keni ruajtur asnjë vaksinë për pula. Shtoni të parën më sipër, p.sh. “Newcastle”.',
    repeatsEvery: (days: number) => `Përsëritet çdo ${days} ditë`,
    noRepeat: 'Pa përsëritje',
    editLabel: (name: string) => `Ndrysho vaksinën “${name}”`,
    removeLabel: (name: string) => `Fshij vaksinën “${name}”`,
    added: (name: string) => `Vaksina “${name}” u shtua.`,
    saved: 'Vaksina u ruajt.',
    removed: 'Vaksina u fshi.',
    editTitle: 'Ndrysho vaksinën',
    editDescription: 'Regjistrimet e vjetra nuk ndryshojnë: ato e mbajnë emrin që kishin kur u shtuan.',
    cancel: 'Anulo',
    save: 'Ruaj',
    removeTitle: (name: string) => `Të fshihet vaksina “${name}”?`,
    removeText: 'Regjistrimet e vjetra mbeten të pandryshuara. Vaksina thjesht hiqet nga lista e zgjedhjes.',
  },
};

// ======================================================================
// feeding
// ======================================================================
/** Albanian UI text for the "feeding" area (Ushqimi). Add strings here, never inline in components. */

const tufa = (n: number) => `${n} ${n === 1 ? 'tufë' : 'tufa'}`;

const feeding = {
  common: {
    cancel: 'Anulo',
    save: 'Ruaj',
    saving: 'Duke ruajtur…',
    add: 'Shto',
    edit: 'Ndrysho',
    delete: 'Fshij',
    retry: 'Provo përsëri',
    optional: 'opsionale',
    today: 'sot',
    active: 'aktiv',
    noPrice: 'pa çmim',
    perDay: 'në ditë',
    perMonth: 'në muaj',
  },
  species: { COW: 'Lopë', CHICKEN: 'Pula' } as const,

  // ------------------------------------------------------------------ Ushqimi page
  page: {
    title: 'Ushqimi',
    description: 'Planet e ushqimit, kafshët që i ndjekin dhe nevoja e përditshme e fermës.',
    newPlan: 'Plan i ri',
    loadError: 'Ushqimi nuk u ngarkua. Kontrolloni lidhjen dhe provoni përsëri.',
  },
  summary: {
    onPlan: 'Kafshë me plan',
    onPlanHint: 'Lopë dhe tufa aktive që ndjekin një plan ushqimi',
    withoutPlan: 'Pa plan',
    withoutPlanDetail: (cows: number, flocks: number) => {
      const parts: string[] = [];
      if (cows > 0) parts.push(`${cows} lopë`);
      if (flocks > 0) parts.push(tufa(flocks));
      return parts.length ? parts.join(' · ') : 'Të gjitha kafshët kanë plan';
    },
    assignPlan: 'Cakto plan',
    cost: 'Kosto e ushqimit',
    costDaily: 'në ditë',
    costMonthly: 'në muaj',
    pricesMissing: 'Vendosni çmimet e ushqimit te Cilësimet për të parë koston.',
    pricesMissingLink: 'Hap Cilësimet',
    fedToday: 'U ushqyen sot',
    fedTodayOf: (n: number, total: number) => `${n} nga ${total}`,
    markAllFed: 'Shëno të gjitha si të ushqyera sot',
    markAllFedBusy: 'Duke shënuar…',
    markAllFedResult: (logged: number, already: number) =>
      logged > 0
        ? `U shënuan ${logged} kafshë si të ushqyera sot.${already > 0 ? ` (${already} ishin shënuar më parë.)` : ''}`
        : 'Të gjitha kafshët ishin shënuar tashmë sot.',
    markAllFedNone: 'Nuk ka kafshë me plan për të shënuar.',
  },
  totals: {
    title: 'Nevoja e fermës',
    explain:
      'Vlerësim për kafshët aktive që kanë plan: lopët një nga një, pulat sipas numrit aktual të pulave në tufë. Muaji llogaritet me 30 ditë.',
    feed: 'Ushqimi',
    kgDay: 'kg në ditë',
    kgMonth: 'kg në muaj',
    costDay: '€ në ditë',
    costMonth: '€ në muaj',
    total: 'Gjithsej',
    empty: 'Ende nuk ka kafshë me plan, prandaj nuk ka çfarë të llogaritet.',
  },
  plans: {
    title: 'Planet e ushqimit',
    empty: {
      title: 'Krijoni planin e parë të ushqimit',
      text: 'Një plan liston ushqimet dhe sasitë ditore. Pastaj e caktoni për lopë të veçanta, një kategori, një stallë ose për tufat e pulave.',
      action: 'Plan i ri',
    },
    archivedTitle: (n: number) => `Planet e arkivuara (${n})`,
    archivedBadge: 'I arkivuar',
    items: 'Ushqimet',
    perHen: 'për pulë',
    animalsTitle: 'Kafshët me këtë plan',
    noAnimals: 'Asnjë kafshë nuk e përdor ende këtë plan.',
    moreAnimals: (n: number) => `+${n} të tjera`,
    animalsCount: (n: number) => (n === 1 ? '1 kafshë' : `${n} kafshë`),
    costPerAnimal: 'Kosto për lopë në ditë',
    costPerHen: 'Kosto për pulë në ditë',
    edit: 'Ndrysho',
    assign: 'Cakto kafshët',
    archive: 'Arkivo',
    restore: 'Riaktivizo',
    delete: 'Fshij',
    moreActions: 'Më shumë veprime',
    archiveTitle: (name: string) => `Të arkivohet plani "${name}"?`,
    archiveText:
      'Plani do të përfundojë sot për të gjitha kafshët që e përdorin. Historia e tyre ruhet dhe plani mund të riaktivizohet më vonë.',
    archiveConfirm: 'Arkivo',
    archivedToast: 'Plani u arkivua.',
    restoredToast: 'Plani u riaktivizua.',
    deleteTitle: (name: string) => `Të fshihet plani "${name}"?`,
    deleteText:
      'Plani fshihet përgjithmonë. Mund të fshihet vetëm nëse nuk ka histori përdorimi; përndryshe arkivojeni.',
    deletedToast: 'Plani u fshi.',
  },

  // ------------------------------------------------------------------ plan editor
  editor: {
    createTitle: 'Plan i ri ushqimi',
    editTitle: 'Ndrysho planin',
    description: 'Shkruani ushqimet dhe sasinë ditore për një kafshë.',
    name: 'Emri i planit',
    namePlaceholder: 'p.sh. Lopët që mjelen',
    species: 'Plani është për',
    speciesLocked: 'Specia nuk mund të ndryshohet për sa kohë që plani ka kafshë.',
    notes: 'Shënime',
    notesPlaceholder: 'p.sh. Dy herë në ditë: mëngjes dhe mbrëmje.',
    items: 'Ushqimet',
    feed: 'Ushqimi',
    selectFeed: 'Zgjidhni ushqimin',
    amountCow: 'Sasia (kg për kafshë në ditë)',
    amountChicken: 'Sasia (kg për pulë në ditë)',
    gramsLive: (g: string) => `= ${g} g për pulë në ditë`,
    addFeed: 'Shto ushqim',
    removeFeed: 'Hiq ushqimin',
    noFeedTypes: 'Nuk keni ende lloje ushqimi.',
    noFeedTypesLink: 'Shtoni disa te Cilësimet',
    created: 'Plani u krijua.',
    updated: 'Plani u ruajt.',
  },

  // ------------------------------------------------------------------ assign dialog
  assign: {
    title: 'Cakto planin',
    titleFor: (label: string) => `Cakto plan për ${label}`,
    description:
      'Plani aktual i këtyre kafshëve do të përfundojë një ditë më parë dhe mbetet në histori.',
    plan: 'Plani',
    selectPlan: 'Zgjidhni planin',
    noPlans: 'Nuk keni ende plane për këtë specie. Krijoni një plan më parë.',
    target: 'Për kë?',
    modeCows: 'Lopë të veçanta',
    modeCategory: 'E gjithë kategoria',
    modeLocation: 'E gjithë stalla',
    modeFlocks: 'Tufat',
    cowsLabel: 'Lopët',
    cowsPlaceholder: 'Kërko lopë aktive…',
    cowsSearch: 'Kërko sipas vathës ose emrit…',
    cowsEmpty: 'Asnjë lopë aktive nuk u gjet.',
    cowsSearching: 'Duke kërkuar…',
    removeSelected: (label: string) => `Hiq ${label}`,
    category: 'Kategoria',
    selectCategory: 'Zgjidhni kategorinë',
    location: 'Stalla / vendndodhja',
    selectLocation: 'Zgjidhni stallën',
    flocksLabel: 'Tufat',
    flocksEmpty: 'Nuk ka tufa aktive me pula.',
    flockHens: (n: number) => (n === 1 ? '1 pulë' : `${n} pula`),
    previewCows: (n: number) => (n === 1 ? 'Do të përfshihet 1 lopë aktive.' : `Do të përfshihen ${n} lopë aktive.`),
    previewNone: 'Nuk ka asnjë lopë aktive për këtë zgjedhje.',
    startDate: 'Data e fillimit',
    submit: 'Cakto planin',
    submitting: 'Duke caktuar…',
    result: (assigned: number, unchanged: number, skipped: number) => {
      const parts = [assigned > 0 ? `Plani u caktua për ${assigned} kafshë.` : 'Asnjë ndryshim.'];
      if (unchanged > 0) parts.push(unchanged === 1 ? '1 kafshë e kishte tashmë këtë plan.' : `${unchanged} kafshë e kishin tashmë këtë plan.`);
      if (skipped > 0) parts.push(skipped === 1 ? '1 kafshë jo aktive u la jashtë.' : `${skipped} kafshë jo aktive u lanë jashtë.`);
      return parts.join(' ');
    },
  },

  // ------------------------------------------------------------------ cow / flock tab
  tab: {
    currentPlan: 'Plani aktual',
    since: (date: string) => `që nga ${date}`,
    flockTotalTitle: (hens: number) => `Totali për gjithë tufën sot (${hens === 1 ? '1 pulë' : `${hens} pula`})`,
    fedButton: 'Sot u ushqyen sipas planit',
    fedBusy: 'Duke shënuar…',
    fedDone: 'U shënua sot',
    fedDoneHint: 'Sot është shënuar se u ushqye sipas planit.',
    undo: 'Zhbëj',
    fedResult: 'U shënua si e ushqyer sot.',
    undoneResult: 'Shënimi u hoq.',
    exceptionButton: 'Regjistro përjashtim',
    changePlan: 'Ndrysho planin',
    removeFromPlan: 'Hiq nga plani',
    removeTitle: 'Të hiqet nga plani?',
    removeText: 'Plani përfundon sot dhe mbetet në histori. Mund t’i caktoni një plan të ri më vonë.',
    removeConfirm: 'Hiq nga plani',
    removedToast: 'U hoq nga plani.',
    emptyCowTitle: 'Kjo lopë nuk ka plan ushqimi',
    emptyFlockTitle: 'Kjo tufë nuk ka plan ushqimi',
    emptyText: 'Caktoni një plan që të dini sa dhe çfarë duhet t’i jepet çdo ditë.',
    assignPlan: 'Cakto plan',
    inactiveNote:
      'Kjo kafshë nuk është më aktive, ndaj ushqyerja u ndal. Historia dhe shënimet mbeten të dukshme.',
    inactiveFlockNote:
      'Kjo tufë nuk është aktive (e arkivuar ose pa pula), ndaj ushqyerja u ndal. Historia dhe shënimet mbeten të dukshme.',
    historyTitle: 'Historia e planeve',
    historyActive: 'aktiv',
    historyRange: (from: string, to: string) => `${from} – ${to}`,
    historyEmpty: 'Ende nuk ka plane në histori.',
    logsTitle: 'Shënimet e ushqyerjes',
    fedDays: 'Ditët kur u ushqye sipas planit',
    fedDaysEmpty: 'Ende nuk ka ditë të shënuara.',
    exceptionsTitle: 'Përjashtimet',
    exceptionsEmpty: 'Nuk ka përjashtime të regjistruara.',
    more: 'më shumë',
    less: 'më pak',
    deleteLogTitle: 'Të fshihet ky shënim?',
    deleteLogText: 'Shënimi do të hiqet nga lista.',
    deletedToast: 'Shënimi u fshi.',
    loadError: 'Ushqimi i kafshës nuk u ngarkua.',
  },

  // ------------------------------------------------------------------ exception dialog
  exception: {
    title: 'Regjistro përjashtim',
    description: 'Shënoni kur kafsha mori më shumë ose më pak ushqim se sa në plan, ose shkruani një shënim.',
    date: 'Data',
    feed: 'Ushqimi',
    selectFeed: 'Zgjidhni ushqimin',
    noFeed: '— Pa ushqim të caktuar —',
    direction: 'Krahasuar me planin',
    more: 'Më shumë',
    less: 'Më pak',
    amount: 'Sasia (kg)',
    notes: 'Shënime',
    notesPlaceholder: 'p.sh. Pas mastitit i dhamë më shumë koncentrat.',
    submit: 'Ruaj përjashtimin',
    saved: 'Përjashtimi u regjistrua.',
    hint: 'Shkruani një sasi, një shënim ose të dyja.',
  },

  // ------------------------------------------------------------------ feed types (Cilësimet)
  feedTypes: {
    title: 'Llojet e ushqimit',
    description: 'Ushqimet që përdorni në planet (sanë, misër, silazh, koncentrat…). Çmimi për kg është opsional dhe shërben për koston.',
    addLabel: 'Shto ushqim të ri',
    namePlaceholder: 'p.sh. Sanë',
    pricePlaceholder: '0,15',
    priceSuffix: '€/kg',
    priceLabel: 'Çmimi për kg',
    nameLabel: 'Emri',
    listTitle: 'Ushqimet tuaja',
    empty: 'Ende nuk keni shtuar asnjë ushqim.',
    usedIn: (n: number) => (n === 1 ? 'përdoret në 1 plan' : `përdoret në ${n} plane`),
    unused: 'nuk përdoret në plane',
    price: (value: string) => `${value} €/kg`,
    editTitle: 'Ndrysho ushqimin',
    editDescription: 'Ndryshimi i emrit ose çmimit vlen edhe për planet ekzistuese.',
    deleteTitle: (name: string) => `Të fshihet ushqimi "${name}"?`,
    deleteText: 'Ushqimi hiqet nga lista. Nëse përdoret në ndonjë plan, së pari hiqeni nga ai plan.',
    added: (name: string) => `Ushqimi "${name}" u shtua.`,
    updated: 'Ushqimi u ruajt.',
    deleted: 'Ushqimi u fshi.',
    loadError: 'Ushqimet nuk u ngarkuan.',
    editAria: (name: string) => `Ndrysho "${name}"`,
    deleteAria: (name: string) => `Fshij "${name}"`,
  },
};

// ======================================================================
// milk
// ======================================================================
/** Albanian UI text for the "milk" area (farm milk page, fast entry screen, cow Qumështi tab). */
const milk = {
  title: 'Qumështi',
  sections: { list: 'Lista', milk: 'Qumështi', ariaLabel: 'Pjesët e faqes së lopëve' },
  recordMilk: 'Regjistro qumështin',
  unit: 'L',
  range: { aria: 'Periudha', d30: '30 ditë', d90: '90 ditë', d365: '365 ditë' },
  months: ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'],
  loadError: 'Të dhënat e qumështit nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',

  page: {
    description: 'Totali ditor i qumështit të fermës dhe totalet mujore.',
    kpiToday: 'Sot',
    kpiTodayPartial: 'Sot (deri tani)',
    kpiLastDay: (date: string) => `Dita e fundit (${date})`,
    kpiVsPrev: (diff: string) => `${diff} krahasuar me ditën e mëparshme`,
    kpiAverage: 'Mesatarja ditore',
    kpiAverageHint: (days: number) => `në ${days} ditë me të dhëna`,
    kpiBest: 'Dita më e mirë',
    kpiTotal: 'Totali i periudhës',
    kpiTotalHint: (days: number) => `në ${days} ditë`,
    dailyTitle: 'Qumështi ditor i fermës',
    dailyDescription: (days: number) => `Totali ditor për ${days} ditët e fundit`,
    dailyAria: (days: number, count: number) => `Grafik me kolona: qumështi ditor i fermës për ${days} ditët e fundit, ${count} ditë me të dhëna.`,
    legendCows: 'Shuma e lopëve',
    legendManual: 'Totali i shkruar për fermën',
    manualNote: 'Kolonat me ngjyrë tjetër tregojnë ditët kur u shkrua vetëm totali i fermës (jo lopët një nga një).',
    monthlyTitle: 'Totalet mujore',
    monthlyDescription: '12 muajt e fundit',
    monthlyAria: 'Grafik me kolona: totali mujor i qumështit për 12 muajt e fundit.',
    tableMonth: 'Muaji',
    tableTotal: 'Totali',
    tableDays: 'Ditë',
    tableAverage: 'Mesatarja/ditë',
    tooltipDay: 'Dita',
    tooltipMonth: 'Muaji',
    tooltipTotal: 'Totali',
    emptyTitle: 'Ende pa të dhëna qumështi',
    emptyDescription: 'Regjistroni qumështin e ditës për të parë grafikët dhe totalet e fermës.',
  },

  entry: {
    pageTitle: 'Regjistro qumështin',
    pageDescription: 'Shkruani litrat e çdo lope dhe ruani të gjitha njëherësh.',
    back: 'Qumështi',
    modeAria: 'Mënyra e regjistrimit',
    modeCows: 'Lopë një nga një',
    modeFarm: 'Vetëm totali i ditës',
    dateLabel: 'Data',
    prevDay: 'Dita e mëparshme',
    nextDay: 'Dita tjetër',
    searchPlaceholder: 'Kërko sipas vathës ose emrit',
    searchAria: 'Kërko lopë',
    clearSearch: 'Pastro kërkimin',
    noResults: 'Asnjë lopë nuk përputhet me kërkimin.',
    summaryEntered: 'Shënuar',
    summaryCows: (filled: number, total: number) => `${filled} nga ${total} lopë`,
    summaryYesterday: (liters: string) => `Dje: ${liters}`,
    rowYesterday: (liters: string) => `Dje: ${liters}`,
    rowYesterdayNone: 'Dje: —',
    morning: 'Mëngjes',
    evening: 'Mbrëmje',
    total: 'Gjithsej',
    litersHint: 'litra',
    withdrawal: (date: string) => `Karencë: qumështi nuk shitet deri më ${date}`,
    saveAll: (n: number) => `Ruaj të gjitha (${n} ${n === 1 ? 'ndryshim' : 'ndryshime'})`,
    saving: 'Duke ruajtur…',
    nothingToSave: 'Nuk ka ndryshime për të ruajtur',
    fixErrors: 'Rregulloni vlerat e shënuara me të kuqe për të ruajtur.',
    saved: (n: number) => (n === 1 ? 'U ruajt 1 lopë' : `U ruajtën ${n} lopë`),
    savedWithCleared: (saved: number, cleared: number) =>
      `${saved === 1 ? 'U ruajt 1 lopë' : `U ruajtën ${saved} lopë`}, ${cleared === 1 ? 'u pastrua 1' : `u pastruan ${cleared}`}`,
    confirmClearTitle: 'Të pastrohen vlerat?',
    confirmClearText: (n: number) => `Vlerat e ${n} ${n === 1 ? 'lope' : 'lopëve'} do të fshihen për këtë ditë.`,
    confirmClearButton: 'Po, ruaj',
    unsavedTitle: 'Ndryshime të paruajtura',
    unsavedText: 'Keni ndryshime që nuk janë ruajtur. Nëse vazhdoni, ato do të humbasin.',
    unsavedLeave: 'Largohu pa ruajtur',
    emptyTitle: 'Asnjë lopë për mjelje',
    emptyDescription: 'Këtu shfaqen lopët (femra) aktive me qëllim "Qumësht" ose "Të dyja". Ndryshoni qëllimin te profili i lopës nëse mungon ndonjëra.',
    emptyCta: 'Shko te lopët',
    farmTitle: 'Totali i fermës për ditën',
    farmDescription: 'Përdoreni kur nuk i keni matur lopët një nga një.',
    farmTotalLabel: 'Qumështi gjithsej (litra)',
    farmNoteLabel: 'Shënim',
    farmNotePlaceholder: 'P.sh. u mat në tank',
    farmPrecedence: 'Totali i fermës ka përparësi mbi shumën e lopëve për këtë ditë.',
    farmCowsSum: (liters: string) => `Shuma e lopëve për këtë ditë: ${liters}`,
    farmExisting: (liters: string) => `Totali i ruajtur: ${liters}`,
    farmSave: 'Ruaj totalin',
    farmDelete: 'Fshij totalin',
    farmDeleteTitle: 'Të fshihet totali i ditës?',
    farmDeleteText: 'Pas fshirjes, për këtë ditë do të llogaritet vetëm shuma e lopëve.',
    farmSaved: 'Totali u ruajt.',
    farmDeleted: 'Totali u fshi.',
  },

  tab: {
    notMilkingTitle: 'Kjo lopë nuk është për qumësht',
    notMilkingText: 'Qëllimi i kësaj kafshe nuk është "Qumësht" ose "Të dyja", ose nuk është femër. Ndryshojeni te "Ndrysho" nëse është e gabuar.',
    inactiveNote: 'Kjo lopë nuk është më aktive, ndaj regjistrimi i qumështit është i çaktivizuar. Të dhënat e vjetra shfaqen më poshtë.',
    withdrawalTitle: (date: string) => `Mos e shit qumështin deri më ${date}`,
    withdrawalText: 'Lopa është nën karencë pas një trajtimi me ilaçe. Qumështi mund të regjistrohet, por nuk shitet.',
    chartTitle: 'Prodhimi i qumështit',
    chartAria: (days: number, count: number) => `Grafik me kolona: qumështi i kësaj lope për ${days} ditët e fundit, ${count} regjistrime.`,
    legendMorning: 'Mëngjes',
    legendEvening: 'Mbrëmje',
    tooltipDay: 'Dita',
    tooltipTotal: 'Gjithsej',
    cardAverage: 'Mesatarja ditore',
    cardBest: 'Dita më e mirë',
    cardEntries: 'Regjistrime',
    cardEntriesHint: (days: number) => `në ${days} ditë`,
    noData: 'Ende pa të dhëna për këtë periudhë.',
    quickTitle: 'Regjistro sot',
    quickDescription: 'Shkruani litrat e mëngjesit dhe të mbrëmjes për këtë lopë.',
    quickSave: 'Ruaj',
    quickNeedValue: 'Shkruani të paktën një vlerë (mëngjes ose mbrëmje).',
    quickSaved: 'Qumështi i sotëm u ruajt.',
    quickLink: 'Hap ekranin e shpejtë për të gjitha lopët',
    loadError: 'Të dhënat e qumështit nuk u ngarkuan.',
  },
};

// ======================================================================
// eggs
// ======================================================================
/** Albanian UI text for the "eggs" area (farm eggs page, fast entry screen, flock Vezët tab). */
const eggs = {
  title: 'Vezët',
  sections: { flocks: 'Tufat', eggs: 'Vezët', ariaLabel: 'Pjesët e faqes së pulave' },
  recordEggs: 'Regjistro vezët',
  range: { aria: 'Periudha', d30: '30 ditë', d90: '90 ditë', d365: '365 ditë' },
  eggsUnit: 'vezë',
  loadError: 'Të dhënat e vezëve nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
  legendGood: 'Vezë të mira',
  legendBroken: 'Të thyera/të ndyra',
  legendRate: 'Prodhimtaria (%)',
  tooltipDay: 'Dita',
  tooltipTotal: 'Gjithsej',
  tooltipRate: 'Prodhimtaria',
  hint: {
    high: 'Prodhim i lartë',
    medium: 'Prodhim mesatar',
    low: 'Prodhim i ulët',
  },

  page: {
    description: 'Prodhimi ditor i vezëve në fermë dhe prodhimtaria për pulë.',
    kpiToday: 'Sot',
    kpiTodayPartial: 'Sot (deri tani)',
    kpiLastDay: (date: string) => `Dita e fundit (${date})`,
    kpiVsPrev: (diff: string) => `${diff} krahasuar me ditën e mëparshme`,
    kpiAverage: 'Mesatarja ditore',
    kpiAverageHint: (days: number) => `në ${days} ditë me të dhëna`,
    kpiBest: 'Dita më e mirë',
    kpiTotal: 'Totali i periudhës',
    kpiTotalHint: (days: number) => `në ${days} ditë`,
    dailyTitle: 'Vezët e fermës çdo ditë',
    dailyDescription: (days: number) => `Vezë të mira dhe të thyera për ${days} ditët e fundit`,
    dailyAria: (days: number, count: number) => `Grafik me kolona: vezët e fermës për ${days} ditët e fundit, ${count} ditë me të dhëna.`,
    flocksTitle: 'Prodhimtaria sipas tufave',
    flocksDescription: 'Mesatarja e 30 ditëve të fundit (vezë për pulë)',
    rateLabel: 'Prodhimtaria mesatare',
    noRate: 'Pa të dhëna',
    openFlock: 'Hap tufën',
    hensOf: (n: number) => (n === 1 ? '1 pulë' : `${n} pula`),
    emptyTitle: 'Ende pa të dhëna për vezët',
    emptyDescription: 'Regjistroni vezët e ditës për të parë grafikët dhe prodhimtarinë.',
    noFlocks: 'Asnjë tufë aktive për vezë.',
  },

  entry: {
    pageTitle: 'Regjistro vezët',
    pageDescription: 'Shkruani vezët e çdo tufe dhe ruani të gjitha njëherësh.',
    back: 'Vezët',
    dateLabel: 'Data',
    prevDay: 'Dita e mëparshme',
    nextDay: 'Dita tjetër',
    hens: (n: number) => (n === 1 ? '1 pulë' : `${n} pula`),
    rowYesterday: (n: string) => `Dje: ${n} vezë`,
    rowYesterdayNone: 'Dje: —',
    total: 'Vezë gjithsej',
    broken: 'Të thyera/të ndyra',
    rate: (pct: string) => `Prodhimtaria: ${pct} %`,
    withdrawal: (date: string) => `Karencë vezësh: vezët nuk shiten deri më ${date}`,
    needTotal: 'Shkruani vezët gjithsej',
    brokenTooMany: 'Vezët e thyera nuk mund të jenë më shumë se vezët gjithsej',
    summaryEntered: 'Vezë të shënuara',
    summaryYesterday: (n: string) => `Dje: ${n}`,
    saveAll: (n: number) => `Ruaj të gjitha (${n} ${n === 1 ? 'ndryshim' : 'ndryshime'})`,
    saving: 'Duke ruajtur…',
    nothingToSave: 'Nuk ka ndryshime për të ruajtur',
    fixErrors: 'Rregulloni vlerat e shënuara me të kuqe për të ruajtur.',
    saved: (n: number) => (n === 1 ? 'U ruajt 1 tufë' : `U ruajtën ${n} tufa`),
    savedWithCleared: (saved: number, cleared: number) =>
      `${saved === 1 ? 'U ruajt 1' : `U ruajtën ${saved}`}, ${cleared === 1 ? 'u pastrua 1' : `u pastruan ${cleared}`}`,
    confirmClearTitle: 'Të pastrohen vlerat?',
    confirmClearText: (n: number) => `Vlerat e ${n} ${n === 1 ? 'tufe' : 'tufave'} do të fshihen për këtë ditë.`,
    confirmClearButton: 'Po, ruaj',
    unsavedTitle: 'Ndryshime të paruajtura',
    unsavedText: 'Keni ndryshime që nuk janë ruajtur. Nëse vazhdoni, ato do të humbasin.',
    unsavedLeave: 'Largohu pa ruajtur',
    emptyTitle: 'Asnjë tufë për vezë',
    emptyDescription: 'Këtu shfaqen tufat aktive me pula që mbahen për vezë (qëllimi "Vezë" ose "Të dyja"). Tufat pa pula ose të arkivuara nuk shfaqen.',
    emptyCta: 'Shko te pulat',
  },

  tab: {
    notLayingTitle: 'Kjo tufë nuk mbahet për vezë',
    notLayingText: 'Qëllimi i tufës është "Mish". Ndryshojeni te "Ndrysho" nëse duhet të regjistroni vezë.',
    inactiveNote: 'Kjo tufë është e arkivuar ose nuk ka më pula, ndaj regjistrimi i vezëve është i çaktivizuar. Të dhënat e vjetra shfaqen më poshtë.',
    withdrawalTitle: (date: string) => `Mos i shit vezët deri më ${date}`,
    withdrawalText: 'Tufa është nën karencë pas një trajtimi me ilaçe. Vezët mund të regjistrohen, por nuk shiten.',
    chartTitle: 'Prodhimi i vezëve',
    chartAria: (days: number, count: number) => `Grafik: vezët e kësaj tufe dhe prodhimtaria për ${days} ditët e fundit, ${count} regjistrime.`,
    cardAvgRate: 'Prodhimtaria mesatare',
    cardAvgRateHint: 'vezë për pulë',
    cardBest: 'Dita më e mirë',
    cardEntries: 'Regjistrime',
    cardEntriesHint: (days: number) => `në ${days} ditë`,
    noData: 'Ende pa të dhëna për këtë periudhë.',
    quickTitle: 'Regjistro sot',
    quickDescription: 'Shkruani vezët e sotme për këtë tufë.',
    quickSave: 'Ruaj',
    quickSaved: 'Vezët e sotme u ruajtën.',
    quickLink: 'Hap ekranin e shpejtë për të gjitha tufat',
    loadError: 'Të dhënat e vezëve nuk u ngarkuan.',
  },
};

// ======================================================================
// weight
// ======================================================================
/** Albanian UI text for the cow "Pesha" (weight) tab. */
const weight = {
  title: 'Pesha',
  add: 'Shto peshim',
  loadError: 'Peshimet nuk u ngarkuan.',
  emptyTitle: 'Ende pa peshime',
  emptyDescription: 'Shtoni peshimin e parë për të ndjekur rritjen e kësaj lope. Nëse nuk e peshoni në peshore, shënojeni si "e vlerësuar".',
  cardLast: 'Pesha e fundit',
  cardLastHint: (date: string) => `më ${date}`,
  cardGain: 'Shtimi gjithsej',
  cardGainHint: (count: number) => `nga ${count} peshime`,
  cardAvgGain: 'Shtimi mesatar ditor',
  cardAvgGainHint: 'nga peshimi i parë deri te i fundit',
  chartTitle: 'Rritja në peshë',
  chartAria: (count: number) => `Grafik me vijë: pesha e lopës në kg për ${count} peshime.`,
  legendActual: 'Peshuar',
  legendEstimated: 'E vlerësuar',
  tooltipDate: 'Data',
  tooltipWeight: 'Pesha',
  listTitle: 'Peshimet',
  estimated: 'E vlerësuar',
  gainPerDay: (value: string) => `${value} kg/ditë`,
  noGain: 'Peshimi i parë',
  edit: 'Ndrysho peshimin',
  remove: 'Fshij peshimin',
  dialog: {
    addTitle: 'Shto peshim',
    editTitle: 'Ndrysho peshimin',
    description: 'Shkruani datën dhe peshën në kilogramë.',
    date: 'Data',
    kg: 'Pesha (kg)',
    kgPlaceholder: 'P.sh. 585,5',
    estimated: 'E vlerësuar (nuk u peshua në peshore)',
    notes: 'Shënime',
    save: 'Ruaj',
    saving: 'Duke ruajtur…',
    cancel: 'Anulo',
    saved: 'Peshimi u ruajt.',
  },
  deleteTitle: 'Të fshihet ky peshim?',
  deleteText: (date: string, kg: string) => `Peshimi i ${date} (${kg} kg) do të hiqet nga lista.`,
  deleted: 'Peshimi u fshi.',
};

// ======================================================================
// breeding
// ======================================================================
/** Albanian UI text for the breeding tab, calf profiles, family section, QR codes and PDF reports. */
const breeding = {
  tab: {
    title: 'Riprodhimi',
    maleTitle: 'Riprodhimi është për femrat',
    maleNote: 'Ngrohja, inseminimi dhe pjelljet regjistrohen vetëm për lopët dhe mëshqerrat (femrat).',
    inactiveNote:
      'Kjo lopë nuk është më aktive. Historia e riprodhimit mbetet e dukshme, por nuk shtohen regjistrime të reja.',
    loadError: 'Të dhënat e riprodhimit nuk u ngarkuan.',
    retry: 'Provo përsëri',
    emptyTitle: 'Ende pa ngjarje riprodhimi',
    emptyDescription:
      'Regjistroni ngrohjen, inseminimin, kontrollin e barrës dhe pjelljen. Datat e pritshme llogariten automatikisht.',
  },

  status: {
    PREGNANT: 'E mbarsur',
    INSEMINATED: 'E inseminuar',
    NOT_PREGNANT: 'Jo e mbarsur',
    IN_HEAT: 'Në ngrohje',
    DRY: 'E thatë',
    none: 'Pa të dhëna riprodhimi',
  },
  statusHint: {
    PREGNANT: 'Barra është konfirmuar me kontroll pozitiv.',
    INSEMINATED: 'U inseminua, por barra ende nuk është konfirmuar me kontroll.',
    NOT_PREGNANT: 'Nuk është e mbarsur. Ngrohja e radhës pritet çdo 21 ditë.',
    IN_HEAT: 'Ngrohja u regjistrua para pak ditësh.',
    DRY: 'Kohë për pushim para pjelljes: nuk mjelet më.',
    none: 'Regjistroni ngrohjen ose inseminimin për të nisur ndjekjen.',
  },

  cards: {
    expectedCalving: 'Pjellja e pritshme',
    dryOff: 'Data e thatjes',
    nextHeat: 'Ngrohja e radhës',
    lastHeat: 'Ngrohja e fundit',
    notAvailable: '—',
    unconfirmed: 'e pritshme, pa konfirmuar',
    calvingHint: '283 ditë pas inseminimit',
    dryOffHint: '60 ditë para pjelljes',
    nextHeatHint: '21 ditë pas ngrohjes ose inseminimit të fundit',
    noCalvingYet: 'Llogaritet pas inseminimit',
    noDryOffYet: 'Llogaritet pas inseminimit',
    noHeatExpected: 'Nuk pritet (e mbarsur)',
    today: 'sot',
    inDays: (n: number) => (n === 1 ? 'pas 1 dite' : `pas ${n} ditësh`),
    daysAgo: (n: number) => (n === 1 ? '1 ditë më parë' : `${n} ditë më parë`),
    overdue: (n: number) => `e vonuar ${n === 1 ? '1 ditë' : `${n} ditë`}`,
    alreadyDry: 'është tharë',
  },

  actions: {
    heat: 'Regjistro ngrohjen',
    insemination: 'Regjistro inseminimin',
    check: 'Regjistro kontrollin e barrës',
    calving: 'Regjistro pjelljen',
    edit: 'Ndrysho',
    delete: 'Fshij',
    createProfiles: 'Krijo profilet e viçave',
  },

  timeline: {
    title: 'Ngjarjet e riprodhimit',
    kindTitle: {
      HEAT: 'Ngrohja',
      INSEMINATION: 'Inseminimi',
      PREGNANCY_CHECK: 'Kontrolli i barrës',
      CALVING: 'Pjellja',
    },
    type: 'Lloji',
    bull: 'Dem',
    semen: 'Sperma',
    technician: 'Teknik',
    cost: 'Kosto',
    result: 'Rezultati',
    outcome: 'Si shkoi',
    expectedIfPregnant: (date: string) => `Pjellja e pritshme nëse mbarset: ${date}`,
    calvesTitle: 'Viçat',
    calfFemale: 'Femër',
    calfMale: 'Mashkull',
    calfStillborn: 'lindur i ngordhur',
    calfNoProfile: 'pa profil',
    openProfile: 'Hap profilin',
    editLabel: 'Ndrysho ngjarjen',
    deleteLabel: 'Fshij ngjarjen',
  },

  calves: {
    title: 'Viçat',
    description: 'Të gjithë viçat e lindur nga kjo lopë.',
    empty: 'Ende nuk ka pjellje të regjistruara.',
    noProfile: 'Pa profil',
    noEarTag: 'Pa vathë',
    stillborn: 'I ngordhur',
    born: (date: string) => `Lindur më ${date}`,
    createCta: (n: number) => (n === 1 ? 'Krijo profilin e viçit' : `Krijo profilet e ${n} viçave`),
    needProfiles: (n: number) => (n === 1 ? '1 viç ende pa profil' : `${n} viça ende pa profil`),
  },

  deleteDialog: {
    title: 'Të fshihet kjo ngjarje?',
    description:
      'Datat e pritshme (pjellja, tharja dhe ngrohja e radhës) do të llogariten sërish automatikisht pa këtë ngjarje.',
    calvingExtra: ' Profilet e viçave që janë krijuar tashmë nuk fshihen.',
    confirm: 'Fshij',
    done: 'Ngjarja u fshi.',
  },

  form: {
    titleNew: {
      HEAT: 'Regjistro ngrohjen',
      INSEMINATION: 'Regjistro inseminimin',
      PREGNANCY_CHECK: 'Regjistro kontrollin e barrës',
      CALVING: 'Regjistro pjelljen',
    },
    titleEdit: {
      HEAT: 'Ndrysho ngrohjen',
      INSEMINATION: 'Ndrysho inseminimin',
      PREGNANCY_CHECK: 'Ndrysho kontrollin e barrës',
      CALVING: 'Ndrysho pjelljen',
    },
    description: 'Datat e pritshme përditësohen automatikisht pas ruajtjes.',
    date: 'Data',
    notes: 'Shënime',
    notesPlaceholder: 'Çdo gjë tjetër që dëshironi të mbani mend…',
    inseminationType: 'Lloji i inseminimit',
    bull: 'Demi',
    bullPick: 'Zgjidh dem nga ferma',
    bullSearch: 'Kërko sipas vathës ose emrit…',
    bullNone: 'Asnjë dem nuk u gjet.',
    bullSearching: 'Duke kërkuar…',
    bullClear: 'Hiq zgjedhjen',
    bullNameLabel: 'Demi – emri (nëse nuk është në fermë)',
    bullNamePlaceholder: 'Ose shkruani emrin e demit',
    semenCode: 'Kodi i spermës',
    semenPlaceholder: 'P.sh. HOL-7731',
    technician: 'Teknik / veteriner',
    cost: 'Kosto',
    checkResult: 'Rezultati i kontrollit',
    calvingOutcome: 'Si shkoi pjellja',
    calves: 'Viçat e lindur',
    calfN: (n: number) => `Viçi ${n}`,
    calfSex: 'Gjinia',
    bornAlive: 'Lindur gjallë',
    addCalf: 'Shto viç',
    removeCalf: 'Hiq viçin',
    calfHasProfile: 'Ka tashmë profil: nuk ndryshohet këtu',
    calvesHint: 'Mund të shtoni deri në 4 viça. Pas ruajtjes mund të krijoni profilin e secilit viç.',
    cancel: 'Anulo',
    save: 'Ruaj',
    saveChanges: 'Ruaj ndryshimet',
    saving: 'Duke ruajtur…',
    savedNew: 'Ngjarja u regjistrua. Datat u përditësuan.',
    savedEdit: 'Ndryshimet u ruajtën. Datat u rillogaritën.',
    fixErrors: 'Disa fusha duhen korrigjuar.',
  },

  calfDialog: {
    title: 'Krijo profilet e viçave',
    description: (date: string) => `Pjellja e ${date}. Profili i viçit krijohet automatikisht.`,
    autoTitle: 'Plotësohet automatikisht',
    auto: [
      'Kategoria: Viç',
      'Nëna: kjo lopë',
      'Data e lindjes: data e pjelljes',
      'Babai: nga regjistrimi i inseminimit',
      'Raca, stalla dhe qëllimi: nga nëna',
    ],
    earTag: 'Numri i vathës (opsional)',
    earTagPlaceholder: 'Lëreni bosh nëse ende nuk ka',
    earTagHint:
      'Lëreni bosh nëse viçi nuk ka ende vathë: do të krijohet një vathë e përkohshme (PËRK-0001) dhe viçi do të shfaqet me shenjën “Pa vathë” derisa ta shkruani vathën e vërtetë.',
    name: 'Emri (opsional)',
    namePlaceholder: 'P.sh. Mira e Vogël',
    stillbornNote: 'Lindur i ngordhur: nuk krijohet profil.',
    nothingToCreate: 'Të gjithë viçat e gjallë e kanë tashmë profilin.',
    duplicateTags: 'Dy viça kanë të njëjtën vathë.',
    cancel: 'Anulo',
    close: 'Mbyll',
    create: 'Krijo profilet',
    creating: 'Duke krijuar…',
    createdTitle: 'Profilet u krijuan',
    createdTemp: 'vathë e përkohshme',
    createdTempHint:
      'Kur viçi merr vathën e vërtetë, hapeni profilin, shtypni “Ndrysho” dhe shkruani numrin e vathës. Shenja “Pa vathë” do të zhduket.',
    openProfile: 'Hap profilin',
    calfN: (n: number) => `Viçi ${n}`,
  },

  family: {
    title: 'Familja',
    description: 'Nëna, babai dhe pasardhësit. Çdo kartë hap profilin.',
    mother: 'Nëna',
    father: 'Babai',
    children: 'Pasardhësit',
    unknown: '—',
    notOnFarm: '(jo në fermë)',
    noChildren: 'Ende nuk ka pasardhës të regjistruar.',
    roleMother: 'Nënë',
    roleFather: 'Baba',
    roleMotherTitle: 'Kjo kafshë është nëna e tij/saj',
    roleFatherTitle: 'Kjo kafshë është babai i tij/saj',
    loadError: 'Familja nuk u ngarkua.',
  },

  qr: {
    title: 'Kodi QR',
    descriptionCow: 'Skanojeni me telefon për të hapur profilin e kësaj lope (duhet të hyni në llogari).',
    descriptionFlock: 'Skanojeni me telefon për të hapur profilin e kësaj tufe (duhet të hyni në llogari).',
    alt: (label: string) => `Kodi QR për ${label}`,
    target: 'Hap adresën',
    download: 'Shkarko QR',
    loading: 'Duke ngarkuar kodin QR…',
    loadError: 'Kodi QR nuk u ngarkua.',
    retry: 'Provo përsëri',
    localhostWarning:
      'Kodi QR tregon adresën localhost, që telefoni nuk mund ta hapë. Vendosni adresën e rrjetit (p.sh. http://192.168.1.20:5173) te APP_URL në skedarin .env dhe rinisni aplikacionin.',
  },

  report: {
    title: 'Raport PDF',
    open: 'Hap',
    download: 'Shkarko',
    openLabel: 'Hap raportin PDF në një skedë të re',
    downloadLabel: 'Shkarko raportin PDF',
  },
};

// ======================================================================
// dashboard
// ======================================================================
/** Albanian UI text for the dashboard (Paneli). */
const dashboard = {
  title: 'Paneli',
  greeting: { morning: 'Mirëmëngjes', afternoon: 'Mirëdita', evening: 'Mirëmbrëma' },
  weekdays: ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'],
  loading: 'Duke ngarkuar',
  loadFailed: 'Paneli nuk u ngarkua. Kontrolloni lidhjen dhe provoni përsëri.',
  retry: 'Provo përsëri',
  sectionLoadFailed: 'Kjo pjesë nuk u ngarkua.',

  // ---- quick actions
  quick: {
    title: 'Veprime të shpejta',
    addCow: 'Shto lopë',
    addFlock: 'Shto tufë',
    recordVaccine: 'Regjistro vaksinë',
    recordMilk: 'Regjistro qumësht',
    recordEggs: 'Regjistro vezë',
  },

  // ---- today's numbers
  numbers: {
    title: 'Numrat e sotëm',
    milk: 'Qumështi sot',
    eggs: 'Vezët sot',
    liters: 'L',
    eggsUnit: 'vezë',
    untilNow: 'deri tani',
    yesterday: (value: string) => `Dje: ${value}`,
    noToday: 'Ende pa regjistrim sot',
    noYesterday: 'Pa të dhëna për dje',
    sameAsYesterday: 'Njësoj si dje',
    moreThanYesterday: 'më shumë se dje',
    lessThanYesterday: 'më pak se dje',
    enter: 'Regjistro',
  },

  // ---- totals cards
  cows: {
    active: 'Lopë aktive',
    seeAll: 'Shiko të gjitha lopët',
    empty: 'Ende nuk keni asnjë lopë aktive. Shtoni të parën për të parë ndarjen sipas kategorisë.',
    chartLabel: (summary: string) => `Lopët sipas kategorisë: ${summary}`,
  },
  chickens: {
    title: 'Pula',
    empty: 'Ende nuk keni asnjë tufë aktive. Shtoni tufën e parë për të ndjekur pulat.',
    hen: 'pulë',
    hens: 'pula',
    inFlocks: (count: number) => `në ${count} ${count === 1 ? 'tufë aktive' : 'tufa aktive'}`,
    seeFlocks: 'Shiko tufat',
  },

  // ---- charts
  charts: {
    milkTitle: 'Qumështi – 30 ditët e fundit',
    milkDesc: 'Totali ditor i fermës në litra.',
    eggsTitle: 'Vezët – 30 ditët e fundit',
    eggsDesc: 'Numri i vezëve në ditë, të gjitha tufat.',
    noData: 'Ende nuk ka të dhëna për 30 ditët e fundit.',
    noDataAction: 'Regjistro tani',
    milkTooltip: 'Qumësht',
    eggsTooltip: 'Vezë',
    liters: 'L',
    chartAria: (title: string, count: number) => `${title}. ${count} ditë me të dhëna.`,
  },

  // ---- recent animals
  recent: {
    title: 'Të shtuarat së fundmi',
    empty: 'Ende nuk keni shtuar asnjë kafshë. Filloni me një lopë ose një tufë pulash.',
    cow: 'Lopë',
    flock: 'Tufë',
  },
};

// ======================================================================
// reminders
// ======================================================================
/** "sot", "nesër", "dje", "pas 5 ditësh", "5 ditë më parë" */
const when = (daysUntil: number | null): string => {
  if (daysUntil === null) return '';
  if (daysUntil === 0) return 'sot';
  if (daysUntil === 1) return 'nesër';
  if (daysUntil === -1) return 'dje';
  return daysUntil > 0 ? `pas ${daysUntil} ditësh` : `${-daysUntil} ditë më parë`;
};

const PRODUCT_ACCUSATIVE = { MILK: 'qumështin', EGGS: 'vezët', MEAT: 'mishin' } as const;

/** Albanian UI text for the "Sot" reminders on the dashboard. */
const reminders = {
  title: 'Sot',
  subtitle: 'Çfarë kërkon vëmendje sot',
  allClear: 'Sot nuk ka kujtesa. Gjithçka është në rregull ✓',
  loadFailed: 'Kujtesat nuk u ngarkuan.',
  retry: 'Provo përsëri',
  total: (n: number) => (n === 1 ? '1 kujtesë' : `${n} kujtesa`),

  groups: {
    VACCINE_OVERDUE: 'Vaksina të vonuara',
    VACCINE_SOON: 'Vaksina në 7 ditët e ardhshme',
    CALVING_SOON: 'Pjellje në 14 ditët e ardhshme',
    DRY_OFF: 'Lopë për t’u tharë këtë javë',
    HEAT_SOON: 'Ngrohje të pritshme në 3 ditët e ardhshme',
    WITHDRAWAL: 'Kafshë nën karencë',
    NO_EAR_TAG: 'Viça pa vathë',
  },

  showAll: (n: number) => `Shfaq të gjitha (${n})`,
  showLess: 'Shfaq më pak',

  actions: {
    open: 'Hap',
    done: 'U krye',
    snooze: 'Shtyje',
    registerVaccine: 'Regjistro vaksinën',
    writeEarTag: 'Shkruaj vathën',
    snoozeFor: (days: number) => (days === 1 ? 'Për 1 ditë' : `Për ${days} ditë`),
    snoozeMenu: 'Shtyje kujtesën',
    for: (label: string) => label,
  },

  toasts: {
    done: 'Kujtesa u shënua si e kryer.',
    snoozed: (days: number) => (days === 1 ? 'Kujtesa u shty për 1 ditë.' : `Kujtesa u shty për ${days} ditë.`),
    undo: 'Zhbëj',
    undone: 'Kujtesa u kthye.',
    failed: 'Veprimi nuk u krye. Provoni përsëri.',
  },

  text: {
    vaccineOverdue: (name: string, daysOverdue: number, due: string) =>
      `${name} · e vonuar ${daysOverdue === 1 ? '1 ditë' : `${daysOverdue} ditë`} (afati ishte ${formatDate(due)})`,
    vaccineSoon: (name: string, due: string, daysUntil: number) => `${name} · afati ${formatDate(due)} (${when(daysUntil)})`,
    calving: (due: string, daysUntil: number, confirmed: boolean) =>
      `Pjellja e pritshme më ${formatDate(due)} (${daysUntil < 0 ? `kaloi ${when(daysUntil)}` : when(daysUntil)})${
        confirmed ? '' : ' · e pritshme, pa konfirmuar'
      }`,
    dryOff: (due: string, daysUntil: number) =>
      `Data e thatjes ${formatDate(due)} (${daysUntil < 0 ? `kaloi ${when(daysUntil)}` : when(daysUntil)})`,
    heat: (due: string, daysUntil: number) => `Ngrohje e pritshme më ${formatDate(due)} (${when(daysUntil)})`,
    withdrawal: (product: 'MILK' | 'EGGS' | 'MEAT', until: string) =>
      `Mos ${product === 'EGGS' ? 'i' : 'e'} shit ${PRODUCT_ACCUSATIVE[product]} deri më ${formatDate(until)}`,
    noEarTag: (earTag: string) => `Viçi ${earTag} ende nuk ka vathë të vërtetë`,
    unknown: 'Kujtesë',
  },
};

// ======================================================================
// search
// ======================================================================
/** Albanian UI text for the global search in the header. */
const search = {
  placeholder: 'Kërko lopë ose tufë…',
  ariaLabel: 'Kërko lopë ose tufë',
  shortcutHint: '/',
  shortcutAria: 'Shtypni / për të kërkuar',
  openSearch: 'Kërko',
  close: 'Mbyll kërkimin',
  closeShort: 'Mbyll',
  clear: 'Pastro kërkimin',
  hint: 'Shkruani një numër vathe, një emër lope ose emrin e një tufe.',
  cows: 'Lopë',
  flocks: 'Tufa',
  noResults: 'Asnjë rezultat',
  noResultsFor: (q: string) => `Asnjë rezultat për “${q}”.`,
  searching: 'Duke kërkuar…',
  failed: 'Kërkimi nuk funksionoi. Provoni përsëri.',
  retry: 'Provo përsëri',
  hens: (n: number) => (n === 1 ? '1 pulë' : `${n} pula`),
  noHens: 'Pa pula',
  noEarTag: 'Pa vathë',
  resultsCount: (n: number) => (n === 1 ? '1 rezultat' : `${n} rezultate`),
  mobileTitle: 'Kërko',
  farmFallback: 'Ferma ime',
  userMenu: 'Menyja e përdoruesit',
  settings: 'Cilësimet',
  logout: 'Dil',
  mainNav: 'Navigimi kryesor',
};

// ======================================================================
// print
// ======================================================================
/** Albanian UI text for the label printing page (/printo-etiketat). */
const print = {
  title: 'Printo etiketat',
  description: 'Etiketa me kod QR për çdo lopë dhe tufë. Skanoni kodin me telefon për të hapur profilin e kafshës (duhet të hyni në llogari).',
  printButton: 'Printo',
  printAgain: 'Printo përsëri',
  loadingCodes: (done: number, total: number) => `Duke ngarkuar kodet QR… (${done}/${total})`,
  failedCodes: (n: number) =>
    n === 1 ? '1 kod QR nuk u ngarkua. Provoni të rifreskoni faqen.' : `${n} kode QR nuk u ngarkuan. Provoni të rifreskoni faqen.`,
  backToCows: 'Ktheuni te lopët',

  localhostWarning: {
    title: 'Kodet QR tregojnë localhost',
    body: (url: string) =>
      `Kodet tani hapin ${url}, që telefoni nuk mund ta arrijë. Vendosni te skedari .env vlerën APP_URL me adresën e rrjetit Wi-Fi (p.sh. http://192.168.1.20:5173) ose me adresën e tunelit (https://…devtunnels.ms), pastaj rifilloni aplikacionin dhe hapni përsëri këtë faqe.`,
  },

  tabs: { aria: 'Çfarë dëshironi të printoni', cows: 'Lopë', flocks: 'Tufa' },
  tabLabel: (label: string, selected: number, total: number) => `${label} (${selected}/${total})`,

  includeInactive: 'Përfshi edhe kafshët jo aktive',
  includeInactiveHint: 'Lopët e shitura, të ngordhura ose të therura, tufat e arkivuara ose pa pula. Si parazgjedhje nuk printohen.',
  inactiveBadge: 'Jo aktive',

  layout: {
    title: 'Madhësia e etiketave',
    aria: 'Madhësia e etiketave',
    l24: 'A4 · 24 etiketa (3×8)',
    l12: 'A4 · 12 etiketa (2×6, më të mëdha)',
    l65: 'A4 · 65 etiketa (5×13, më të vogla)',
    size: (w: number, h: number) => `${w}×${h} mm`,
    hint: 'Në dialogun e printimit zgjidhni "Scale 100%" (pa përshtatje në faqe) dhe pa kufij (margins: None), që etiketat të dalin me madhësinë e saktë.',
    smallNote: 'Etiketat e vogla kanë vetëm kodin QR dhe numrin e vathës.',
  },

  list: {
    title: 'Zgjidhni kafshët',
    searchCows: 'Kërko sipas vathës ose emrit',
    searchFlocks: 'Kërko tufën sipas emrit',
    allLocations: 'Të gjitha vendndodhjet',
    allCategories: 'Të gjitha kategoritë',
    selectFiltered: 'Zgjidh të gjitha (të filtruarat)',
    clearAll: 'Hiq të gjitha',
    selectedCount: (n: number, noun: string) => `${n} ${noun} ${n === 1 ? 'e zgjedhur' : 'të zgjedhura'}`,
    showing: (shown: number, total: number) => `Po shfaqen ${shown} nga ${total}`,
    showMore: (n: number) => `Shfaq më shumë (${n})`,
    none: 'Asnjë kafshë nuk përputhet me filtrat.',
    noCows: 'Ende nuk keni lopë për të printuar.',
    noFlocks: 'Ende nuk keni tufa për të printuar.',
    loading: 'Duke ngarkuar kafshët…',
    loadError: 'Kafshët nuk u ngarkuan. Kontrolloni lidhjen dhe provoni përsëri.',
    cowsNoun: 'lopë',
    flocksNoun: 'tufa',
    retry: 'Provo përsëri',
  },

  summary: {
    title: 'Fleta për printim',
    labels: (n: number) => `${n} ${n === 1 ? 'etiketë' : 'etiketa'}`,
    pages: (n: number) => `${n} ${n === 1 ? 'faqe' : 'faqe'} A4`,
    big: (labels: number) => `Po printoni ${labels} etiketa. Mund të zgjasë pak derisa të ngarkohen të gjitha kodet.`,
  },

  empty: {
    title: 'Zgjidhni kafshët për të printuar',
    body: 'Shënoni të paktën një lopë ose tufë më sipër dhe fleta me etiketa do të shfaqet këtu.',
  },

  label: {
    flock: 'Tufë',
    flockPublic: (count: number) => (count === 1 ? '1 pulë' : `${count} pula`),
    noName: '—',
    temporaryTag: 'vathë e përkohshme',
  },
};

// ======================================================================
// reports
// ======================================================================
/** Albanian UI text for exports (Excel from Cilësimet and from the cow list). */
const reports = {
  export: {
    title: 'Eksporto në Excel',
    description: 'Shkarkoni të dhënat e fermës si skedar .xlsx. Hapet në Excel, Numbers dhe Google Sheets.',
    sheetsLabel: 'Çfarë të përfshihet',
    sheets: {
      animals: 'Kafshët dhe tufat',
      vaccines: 'Vaksinat dhe trajtimet',
      milk: 'Qumështi',
      eggs: 'Vezët',
      breeding: 'Riprodhimi',
    },
    sheetHints: {
      animals: 'Lista e lopëve (sipas zgjedhjes më poshtë) dhe e tufave.',
      vaccines: 'Të dhënat nga periudha e zgjedhur.',
      milk: 'Çdo lopë, çdo ditë, plus totali ditor i fermës.',
      eggs: 'Çdo tufë, çdo ditë, me prodhimtarinë në %.',
      breeding: 'Ngrohja, inseminimi, kontrollet dhe pjelljet.',
    },
    rangeLabel: 'Periudha (për vaksinat, qumështin, vezët dhe riprodhimin)',
    from: 'Nga data',
    to: 'Deri më datën',
    presets: { last30: '30 ditët e fundit', month: 'Ky muaj', year: 'Ky vit' },
    animalsLabel: 'Cilat lopë të përfshihen në listën e kafshëve',
    animalsOptions: { ACTIVE: 'Aktive', ARCHIVE: 'Arkiva (të shitura, të ngordhura, të therura)', ALL: 'Të gjitha' },
    download: 'Shkarko Excel',
    downloading: 'Duke përgatitur…',
    errors: {
      noSheets: 'Zgjidhni të paktën një fletë për eksport.',
      rangeOrder: 'Data "nga" nuk mund të jetë pas datës "deri".',
      rangeFuture: 'Data "deri" nuk mund të jetë në të ardhmen.',
      rangeTooLong: 'Zgjidhni një periudhë më të shkurtër (maksimumi 2 vjet).',
      rangeInvalid: 'Shkruani data të vlefshme.',
    },
    success: (name: string) => `U shkarkua ${name}.`,
    failed: 'Eksporti nuk u krye. Provoni përsëri.',
  },
  listExport: {
    button: 'Eksporto në Excel',
    busy: 'Duke përgatitur…',
    hint: 'Eksporton lopët me filtrat aktualë.',
    success: (name: string) => `U shkarkua ${name}.`,
    failed: 'Eksporti nuk u krye. Provoni përsëri.',
  },
};

// ======================================================================
// backup
// ======================================================================
/** Albanian UI text for the backup card in Cilësimet. */
const backup = {
  title: 'Kopja rezervë',
  description: 'Një skedar ZIP me gjithçka: të gjitha të dhënat, si dhe të gjitha fotot dhe dokumentet e ngarkuara.',
  contains: {
    title: 'Çfarë përmban',
    items: [
      'Lopët, tufat, historinë dhe shënimet',
      'Vaksinat, trajtimet, karencat dhe riprodhimin',
      'Planet e ushqimit, qumështin, vezët dhe peshat',
      'Të gjitha fotot dhe dokumentet e ngarkuara (PDF, JPG, PNG)',
    ],
    notIncluded: 'Fjalëkalimi nuk përfshihet në kopje.',
  },
  download: 'Shkarko kopjen rezervë',
  downloading: 'Duke shkarkuar…',
  progress: (size: string) => `Duke shkarkuar… ${size}`,
  downloaded: (name: string, size: string) => `U shkarkua ${name} (${size}).`,
  failed: 'Kopja rezervë nuk u shkarkua. Provoni përsëri.',
  last: {
    label: 'Kopja e fundit',
    value: (when: string) => `Kopja e fundit: ${when}`,
    never: 'Ende nuk keni shkarkuar asnjë kopje',
  },
  advice: {
    title: 'Këshillë',
    body: 'Shkarkoni një kopje rregullisht (p.sh. çdo javë) dhe ruajeni skedarin diku të sigurt: në një USB, në email-in tuaj ose në një ruajtje në re. Kjo ju mbron nëse kompjuteri prishet ose humbet.',
  },
  restore: {
    title: 'Rikthimi i një kopjeje',
    warning: 'KUJDES: kjo ZËVENDËSON të gjitha të dhënat aktuale',
    body: 'Rikthimi bëhet nga kompjuteri, jo nga faqja. Hapni terminalin në dosjen e projektit dhe shkruani:',
    command: 'npm run restore emri-i-skedarit.zip',
    steps: [
      'Komanda ju paralajmëron dhe kërkon të shkruani REPLACE për të vazhduar.',
      'Të gjitha të dhënat dhe skedarët aktualë të llogarisë zëvendësohen me ato të kopjes.',
      'Përdoreni në të njëjtën bazë të dhënash nga e cila u bë kopja (ose në një bazë të zbrazët).',
    ],
  },
};

export const sq = {
  app,
  common,
  nav,
  auth,
  landing,
  cows,
  flocks,
  settings,
  validation,
  labels,
  errors,
  health,
  documents,
  feeding,
  milk,
  eggs,
  weight,
  breeding,
  dashboard,
  reminders,
  search,
  print,
  reports,
  backup,
};
