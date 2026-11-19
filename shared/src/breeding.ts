import { addDays, diffDays } from './time';
import {
  DRY_OFF_DAYS_BEFORE_CALVING,
  GESTATION_DAYS,
  HEAT_CYCLE_DAYS,
  type BreedingDisplayStatus,
  type BreedingKind,
  type BreedingState,
  type CheckResult,
} from './enums';

export interface BreedingEventLite {
  id: number;
  kind: BreedingKind;
  /** YYYY-MM-DD */
  eventDate: string;
  checkResult?: CheckResult | null;
}

/** The values cached on the cow row. */
export interface BreedingCache {
  state: BreedingState;
  lastHeatDate: string | null;
  expectedCalvingDate: string | null;
  dryOffDate: string | null;
  nextHeatDate: string | null;
}

/**
 * Works out a cow's breeding state from her breeding events (any order).
 * - calving starts a new cycle (everything before it is closed)
 * - a new insemination replaces the previous one and clears its pregnancy check
 * - pregnant = last insemination has a positive check; "inseminated" = no check yet;
 *   not pregnant = negative check or no insemination in the current cycle
 * - expected calving = insemination + 283 days, dry-off = 60 days before calving
 * - next expected heat = 21 days after the last heat / insemination, while she is not confirmed pregnant
 */
export function computeBreeding(events: BreedingEventLite[]): BreedingCache {
  const sorted = [...events].sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.id - b.id);
  let insemination: BreedingEventLite | null = null;
  let check: BreedingEventLite | null = null;
  let heat: BreedingEventLite | null = null;
  let hadCycleEvent = false;

  for (const e of sorted) {
    if (e.kind === 'CALVING') {
      insemination = null;
      check = null;
      heat = null;
      hadCycleEvent = false;
    } else if (e.kind === 'INSEMINATION') {
      insemination = e;
      check = null;
      hadCycleEvent = true;
    } else if (e.kind === 'PREGNANCY_CHECK') {
      if (insemination) check = e;
    } else if (e.kind === 'HEAT') {
      heat = e;
      hadCycleEvent = true;
    }
  }

  let state: BreedingState = 'NONE';
  if (insemination) {
    state = check?.checkResult === 'POSITIVE' ? 'PREGNANT' : check?.checkResult === 'NEGATIVE' ? 'NOT_PREGNANT' : 'INSEMINATED';
  } else if (hadCycleEvent) {
    state = 'NOT_PREGNANT';
  }

  const expectedCalvingDate =
    insemination && (state === 'PREGNANT' || state === 'INSEMINATED') ? addDays(insemination.eventDate, GESTATION_DAYS) : null;
  const dryOffDate = expectedCalvingDate ? addDays(expectedCalvingDate, -DRY_OFF_DAYS_BEFORE_CALVING) : null;

  let nextHeatDate: string | null = null;
  if (state !== 'PREGNANT') {
    const last = [heat?.eventDate, insemination?.eventDate].filter((d): d is string => !!d).sort().at(-1);
    if (last) nextHeatDate = addDays(last, HEAT_CYCLE_DAYS);
  }

  return { state, lastHeatDate: heat?.eventDate ?? null, expectedCalvingDate, dryOffDate, nextHeatDate };
}

/** What the badge shows today: pregnant cows become "dry" once the dry-off date has come; open cows are "in heat" for 2 days. */
export function breedingDisplayStatus(cache: BreedingCache, today: string): BreedingDisplayStatus | null {
  if (cache.state === 'PREGNANT') return cache.dryOffDate && cache.dryOffDate <= today ? 'DRY' : 'PREGNANT';
  if (cache.state === 'INSEMINATED') return 'INSEMINATED';
  if (cache.lastHeatDate && diffDays(cache.lastHeatDate, today) <= 2 && diffDays(cache.lastHeatDate, today) >= 0) return 'IN_HEAT';
  if (cache.state === 'NOT_PREGNANT') return 'NOT_PREGNANT';
  return null;
}
