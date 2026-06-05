import type { HttpContext } from '../context';
import { jsonResponse } from '../response';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export function createRateLimitMiddleware(max: number, windowMs: number) {
  const store = new Map<string, RateLimitEntry>();

  return (ctx: HttpContext): Response | null => {
    if (ctx.request.method === 'POST' && ctx.url.pathname === '/api/v1/users') {
      return null;
    }

    const key = ctx.request.headers.get('x-forwarded-for')
      ?? ctx.request.headers.get('x-real-ip')
      ?? 'local';
    const now = Date.now();
    let entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      return jsonResponse(429, {
        error: 'TOO_MANY_REQUESTS',
        message: 'Rate limit excedido',
      });
    }

    return null;
  };
}
