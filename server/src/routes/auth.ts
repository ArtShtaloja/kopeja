import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { loginSchema, type UserDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { AppError } from '../lib/http';
import { REMEMBER_TTL_MS } from '../session';

export const authRouter = Router();

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('kopeja-dummy-password', 12);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ message: 'Shumë përpjekje për hyrje. Provoni përsëri pas 15 minutash.' });
  },
});

export function toUserDTO(u: { id: number; email: string; ownerName: string; farmName: string }): UserDTO {
  return { id: u.id, email: u.email, ownerName: u.ownerName, farmName: u.farmName };
}

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password, remember } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, 'Email-i ose fjalëkalimi nuk është i saktë.');

  // New session id on login (prevents session fixation).
  await new Promise<void>((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
  req.session.userId = user.id;
  req.session.cookie.maxAge = remember ? REMEMBER_TTL_MS : undefined;
  await new Promise<void>((resolve, reject) => req.session.save((e) => (e ? reject(e) : resolve())));

  res.json({ user: toUserDTO(user) });
});

authRouter.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('kopeja.sid');
    res.json({ ok: true });
  });
});

/** Used on every page load. Answers 200 with `user: null` when nobody is logged in (no console noise). */
authRouter.get('/me', async (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = await prisma.user.findUnique({ where: { id: req.session.userId } });
  res.json({ user: user ? toUserDTO(user) : null });
});
