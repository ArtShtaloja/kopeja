import type { ComponentType, SVGProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from './EmptyState';

interface Props {
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: string;
}

/** "Së shpejti" placeholder for modules built in later steps. */
export function ComingSoon({ icon, title, description }: Props) {
  return (
    <EmptyState
      icon={icon}
      title={`${title} – Së shpejti`}
      description={description ?? 'Kjo pjesë është në përgatitje dhe do të jetë e disponueshme së shpejti.'}
    />
  );
}
