'use client';

// app/dashboard/page.tsx — Employee Time-Off Dashboard

import { useBalances } from '@/lib/use-balances';
import { useUIStore } from '@/store/ui-store';
import { BalanceCard } from '@/components/balance/BalanceCard';
import { ReconcileWarningBanner } from '@/components/shared/ReconcileWarningBanner';
import { RequestModal } from '@/components/request/RequestModal';
import type { BalanceCardState } from '@/components/balance/BalanceCard';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { triggerAnniversaryBonus } from '@/lib/hcm-client';
import { useState } from 'react';

const CURRENT_EMPLOYEE = { id: 'emp-1', name: 'Alice Johnson' };

export default function DashboardPage() {
  console.log({
  BalanceCard,
  ReconcileWarningBanner,
  RequestModal
});
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch, dataUpdatedAt } = useBalances(CURRENT_EMPLOYEE.id);

  // FIX: read these as scalar values from the store so Zustand tracks them reactively.
  // Reading a Map reference alone won't re-render — we destructure the store selectors.
  const pendingMutations  = useUIStore(s => s.pendingMutations);
  const lastFetched       = useUIStore(s => s.lastFetched);
  const openRequestModal  = useUIStore(s => s.openRequestModal);
  const requestModalLocationId = useUIStore(s => s.requestModalLocationId);

  const [devMessage, setDevMessage] = useState('');

  // Determine BalanceCard UI state per row.
  // dataUpdatedAt as a dependency ensures this re-evaluates after every refetch.
  function resolveCardState(locId: string): BalanceCardState {
    if (isLoading) return 'loading';
    if (isError)   return 'error';
    if (pendingMutations.has(locId)) return 'optimistic-pending';
    const batchTs = lastFetched.get(`batch:${CURRENT_EMPLOYEE.id}`) ?? 0;
    const ageMs   = batchTs > 0 ? Date.now() - batchTs : 0;
    if (ageMs > 120_000) return 'stale-red';
    if (ageMs > 30_000)  return 'stale-amber';
    return 'loaded';
  }

  async function handleAnniversaryTrigger() {
    setDevMessage('Triggering anniversary bonus…');
    await triggerAnniversaryBonus(CURRENT_EMPLOYEE.id, 5);
    await queryClient.invalidateQueries({ queryKey: queryKeys.balances.all(CURRENT_EMPLOYEE.id) });
    setDevMessage('✓ Anniversary bonus of +5 days applied. Balances refreshed.');
    setTimeout(() => setDevMessage(''), 5000);
  }

  const selectedBalance = data?.balances.find(b => b.locationId === requestModalLocationId);
  const batchTs = lastFetched.get(`batch:${CURRENT_EMPLOYEE.id}`);

  return (
    <div>
      {/* ── Page header ── */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Employee Dashboard</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900">{CURRENT_EMPLOYEE.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Your time-off balances are synced from the HR system every 30 seconds.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {data && (
              <p className="text-[10px] text-slate-400">
                Synced {new Date(data.fetchedAt).toLocaleTimeString()}
              </p>
            )}
            <button
              onClick={() => refetch()}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 transition-colors"
              data-testid="global-refetch-btn"
            >
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      {/* ── Reconcile warnings ── */}
      <ReconcileWarningBanner />

      {/* ── HCM error banner ── */}
      {isError && (
        <div
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-6 py-5"
          role="alert"
          data-testid="fetch-error-banner"
        >
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none">⚠️</span>
            <div>
              <p className="font-bold text-red-700">Could not reach the HR system</p>
              <p className="mt-0.5 text-sm text-red-500">
                {(error as Error)?.message ?? 'The HCM is unreachable. Showing cached data.'}
              </p>
              <button
                onClick={() => refetch()}
                className="mt-3 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Loading skeleton grid ── */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2" data-testid="balances-grid-loading">
          <BalanceCard state="loading" />
          <BalanceCard state="loading" />
        </div>
      )}

      {/* ── Empty state ── */}
      {!isLoading && data?.balances.length === 0 && (
        <div
          className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center"
          data-testid="empty-balances"
        >
          <p className="text-5xl">📋</p>
          <p className="mt-4 text-lg font-bold text-slate-700">No balances found</p>
          <p className="mt-1 text-sm text-slate-400">
            Contact HR to set up your location assignments.
          </p>
        </div>
      )}

      {/* ── Balance cards grid ── */}
      {!isLoading && data && data.balances.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2" data-testid="balances-grid">
          {data.balances.map((balance) => {
            const cardState = resolveCardState(balance.locationId);
            const pending   = pendingMutations.get(balance.locationId);
            return (
              <BalanceCard
                key={balance.locationId}
                balance={balance}
                state={cardState}
                optimisticDays={pending?.days}
                lastFetchedAt={batchTs}
                onRequestClick={() => openRequestModal(balance.locationId)}
                onRefreshClick={() =>
                  queryClient.invalidateQueries({ queryKey: queryKeys.balances.all(CURRENT_EMPLOYEE.id) })
                }
              />
            );
          })}
        </div>
      )}

      {/* ── How it works info box ── */}
      {!isLoading && !isError && (
        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-400">
            ℹ️ How balances work
          </p>
          <p className="text-sm text-blue-700 leading-relaxed">
            Balances are owned by the HR system (HCM) and synced every 30 seconds.
            When you submit a request, your balance updates <strong>instantly</strong> on screen
            while the system processes it in the background.
            If the HR system rejects the request, your balance is automatically restored.
            A <span className="font-semibold text-emerald-600">green dot</span> means data is fresh;{' '}
            <span className="font-semibold text-amber-600">amber</span> means slightly stale;{' '}
            <span className="font-semibold text-red-600">red</span> means you should refresh.
          </p>
        </div>
      )}

      {/* ── Developer Tools ── */}
      <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-5">
        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">
          🛠 Dev Tools — Mock HCM Controls
        </p>
        <p className="mb-3 text-xs text-slate-400">
          These buttons simulate real HCM events to demonstrate system behaviour.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleAnniversaryTrigger}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm"
            data-testid="trigger-anniversary-btn"
          >
            🎉 Trigger Anniversary Bonus (+5 days)
          </button>
          <button
            onClick={() => refetch()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-sm"
          >
            ↻ Force Re-fetch
          </button>
        </div>
        {devMessage && (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700" data-testid="dev-message">
            {devMessage}
          </p>
        )}
      </div>

      {/* Time-off request modal — rendered at page level so it covers everything */}
      <RequestModal
        balance={selectedBalance}
        employeeId={CURRENT_EMPLOYEE.id}
        employeeName={CURRENT_EMPLOYEE.name}
      />
    </div>
  );
}
