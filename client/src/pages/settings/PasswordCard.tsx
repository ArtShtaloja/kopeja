import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { changePasswordSchema, type ChangePasswordInput } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { PasswordInput } from './PasswordInput';
import { SettingsCard } from './SettingsCard';

const EMPTY: ChangePasswordInput = { currentPassword: '', newPassword: '', confirmPassword: '' };

export function PasswordCard() {
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: EMPTY });
  const { register, handleSubmit, setError, reset, formState } = form;
  const { errors } = formState;

  const change = useMutation({
    mutationFn: (v: ChangePasswordInput) => api.post('/settings/password', v),
    onSuccess: () => {
      reset(EMPTY);
      toast.success('Fjalëkalimi u ndryshua. Pajisjet e tjera u shkëputën nga llogaria.');
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <SettingsCard
      icon={KeyRound}
      title="Ndrysho fjalëkalimin"
      description="Përdorni të paktën 8 karaktere. Pas ndryshimit, pajisjet e tjera do të duhet të hyjnë përsëri."
    >
      <form onSubmit={handleSubmit((v) => change.mutate(v))} noValidate className="max-w-md space-y-4">
        <FormField label="Fjalëkalimi aktual" htmlFor="currentPassword" required error={errors.currentPassword?.message}>
          <PasswordInput id="currentPassword" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...register('currentPassword')} />
        </FormField>
        <FormField label="Fjalëkalimi i ri" htmlFor="newPassword" required error={errors.newPassword?.message}>
          <PasswordInput id="newPassword" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register('newPassword')} />
        </FormField>
        <FormField label="Përsërit fjalëkalimin e ri" htmlFor="confirmPassword" required error={errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
        </FormField>
        <Button type="submit" size="lg" disabled={change.isPending}>
          {change.isPending && <Loader2 className="animate-spin" />}
          Ndrysho fjalëkalimin
        </Button>
      </form>
    </SettingsCard>
  );
}
