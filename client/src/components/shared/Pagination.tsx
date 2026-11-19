import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumber, sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';

interface Props {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  noun?: string; // e.g. "lopë"
}

export function Pagination({ page, totalPages, total, pageSize, onPageChange, noun = sq.common.pagination.defaultNoun }: Props) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        {sq.common.pagination.range(formatNumber(from), formatNumber(to), formatNumber(total), noun)}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft /> {sq.common.pagination.previous}
        </Button>
        <span className="min-w-24 text-center text-sm font-medium">
          {sq.common.pagination.page(page, totalPages)}
        </span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          {sq.common.pagination.next} <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
