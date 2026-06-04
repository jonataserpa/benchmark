import { Role } from '../../../domain/entities/user.entity';
import { DomainError } from '../../../domain/errors/domain.error';
import type { TokenService } from '../../../domain/repositories/user.repository';
import type { HttpContext } from '../context';
import { jsonResponse } from '../response';

export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
}

export function requireApiKey(expectedKey: string) {
  return (ctx: HttpContext): Response | null => {
    const apiKey = ctx.request.headers.get('x-api-key');
    if (!apiKey || apiKey !== expectedKey) {
      return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'API Key inválida ou ausente' });
    }
    return null;
  };
}

export function requireAuth(tokenService: TokenService) {
  return (ctx: HttpContext): Response | null => {
    const authHeader = ctx.request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'Token ausente' });
    }
    try {
      const token = authHeader.slice(7);
      ctx.authUser = tokenService.verifyAccessToken(token);
    } catch {
      return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'Token inválido ou expirado' });
    }
    return null;
  };
}

export function requireRole(...roles: Role[]) {
  return (ctx: HttpContext): Response | null => {
    if (!ctx.authUser || !roles.includes(ctx.authUser.role)) {
      return jsonResponse(403, { error: 'FORBIDDEN', message: 'Permissão insuficiente' });
    }
    return null;
  };
}

export function handleDomainError(error: unknown): Response {
  if (error instanceof DomainError) {
    const statusMap: Record<string, number> = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      INVALID_CPF: 400,
    };
    const status = statusMap[error.code] ?? 400;
    return jsonResponse(status, { error: error.code, message: error.message });
  }
  throw error;
}
