import { useEffect } from 'react';
import { sq } from '@kopeja/shared';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = sq.common.pageTitle(title);
  }, [title]);
}
