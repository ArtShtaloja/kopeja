import { NavLink } from 'react-router-dom';

interface Item {
  to: string;
  label: string;
}

/** Big touch-friendly tab strip under a page header, e.g. [Lista | Qumështi]. */
export function SectionTabs({ items, ariaLabel }: { items: Item[]; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className="mb-5 inline-flex w-full rounded-2xl bg-muted p-1 sm:w-auto">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            `flex min-h-10 flex-1 items-center justify-center rounded-xl px-6 text-sm font-semibold whitespace-nowrap transition-all sm:flex-none sm:min-w-32 ${
              isActive ? 'bg-card text-forest-800 shadow-soft' : 'text-muted-foreground hover:text-foreground'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
