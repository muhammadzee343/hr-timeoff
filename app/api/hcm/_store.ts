// app/api/hcm/_store.ts — Singleton in-memory HCM state for mock endpoints

import type { Balance, TimeOffRequest } from '@/types/hcm';

interface HcmStore {
  balances: Map<string, Balance>;
  requests: Map<string, TimeOffRequest>;
}

const KEY = (empId: string, locId: string) => `${empId}:${locId}`;

// Seed data — deterministic for tests
function createStore(): HcmStore {
  const balances = new Map<string, Balance>();
  const requests = new Map<string, TimeOffRequest>();

  const seed: Balance[] = [
    { employeeId: 'emp-1', locationId: 'loc-nyc', locationName: 'New York', available: 15, pending: 2, used: 3, lastUpdated: new Date().toISOString() },
    { employeeId: 'emp-1', locationId: 'loc-sfo', locationName: 'San Francisco', available: 10, pending: 0, used: 5, lastUpdated: new Date().toISOString() },
    { employeeId: 'emp-2', locationId: 'loc-nyc', locationName: 'New York', available: 8, pending: 1, used: 12, lastUpdated: new Date().toISOString() },
    { employeeId: 'emp-3', locationId: 'loc-chi', locationName: 'Chicago', available: 20, pending: 0, used: 0, lastUpdated: new Date().toISOString() },
  ];

  for (const b of seed) {
    balances.set(KEY(b.employeeId, b.locationId), b);
  }

  // Seed a pending request for manager view
  const seedRequest: TimeOffRequest = {
    id: 'req-seed-1',
    employeeId: 'emp-1',
    employeeName: 'Alice Johnson',
    locationId: 'loc-nyc',
    locationName: 'New York',
    days: 3,
    startDate: '2025-08-01',
    endDate: '2025-08-05',
    reason: 'Family vacation',
    status: 'pending-manager',
    submittedAt: new Date().toISOString(),
  };
  requests.set(seedRequest.id, seedRequest);

  return { balances, requests };
}

// Use globalThis to persist across Next.js hot-reloads in dev
const globalStore = globalThis as typeof globalThis & { __hcmStore?: HcmStore };

export function getStore(): HcmStore {
  if (!globalStore.__hcmStore) {
    globalStore.__hcmStore = createStore();
  }
  return globalStore.__hcmStore;
}

export function resetStore(): void {
  globalStore.__hcmStore = createStore();
}

export function getBalance(empId: string, locId: string): Balance | undefined {
  return getStore().balances.get(KEY(empId, locId));
}

export function setBalance(empId: string, locId: string, balance: Balance): void {
  getStore().balances.set(KEY(empId, locId), { ...balance, lastUpdated: new Date().toISOString() });
}

export function getEmployeeBalances(empId: string): Balance[] {
  return Array.from(getStore().balances.values()).filter(b => b.employeeId === empId);
}

export function debitBalance(empId: string, locId: string, days: number): { success: boolean; newBalance: number; code?: string } {
  const balance = getBalance(empId, locId);
  if (!balance) return { success: false, newBalance: 0, code: 'INVALID_DIMENSION' };
  if (balance.available < days) return { success: false, newBalance: balance.available, code: 'INSUFFICIENT_BALANCE' };
  const updated = { ...balance, available: balance.available - days, pending: balance.pending + days };
  setBalance(empId, locId, updated);
  return { success: true, newBalance: updated.available };
}

export function creditBalance(empId: string, locId: string, days: number): void {
  const balance = getBalance(empId, locId);
  if (!balance) return;
  setBalance(empId, locId, { ...balance, available: balance.available + days });
}

export function anniversaryBonus(empId: string, bonus = 5): void {
  const balances = getEmployeeBalances(empId);
  for (const b of balances) {
    setBalance(empId, b.locationId, { ...b, available: b.available + bonus });
  }
}

export function getRequests(managerId?: string): TimeOffRequest[] {
  const all = Array.from(getStore().requests.values());
  return all.filter(r => r.status === 'pending-manager');
}

export function saveRequest(req: TimeOffRequest): void {
  getStore().requests.set(req.id, req);
}

export function resolveRequest(reqId: string, resolution: 'approved' | 'denied', managerId: string): TimeOffRequest | null {
  const req = getStore().requests.get(reqId);
  if (!req) return null;
  const resolved = { ...req, status: resolution, resolvedAt: new Date().toISOString(), resolvedBy: managerId };
  getStore().requests.set(reqId, resolved);

  if (resolution === 'denied') {
    // Credit back the days on denial
    creditBalance(req.employeeId, req.locationId, req.days);
  }
  return resolved;
}
