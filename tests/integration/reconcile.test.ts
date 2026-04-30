// tests/integration/reconcile.test.ts — Unit tests for pure reconciliation logic

import { describe, it, expect } from 'vitest';
import { reconcile, detectSilentMismatch } from '@/lib/reconcile';
import type { Balance } from '@/types/hcm';

function makeBalance(locationId: string, available: number): Balance {
  return {
    employeeId: 'emp-1',
    locationId,
    locationName: locationId,
    available,
    pending: 0,
    used: 0,
    lastUpdated: new Date().toISOString(),
  };
}

describe('reconcile()', () => {
  it('emits NO_OP when cached and fresh match', () => {
    const cached = [makeBalance('loc-nyc', 10)];
    const fresh = [makeBalance('loc-nyc', 10)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set() });
    expect(events).toEqual([{ type: 'NO_OP', locationId: 'loc-nyc' }]);
  });

  it('emits UPDATE when balance decreased externally', () => {
    const cached = [makeBalance('loc-nyc', 10)];
    const fresh = [makeBalance('loc-nyc', 7)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set() });
    expect(events).toEqual([{ type: 'UPDATE', locationId: 'loc-nyc', cached: 10, actual: 7, delta: -3 }]);
  });

  it('emits ANNIVERSARY_BONUS when balance increased', () => {
    const cached = [makeBalance('loc-nyc', 10)];
    const fresh = [makeBalance('loc-nyc', 15)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set() });
    expect(events).toEqual([{ type: 'ANNIVERSARY_BONUS', locationId: 'loc-nyc', delta: 5 }]);
  });

  it('emits DEFERRED for in-flight location', () => {
    const cached = [makeBalance('loc-nyc', 10)];
    const fresh = [makeBalance('loc-nyc', 7)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set(['loc-nyc']) });
    expect(events).toEqual([{ type: 'DEFERRED', locationId: 'loc-nyc', reason: 'mutation-in-flight' }]);
  });

  it('handles multiple locations independently', () => {
    const cached = [makeBalance('loc-nyc', 10), makeBalance('loc-sfo', 5)];
    const fresh = [makeBalance('loc-nyc', 10), makeBalance('loc-sfo', 8)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set() });
    expect(events.find(e => e.locationId === 'loc-nyc')).toMatchObject({ type: 'NO_OP' });
    expect(events.find(e => e.locationId === 'loc-sfo')).toMatchObject({ type: 'ANNIVERSARY_BONUS', delta: 3 });
  });

  it('emits UPDATE for new location with no cached entry', () => {
    const cached: Balance[] = [];
    const fresh = [makeBalance('loc-chi', 20)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set() });
    expect(events).toEqual([{ type: 'UPDATE', locationId: 'loc-chi', cached: 0, actual: 20, delta: 20 }]);
  });

  it('defers in-flight location while processing others normally', () => {
    const cached = [makeBalance('loc-nyc', 10), makeBalance('loc-sfo', 5)];
    const fresh = [makeBalance('loc-nyc', 8), makeBalance('loc-sfo', 10)];
    const events = reconcile({ cached, fresh, inFlightLocationIds: new Set(['loc-nyc']) });
    const nyc = events.find(e => e.locationId === 'loc-nyc');
    const sfo = events.find(e => e.locationId === 'loc-sfo');
    expect(nyc?.type).toBe('DEFERRED');
    expect(sfo?.type).toBe('ANNIVERSARY_BONUS');
  });
});

describe('detectSilentMismatch()', () => {
  it('returns false when balance matches expectation', () => {
    expect(detectSilentMismatch(15, 3, 12)).toBe(false);
  });

  it('returns true when HCM reports inflated balance (silent-wrong)', () => {
    expect(detectSilentMismatch(15, 3, 13)).toBe(true); // expected 12, got 13
  });

  it('returns true when HCM reports deflated balance', () => {
    expect(detectSilentMismatch(15, 3, 11)).toBe(true); // expected 12, got 11
  });

  it('handles zero balance correctly', () => {
    expect(detectSilentMismatch(5, 5, 0)).toBe(false); // 5 - 5 = 0, correct
  });
});
