import type { ReactNode } from 'react';
import {
  Baby,
  Beef,
  Bird,
  ClipboardList,
  Droplets,
  Ellipsis,
  Egg,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Stethoscope,
  Syringe,
  Wheat,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LogoMark } from './Logo';

/**
 * Static, decorative copy of the app dashboard. It is drawn at a fixed pixel size
 * and scaled by <Scaled> in DeviceMockup, so it looks the same at every width.
 */

export const CATEGORY_DEMO = [
  { label: 'Lopë', n: 16, bar: 'bg-forest-700' },
  { label: 'Mëshqerra', n: 5, bar: 'bg-forest-400' },
  { label: 'Viça', n: 6, bar: 'bg-earth-400' },
  { label: 'Dema', n: 1, bar: 'bg-earth-700' },
] as const;

export const REMINDER_DEMO = [
  { icon: Syringe, title: 'Vaksina BVD për 6 lopë', when: 'Nesër', hot: true },
  { icon: Baby, title: 'Pjellje e pritshme: Zana (0388)', when: '02.12.2026', hot: false },
  { icon: Stethoscope, title: 'Kontrolli i veterinerit', when: '24.11.2026', hot: false },
  { icon: Wheat, title: 'Ushqim i ri për tufën 2', when: 'Sot', hot: true },
] as const;

const RECENT_DEMO = [
  { tag: '0431', title: 'Dielli', sub: 'Viç · Simental · 3 muaj', tone: 0 },
  { tag: '0429', title: 'Lule', sub: 'Mëshqerrë · Holstein · 1 vjeç 2 muaj', tone: 1 },
  { tag: 'Tufa 3', title: 'Lohmann Brown', sub: '420 pula · Kotec A', tone: 2 },
  { tag: '0425', title: 'Mira', sub: 'Lopë · Brown Swiss · 4 vjeç', tone: 0 },
] as const;

/** A small pasture illustration standing in for an animal photo. */
export function Thumb({ tone = 0, className }: { tone?: number; className?: string }) {
  const palettes = [
    { sky: '#d9e8d2', far: '#8fb58a', near: '#4f8a5c' },
    { sky: '#f1e3c4', far: '#b9c58a', near: '#6b9a5a' },
    { sky: '#dfe6ee', far: '#9fb9a0', near: '#3f7a56' },
  ];
  const p = palettes[tone % palettes.length]!;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10 shrink-0 rounded-lg', className)}>
      <rect width="48" height="48" fill={p.sky} />
      <circle cx="35" cy="13" r="5" fill="#f6e7a6" />
      <path d="M0 32c9-9 18-9 28-3s14 3 20-2v21H0z" fill={p.far} />
      <path d="M0 40c10-6 22-6 48 0v8H0z" fill={p.near} />
    </svg>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-border/80 bg-card shadow-soft', className)}>{children}</div>
  );
}

