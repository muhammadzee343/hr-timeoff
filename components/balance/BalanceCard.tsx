// components/balance/BalanceCard.tsx
'use client';

import React from 'react';
import type { Balance } from '@/types/hcm';
import { clsx } from 'clsx';

export type BalanceCardState =
  | 'loading'
  | 'loaded'
  | 'stale-amber'
  | 'stale-red'
  | 'optimistic-pending'
  | 'optimistic-rolled-back'
  | 'hcm-rejected'
  | 'hcm-conflict'
  | 'hcm-silent-wrong'
  | 'balance-refreshed'
  | 'error';

interface BalanceCardProps {
  balance?: Balance;
  state?: BalanceCardState;
  errorMessage?: string;
  lastFetchedAt?: number;
  onRequestClick?: () => void;
  onRefreshClick?: () => void;
  forceState?: BalanceCardState;
  optimisticDays?: number;
}

function StalenessIndicator({ lastFetchedAt }: { lastFetchedAt: number }) {
  const ageMs = Date.now() - lastFetchedAt;
  const ageSec = Math.floor(ageMs / 1000);
  const isGreen  = ageMs < 30_000;
  const isAmber  = ageMs >= 30_000 && ageMs < 120_000;
  const isRed    = ageMs >= 120_000;
  const label    = ageSec < 60 ? `${ageSec}s ago` : `${Math.floor(ageSec / 60)}m ago`;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
        isGreen && 'bg-emerald-50 text-emerald-600',
        isAmber && 'bg-amber-50 text-amber-600',
        isRed   && 'bg-red-50 text-red-600',
      )}
      aria-label={`Data fetched ${label}`}
    >
      <span className={clsx(
        'inline-block h-1.5 w-1.5 rounded-full',
        isGreen && 'bg-emerald-500',
        isAmber && 'bg-amber-400',
        isRed   && 'bg-red-500',
      )} />
      {label}
    </span>
  );
}

function Skeleton() {
  return (
    <div
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      data-testid="balance-card-skeleton"
    >
      <div className="mb-3 h-3 w-24 rounded-full bg-slate-200" />
      <div className="mb-2 h-12 w-20 rounded-xl bg-slate-200" />
      <div className="mb-5 h-3 w-16 rounded-full bg-slate-200" />
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="h-3 w-32 rounded-full bg-slate-200" />
        <div className="h-7 w-28 rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export function BalanceCard({
  balance,
  state = 'loaded',
  errorMessage,
  lastFetchedAt,
  onRequestClick,
  onRefreshClick,
  forceState,
  optimisticDays,
}: BalanceCardProps) {
  const resolvedState = forceState ?? state;

  if (resolvedState === 'loading' || !balance) return <Skeleton />;

  const isOptimisticPending = resolvedState === 'optimistic-pending';
  const isRolledBack        = resolvedState === 'optimistic-rolled-back';
  const isStaleRed          = resolvedState === 'stale-red';
  const isError             = ['hcm-rejected', 'hcm-conflict', 'error'].includes(resolvedState);
  const isRefreshed         = resolvedState === 'balance-refreshed';
  const isSilentWrong       = resolvedState === 'hcm-silent-wrong';

  const displayBalance = isOptimisticPending && optimisticDays != null
    ? balance.available - optimisticDays
    : balance.available;

  // Colour theme per state
  const cardBg = clsx(
    'relative overflow-hidden rounded-2xl border bg-white p-6 shadow-sm transition-all duration-200',
    isRolledBack                                  && 'border-red-200 bg-red-50',
    isError                                       && 'border-red-200 bg-red-50',
    isRefreshed                                   && 'border-emerald-200 bg-emerald-50',
    isSilentWrong                                 && 'border-amber-200 bg-amber-50',
    isStaleRed && !isError                        && 'border-red-300',
    !isRolledBack && !isError && !isRefreshed && !isSilentWrong && !isStaleRed && 'border-slate-200',
  );

  return (
    <article className={cardBg} data-testid="balance-card" data-state={resolvedState}>

      {/* Optimistic pending frosted overlay */}
      {isOptimisticPending && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/70 backdrop-blur-[2px] rounded-2xl"
          data-testid="optimistic-overlay"
        >
          <svg className="h-5 w-5 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-xs font-semibold text-slate-600">Submitting request…</p>
        </div>
      )}

      {/* Card header row */}
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {balance.locationName}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-5xl font-black tabular-nums leading-none text-slate-900">
              {displayBalance}
            </span>
            <span className="text-sm font-medium text-slate-400">days</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">available to request</p>
        </div>

        {/* Right column: freshness + status badges */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          {lastFetchedAt != null && <StalenessIndicator lastFetchedAt={lastFetchedAt} />}
          {isRolledBack && (
            <span
              className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700"
              data-testid="rolled-back-badge"
            >
              ↩ Rolled back
            </span>
          )}
          {isRefreshed && (
            <span
              className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
              data-testid="refreshed-badge"
            >
              🎉 Balance updated
            </span>
          )}
          {isSilentWrong && (
            <span
              className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700"
              data-testid="silent-wrong-badge"
            >
              ⚠ Mismatch
            </span>
          )}
        </div>
      </div>

      {/* Stats bar */}
      <div className="mb-4 flex gap-3 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-300" />
          {balance.pending} pending
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-slate-300" />
          {balance.used} used
        </span>
      </div>

      {/* Action row */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-4 gap-2">
        <div className="flex gap-1.5">
          {isStaleRed && (
            <button
              onClick={onRefreshClick}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
              data-testid="refresh-btn"
            >
              ↻ Refresh
            </button>
          )}
          {isSilentWrong && (
            <button
              onClick={onRefreshClick}
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors"
              data-testid="refetch-btn"
            >
              ↻ Re-fetch
            </button>
          )}
        </div>

        <button
          onClick={onRequestClick}
          disabled={isOptimisticPending || balance.available === 0}
          className={clsx(
            'ml-auto rounded-xl px-4 py-2 text-xs font-semibold transition-all',
            isOptimisticPending || balance.available === 0
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md active:scale-95'
          )}
          data-testid="request-btn"
        >
          Request Time Off
        </button>
      </div>

      {errorMessage && (
        <p
          className="mt-3 rounded-xl bg-red-100 px-3 py-2.5 text-xs font-medium text-red-700"
          data-testid="error-message"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </article>
  );
}
