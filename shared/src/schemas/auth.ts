import { z } from 'zod';
import './common';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Shkruani email-in')
    .pipe(z.email('Email-i nuk është i vlefshëm')),
  password: z.string().min(1, 'Shkruani fjalëkalimin'),
  remember: z.boolean().default(false),
});
export type LoginInput = z.input<typeof loginSchema>;

export const profileSchema = z.object({
  farmName: z.string().trim().min(1, 'Shkruani emrin e fermës').max(120),
  ownerName: z.string().trim().min(1, 'Shkruani emrin e pronarit').max(120),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Shkruani fjalëkalimin aktual'),
    newPassword: z
      .string()
      .min(8, 'Fjalëkalimi i ri duhet të ketë të paktën 8 karaktere')
      .max(72, 'Fjalëkalimi mund të ketë më së shumti 72 karaktere'),
    confirmPassword: z.string().min(1, 'Përsëritni fjalëkalimin e ri'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Fjalëkalimet nuk përputhen',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
