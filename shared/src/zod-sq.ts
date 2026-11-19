import { z } from 'zod';
import { sq } from './i18n/sq';

/**
 * Global Albanian fallback messages for zod (texts live in `i18n/sq.validation.ts`).
 * Schemas also pass explicit messages where a more specific text is useful.
 */
z.config({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  customError: (iss: any) => {
    switch (iss.code) {
      case 'invalid_type':
        if (iss.input === undefined || iss.input === null) return sq.validation.required;
        if (iss.expected === 'number') return sq.validation.number;
        return sq.validation.invalidValue;
      case 'too_small':
        if (iss.origin === 'string') {
          return iss.minimum === 1 ? sq.validation.required : sq.validation.tooShort(iss.minimum);
        }
        if (iss.origin === 'number') return sq.validation.numberMin(iss.minimum);
        return sq.validation.tooSmall;
      case 'too_big':
        if (iss.origin === 'string') return sq.validation.tooLong(iss.maximum);
        if (iss.origin === 'number') return sq.validation.numberMax(iss.maximum);
        return sq.validation.tooBig;
      case 'invalid_format':
        if (iss.format === 'email') return sq.validation.email;
        return sq.validation.format;
      case 'invalid_value':
        return sq.validation.choose;
      default:
        return undefined;
    }
  },
});
