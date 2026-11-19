import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { sq } from '@kopeja/shared';
import { ApiError } from './api';

/** Shows server-side field errors (Albanian) under the matching form fields. Returns true if any were mapped. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  if (!(err instanceof ApiError) || !err.fieldErrors) return false;
  let mapped = false;
  for (const [field, message] of Object.entries(err.fieldErrors)) {
    if (field === '_') continue;
    setError(field as Path<T>, { type: 'server', message });
    mapped = true;
  }
  return mapped;
}

export function errorMessage(err: unknown, fallback: string = sq.common.network.genericError): string {
  return err instanceof ApiError ? err.message : fallback;
}

/** Number input helper: empty -> NaN so zod reports "Shkruani një numër". */
export function toNumber(v: string): number {
  return v === '' ? Number.NaN : Number(v);
}
