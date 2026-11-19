import type { CowDetail } from '@kopeja/shared';
import { AnimalFeedingPanel } from '@/pages/feeding/AnimalFeedingPanel';

/** "Ushqimi" tab of a cow: current plan, one-tap "fed today", exceptions and history. */
export function FeedingTab({ cow }: { cow: CowDetail }) {
  const label = cow.name ? `${cow.name} · ${cow.earTag}` : cow.earTag;
  return <AnimalFeedingPanel kind="cow" id={cow.id} label={label} active={cow.status === 'ACTIVE'} />;
}
