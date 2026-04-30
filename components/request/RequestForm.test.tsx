// components/request/RequestForm.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestForm } from './RequestForm';
import type { Balance } from '@/types/hcm';

const balance: Balance = {
  employeeId: 'emp-1',
  locationId: 'loc-nyc',
  locationName: 'New York',
  available: 15,
  pending: 2,
  used: 3,
  lastUpdated: new Date().toISOString(),
};

async function fillForm() {
  const user = userEvent.setup();
  await user.clear(screen.getByTestId('days-input'));
  await user.type(screen.getByTestId('days-input'), '3');
  await user.type(screen.getByTestId('start-date-input'), '2025-08-01');
  await user.type(screen.getByTestId('end-date-input'), '2025-08-05');
  await user.type(screen.getByTestId('reason-input'), 'Vacation');
  return user;
}

describe('RequestForm', () => {
  it('renders form with available balance displayed', () => {
    render(<RequestForm balance={balance} formState="idle" />);
    expect(screen.getByTestId('form-balance-display')).toHaveTextContent('15 days');
    expect(screen.getByTestId('submit-btn')).not.toBeDisabled();
  });

  it('disables submit when balance is 0', () => {
    render(<RequestForm balance={{ ...balance, available: 0 }} formState="idle" />);
    expect(screen.getByTestId('submit-btn')).toBeDisabled();
  });

  it('shows submitting state', () => {
    render(<RequestForm balance={balance} formState="submitting" />);
    expect(screen.getByTestId('submit-btn')).toHaveTextContent('Submitting…');
    expect(screen.getByTestId('submit-btn')).toBeDisabled();
  });

  it('shows success on submitted state', () => {
    render(<RequestForm balance={balance} formState="submitted" />);
    expect(screen.getByTestId('form-success')).toBeInTheDocument();
  });

  it('shows error message from HCM rejection', () => {
    render(<RequestForm balance={balance} formState="hcm-rejected" errorMessage="Insufficient balance" />);
    expect(screen.getByTestId('form-error')).toHaveTextContent('Insufficient balance');
  });

  it('shows timeout guidance on hcm-timeout state', () => {
    render(<RequestForm balance={balance} formState="hcm-timeout" errorMessage="Timeout" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('validates days exceeding balance', async () => {
    render(<RequestForm balance={balance} formState="idle" />);
    const user = userEvent.setup();
    await user.clear(screen.getByTestId('days-input'));
    await user.type(screen.getByTestId('days-input'), '99');
    await user.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('days-error')).toHaveTextContent('Maximum 15 days');
    });
  });

  it('calls onSubmit with form values when valid', async () => {
    const onSubmit = vi.fn();
    render(<RequestForm balance={balance} formState="idle" onSubmit={onSubmit} />);
    await fillForm();
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ days: 3, reason: 'Vacation' })
    ));
  });

  it('calls onCancel when cancel button clicked', async () => {
    const onCancel = vi.fn();
    render(<RequestForm balance={balance} formState="idle" onCancel={onCancel} />);
    await userEvent.click(screen.getByTestId('cancel-btn'));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
