import type { AuthUser } from './middleware/auth';

export interface HttpContext {
  request: Request;
  url: URL;
  traceId: string;
  authUser?: AuthUser;
  params: Record<string, string>;
  startTime: number;
  serviceName: string;
  corsHeaders?: Record<string, string>;
}
