import { Bird, HeartPulse, LayoutDashboard, Settings, Wheat, type LucideIcon } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import { sq } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/paneli', label: sq.nav.items.dashboard, icon: LayoutDashboard },
  { to: '/lopet', label: sq.nav.items.cows, icon: CowIcon },
  { to: '/pulat', label: sq.nav.items.flocks, icon: Bird },
  { to: '/shendeti', label: sq.nav.items.health, icon: HeartPulse },
  { to: '/ushqimi', label: sq.nav.items.feeding, icon: Wheat },
  { to: '/cilesimet', label: sq.nav.items.settings, icon: Settings },
];

/** Bottom navigation on phones has room for five items; Cilësimet lives in the user menu. */
export const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter((i) => i.to !== '/cilesimet');
