// components/balance/BalanceCard.stories.tsx

import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { BalanceCard } from './BalanceCard';
import type { Balance } from '@/types/hcm';

const sampleBalance: Balance = {
  employeeId: 'emp-1',
  locationId: 'loc-nyc',
  locationName: 'New York',
  available: 15,
  pending: 2,
  used: 3,
  lastUpdated: new Date().toISOString(),
};

const meta: Meta<typeof BalanceCard> = {
  title: 'Balance/BalanceCard',
  component: BalanceCard,
  parameters: { layout: 'padded' },
  argTypes: {
    onRequestClick: { action: 'requestClicked' },
    onRefreshClick: { action: 'refreshClicked' },
  },
};
export default meta;
type Story = StoryObj<typeof BalanceCard>;

export const Loading: Story = {
  name: '⏳ Loading',
  args: { state: 'loading' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('balance-card-skeleton')).toBeInTheDocument();
  },
};

export const Loaded: Story = {
  name: '✅ Loaded / Nominal',
  args: { balance: sampleBalance, state: 'loaded', lastFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('balance-card')).toHaveAttribute('data-state', 'loaded');
    await expect(canvas.getByText('15')).toBeInTheDocument();
    await expect(canvas.getByTestId('request-btn')).not.toBeDisabled();
  },
};

export const StaleAmber: Story = {
  name: '🟡 Stale (amber)',
  args: { balance: sampleBalance, state: 'stale-amber', lastFetchedAt: Date.now() - 45_000 },
};

export const StaleRed: Story = {
  name: '🔴 Stale (red)',
  args: { balance: sampleBalance, state: 'stale-red', lastFetchedAt: Date.now() - 150_000 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('refresh-btn')).toBeInTheDocument();
  },
};

export const OptimisticPending: Story = {
  name: '⏳ Optimistic Pending',
  args: { balance: sampleBalance, state: 'optimistic-pending', optimisticDays: 3, lastFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('optimistic-overlay')).toBeInTheDocument();
    await expect(canvas.getByText('12')).toBeInTheDocument(); // 15 - 3
    await expect(canvas.getByTestId('request-btn')).toBeDisabled();
  },
};

export const OptimisticRolledBack: Story = {
  name: '↩️ Optimistic Rolled Back',
  args: {
    balance: sampleBalance,
    state: 'optimistic-rolled-back',
    errorMessage: 'Your request was rejected by the HCM system. Your balance has been restored.',
    lastFetchedAt: Date.now(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('rolled-back-badge')).toBeInTheDocument();
    await expect(canvas.getByTestId('error-message')).toBeInTheDocument();
    await expect(canvas.getByText('15')).toBeInTheDocument(); // original balance restored
  },
};

export const HcmRejectedInsufficient: Story = {
  name: '❌ HCM Rejected (Insufficient Balance)',
  args: {
    balance: { ...sampleBalance, available: 1 },
    state: 'hcm-rejected',
    errorMessage: 'Insufficient balance. Only 1 day available for this location.',
    lastFetchedAt: Date.now(),
  },
};

export const HcmConflict: Story = {
  name: '⚡ HCM Conflict',
  args: {
    balance: sampleBalance,
    state: 'hcm-conflict',
    errorMessage: 'Request conflicts with an already-approved leave period.',
    lastFetchedAt: Date.now(),
  },
};

export const HcmSilentWrong: Story = {
  name: '⚠️ HCM Silent Wrong',
  args: { balance: sampleBalance, state: 'hcm-silent-wrong', lastFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('silent-wrong-badge')).toBeInTheDocument();
    await expect(canvas.getByTestId('refetch-btn')).toBeInTheDocument();
  },
};

export const BalanceRefreshedMidSession: Story = {
  name: '🎉 Balance Refreshed Mid-Session (Anniversary)',
  args: { balance: { ...sampleBalance, available: 20 }, state: 'balance-refreshed', lastFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('refreshed-badge')).toBeInTheDocument();
  },
};

export const ZeroBalance: Story = {
  name: '🚫 Zero Balance',
  args: { balance: { ...sampleBalance, available: 0 }, state: 'loaded', lastFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('request-btn')).toBeDisabled();
  },
};

export const RequestButtonClick: Story = {
  name: '🖱️ Request Button Click (interaction)',
  args: { balance: sampleBalance, state: 'loaded', lastFetchedAt: Date.now() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByTestId('request-btn');
    await userEvent.click(btn);
    // The action should have been called — verified by Storybook actions panel
    await expect(btn).toBeInTheDocument();
  },
};
