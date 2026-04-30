// tests/integration/request-lifecycle.test.ts
// Integration tests against mock HCM store (no network — direct function calls)

import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetStore,
  getBalance,
  debitBalance,
  creditBalance,
  anniversaryBonus,
  saveRequest,
  resolveRequest,
  getRequests,
} from '@/app/api/hcm/_store';
import { reconcile, detectSilentMismatch } from '@/lib/reconcile';
import type { TimeOffRequest } from '@/types/hcm';

beforeEach(() => {
  resetStore();
});

describe('Full request lifecycle', () => {
  it('debits balance on submission and credits on denial', () => {
    const before = getBalance('emp-1', 'loc-nyc');
    expect(before?.available).toBe(15);

    const debit = debitBalance('emp-1', 'loc-nyc', 3);
    expect(debit.success).toBe(true);
    expect(debit.newBalance).toBe(12);

    const request: TimeOffRequest = {
      id: 'req-test-1',
      employeeId: 'emp-1',
      employeeName: 'Alice',
      locationId: 'loc-nyc',
      locationName: 'New York',
      days: 3,
      startDate: '2025-08-01',
      endDate: '2025-08-05',
      reason: 'Vacation',
      status: 'pending-manager',
      submittedAt: new Date().toISOString(),
    };
    saveRequest(request);

    // Manager denies → balance refunded
    const resolved = resolveRequest('req-test-1', 'denied', 'mgr-1');
    expect(resolved?.status).toBe('denied');

    const after = getBalance('emp-1', 'loc-nyc');
    expect(after?.available).toBe(15); // refunded
  });

  it('debits balance on submission and does not refund on approval', () => {
    debitBalance('emp-1', 'loc-nyc', 5);
    const req: TimeOffRequest = {
      id: 'req-test-2',
      employeeId: 'emp-1',
      employeeName: 'Alice',
      locationId: 'loc-nyc',
      locationName: 'New York',
      days: 5,
      startDate: '2025-08-01',
      endDate: '2025-08-07',
      reason: 'Travel',
      status: 'pending-manager',
      submittedAt: new Date().toISOString(),
    };
    saveRequest(req);

    resolveRequest('req-test-2', 'approved', 'mgr-1');
    const after = getBalance('emp-1', 'loc-nyc');
    expect(after?.available).toBe(10); // not refunded
  });

  it('returns INSUFFICIENT_BALANCE when overdrawing', () => {
    const result = debitBalance('emp-1', 'loc-nyc', 100);
    expect(result.success).toBe(false);
    expect(result.code).toBe('INSUFFICIENT_BALANCE');
    // Balance unchanged
    expect(getBalance('emp-1', 'loc-nyc')?.available).toBe(15);
  });

  it('credits anniversary bonus to all employee locations', () => {
    anniversaryBonus('emp-1', 5);
    expect(getBalance('emp-1', 'loc-nyc')?.available).toBe(20);
    expect(getBalance('emp-1', 'loc-sfo')?.available).toBe(15);
  });
});

describe('Reconciliation after anniversary mid-session', () => {
  it('detects anniversary bonus via reconcile', () => {
    const before = [
      { employeeId: 'emp-1', locationId: 'loc-nyc', locationName: 'New York', available: 15, pending: 0, used: 0, lastUpdated: '' },
    ];

    // Simulate anniversary bonus applied by HCM
    anniversaryBonus('emp-1', 5);

    const after = [
      { employeeId: 'emp-1', locationId: 'loc-nyc', locationName: 'New York', available: 20, pending: 0, used: 0, lastUpdated: '' },
    ];

    const events = reconcile({ cached: before, fresh: after, inFlightLocationIds: new Set() });
    expect(events).toEqual([{ type: 'ANNIVERSARY_BONUS', locationId: 'loc-nyc', delta: 5 }]);
  });

  it('defers reconciliation for in-flight location during anniversary', () => {
    const before = [
      { employeeId: 'emp-1', locationId: 'loc-nyc', locationName: 'New York', available: 15, pending: 0, used: 0, lastUpdated: '' },
    ];

    anniversaryBonus('emp-1', 5);

    const after = [
      { employeeId: 'emp-1', locationId: 'loc-nyc', locationName: 'New York', available: 20, pending: 0, used: 0, lastUpdated: '' },
    ];

    // Mutation in flight — should defer
    const events = reconcile({ cached: before, fresh: after, inFlightLocationIds: new Set(['loc-nyc']) });
    expect(events[0].type).toBe('DEFERRED');
  });
});

describe('Silent-wrong detection', () => {
  it('detects when HCM inflates reported balance', () => {
    // User had 15, debited 3, expected 12, but HCM reports 13
    expect(detectSilentMismatch(15, 3, 13)).toBe(true);
  });

  it('passes when HCM reports correct balance', () => {
    expect(detectSilentMismatch(15, 3, 12)).toBe(false);
  });
});

describe('INVALID_DIMENSION guard', () => {
  it('returns failure for unknown employee/location', () => {
    const result = debitBalance('emp-unknown', 'loc-unknown', 1);
    expect(result.success).toBe(false);
    expect(result.code).toBe('INVALID_DIMENSION');
  });
});
