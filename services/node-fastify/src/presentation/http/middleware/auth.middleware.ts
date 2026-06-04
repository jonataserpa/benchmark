import type { FastifyRequest, FastifyReply } from 'fastify';
import { Role } from '../../../domain/entities/user.entity.js';
import { DomainError } from '../../../domain/errors/domain.error.js';

export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthUser;
    traceId?: string;
  }
}

export function requireApiKey(expectedKey: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const apiKey = request.headers['x-api-key'];
    if (!apiKey || apiKey !== expectedKey) {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'API Key inválida ou ausente' });
    }
  };
}

export function requireAuth() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Token ausente' });
    }
    try {
      await request.jwtVerify();
      request.authUser = request.user as AuthUser;
    } catch {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Token inválido ou expirado' });
    }
  };
}

export function requireRole(...roles: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUser || !roles.includes(request.authUser.role)) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Permissão insuficiente' });
    }
  };
}

export function handleDomainError(error: unknown, reply: FastifyReply) {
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
    return reply.status(status).send({ error: error.code, message: error.message });
  }
  throw error;
}
