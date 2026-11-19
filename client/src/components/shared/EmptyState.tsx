import type { LucideIcon } from 'lucide-react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

interface Props {
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className = '' }: Props) {
  return (
    <div
      className={`flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-12 text-center ${className}`}
    >
      <span className="mb-4 grid size-16 place-items-center rounded-2xl bg-forest-50 text-forest-600">
        <Icon className="size-8" />
      </span>
      <h3 className="font-heading text-lg font-semibold text-forest-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
