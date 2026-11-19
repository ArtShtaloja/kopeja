import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from './EmptyState';

interface Props {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Të dhënat nuk u ngarkuan.', onRetry }: Props) {
  return (
    <EmptyState
      icon={CircleAlert}
      title="Ndodhi një gabim"
      description={message}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Provo përsëri
          </Button>
        )
      }
    />
  );
}
