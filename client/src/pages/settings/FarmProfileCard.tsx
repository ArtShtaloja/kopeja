import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Tractor } from 'lucide-react';
import { toast } from 'sonner';
import { profileSchema, sq, type ProfileInput, type UserDTO } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { SettingsCard } from './SettingsCard';

const t = sq.settings.farm;

export function FarmProfileCard() {
  const { user, setUser } = useAuth();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { farmName: user?.farmName ?? '', ownerName: user?.ownerName ?? '' },
  });
  const { register, handleSubmit, setError, reset, formState } = form;
  const { errors, isDirty } = formState;

  const save = useMutation({
    mutationFn: (v: ProfileInput) => api.put<{ user: UserDTO }>('/settings/profile', v),
    onSuccess: (res, v) => {
      setUser(res.user); // keeps the sidebar and greeting up to date
      reset(v);
      toast.success(t.saved);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <SettingsCard icon={Tractor} title={t.title} description={t.description}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t.farmName} htmlFor="farmName" required error={errors.farmName?.message}>
            <Input id="farmName" autoComplete="organization" aria-invalid={!!errors.farmName} {...register('farmName')} />
          </FormField>
          <FormField label={t.ownerName} htmlFor="ownerName" required error={errors.ownerName?.message}>
            <Input id="ownerName" autoComplete="name" aria-invalid={!!errors.ownerName} {...register('ownerName')} />
          </FormField>
        </div>
        <p className="text-sm text-muted-foreground">
          {t.loginEmail} <span className="font-semibold text-forest-900">{user?.email}</span>
        </p>
        <Button type="submit" size="lg" disabled={!isDirty || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {sq.common.actions.save}
        </Button>
      </form>
    </SettingsCard>
  );
}
