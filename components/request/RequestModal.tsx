'use client';

import { useEffect, useRef } from 'react';
import { RequestForm } from './RequestForm';
import { useSubmitRequest } from '@/lib/use-submit-request';
import { useUIStore } from '@/store/ui-store';
import type { Balance } from '../../types/hcm';

interface RequestModalProps {
  balance?: Balance;
  employeeId: string;
  employeeName: string;
}

export function RequestModal({ balance, employeeId, employeeName }: RequestModalProps) {
  const { requestModalOpen, requestModalLocationId, closeRequestModal } = useUIStore();
  const mutation = useSubmitRequest();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (requestModalOpen) {
      dialogRef.current?.showModal();
    } else {
      dialogRef.current?.close();
      mutation.reset();
    }
  }, [requestModalOpen]);

  if (!requestModalOpen || !balance) return null;

  const formState = mutation.isPending
    ? 'submitting'
    : mutation.isSuccess
    ? 'submitted'
    : mutation.isError
    ? (mutation.error as any)?.status === 409
      ? 'hcm-conflict'
      : (mutation.error as any)?.status === 422
      ? 'hcm-rejected'
      : (mutation.error as any)?.name === 'TimeoutError'
      ? 'hcm-timeout'
      : 'error'
    : 'idle';

  const errorMessage = mutation.isError
    ? (mutation.error as Error)?.message ?? 'Something went wrong. Please try again.'
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) closeRequestModal(); }}
      data-testid="request-modal-overlay"
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        data-testid="request-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Request time off"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Request Time Off</h2>
          <button
            onClick={closeRequestModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
            data-testid="modal-close-btn"
          >
            ✕
          </button>
        </div>

        <RequestForm
          balance={balance}
          formState={formState}
          errorMessage={errorMessage}
          onCancel={closeRequestModal}
          onSubmit={(values) => {
            mutation.mutate({
              employeeId,
              employeeName,
              locationId: balance.locationId,
              locationName: balance.locationName,
              ...values,
            });
          }}
        />
      </div>
    </div>
  );
}