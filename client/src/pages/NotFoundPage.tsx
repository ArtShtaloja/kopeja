import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-lg place-items-center px-4">
      <EmptyState
        icon={SearchX}
        title={sq.app.notFound.title}
        description={sq.app.notFound.description}
        action={
          <Button asChild>
            <Link to="/paneli">{sq.app.notFound.back}</Link>
          </Button>
        }
      />
    </div>
  );
}
