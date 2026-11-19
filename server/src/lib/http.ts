import type { Request } from 'express';
import { sq } from '@kopeja/shared';

/** Error with an HTTP status and an Albanian, user-facing message. */
export class AppError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Id of the logged-in user. Only call behind requireAuth. */
export function uid(req: Request): number {
  return req.session.userId!;
}

export function paged<T>(items: T[], total: number, page: number, pageSize: number) {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Parses a numeric route parameter; a bad value is simply "not found". */
export function paramId(req: Request, name = 'id'): number {
  const n = Number(req.params[name]);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(404, sq.errors.generic.recordNotFound);
  return n;
}
