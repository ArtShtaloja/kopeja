import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  /** Extra controls on the right of the title (e.g. range tabs). */
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function ChartCard({ title, description, actions, children, footer }: Props) {
  return (
    <section className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold text-forest-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </header>
      {children}
      {footer && <div className="mt-3 text-xs text-muted-foreground">{footer}</div>}
    </section>
  );
}
