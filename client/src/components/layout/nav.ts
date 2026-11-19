import { Bird, HeartPulse, LayoutDashboard, Settings, Wheat, type LucideIcon } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import { CowIcon } from '@/components/icons';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/paneli', label: 'Paneli', icon: LayoutDashboard },
  { to: '/lopet', label: 'Lopët', icon: CowIcon },
  { to: '/pulat', label: 'Pulat', icon: Bird },
  { to: '/shendeti', label: 'Shëndeti', icon: HeartPulse },
  { to: '/ushqimi', label: 'Ushqimi', icon: Wheat },
  { to: '/cilesimet', label: 'Cilësimet', icon: Settings },
];

/** Bottom navigation on phones has room for five items; Cilësimet lives in the user menu. */
export const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter((i) => i.to !== '/cilesimet');
