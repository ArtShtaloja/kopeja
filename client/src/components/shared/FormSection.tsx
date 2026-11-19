import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  children: ReactNode;
}

/** A titled card that groups related form fields. */
export function FormSection({ title, description, children }: Props) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <header className="mb-5">
        <h2 className="font-heading text-xl font-semibold text-forest-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
