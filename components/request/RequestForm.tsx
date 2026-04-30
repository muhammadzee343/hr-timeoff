// components/request/RequestForm.tsx

'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { clsx } from 'clsx';
import type { Balance } from '@/types/hcm';

export type RequestFormState = 'idle' | 'submitting' | 'submitted' | 'error' | 'hcm-rejected' | 'hcm-conflict' | 'hcm-timeout';

interface RequestFormValues {
  days: number;
  startDate: string;
  endDate: string;
  reason: string;
}

interface RequestFormProps {
  balance?: Balance;
  formState?: RequestFormState;
  errorMessage?: string;
  onSubmit?: (values: RequestFormValues) => void;
  onCancel?: () => void;
}

export function RequestForm({ balance, formState = 'idle', errorMessage, onSubmit, onCancel }: RequestFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RequestFormValues>({
    defaultValues: { days: 1, startDate: '', endDate: '', reason: '' },
  });

  const watchedDays = watch('days');
  const isSubmitting = formState === 'submitting';
  const isSubmitted = formState === 'submitted';
  const maxDays = balance?.available ?? 0;

  const handleFormSubmit = handleSubmit((values) => {
    onSubmit?.(values);
  });

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5" data-testid="request-form">
      {balance && (
        <div className="rounded-xl bg-blue-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">Available Balance</p>
          <p className="text-2xl font-black text-blue-700" data-testid="form-balance-display">{balance.available} days</p>
          <p className="text-xs text-blue-400">{balance.locationName}</p>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="days">
          Days requested
        </label>
        <input
          id="days"
          type="number"
          min={1}
          max={maxDays}
          className={clsx(
            'w-full rounded-xl border px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500',
            errors.days ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-white'
          )}
          data-testid="days-input"
          {...register('days', {
            required: 'Required',
            min: { value: 1, message: 'Minimum 1 day' },
            max: { value: maxDays, message: `Maximum ${maxDays} days` },
            valueAsNumber: true,
          })}
        />
        {errors.days && <p className="mt-1 text-xs text-red-600" role="alert" data-testid="days-error">{errors.days.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="startDate">Start date</label>
          <input
            id="startDate"
            type="date"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="start-date-input"
            {...register('startDate', { required: 'Required' })}
          />
          {errors.startDate && <p className="mt-1 text-xs text-red-600" role="alert">{errors.startDate.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="endDate">End date</label>
          <input
            id="endDate"
            type="date"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="end-date-input"
            {...register('endDate', { required: 'Required' })}
          />
          {errors.endDate && <p className="mt-1 text-xs text-red-600" role="alert">{errors.endDate.message}</p>}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="reason">Reason</label>
        <textarea
          id="reason"
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          data-testid="reason-input"
          placeholder="Brief description of why you need time off"
          {...register('reason', { required: 'Required' })}
        />
        {errors.reason && <p className="mt-1 text-xs text-red-600" role="alert">{errors.reason.message}</p>}
      </div>

      {errorMessage && (
        <div className="rounded-xl bg-red-50 px-4 py-3" role="alert" data-testid="form-error">
          <p className="text-sm font-medium text-red-700">{errorMessage}</p>
          {formState === 'hcm-conflict' && (
            <p className="mt-1 text-xs text-red-500">Try choosing different dates or contact HR.</p>
          )}
          {formState === 'hcm-timeout' && (
            <p className="mt-1 text-xs text-red-500">The system is slow right now. Your balance has not been changed. Please try again.</p>
          )}
        </div>
      )}

      {isSubmitted && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3" data-testid="form-success">
          <p className="text-sm font-medium text-emerald-700">✓ Request submitted! Awaiting manager approval.</p>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          data-testid="cancel-btn"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || maxDays === 0}
          className={clsx(
            'flex-1 rounded-xl py-2.5 text-sm font-semibold transition-colors',
            isSubmitting || maxDays === 0
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          )}
          data-testid="submit-btn"
        >
          {isSubmitting ? 'Submitting…' : 'Submit Request'}
        </button>
      </div>
    </form>
  );
}
