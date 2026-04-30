'use client';

// components/shared/ReconcileWarningBanner.tsx
// Non-blocking banner shown when a mid-session balance change or silent mismatch is detected.

import { useUIStore } from '@/store/ui-store';
import { clsx } from 'clsx';

export function ReconcileWarningBanner() {
  const { reconcileWarnings, dismissReconcileWarning } = useUIStore();

  if (reconcileWarnings.length === 0) return null;

  return (
    <div
      className="mb-6 flex flex-col gap-2"
      role="status"
      aria-live="polite"
      data-testid="reconcile-warning-banner"
    >
      {reconcileWarnings.map((warning) => (
        <div
          key={warning.id}
          className={clsx(
            'flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm',
            warning.isBonus
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          )}
          data-testid={`reconcile-warning-${warning.id}`}
        >
          <div className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0 text-base" aria-hidden>
              {warning.isBonus ? '🎉' : '⚠️'}
            </span>
            <p>
              {warning.isBonus ? (
                <>
                  Your <strong>{warning.locationName}</strong> balance was updated:{' '}
                  <strong>{warning.cachedValue} → {warning.actualValue} days</strong>{' '}
                  (+{warning.delta} anniversary bonus applied).
                </>
              ) : (
                <>
                  A data mismatch was detected for <strong>{warning.locationName}</strong>.
                  Your balance may not reflect the latest HCM data. Please re-fetch to confirm.
                </>
              )}
            </p>
          </div>
          <button
            onClick={() => dismissReconcileWarning(warning.id)}
            className="shrink-0 rounded-md p-1 opacity-60 transition-opacity hover:opacity-100"
            aria-label="Dismiss notification"
            data-testid={`dismiss-warning-${warning.id}`}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
