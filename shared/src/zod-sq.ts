import { z } from 'zod';

/**
 * Global Albanian fallback messages for zod. Schemas also pass explicit
 * messages where a more specific text is useful.
 */
z.config({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  customError: (iss: any) => {
    switch (iss.code) {
      case 'invalid_type':
        if (iss.input === undefined || iss.input === null) return 'Kjo fushë është e detyrueshme';
        if (iss.expected === 'number') return 'Shkruani një numër të vlefshëm';
        return 'Vlera nuk është e vlefshme';
      case 'too_small':
        if (iss.origin === 'string') {
          return iss.minimum === 1
            ? 'Kjo fushë është e detyrueshme'
            : `Duhet të ketë të paktën ${iss.minimum} shkronja`;
        }
        if (iss.origin === 'number') return `Vlera duhet të jetë të paktën ${iss.minimum}`;
        return 'Vlera është shumë e vogël';
      case 'too_big':
        if (iss.origin === 'string') return `Mund të ketë më së shumti ${iss.maximum} shkronja`;
        if (iss.origin === 'number') return `Vlera nuk mund të jetë më e madhe se ${iss.maximum}`;
        return 'Vlera është shumë e madhe';
      case 'invalid_format':
        if (iss.format === 'email') return 'Email-i nuk është i vlefshëm';
        return 'Formati nuk është i vlefshëm';
      case 'invalid_value':
        return 'Zgjidhni një vlerë të vlefshme';
      default:
        return undefined;
    }
  },
});
