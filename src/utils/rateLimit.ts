const buckets = new Map<string, number[]>();

export function isSafeDocumentId(value: string): boolean {
  return typeof value === 'string' && value.length >= 1 && value.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(value);
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateSecureId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'id';
  let entropy = '';
  if (typeof globalThis.crypto !== 'undefined') {
    if (typeof globalThis.crypto.randomUUID === 'function') {
      entropy = globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    } else if (typeof globalThis.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(8);
      globalThis.crypto.getRandomValues(bytes);
      entropy = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    }
  }
  if (!entropy) {
    entropy = `${process.pid ?? 0}${Date.now().toString(36)}`.slice(0, 12);
  }
  return `${safePrefix}_${Date.now().toString(36)}_${entropy}`;
}

export function checkRateLimit(
  key: string,
  maxEvents: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; retryAfterMs: number } {
  const cutoff = now - windowMs;
  const recent = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= maxEvents) {
    buckets.set(key, recent);
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterMs: Math.max(100, windowMs - (now - oldest)),
    };
  }
  recent.push(now);
  buckets.set(key, recent);
  return { allowed: true, retryAfterMs: 0 };
}

export function enforceRateLimit(
  key: string,
  maxEvents: number,
  windowMs: number,
  message = 'Too many rapid actions. Please wait a few seconds and try again.',
): void {
  const res = checkRateLimit(key, maxEvents, windowMs);
  if (!res.allowed) {
    throw new Error(`${message} Retry in ${Math.ceil(res.retryAfterMs / 1000)}s.`);
  }
}

export function resetRateLimits(): void {
  buckets.clear();
}
