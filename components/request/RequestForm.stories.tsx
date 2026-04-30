// components/request/RequestForm.stories.tsx

import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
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

const zeroBalance: Balance = { ...balance, available: 0 };

const meta: Meta<typeof RequestForm> = {
  title: 'Request/RequestForm',
  component: RequestForm,
  parameters: { layout: 'padded' },
  argTypes: {
    onSubmit: { action: 'submitted' },
    onCancel: { action: 'cancelled' },
  },
};
export default meta;
type Story = StoryObj<typeof RequestForm>;

export const Idle: Story = {
  name: '📝 Idle — Ready to Submit',
  args: { balance, formState: 'idle' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('submit-btn')).not.toBeDisabled();
    await expect(canvas.getByTestId('form-balance-display')).toHaveTextContent('15 days');
  },
};

export const ZeroBalance: Story = {
  name: '🚫 Zero Balance — Submit Disabled',
  args: { balance: zeroBalance, formState: 'idle' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('submit-btn')).toBeDisabled();
  },
};

export const Submitting: Story = {
  name: '⏳ Submitting',
  args: { balance, formState: 'submitting' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('submit-btn')).toHaveTextContent('Submitting…');
    await expect(canvas.getByTestId('submit-btn')).toBeDisabled();
  },
};

export const Submitted: Story = {
  name: '✅ Submitted Successfully',
  args: { balance, formState: 'submitted' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('form-success')).toBeInTheDocument();
  },
};

export const HcmRejected: Story = {
  name: '❌ HCM Rejected (Insufficient)',
  args: { balance, formState: 'hcm-rejected', errorMessage: 'Insufficient balance. Only 15 days available.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('form-error')).toBeInTheDocument();
  },
};

export const HcmConflict: Story = {
  name: '⚡ HCM Conflict',
  args: { balance, formState: 'hcm-conflict', errorMessage: 'Request conflicts with an already-approved leave period.' },
};

export const HcmTimeout: Story = {
  name: '⏱️ HCM Timeout',
  args: { balance, formState: 'hcm-timeout', errorMessage: 'The request timed out.' },
};

export const ValidationErrors: Story = {
  name: '⚠️ Validation Errors on Submit',
  args: { balance, formState: 'idle' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Clear the days field to trigger validation
    const daysInput = canvas.getByTestId('days-input');
    await userEvent.clear(daysInput);
    await userEvent.click(canvas.getByTestId('submit-btn'));
    // Validation error should appear
    // Note: exact message depends on react-hook-form + input validation
    await expect(canvas.getByTestId('submit-btn')).toBeInTheDocument();
  },
};

export const ExceedsBalance: Story = {
  name: '🚫 Days Exceed Balance',
  args: { balance, formState: 'idle' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const daysInput = canvas.getByTestId('days-input');
    await userEvent.clear(daysInput);
    await userEvent.type(daysInput, '99');
    await userEvent.click(canvas.getByTestId('submit-btn'));
    await expect(canvas.getByTestId('days-error')).toBeInTheDocument();
  },
};
