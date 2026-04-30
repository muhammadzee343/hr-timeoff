// components/manager/ApprovalCard.stories.tsx

import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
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
  reason: 'Family vacation to celebrate graduation',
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

const meta: Meta<typeof ApprovalCard> = {
  title: 'Manager/ApprovalCard',
  component: ApprovalCard,
  parameters: { layout: 'padded' },
  argTypes: {
    onApprove: { action: 'approved' },
    onDeny: { action: 'denied' },
    onRefreshBalance: { action: 'balanceRefreshed' },
  },
};
export default meta;
type Story = StoryObj<typeof ApprovalCard>;

async function expandCard(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByTestId('approval-card-toggle'));
}

export const Collapsed: Story = {
  name: '📋 Collapsed (default)',
  args: { request, balance, balanceState: 'balance-fresh', lastBalanceFetchedAt: Date.now() },
};

export const FreshBalance: Story = {
  name: '✅ Expanded — Fresh Balance',
  args: { request, balance, balanceState: 'balance-fresh', lastBalanceFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('approval-card-detail')).toBeInTheDocument();
    await expect(canvas.getByTestId('balance-freshness-label')).toHaveTextContent('Fresh');
    await expect(canvas.getByTestId('approve-btn')).not.toBeDisabled();
  },
};

export const StaleBalance: Story = {
  name: '🔴 Expanded — Stale Balance',
  args: { request, balance, balanceState: 'balance-stale', lastBalanceFetchedAt: Date.now() - 200_000 },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('balance-refresh-btn')).toBeInTheDocument();
    await expect(canvas.getByTestId('approve-btn')).toBeDisabled();
  },
};

export const LoadingBalance: Story = {
  name: '⏳ Loading Balance',
  args: { request, balance: undefined, balanceState: 'loading-balance' },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
  },
};

export const Approving: Story = {
  name: '🔄 Approving (in flight)',
  args: { request, balance, balanceState: 'approving', lastBalanceFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('approve-btn')).toHaveTextContent('Approving…');
    await expect(canvas.getByTestId('approve-btn')).toBeDisabled();
    await expect(canvas.getByTestId('deny-btn')).toBeDisabled();
  },
};

export const Approved: Story = {
  name: '✅ Approved',
  args: { request: { ...request, status: 'approved' }, balance, balanceState: 'approved', lastBalanceFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('approved-message')).toBeInTheDocument();
  },
};

export const Denied: Story = {
  name: '❌ Denied',
  args: { request: { ...request, status: 'denied' }, balance, balanceState: 'denied', lastBalanceFetchedAt: Date.now() },
  play: async ({ canvasElement }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('denied-message')).toBeInTheDocument();
  },
};

export const ApproveFlow: Story = {
  name: '🖱️ Full Approve Interaction',
  args: { request, balance, balanceState: 'balance-fresh', lastBalanceFetchedAt: Date.now() },
  play: async ({ canvasElement, args }) => {
    await expandCard(canvasElement);
    const canvas = within(canvasElement);
    const approveBtn = canvas.getByTestId('approve-btn');
    await expect(approveBtn).not.toBeDisabled();
    await userEvent.click(approveBtn);
  },
};
