import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ids of the selected (active) cows. */
  cowIds: number[];
  onDone?: () => void;
}

/** Placeholder: the real bulk vaccination dialog is built in Phase 2. */
export function BulkVaccinationDialog({ open, onOpenChange, cowIds }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vaksinim në grup</DialogTitle>
          <DialogDescription>Së shpejti. Zgjedhur: {cowIds.length} lopë.</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
