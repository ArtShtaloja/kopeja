import type { FlockDTO } from '@kopeja/shared';
import { AnimalFeedingPanel } from '@/pages/feeding/AnimalFeedingPanel';

/** "Ushqimi" tab of a flock: plan (per hen and for the whole flock), one-tap "fed today", exceptions and history. */
export function FeedingTab({ flock }: { flock: FlockDTO }) {
  const active = flock.status === 'ACTIVE' && flock.currentCount > 0;
  return <AnimalFeedingPanel kind="flock" id={flock.id} label={flock.name} active={active} hens={flock.currentCount} />;
}
