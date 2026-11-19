import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cowStatusSchema, sq, type CowDetail, type CowStatusValues } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { moneyToText } from './cowFormUtils';
import { StatusFields } from './StatusFields';

interface Props {
  cow: CowDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Change a cow's status: asks for the date, the reason and (for sales) the price. */
export function StatusDialog({ cow, open, onOpenChange }: Props) {
  const qc = useQueryClient();
  const form = useForm<CowStatusValues>({
    resolver: zodResolver(cowStatusSchema),
    values: {
      status: cow.status,
      statusDate: cow.statusDate ?? '',
      statusReason: cow.statusReason ?? '',
      salePrice: moneyToText(cow.salePrice),
    },
  });

  const save = useMutation({
    mutationFn: (values: CowStatusValues) => api.post<CowDetail>(`/cows/${cow.id}/status`, values),
    onSuccess: (updated) => {
      qc.setQueryData(keys.cow(cow.id), updated);
      void qc.invalidateQueries({ queryKey: ['cows', 'list'] });
      void qc.invalidateQueries({ queryKey: keys.cowEvents(cow.id) });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      toast.success(updated.status === 'ACTIVE' ? sq.cows.status.dialog.reactivated : sq.cows.status.dialog.archived);
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, form.setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !save.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{sq.cows.status.dialog.title}</DialogTitle>
          <DialogDescription>
            {sq.cows.status.dialog.description(cow.name ? `${cow.name} · ${cow.earTag}` : cow.earTag)}
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-5">
            <StatusFields idPrefix="dlg-" />
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
                {sq.cows.status.dialog.cancel}
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="animate-spin" />}
                {sq.cows.status.dialog.save}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
