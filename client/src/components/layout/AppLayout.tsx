import { Link, NavLink, Outlet } from 'react-router-dom';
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
import { BOTTOM_NAV_ITEMS, NAV_ITEMS } from './nav';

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
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
      <Link to="/paneli" className="flex items-center gap-3 px-6 pt-7 pb-6">
        <LogoMark className="size-10" />
        <span className="font-heading text-2xl font-semibold tracking-tight text-cream-100">Kopeja</span>
      </Link>
      <nav className="flex-1 space-y-1 px-3" aria-label="Navigimi kryesor">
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
            <p className="truncate text-sm font-semibold text-cream-100">{user?.farmName || 'Ferma ime'}</p>
            <p className="truncate text-xs text-sidebar-foreground/70">{user?.ownerName || user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sidebar/70 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar"
        >
          <LogOut className="size-4" />
          Dil
        </button>
      </div>
    </aside>
  );
}

function MobileTopBar() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 pt-safe backdrop-blur lg:hidden">
      <Link to="/paneli" className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="font-heading text-xl font-semibold text-forest-900">Kopeja</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Menuja e përdoruesit"
          className="grid size-10 place-items-center rounded-full bg-forest-700 text-sm font-bold text-cream-100 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {initials(user?.ownerName || user?.email || 'K')}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <p className="font-semibold text-foreground">{user?.farmName || 'Ferma ime'}</p>
            <p className="text-xs font-normal text-muted-foreground">{user?.ownerName || user?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className="py-2.5">
            <Link to="/cilesimet">
              <Settings /> Cilësimet
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void logout()} className="py-2.5">
            <LogOut /> Dil
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function BottomNav() {
  return (
    <nav
      aria-label="Navigimi kryesor"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-safe shadow-[0_-4px_20px_-8px_rgb(0_0_0/0.15)] backdrop-blur lg:hidden"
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

export default function AppLayout() {
  return (
    <div className="min-h-dvh">
      <Sidebar />
      <MobileTopBar />
      <main className="px-4 pt-5 pb-28 sm:px-6 lg:ml-64 lg:px-10 lg:pt-9 lg:pb-12">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
