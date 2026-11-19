import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumber } from '@kopeja/shared';
import { Button } from '@/components/ui/button';

interface Props {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  noun?: string; // e.g. "lopë"
}

export function Pagination({ page, totalPages, total, pageSize, onPageChange, noun = 'rezultate' }: Props) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        {formatNumber(from)}–{formatNumber(to)} nga {formatNumber(total)} {noun}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft /> Para
        </Button>
        <span className="min-w-24 text-center text-sm font-medium">
          Faqja {page} nga {totalPages}
        </span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Pas <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