function CategoryBar({ compact = false }: { compact?: boolean }) {
  const total = CATEGORY_DEMO.reduce((s, c) => s + c.n, 0);
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
        {CATEGORY_DEMO.map((c) => (
          <div key={c.label} className={c.bar} style={{ width: `${(c.n / total) * 100}%` }} />
        ))}
      </div>
      <ul className={cn('mt-2.5 grid gap-x-3 gap-y-1', compact ? 'grid-cols-2 text-[10.5px]' : 'grid-cols-2 text-[12px]')}>
        {CATEGORY_DEMO.map((c) => (
          <li key={c.label} className="flex items-center gap-1.5 text-muted-foreground">
            <span className={cn('size-2 rounded-full', c.bar)} />
            <span>{c.label}</span>
            <span className="ml-auto font-semibold text-foreground">{c.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sparkline() {
  const pts = [38, 52, 44, 60, 55, 70, 66];
  const d = pts.map((v, i) => `${i === 0 ? 'M' : 'L'}${i * 24} ${80 - v}`).join(' ');
  return (
    <svg viewBox="0 0 144 60" className="mt-2 h-11 w-full" aria-hidden>
      <path d={`${d} L144 80 L0 80 Z`} fill="currentColor" opacity="0.12" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const NAV_DEMO = [
  { icon: LayoutDashboard, label: 'Paneli' },
  { icon: Beef, label: 'Lopët' },
  { icon: Bird, label: 'Pulat' },
  { icon: HeartPulse, label: 'Shëndeti' },
  { icon: ClipboardList, label: 'Ushqimi' },
  { icon: Settings, label: 'Cilësimet' },
] as const;

/** Laptop-sized dashboard, designed at 936 x 580. */
export function LaptopDashboard() {
  return (
    <div className="flex h-[580px] w-[936px] overflow-hidden bg-background text-foreground">
      <aside className="flex w-[188px] shrink-0 flex-col bg-sidebar px-4 py-5 text-sidebar-foreground">
        <div className="flex items-center gap-2.5 px-1">
          <LogoMark className="size-8 text-sidebar [&>rect]:fill-[#f6f0e3] [&>path]:fill-[#1f4d36]" />
          <span className="font-heading text-xl font-semibold">Kopeja</span>
        </div>
        <nav className="mt-7 flex flex-col gap-1">
          {NAV_DEMO.map((n, i) => (
            <div
              key={n.label}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium',
                i === 0 ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75',
              )}
            >
              <n.icon className="size-[18px]" />
              {n.label}
            </div>
          ))}
        </nav>
        <div className="mt-auto rounded-xl bg-sidebar-accent/70 px-3 py-2.5 text-[12px] leading-snug text-sidebar-foreground/85">
          Ferma Dukagjini
          <div className="text-sidebar-foreground/60">19.11.2026</div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-4 px-7 py-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-heading text-[28px] leading-none font-semibold">Paneli</div>
            <div className="mt-1.5 text-[13px] text-muted-foreground">Çfarë ndodh sot në fermë</div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-[190px] items-center gap-2 rounded-xl border border-input bg-card px-3 text-[13px] text-muted-foreground">
              <Search className="size-4" /> Kërko vathën ose emrin
            </div>
            <div className="grid size-9 place-items-center rounded-full bg-forest-700 text-[13px] font-semibold text-primary-foreground">
              FD
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Beef className="size-4 text-forest-700" /> Lopë aktive
            </div>
            <div className="mt-1 mb-3 font-heading text-[40px] leading-none font-semibold text-forest-800">28</div>
            <CategoryBar />
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Egg className="size-4 text-earth-600" /> Pula
            </div>
            <div className="mt-1 font-heading text-[40px] leading-none font-semibold text-forest-800">1.240</div>
            <div className="mt-2 text-[12px] text-muted-foreground">në 3 tufa</div>
            <div className="mt-4 space-y-1.5 text-[12px]">
              {[
                ['Tufa 1 · Kotec A', '420'],
                ['Tufa 2 · Kotec B', '410'],
                ['Tufa 3 · Kotec A', '410'],
              ].map(([a, b]) => (
                <div key={a} className="flex justify-between text-muted-foreground">
                  <span>{a}</span>
                  <span className="font-semibold text-foreground">{b}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4 text-forest-700">
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Droplets className="size-4 text-forest-700" /> Qumështi sot
            </div>
            <div className="mt-1 font-heading text-[40px] leading-none font-semibold text-forest-800">
              412 <span className="text-[16px] font-medium text-muted-foreground">litra</span>
            </div>
            <Sparkline />
            <div className="mt-1 text-[12px] text-muted-foreground">7 ditët e fundit</div>
          </Card>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1.25fr_1fr] gap-3.5">
          <Card className="p-4">
            <div className="mb-2.5 text-[15px] font-semibold">Kujtesat</div>
            <ul className="space-y-1.5">
              {REMINDER_DEMO.map((r) => (
                <li key={r.title} className="flex items-center gap-3 rounded-xl bg-muted/70 px-3 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-forest-100 text-forest-700">
                    <r.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{r.title}</span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-semibold',
                      r.hot ? 'bg-[oklch(0.9_0.12_90)] text-[oklch(0.35_0.07_70)]' : 'bg-secondary text-secondary-foreground',
                    )}
                  >
                    {r.when}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <div className="mb-2.5 text-[15px] font-semibold">Shtuar së fundmi</div>
            <ul className="space-y-2">
              {RECENT_DEMO.map((a) => (
                <li key={a.tag} className="flex items-center gap-3">
                  <Thumb tone={a.tone} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold">
                      {a.tag} · {a.title}
                    </div>
                    <div className="truncate text-[11.5px] text-muted-foreground">{a.sub}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}

/** Phone-sized dashboard, designed at 270 x 580. */
export function PhoneDashboard() {
  const bottom = [
    { icon: LayoutDashboard, label: 'Paneli' },
    { icon: Beef, label: 'Lopët' },
    { icon: Bird, label: 'Pulat' },
    { icon: HeartPulse, label: 'Shëndeti' },
    { icon: Ellipsis, label: 'Më shumë' },
  ];
  return (
    <div className="flex h-[580px] w-[270px] flex-col overflow-hidden bg-background text-foreground">
      <div className="flex items-center justify-between bg-sidebar px-4 pt-9 pb-3 text-sidebar-foreground">
        <div className="flex items-center gap-2">
          <LogoMark className="size-7 text-sidebar [&>rect]:fill-[#f6f0e3] [&>path]:fill-[#1f4d36]" />
          <span className="font-heading text-lg font-semibold">Kopeja</span>
        </div>
        <Menu className="size-5" />
      </div>

      <div className="flex-1 space-y-3 overflow-hidden px-3.5 pt-3.5">
        <div className="font-heading text-[22px] leading-none font-semibold">Paneli</div>
        <div className="grid grid-cols-2 gap-2.5">
          <Card className="p-3">
            <div className="text-[11px] font-medium text-muted-foreground">Lopë aktive</div>
            <div className="font-heading text-[30px] leading-none font-semibold text-forest-800">28</div>
          </Card>
          <Card className="p-3">
            <div className="text-[11px] font-medium text-muted-foreground">Pula</div>
            <div className="font-heading text-[30px] leading-none font-semibold text-forest-800">1.240</div>
          </Card>
        </div>
        <Card className="p-3">
          <CategoryBar compact />
        </Card>
        <Card className="p-3">
          <div className="mb-2 text-[13px] font-semibold">Kujtesat</div>
          <ul className="space-y-1.5">
            {REMINDER_DEMO.slice(0, 3).map((r) => (
              <li key={r.title} className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-forest-100 text-forest-700">
                  <r.icon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{r.title}</span>
                <span className={cn('text-[10px] font-semibold', r.hot ? 'text-earth-600' : 'text-muted-foreground')}>
                  {r.when}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <nav className="grid grid-cols-5 border-t border-border bg-card px-1 pt-2 pb-4">
        {bottom.map((b, i) => (
          <div key={b.label} className={cn('flex flex-col items-center gap-0.5 text-[9.5px] font-medium', i === 0 ? 'text-forest-700' : 'text-muted-foreground')}>
            <b.icon className="size-[18px]" />
            {b.label}
          </div>
        ))}
      </nav>
    </div>
  );
}
