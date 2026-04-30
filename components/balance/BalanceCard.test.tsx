// components/balance/BalanceCard.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BalanceCard } from './BalanceCard';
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

describe('BalanceCard', () => {
  it('renders skeleton when state=loading', () => {
    render(<BalanceCard state="loading" />);
    expect(screen.getByTestId('balance-card-skeleton')).toBeInTheDocument();
    expect(screen.queryByTestId('balance-card')).not.toBeInTheDocument();
  });

  it('renders balance when loaded', () => {
    render(<BalanceCard balance={balance} state="loaded" lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('balance-card')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('New York')).toBeInTheDocument();
  });

  it('shows optimistic adjusted balance and overlay when pending', () => {
    render(<BalanceCard balance={balance} state="optimistic-pending" optimisticDays={3} lastFetchedAt={Date.now()} />);
    expect(screen.getByText('12')).toBeInTheDocument(); // 15 - 3
    expect(screen.getByTestId('optimistic-overlay')).toBeInTheDocument();
  });

  it('disables request button when optimistic-pending', () => {
    render(<BalanceCard balance={balance} state="optimistic-pending" optimisticDays={2} lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('request-btn')).toBeDisabled();
  });

  it('disables request button when available=0', () => {
    render(<BalanceCard balance={{ ...balance, available: 0 }} state="loaded" lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('request-btn')).toBeDisabled();
  });

  it('shows rolled-back badge on optimistic-rolled-back', () => {
    render(<BalanceCard balance={balance} state="optimistic-rolled-back" errorMessage="Failed" lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('rolled-back-badge')).toBeInTheDocument();
    expect(screen.getByTestId('error-message')).toHaveTextContent('Failed');
    // Original balance shown (no optimistic decrement)
    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('shows silent-wrong badge and refetch button', () => {
    render(<BalanceCard balance={balance} state="hcm-silent-wrong" lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('silent-wrong-badge')).toBeInTheDocument();
    expect(screen.getByTestId('refetch-btn')).toBeInTheDocument();
  });

  it('shows refresh button when stale-red', () => {
    render(<BalanceCard balance={balance} state="stale-red" lastFetchedAt={Date.now() - 200_000} />);
    expect(screen.getByTestId('refresh-btn')).toBeInTheDocument();
  });

  it('shows refreshed badge on balance-refreshed', () => {
    render(<BalanceCard balance={balance} state="balance-refreshed" lastFetchedAt={Date.now()} />);
    expect(screen.getByTestId('refreshed-badge')).toBeInTheDocument();
  });

  it('calls onRequestClick when button clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<BalanceCard balance={balance} state="loaded" lastFetchedAt={Date.now()} onRequestClick={onClick} />);
    await user.click(screen.getByTestId('request-btn'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('calls onRefreshClick when refresh button clicked', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    render(<BalanceCard balance={balance} state="stale-red" lastFetchedAt={Date.now() - 200_000} onRefreshClick={onRefresh} />);
    await user.click(screen.getByTestId('refresh-btn'));
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it('shows error message from hcm-rejected state', () => {
    render(<BalanceCard balance={balance} state="hcm-rejected" errorMessage="Insufficient balance" lastFetchedAt={Date.now()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Insufficient balance');
  });
});
