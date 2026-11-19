import type { RequestHandler } from 'express';
import { AppError } from '../lib/http';
import { sq } from '@kopeja/shared';

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.session.userId) {
    return next(new AppError(401, sq.errors.auth.required));
  }
  next();
};
