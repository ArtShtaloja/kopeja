import type { RequestHandler } from 'express';
import { AppError } from '../lib/http';

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.session.userId) {
    return next(new AppError(401, 'Duhet të hyni në llogari për të vazhduar.'));
  }
  next();
};
