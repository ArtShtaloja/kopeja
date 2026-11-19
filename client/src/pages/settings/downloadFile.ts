import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/forms';
import { ApiError } from '@/lib/api';

export interface DownloadResult {
  fileName: string;
  size: number;
}

/** File name from a Content-Disposition header (handles `filename*=UTF-8''...` and plain `filename="..."`). */
function fileNameFrom(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall through */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain?.[1] ?? fallback;
}

/**
 * Downloads a protected file with the session cookie, reporting received bytes, and saves it through the browser.
 * Errors from the server (Albanian messages) are thrown as ApiError.
 */
export async function downloadFile(
  url: string,
  fallbackName: string,
  onProgress?: (bytes: number) => void,
  signal?: AbortSignal,
): Promise<DownloadResult> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: 'same-origin', signal });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError('Nuk ka lidhje me serverin. Kontrolloni internetin dhe provoni përsëri.', 0);
  }

  if (!res.ok) {
    let message = 'Ndodhi një gabim. Provoni përsëri.';
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      /* not JSON */
    }
    if (res.status === 401) window.dispatchEvent(new CustomEvent('kopeja:unauthorized'));
    throw new ApiError(message, res.status);
  }

  const fileName = fileNameFrom(res.headers.get('content-disposition'), fallbackName);
  const type = res.headers.get('content-type') ?? 'application/octet-stream';
  const chunks: Uint8Array[] = [];
  let received = 0;

  if (res.body) {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        onProgress?.(received);
      }
    }
  } else {
    const blob = await res.blob();
    chunks.push(new Uint8Array(await blob.arrayBuffer()));
    received = blob.size;
    onProgress?.(received);
  }

  const blob = new Blob(chunks as BlobPart[], { type });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
  return { fileName, size: received };
}

/** Button helper: `run(url, fallbackName)` downloads, shows an Albanian error toast on failure and tracks progress. */
export function useDownload() {
  const [busy, setBusy] = useState(false);
  const [bytes, setBytes] = useState(0);
  const running = useRef(false);

  const run = useCallback(async (url: string, fallbackName: string, failedText: string): Promise<DownloadResult | null> => {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setBytes(0);
    try {
      return await downloadFile(url, fallbackName, setBytes);
    } catch (err) {
      toast.error(errorMessage(err, failedText));
      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, bytes, run };
}
