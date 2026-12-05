import path from 'node:path';

export const TERMINAL_EXPERIMENT_STATUSES = new Set(['completed', 'failed', 'cancelled']);

export function isTerminalExperimentStatus(status: string): boolean {
  return TERMINAL_EXPERIMENT_STATUSES.has(status);
}

/**
 * Sanitizes filenames used in Content-Disposition headers to prevent
 * header injection, path separators, quotes, and empty names.
 */
export function sanitizeDownloadFilename(rawName: string, fallback = 'download'): string {
  const base = path.basename(String(rawName ?? '')).replace(/[\r\n\0"']/g, '').trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^[._]+/, '');
  return /[a-zA-Z0-9]/.test(cleaned) ? cleaned.slice(0, 120) : fallback;
}

/**
 * Confines a filesystem path inside an expected base directory.
 */
export function isWithinDirectory(targetPath: string, baseDir: string): boolean {
  if (!targetPath || !baseDir) return false;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(resolvedBase + path.sep);
}
