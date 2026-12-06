export class ApiError extends Error {
  readonly status: number;
  readonly isHtml: boolean;
  readonly isRetryable: boolean;

  constructor(
    message: string,
    options: { status: number; isHtml?: boolean; isRetryable?: boolean }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.isHtml = Boolean(options.isHtml);
    this.isRetryable = Boolean(options.isRetryable);
  }
}

export function isHtmlPayload(text: string, contentType?: string | null): boolean {
  const ct = (contentType ?? '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml+xml')) {
    return true;
  }
  const trimmed = text.trimStart().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<!--') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.startsWith('<')
  );
}

export function isTransientHttpStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 502 || status === 503 || status === 504;
}

export function shouldRetryApiRequest(
  method: string | undefined,
  attempt: number,
  maxRetries: number,
  info: { status?: number; isHtml?: boolean; isNetworkError?: boolean }
): boolean {
  if (attempt >= maxRetries) return false;
  const normalizedMethod = (method ?? 'GET').toUpperCase();
  if (normalizedMethod !== 'GET' && normalizedMethod !== 'HEAD') {
    return false;
  }
  if (info.isNetworkError || info.isHtml) {
    return true;
  }
  if (typeof info.status === 'number' && isTransientHttpStatus(info.status)) {
    return true;
  }
  return false;
}

export function getRetryDelayMs(attempt: number): number {
  return attempt === 0 ? 350 : 800;
}

export function parseApiJsonResponse<T>(
  text: string,
  status: number,
  ok: boolean,
  contentType?: string | null
): T {
  const html = isHtmlPayload(text, contentType);

  if (html) {
    throw new ApiError(
      `Workspace API returned HTML instead of JSON (HTTP ${status || 503}). The server may be restarting — please retry.`,
      {
        status,
        isHtml: true,
        isRetryable: true,
      }
    );
  }

  let parsed: unknown = undefined;
  let parseFailed = false;
  if (text.trim().length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parseFailed = true;
    }
  }

  if (!ok) {
    const errRecord =
      parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    const serverMessage =
      (typeof errRecord?.error === 'string' && errRecord.error.trim()) ||
      (typeof errRecord?.message === 'string' && errRecord.message.trim()) ||
      '';
    throw new ApiError(
      serverMessage || `Request failed (HTTP ${status})`,
      {
        status,
        isHtml: false,
        isRetryable: isTransientHttpStatus(status),
      }
    );
  }

  if (text.trim().length === 0) {
    throw new ApiError(`Server returned an empty response (HTTP ${status})`, {
      status,
      isHtml: false,
      isRetryable: false,
    });
  }

  if (parseFailed) {
    throw new ApiError(`Server returned invalid JSON (HTTP ${status})`, {
      status,
      isHtml: false,
      isRetryable: false,
    });
  }

  return parsed as T;
}
