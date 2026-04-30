// components/manager/ApprovalCard.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApprovalCard } from './ApprovalCard';
import type { Balance, TimeOffRequest } from '@/types/hcm';

const request: TimeOffRequest = {
  id: 'req-1',
  employeeId: 'emp-1',
  employeeName: 'Alice Johnson',
  locationId: 'loc-nyc',
  locationName: 'New York',
  days: 3,
  startDate: '2025-08-01',
  endDate: '2025-08-05',
  reason: 'Vacation',
  status: 'pending-manager',
  submittedAt: new Date().toISOString(),
};

const balance: Balance = {
  employeeId: 'emp-1',
  locationId: 'loc-nyc',
  locationName: 'New York',
  available: 15,
  pending: 3,
  used: 2,
  lastUpdated: new Date().toISOString(),
};

async function expandCard() {
  await userEvent.click(screen.getByTestId('approval-card-toggle'));
}

describe('ApprovalCard', () => {
  it('renders collapsed by default', () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-fresh" lastBalanceFetchedAt={Date.now()} />);
    expect(screen.queryByTestId('approval-card-detail')).not.toBeInTheDocument();
  });

  it('expands on toggle click', async () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-fresh" lastBalanceFetchedAt={Date.now()} />);
    await expandCard();
    expect(screen.getByTestId('approval-card-detail')).toBeInTheDocument();
  });

  it('shows fresh balance label when recently fetched', async () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-fresh" lastBalanceFetchedAt={Date.now()} />);
    await expandCard();
    expect(screen.getByTestId('balance-freshness-label')).toHaveTextContent('Fresh');
  });

  it('disables approve when balance is stale', async () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-stale" lastBalanceFetchedAt={Date.now() - 200_000} />);
    await expandCard();
    expect(screen.getByTestId('approve-btn')).toBeDisabled();
    expect(screen.getByTestId('balance-refresh-btn')).toBeInTheDocument();
  });

  it('disables both buttons when approving', async () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="approving" lastBalanceFetchedAt={Date.now()} />);
    await expandCard();
    expect(screen.getByTestId('approve-btn')).toBeDisabled();
    expect(screen.getByTestId('deny-btn')).toBeDisabled();
  });

  it('calls onApprove with reqId when approve clicked', async () => {
    const onApprove = vi.fn();
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-fresh" lastBalanceFetchedAt={Date.now()} onApprove={onApprove} />);
    await expandCard();
    await userEvent.click(screen.getByTestId('approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('req-1');
  });

  it('calls onDeny with reqId when deny clicked', async () => {
    const onDeny = vi.fn();
    render(<ApprovalCard request={request} balance={balance} balanceState="balance-fresh" lastBalanceFetchedAt={Date.now()} onDeny={onDeny} />);
    await expandCard();
    await userEvent.click(screen.getByTestId('deny-btn'));
    expect(onDeny).toHaveBeenCalledWith('req-1');
  });

  it('shows approved message when state=approved', async () => {
    render(<ApprovalCard request={{ ...request, status: 'approved' }} balance={balance} balanceState="approved" lastBalanceFetchedAt={Date.now()} />);
    await expandCard();
    expect(screen.getByTestId('approved-message')).toBeInTheDocument();
  });

  it('shows denied message when state=denied', async () => {
    render(<ApprovalCard request={{ ...request, status: 'denied' }} balance={balance} balanceState="denied" lastBalanceFetchedAt={Date.now()} />);
    await expandCard();
    expect(screen.getByTestId('denied-message')).toBeInTheDocument();
  });

  it('shows error message when provided', async () => {
    render(<ApprovalCard request={request} balance={balance} balanceState="error" lastBalanceFetchedAt={Date.now()} errorMessage="Something went wrong" />);
    await expandCard();
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
