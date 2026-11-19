import { z } from 'zod';
import { sq } from '../i18n/sq';
import './common';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, sq.validation.auth.enterEmail)
    .pipe(z.email(sq.validation.email)),
  password: z.string().min(1, sq.validation.auth.enterPassword),
  remember: z.boolean().default(false),
});
export type LoginInput = z.input<typeof loginSchema>;

export const profileSchema = z.object({
  farmName: z.string().trim().min(1, sq.validation.auth.farmName).max(120),
  ownerName: z.string().trim().min(1, sq.validation.auth.ownerName).max(120),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, sq.validation.auth.currentPassword),
    newPassword: z
      .string()
      .min(8, sq.validation.auth.newPasswordMin(8))
      .max(72, sq.validation.auth.newPasswordMax(72)),
    confirmPassword: z.string().min(1, sq.validation.auth.repeatPassword),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: sq.validation.auth.mismatch,
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
