// lib/reconcile.ts — Pure reconciliation logic (easily unit-tested)

import type { Balance, ReconcileEvent } from '@/types/hcm';

export interface ReconcileInput {
  cached: Balance[];
  fresh: Balance[];
  inFlightLocationIds: Set<string>;
}

/**
 * Compare cached balances against fresh HCM data.
 * Returns an array of reconcile events describing what changed.
 * Pure function — no side effects.
 */
export function reconcile({ cached, fresh, inFlightLocationIds }: ReconcileInput): ReconcileEvent[] {
  const events: ReconcileEvent[] = [];

  const freshMap = new Map(fresh.map(b => [b.locationId, b]));
  const cachedMap = new Map(cached.map(b => [b.locationId, b]));

  for (const [locId, freshBalance] of freshMap) {
    const cachedBalance = cachedMap.get(locId);

    if (inFlightLocationIds.has(locId)) {
      events.push({ type: 'DEFERRED', locationId: locId, reason: 'mutation-in-flight' });
      continue;
    }

    if (!cachedBalance) {
      // New location appeared in HCM — treat as UPDATE
      events.push({ type: 'UPDATE', locationId: locId, cached: 0, actual: freshBalance.available, delta: freshBalance.available });
      continue;
    }

    const delta = freshBalance.available - cachedBalance.available;

    if (delta === 0) {
      events.push({ type: 'NO_OP', locationId: locId });
    } else if (delta > 0) {
      // Balance went UP — likely anniversary bonus or admin credit
      events.push({ type: 'ANNIVERSARY_BONUS', locationId: locId, delta });
    } else {
      // Balance went DOWN externally — could be another session
      events.push({ type: 'UPDATE', locationId: locId, cached: cachedBalance.available, actual: freshBalance.available, delta });
    }
  }

  return events;
}

/**
 * Detect a silent-wrong response by comparing HCM's reported new balance
 * against the locally computed expected value.
 */
export function detectSilentMismatch(
  cachedAvailable: number,
  daysDebited: number,
  hcmReportedBalance: number
): boolean {
  const expected = cachedAvailable - daysDebited;
  return hcmReportedBalance !== expected;
}
