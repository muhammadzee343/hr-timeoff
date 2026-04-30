// lib/use-submit-request.ts — Mutation hook with optimistic update + rollback

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './query-keys';
import { submitRequest } from './hcm-client';
import { useUIStore } from '@/store/ui-store';
import { detectSilentMismatch } from './reconcile';
import type { BatchBalanceResponse } from '@/types/hcm';

export function useSubmitRequest() {
  const queryClient = useQueryClient();
  const { setPendingMutation, clearPendingMutation, addReconcileWarning, closeRequestModal } = useUIStore();

  return useMutation({
    mutationFn: submitRequest,

    // 1. Optimistic update: decrement balance in cache before HCM responds
    onMutate: async (variables) => {
      const { employeeId, locationId, days } = variables;

      // Cancel any outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: queryKeys.balances.batch(employeeId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.balances.cell(employeeId, locationId) });

      // Snapshot previous values for rollback
      const prevBatch = queryClient.getQueryData<BatchBalanceResponse>(queryKeys.balances.batch(employeeId));
      const prevCell = queryClient.getQueryData(queryKeys.balances.cell(employeeId, locationId));

      // Apply optimistic decrement to batch cache
      if (prevBatch) {
        queryClient.setQueryData<BatchBalanceResponse>(queryKeys.balances.batch(employeeId), {
          ...prevBatch,
          balances: prevBatch.balances.map(b =>
            b.locationId === locationId
              ? { ...b, available: b.available - days, pending: b.pending + days }
              : b
          ),
        });
      }

      // Mark mutation as in-flight in UI store
      setPendingMutation(locationId, { locationId, days, startedAt: Date.now() });

      return { prevBatch, prevCell, employeeId, locationId, days };
    },

    // 2. On success: verify HCM's reported balance vs our expectation
    onSuccess: async (data, variables, context) => {
      if (!context) return;
      const { employeeId, locationId, days, prevBatch } = context;

      // Detect silent-wrong: compare HCM's reported new balance vs expected
      const cachedAvailable = prevBatch?.balances.find(b => b.locationId === locationId)?.available ?? 0;
      const isMismatch = detectSilentMismatch(cachedAvailable, days, data.days ?? (cachedAvailable - days));

      if (isMismatch) {
        addReconcileWarning({
          locationId,
          locationName: variables.locationName,
          cachedValue: cachedAvailable - days,
          actualValue: cachedAvailable - days, // we'll correct on re-fetch
          delta: 0,
          isBonus: false,
        });
      }

      // Invalidate to get authoritative values
      await queryClient.invalidateQueries({ queryKey: queryKeys.balances.batch(employeeId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.balances.cell(employeeId, locationId) });
      closeRequestModal();
    },

    // 3. On error: roll back the optimistic update
    onError: (error, variables, context) => {
      if (!context) return;
      const { employeeId, prevBatch, prevCell, locationId } = context;

      if (prevBatch) {
        queryClient.setQueryData(queryKeys.balances.batch(employeeId), prevBatch);
      }
      if (prevCell) {
        queryClient.setQueryData(queryKeys.balances.cell(employeeId, locationId), prevCell);
      }
    },

    // 4. Always clear the in-flight marker
    onSettled: (data, error, variables) => {
      clearPendingMutation(variables.locationId);
    },
  });
}
