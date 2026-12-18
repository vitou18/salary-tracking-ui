import type { Meta, StoryObj } from '@storybook/react';
import { ApiError } from '@/api/errors';
import { Button } from './Button';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Loading, Skeleton, SkeletonText } from './Skeleton';

const meta: Meta = { title: 'Components/States' };
export default meta;

export const Empty: StoryObj = {
  render: () => (
    <Card className="max-w-md">
      <EmptyState title="Set up your income" action={<Button icon="plus">Add your salary</Button>}>
        Tell us what you earn each month and we'll show what you can spend each day.
      </EmptyState>
    </Card>
  ),
};

/** A dashboard-shaped skeleton: same size as the real cards, so nothing jumps on load. */
export const LoadingSkeleton: StoryObj = {
  name: 'Loading',
  render: () => (
    <Loading className="max-w-md space-y-4">
      <Skeleton className="h-40 rounded-card" />
      <Card>
        <Skeleton className="mb-5 h-5 w-48" />
        <SkeletonText lines={4} />
      </Card>
    </Loading>
  ),
};

export const ErrorNetwork: StoryObj = {
  name: 'Error: offline',
  render: () => (
    <Card className="max-w-md">
      <ErrorState error={new ApiError(0, 'NETWORK_ERROR', 'Network Error')} onRetry={() => {}} />
    </Card>
  ),
};

export const ErrorServer: StoryObj = {
  name: 'Error: server, with reference',
  render: () => (
    <Card className="max-w-md">
      <ErrorState
        error={new ApiError(500, 'INTERNAL_ERROR', 'x', [], '01JF8Z4Q2W6K3M9T5V7X1Y0R2B')}
        onRetry={() => {}}
      />
    </Card>
  ),
};
