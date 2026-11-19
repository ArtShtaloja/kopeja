import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CircleAlert, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { z } from 'zod';
import { loginSchema, sq, type UserDTO } from '@kopeja/shared';
import { LogoMark } from '@/components/icons';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/forms';

type LoginForm = z.input<typeof loginSchema>;
type LoginOutput = z.output<typeof loginSchema>;

export default function LoginPage() {
  usePageTitle(sq.auth.pageTitle);
  const { user, loading, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/paneli';

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm, unknown, LoginOutput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  });

  if (!loading && user) return <Navigate to={from} replace />;

  async function onSubmit(values: LoginOutput) {
    setFormError(null);
    try {
      const res = await api.post<{ user: UserDTO }>('/auth/login', values);
      setUser(res.user);
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(errorMessage(err, sq.auth.login.failed));
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-forest-800 text-cream-100 lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'repeating-linear-gradient(168deg, transparent 0 46px, oklch(0.39 0.075 158 / 0.55) 46px 48px)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -right-24 -bottom-24 size-[28rem] rounded-full bg-forest-600/40 blur-3xl"
        />
        <Link to="/" className="relative flex items-center gap-3">
          <LogoMark className="size-11" />
          <span className="font-heading text-3xl font-semibold">Kopeja</span>
        </Link>
        <div className="relative max-w-md">
          <h2 className="font-heading text-4xl leading-tight font-semibold text-cream-50">
            {sq.auth.brandPanel.headline}
          </h2>
          <p className="mt-4 text-lg text-cream-200/80">
            {sq.auth.brandPanel.subtitle}
          </p>
        </div>
        <p className="relative text-sm text-cream-200/60">{sq.auth.brandPanel.copyright(new Date().getFullYear())}</p>
      </aside>

      {/* Form */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link to="/" className="flex items-center gap-2.5 lg:hidden">
          <LogoMark className="size-9" />
          <span className="font-heading text-2xl font-semibold text-forest-900">Kopeja</span>
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-heading text-3xl font-semibold text-forest-900">{sq.auth.login.title}</h1>
          <p className="mt-2 text-muted-foreground">{sq.auth.login.intro}</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive"
              >
                <CircleAlert className="mt-0.5 size-5 shrink-0" />
                {formError}
              </div>
            )}

            <FormField label={sq.auth.login.emailLabel} htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoFocus
                placeholder={sq.auth.login.emailPlaceholder}
                aria-invalid={!!errors.email}
                {...register('email')}
              />
            </FormField>

            <FormField label={sq.auth.login.passwordLabel} htmlFor="password" error={errors.password?.message}>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={sq.auth.login.passwordPlaceholder}
                  aria-invalid={!!errors.password}
                  className="pr-12"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? sq.auth.login.hidePassword : sq.auth.login.showPassword}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-forest-700"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </FormField>

            <Controller
              control={control}
              name="remember"
              render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-3 py-1 text-[0.95rem] font-medium text-forest-900">
                  <Checkbox
                    checked={!!field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                    className="size-5"
                  />
                  {sq.auth.login.remember}
                </label>
              )}
            />

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting ? sq.auth.login.submitting : sq.auth.login.submit}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            {sq.auth.login.noAccess}
          </p>
          <p className="mt-2 text-center text-sm">
            <Link to="/" className="font-medium text-forest-700 underline-offset-4 hover:underline">
              {sq.auth.login.backHome}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
