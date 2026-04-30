// lib/query-keys.ts — Centralized React Query key factory

export const queryKeys = {
  balances: {
    all: (empId: string) => ['hcm', 'balances', empId] as const,
    batch: (empId: string) => ['hcm', 'balances', empId, 'batch'] as const,
    cell: (empId: string, locId: string) => ['hcm', 'balance', empId, locId] as const,
  },
  requests: {
    pending: () => ['requests', 'pending'] as const,
    byEmployee: (empId: string) => ['requests', 'employee', empId] as const,
  },
} as const;
