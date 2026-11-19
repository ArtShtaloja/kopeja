import { CircleAlert } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { EmptyState } from './EmptyState';

interface Props {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = sq.common.states.loadFailed, onRetry }: Props) {
  return (
    <EmptyState
      icon={CircleAlert}
      title={sq.common.states.errorTitle}
      description={message}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            {sq.common.actions.retry}
          </Button>
        )
      }
    />
  );
}
