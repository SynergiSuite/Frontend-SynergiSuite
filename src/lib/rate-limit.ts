export type RateLimitNoticeState = {
  retryAt: number | null;
};

let notice: RateLimitNoticeState | null = null;
const listeners = new Set<() => void>();

/** Retry-After may be a delay in seconds or an HTTP date. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const retryAt = now + Number(trimmed) * 1000;
    return Number.isFinite(retryAt) ? retryAt : null;
  }
  // Avoid treating malformed numeric values as dates (e.g. "-1" or "1.5").
  if (!/[a-z]/i.test(trimmed)) return null;
  const date = Date.parse(trimmed);
  return Number.isFinite(date) ? Math.max(now, date) : null;
}

export function reportRateLimit(response: Response) {
  const retryAt = parseRetryAfter(response.headers.get("Retry-After"));
  // Concurrent failures share a single notice and never shorten a known wait.
  notice = {
    retryAt: notice?.retryAt == null
      ? retryAt
      : Math.max(notice.retryAt, retryAt ?? 0),
  };
  listeners.forEach((listener) => listener());
}

export function dismissRateLimit() {
  notice = null;
  listeners.forEach((listener) => listener());
}

export const getRateLimitNotice = () => notice;
export const getServerRateLimitNotice = () => null;
export function subscribeToRateLimit(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
