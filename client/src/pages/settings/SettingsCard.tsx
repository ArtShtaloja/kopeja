import type { ComponentType, ReactNode, SVGProps } from 'react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: string;
  children: ReactNode;
}

export function SettingsCard({ icon: Icon, title, description, children }: Props) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <header className="mb-5 flex items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-forest-50 text-forest-700">
          <Icon className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold text-forest-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
