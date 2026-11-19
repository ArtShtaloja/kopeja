import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../lib/http';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'Faqja nuk u gjet.' });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return res.status(400).json({ message: 'Të dhënat nuk janë plotësuar saktë.', fieldErrors });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, fieldErrors: err.fieldErrors });
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Skedari është shumë i madh. Madhësia maksimale është 15 MB.' });
    }
    return res.status(400).json({ message: 'Skedari nuk mund të ngarkohet.' });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ message: 'Ky regjistrim ekziston tashmë.' });
    if (err.code === 'P2025') return res.status(404).json({ message: 'Regjistrimi nuk u gjet.' });
  }
  const type = (err as { type?: string }).type;
  if (type === 'entity.parse.failed') return res.status(400).json({ message: 'Kërkesa nuk është e vlefshme.' });
  if (type === 'entity.too.large') return res.status(413).json({ message: 'Kërkesa është shumë e madhe.' });

  console.error(err);
  res.status(500).json({ message: 'Ndodhi një gabim në server. Provoni përsëri.' });
};
