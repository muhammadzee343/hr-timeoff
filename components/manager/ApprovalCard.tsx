'use client';

// components/manager/ApprovalCard.tsx

import React from 'react';
import { useState } from 'react';
import { clsx } from 'clsx';
import type { Balance, TimeOffRequest } from '@/types/hcm';

export type ApprovalCardState =
  | 'idle'
  | 'loading-balance'
  | 'balance-fresh'
  | 'balance-stale'
  | 'approving'
  | 'denying'
  | 'approved'
  | 'denied'
  | 'error';

interface ApprovalCardProps {
  request: TimeOffRequest;
  balance?: Balance;
  balanceState?: ApprovalCardState;
  lastBalanceFetchedAt?: number;
  onExpand?: () => void;          // FIX: separate expand callback
  onApprove?: (reqId: string) => void;
  onDeny?: (reqId: string) => void;
  onRefreshBalance?: (reqId: string) => void;
  errorMessage?: string;
}

function BalancePanel({
  balance,
  state,
  lastFetchedAt,
}: {
  balance?: Balance;
  state: ApprovalCardState;
  lastFetchedAt?: number;
}) {
  if (state === 'loading-balance') {
    return (
      <div className="flex items-center gap-3">
        <svg className="h-4 w-4 animate-spin text-blue-400" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span className="text-sm text-slate-400">Fetching live balance…</span>
      </div>
    );
  }
  if (!balance) return <span className="text-sm text-slate-400">Balance unavailable</span>;

  const ageMs     = lastFetchedAt ? Date.now() - lastFetchedAt : Infinity;
  const isGreen   = ageMs < 30_000;
  const isAmber   = ageMs >= 30_000 && ageMs < 120_000;
  const isRed     = ageMs >= 120_000;
  const freshLabel = isGreen ? 'Fresh' : isAmber ? 'Slightly stale' : 'Stale — refresh before approving';
  const freshColor = isGreen ? 'text-emerald-600' : isAmber ? 'text-amber-600' : 'text-red-600';

  return (
    <div className="flex items-baseline gap-3">
      <span className="text-2xl font-black tabular-nums text-slate-800">{balance.available}</span>
      <span className="text-sm text-slate-400">days available</span>
      <span className={clsx('text-xs font-semibold', freshColor)} data-testid="balance-freshness-label">
        · {freshLabel}
      </span>
    </div>
  );
}

export function ApprovalCard({
  request,
  balance,
  balanceState = 'idle',
  lastBalanceFetchedAt,
  onExpand,
  onApprove,
  onDeny,
  onRefreshBalance,
  errorMessage,
}: ApprovalCardProps) {
  const [expanded, setExpanded] = useState(false);

  const isBusy      = balanceState === 'approving' || balanceState === 'denying';
  const isResolved  = balanceState === 'approved' || balanceState === 'denied';
  const isStale     = balanceState === 'balance-stale';

  function handleToggle() {
    if (!expanded) {
      setExpanded(true);
      onExpand?.();   // notify parent to start fetching balance — no event bubbling issue
    } else {
      setExpanded(false);
    }
  }

  const statusColors: Record<string, string> = {
    'pending-manager':     'bg-amber-100 text-amber-700',
    'approved':            'bg-emerald-100 text-emerald-700',
    'denied':              'bg-red-100 text-red-700',
    'optimistic-pending':  'bg-blue-100 text-blue-700',
  };

  return (
    <article
      className={clsx(
        'rounded-2xl border bg-white shadow-sm transition-all duration-200',
        isResolved    && 'opacity-70',
        !isResolved   && 'hover:shadow-md',
        balanceState === 'approved' && 'border-emerald-200',
        balanceState === 'denied'   && 'border-red-200',
        !isResolved                 && 'border-slate-200',
      )}
      data-testid="approval-card"
      data-state={balanceState}
    >
      {/* Header / toggle */}
      <button
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
        onClick={handleToggle}
        aria-expanded={expanded}
        data-testid="approval-card-toggle"
      >
        <div className="min-w-0">
          <p className="font-bold text-slate-800 truncate">{request.employeeName}</p>
          <p className="mt-0.5 text-sm text-slate-500 truncate">
            {request.locationName} · <strong>{request.days}</strong> day{request.days !== 1 ? 's' : ''}
            &nbsp;· {request.startDate} – {request.endDate}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={clsx('rounded-full px-2.5 py-0.5 text-xs font-semibold', statusColors[request.status] ?? 'bg-slate-100 text-slate-600')}>
            {request.status === 'pending-manager' ? 'Awaiting approval' : request.status}
          </span>
          <span className={clsx('text-slate-400 transition-transform text-sm', expanded && 'rotate-180')}>
            ▾
          </span>
        </div>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-100 px-5 pb-5 pt-4" data-testid="approval-card-detail">

          {/* Reason */}
          {request.reason && (
            <p className="mb-4 text-sm text-slate-600">
              <span className="font-semibold text-slate-700">Reason: </span>{request.reason}
            </p>
          )}

          {/* Live balance box */}
          <div className="mb-4 rounded-xl bg-slate-50 p-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Live Balance at Decision Time
            </p>
            <BalancePanel balance={balance} state={balanceState} lastFetchedAt={lastBalanceFetchedAt} />
            {isStale && (
              <button
                onClick={() => onRefreshBalance?.(request.id)}
                className="mt-2 text-xs font-semibold text-red-600 underline hover:text-red-700"
                data-testid="balance-refresh-btn"
              >
                ↻ Refresh balance before deciding
              </button>
            )}
          </div>

          {/* Error */}
          {errorMessage && (
            <div
              className="mb-3 rounded-xl bg-red-50 px-4 py-3"
              role="alert"
              data-testid="approval-error"
            >
              <p className="text-sm font-medium text-red-700">{errorMessage}</p>
            </div>
          )}

          {/* Action buttons */}
          {!isResolved && (
            <div className="flex gap-3">
              <button
                onClick={() => onDeny?.(request.id)}
                disabled={isBusy}
                className={clsx(
                  'flex-1 rounded-xl border py-2.5 text-sm font-bold transition-colors',
                  isBusy
                    ? 'cursor-not-allowed border-slate-200 text-slate-300'
                    : 'border-red-200 text-red-600 hover:bg-red-50 active:scale-95',
                )}
                data-testid="deny-btn"
              >
                {balanceState === 'denying' ? 'Denying…' : '✗ Deny'}
              </button>
              <button
                onClick={() => onApprove?.(request.id)}
                disabled={isBusy || isStale}
                className={clsx(
                  'flex-1 rounded-xl py-2.5 text-sm font-bold transition-all',
                  isBusy || isStale
                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md active:scale-95',
                )}
                data-testid="approve-btn"
              >
                {balanceState === 'approving' ? 'Approving…' : '✓ Approve'}
              </button>
            </div>
          )}

          {/* Resolved states */}
          {balanceState === 'approved' && (
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center" data-testid="approved-message">
              <p className="font-bold text-emerald-700">✓ Approved</p>
              <p className="text-xs text-emerald-500 mt-0.5">The employee has been notified.</p>
            </div>
          )}
          {balanceState === 'denied' && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-center" data-testid="denied-message">
              <p className="font-bold text-red-700">✗ Denied</p>
              <p className="text-xs text-red-400 mt-0.5">Balance has been refunded to the employee.</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
