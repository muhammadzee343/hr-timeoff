// types/hcm.ts — All HCM-related TypeScript types

export interface Balance {
  employeeId: string;
  locationId: string;
  locationName: string;
  available: number;
  pending: number;
  used: number;
  lastUpdated: string; // ISO timestamp from HCM
}

export interface BatchBalanceResponse {
  employeeId: string;
  balances: Balance[];
  fetchedAt: string;
}

export interface TimeOffRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  locationId: string;
  locationName: string;
  days: number;
  startDate: string;
  endDate: string;
  reason: string;
  status: RequestStatus;
  submittedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  hcmReference?: string;
}

export type RequestStatus =
  | 'optimistic-pending'   // Submitted, HCM not yet confirmed
  | 'pending-manager'      // HCM confirmed, awaiting manager
  | 'optimistic-rolled-back' // HCM rejected, balance restored
  | 'approved'
  | 'denied';

export interface HcmDebitRequest {
  days: number;
  requestId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface HcmDebitResponse {
  success: boolean;
  reference: string;
  newBalance: number;
  message?: string;
}

export interface HcmError {
  code: 'INSUFFICIENT_BALANCE' | 'CONFLICT' | 'INVALID_DIMENSION' | 'UNKNOWN';
  message: string;
  details?: Record<string, unknown>;
}

export type ReconcileEvent =
  | { type: 'UPDATE'; locationId: string; cached: number; actual: number; delta: number }
  | { type: 'DEFERRED'; locationId: string; reason: 'mutation-in-flight' }
  | { type: 'NO_OP'; locationId: string }
  | { type: 'ANNIVERSARY_BONUS'; locationId: string; delta: number };

export interface FaultConfig {
  delay?: number;           // ms to delay response
  silentWrong?: boolean;    // return 200 with wrong data
  conflict?: boolean;       // return 409
  drop?: boolean;           // never respond
}
