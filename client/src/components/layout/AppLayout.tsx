import { Link, NavLink, Outlet } from 'react-router-dom';
import { sq } from '@kopeja/shared';
import { LogOut, Settings } from 'lucide-react';
import { LogoMark } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth';
import { HeaderSearch, MobileSearchButton } from './HeaderSearch';
import { BOTTOM_NAV_ITEMS, NAV_ITEMS } from './nav';

const t = sq.search;

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join('') || 'K'
  );
}

function Sidebar() {
  const { user, logout } = useAuth();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex print:hidden">
      <Link to="/paneli" className="flex items-center gap-3 px-6 pt-7 pb-6">
        <LogoMark className="size-10" />
        <span className="font-heading text-2xl font-semibold tracking-tight text-cream-100">Kopeja</span>
      </Link>
      <nav className="flex-1 space-y-1 px-3" aria-label={t.mainNav}>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-[0.95rem] font-medium transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-soft'
                  : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground'
              }`
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-sidebar-accent/50 p-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
            {initials(user?.ownerName || user?.email || 'K')}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-cream-100">{user?.farmName || t.farmFallback}</p>
            <p className="truncate text-xs text-sidebar-foreground/70">{user?.ownerName || user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sidebar/70 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar"
        >
          <LogOut className="size-4" />
          {t.logout}
        </button>
      </div>
    </aside>
  );
}

function MobileTopBar() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 pt-safe backdrop-blur lg:hidden print:hidden">
      <Link to="/paneli" className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="font-heading text-xl font-semibold text-forest-900">Kopeja</span>
      </Link>
      <div className="flex items-center gap-1">
        <MobileSearchButton />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t.userMenu}
            className="grid size-10 place-items-center rounded-full bg-forest-700 text-sm font-bold text-cream-100 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {initials(user?.ownerName || user?.email || 'K')}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <p className="font-semibold text-foreground">{user?.farmName || t.farmFallback}</p>
              <p className="text-xs font-normal text-muted-foreground">{user?.ownerName || user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="py-2.5">
              <Link to="/cilesimet">
                <Settings /> {t.settings}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void logout()} className="py-2.5">
              <LogOut /> {t.logout}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function BottomNav() {
  return (
    <nav
      aria-label={t.mainNav}
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-safe shadow-[0_-4px_20px_-8px_rgb(0_0_0/0.15)] backdrop-blur lg:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {BOTTOM_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[0.7rem] font-semibold transition-colors ${
                  isActive ? 'text-forest-700' : 'text-muted-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${
                      isActive ? 'bg-forest-100' : ''
                    }`}
                  >
                    <Icon className="size-[1.35rem]" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Slim sticky header on desktop: global search on the left, farm and owner on the right. */
function DesktopHeader() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-6 border-b bg-background/90 px-10 backdrop-blur lg:flex print:hidden">
      <HeaderSearch />
      <Link to="/cilesimet" className="flex min-w-0 shrink-0 items-center gap-3 rounded-xl px-2 py-1 transition-colors hover:bg-muted">
        <div className="min-w-0 text-right">
          <p className="max-w-56 truncate text-sm font-semibold text-forest-900">{user?.farmName || t.farmFallback}</p>
          <p className="max-w-56 truncate text-xs text-muted-foreground">{user?.ownerName || user?.email}</p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-700 text-xs font-bold text-cream-100">
          {initials(user?.ownerName || user?.email || 'K')}
        </span>
      </Link>
    </header>
  );
}

export default function AppLayout() {
  return (
    <div className="min-h-dvh">
      <Sidebar />
      <MobileTopBar />
      <div className="lg:ml-64 print:ml-0">
        <DesktopHeader />
        <main className="px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12 print:p-0">
          <div className="mx-auto max-w-6xl print:max-w-none">
            <Outlet />
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
