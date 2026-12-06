import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export function isChunkLoadError(err: unknown): boolean {
  const message =
    typeof err === 'string'
      ? err
      : err instanceof Error
        ? `${err.name}: ${err.message}`
        : String(err ?? '');
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('chunkloaderror') ||
    lower.includes('failed to load module script')
  );
}

export async function loadModuleWithRetry<TModule>(
  importer: () => Promise<TModule>,
  options?: {
    maxRetries?: number;
    delayMs?: (attempt: number) => number;
  }
): Promise<TModule> {
  const maxRetries = options?.maxRetries ?? 2;
  const delayMs = options?.delayMs ?? ((attempt: number) => (attempt === 0 ? 300 : 750));

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (attempt >= maxRetries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs(attempt)));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(String(lastError ?? 'Failed to load module.'));
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  maxRetries = 2
): LazyExoticComponent<T> {
  return lazy(() => loadModuleWithRetry(importer, { maxRetries }));
}
