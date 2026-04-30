// lib/use-balances.ts — Custom hook for balance data with reconciliation

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useCallback } from 'react';
import { queryKeys } from './query-keys';
import { fetchBatchBalances, fetchBalance } from './hcm-client';
import { reconcile } from './reconcile';
import { useUIStore } from '@/store/ui-store';
import type { Balance } from '@/types/hcm';

const RECONCILE_INTERVAL = 30_000; // 30 seconds
const STALE_TIME = 60_000;         // 60 seconds

export function useBalances(employeeId: string) {
  const queryClient = useQueryClient();
  const { pendingMutations, setLastFetched, addReconcileWarning } = useUIStore();

  const query = useQuery({
    queryKey: queryKeys.balances.batch(employeeId),
    queryFn: async () => {
      const result = await fetchBatchBalances(employeeId);
      setLastFetched(`batch:${employeeId}`, Date.now());
      return result;
    },
    staleTime: STALE_TIME,
    refetchInterval: RECONCILE_INTERVAL,
    refetchOnWindowFocus: true,
  });

  // Reconcile whenever fresh data arrives
  useEffect(() => {
    if (!query.data) return;
    const cached: Balance[] = queryClient.getQueryData(queryKeys.balances.batch(employeeId))?.balances ?? [];
    const fresh = query.data.balances;
    const inFlight = new Set(Array.from(pendingMutations.keys()));
    const events = reconcile({ cached, fresh, inFlightLocationIds: inFlight });

    for (const event of events) {
      if (event.type === 'ANNIVERSARY_BONUS') {
        addReconcileWarning({
          locationId: event.locationId,
          locationName: fresh.find(b => b.locationId === event.locationId)?.locationName ?? event.locationId,
          cachedValue: (fresh.find(b => b.locationId === event.locationId)?.available ?? 0) - event.delta,
          actualValue: fresh.find(b => b.locationId === event.locationId)?.available ?? 0,
          delta: event.delta,
          isBonus: true,
        });
      }
    }
  }, [query.dataUpdatedAt]);

  return query;
}

export function useBalance(employeeId: string, locationId: string) {
  const { setLastFetched } = useUIStore();

  return useQuery({
    queryKey: queryKeys.balances.cell(employeeId, locationId),
    queryFn: async () => {
      const result = await fetchBalance(employeeId, locationId);
      setLastFetched(`${employeeId}:${locationId}`, Date.now());
      return result;
    },
    staleTime: 15_000,
    refetchOnMount: 'always', // Always re-fetch for manager view freshness
  });
}
