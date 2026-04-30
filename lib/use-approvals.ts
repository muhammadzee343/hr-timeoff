// lib/use-approvals.ts — Hook for manager approvals with per-card real-time balance fetch

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchPendingRequests, fetchBalance, resolveRequest } from './hcm-client';
import { queryKeys } from './query-keys';
import { useUIStore } from '@/store/ui-store';
import type { TimeOffRequest } from '@/types/hcm';

export function usePendingRequests() {
  return useQuery({
    queryKey: queryKeys.requests.pending(),
    queryFn: fetchPendingRequests,
    staleTime: 15_000,
    refetchInterval: 20_000,
  });
}

// Per-request balance — always fetches fresh for manager accuracy
export function useRequestBalance(employeeId: string, locationId: string, enabled: boolean) {
  const { setLastFetched } = useUIStore();
  return useQuery({
    queryKey: queryKeys.balances.cell(employeeId, locationId),
    queryFn: async () => {
      const result = await fetchBalance(employeeId, locationId);
      setLastFetched(`${employeeId}:${locationId}`, Date.now());
      return result;
    },
    staleTime: 15_000,
    refetchOnMount: 'always',
    enabled,
  });
}

export function useResolveRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reqId, resolution, managerId }: { reqId: string; resolution: 'approved' | 'denied'; managerId: string }) =>
      resolveRequest(reqId, resolution, managerId),

    onSuccess: (data) => {
      // Invalidate pending requests list and the employee's balance
      queryClient.invalidateQueries({ queryKey: queryKeys.requests.pending() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.balances.cell(data.employeeId, data.locationId),
      });
    },
  });
}
