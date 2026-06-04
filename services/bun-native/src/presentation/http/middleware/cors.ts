import type { HttpContext } from '../context';

export function createCorsMiddleware(allowedOrigin: string) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-Trace-Id',
    'Access-Control-Max-Age': '86400',
  };

  return (ctx: HttpContext): Response | null => {
    if (ctx.request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    ctx.corsHeaders = corsHeaders;
    return null;
  };
}

export function withCors(response: Response, ctx: HttpContext): Response {
  if (!ctx.corsHeaders) return response;
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(ctx.corsHeaders)) {
    headers.set(key, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
