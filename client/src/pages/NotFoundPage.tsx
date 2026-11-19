import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-lg place-items-center px-4">
      <EmptyState
        icon={SearchX}
        title="Faqja nuk u gjet"
        description="Adresa që hapët nuk ekziston ose është lëvizur."
        action={
          <Button asChild>
            <Link to="/paneli">Kthehu te Paneli</Link>
          </Button>
        }
      />
    </div>
  );
}
