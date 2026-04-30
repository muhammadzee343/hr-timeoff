// lib/hcm-client.ts — Adapter layer between React Query hooks and HCM API

import type { Balance, BatchBalanceResponse, HcmDebitRequest, HcmDebitResponse, HcmError, TimeOffRequest } from '@/types/hcm';

const BASE = '/api/hcm';
const REQUESTS_BASE = '/api/requests';

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ code: 'UNKNOWN', message: res.statusText }));
    throw Object.assign(new Error(err.message ?? 'HCM error'), { hcmCode: err.code, status: res.status });
  }
  return res.json();
}

export async function fetchBatchBalances(employeeId: string): Promise<BatchBalanceResponse> {
  const res = await fetch(`${BASE}/balances/batch?employeeId=${encodeURIComponent(employeeId)}`, {
    signal: AbortSignal.timeout(10_000),
  });
  return parseResponse<BatchBalanceResponse>(res);
}

export async function fetchBalance(employeeId: string, locationId: string): Promise<Balance> {
  const res = await fetch(`${BASE}/balance/${encodeURIComponent(employeeId)}/${encodeURIComponent(locationId)}`, {
    signal: AbortSignal.timeout(10_000),
  });
  return parseResponse<Balance>(res);
}

export async function submitRequest(payload: {
  employeeId: string;
  employeeName: string;
  locationId: string;
  locationName: string;
  days: number;
  startDate: string;
  endDate: string;
  reason: string;
}): Promise<TimeOffRequest> {
  const res = await fetch(REQUESTS_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });
  return parseResponse<TimeOffRequest>(res);
}

export async function fetchPendingRequests(): Promise<TimeOffRequest[]> {
  const res = await fetch(REQUESTS_BASE, { signal: AbortSignal.timeout(10_000) });
  return parseResponse<TimeOffRequest[]>(res);
}

export async function resolveRequest(reqId: string, resolution: 'approved' | 'denied', managerId: string): Promise<TimeOffRequest> {
  const res = await fetch(`${REQUESTS_BASE}/${reqId}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolution, managerId }),
    signal: AbortSignal.timeout(10_000),
  });
  return parseResponse<TimeOffRequest>(res);
}

export async function triggerAnniversaryBonus(empId: string, bonus = 5): Promise<void> {
  await fetch(`${BASE}/admin/anniversary?empId=${empId}&bonus=${bonus}`, { method: 'POST' });
}
