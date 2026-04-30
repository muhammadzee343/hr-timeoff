'use client';

// app/approvals/page.tsx — Manager Approval Queue

import { useState } from 'react';
import { usePendingRequests, useRequestBalance, useResolveRequest } from '@/lib/use-approvals';
import { useUIStore } from '@/store/ui-store';
import { ApprovalCard } from '@/components/manager/ApprovalCard';
import type { ApprovalCardState } from '@/components/manager/ApprovalCard';
import type { TimeOffRequest } from '@/types/hcm';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';

const CURRENT_MANAGER = { id: 'mgr-1', name: 'Bob Manager' };

function ApprovalCardContainer({ request }: { request: TimeOffRequest }) {
  const [expanded, setExpanded]           = useState(false);
  const [resolvedState, setResolvedState] = useState<'approved' | 'denied' | null>(null);
  const [errorMessage, setErrorMessage]   = useState<string | undefined>();
  const queryClient = useQueryClient();
  const lastFetched = useUIStore(s => s.lastFetched);

  const { data: balance, isLoading: balanceLoading } = useRequestBalance(
    request.employeeId,
    request.locationId,
    expanded,
  );

  const resolveMutation = useResolveRequest();

  const lastFetchMs = lastFetched.get(`${request.employeeId}:${request.locationId}`);
  const ageMs       = lastFetchMs ? Date.now() - lastFetchMs : Infinity;
  const isStale     = expanded && !balanceLoading && ageMs > 120_000;

  const cardState: ApprovalCardState =
    resolvedState                             ? resolvedState
    : resolveMutation.isPending               ? (resolveMutation.variables?.resolution === 'approved' ? 'approving' : 'denying')
    : balanceLoading && expanded              ? 'loading-balance'
    : isStale                                 ? 'balance-stale'
    : expanded && balance                     ? 'balance-fresh'
    : 'idle';

  async function handleApprove(reqId: string) {
    setErrorMessage(undefined);
    try {
      await resolveMutation.mutateAsync({ reqId, resolution: 'approved', managerId: CURRENT_MANAGER.id });
      setResolvedState('approved');
    } catch (err) {
      setErrorMessage((err as Error)?.message ?? 'Approval failed. Please try again.');
    }
  }

  async function handleDeny(reqId: string) {
    setErrorMessage(undefined);
    try {
      await resolveMutation.mutateAsync({ reqId, resolution: 'denied', managerId: CURRENT_MANAGER.id });
      setResolvedState('denied');
    } catch (err) {
      setErrorMessage((err as Error)?.message ?? 'Denial failed. Please try again.');
    }
  }

  function handleRefreshBalance() {
    queryClient.invalidateQueries({
      queryKey: queryKeys.balances.cell(request.employeeId, request.locationId),
    });
  }

  // FIX: pass onExpand to the card instead of wrapping in a div with onClick,
  // which was causing button click events to bubble up and double-fire.
  return (
    <ApprovalCard
      request={request}
      balance={balance}
      balanceState={cardState}
      lastBalanceFetchedAt={lastFetchMs}
      onExpand={() => setExpanded(true)}
      onApprove={handleApprove}
      onDeny={handleDeny}
      onRefreshBalance={handleRefreshBalance}
      errorMessage={errorMessage}
    />
  );
}

export default function ApprovalsPage() {
  const { data: requests, isLoading, isError, error, refetch } = usePendingRequests();

  return (
    <div>
      {/* ── Page header ── */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Manager View</p>
          <h1 className="mt-1 text-3xl font-black text-slate-900">Pending Approvals</h1>
          <p className="mt-1 text-sm text-slate-500">
            Click any request to expand it and view the employee's live balance before deciding.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 transition-colors"
          data-testid="approvals-refetch-btn"
        >
          ↻ Refresh
        </button>
      </div>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="flex flex-col gap-3" data-testid="approvals-loading">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-2.5 h-4 w-2/5 rounded-full bg-slate-200" />
              <div className="h-3 w-1/2 rounded-full bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {/* ── Error ── */}
      {isError && (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 px-6 py-5"
          role="alert"
          data-testid="approvals-error-banner"
        >
          <p className="font-bold text-red-700">Unable to load approvals</p>
          <p className="mt-1 text-sm text-red-500">{(error as Error)?.message ?? 'Please try again.'}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Empty ── */}
      {!isLoading && !isError && requests?.length === 0 && (
        <div
          className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center"
          data-testid="approvals-empty"
        >
          <p className="text-5xl">✅</p>
          <p className="mt-4 text-lg font-bold text-slate-700">All caught up!</p>
          <p className="mt-1 text-sm text-slate-400">No pending time-off requests right now.</p>
        </div>
      )}

      {/* ── Requests list ── */}
      {!isLoading && requests && requests.length > 0 && (
        <div className="flex flex-col gap-3" data-testid="approvals-list">
          <p className="text-xs font-medium text-slate-400">
            {requests.length} request{requests.length !== 1 ? 's' : ''} awaiting your decision.
          </p>
          {requests.map(req => (
            <ApprovalCardContainer key={req.id} request={req} />
          ))}
        </div>
      )}

      {/* ── Freshness guide ── */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">
          ℹ️ About balance freshness
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          When you expand a request, the employee's balance is fetched live from the HR system.
          A <span className="font-semibold text-emerald-600">green</span> dot means under 30 s old.
          <span className="font-semibold text-amber-600"> Amber</span> means 30–120 s.
          <span className="font-semibold text-red-600"> Red</span> disables Approve until you refresh —
          protecting against decisions on stale data.
        </p>
      </div>
    </div>
  );
}
