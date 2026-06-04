import type { FastifyInstance } from 'fastify';
import { Role } from '../../domain/entities/user.entity.js';
import {
  LoginUseCase,
  RefreshTokenUseCase,
  GetUserUseCase,
  ListUsersUseCase,
  UpdateUserUseCase,
  DeleteUserUseCase,
} from '../../application/use-cases/auth.use-case.js';
import { CreateUserUseCase } from '../../application/use-cases/create-user.use-case.js';
import { handleDomainError, requireApiKey, requireAuth, requireRole } from './middleware/auth.middleware.js';
import {
  loginSchema,
  refreshSchema,
  createUserSchema,
  updateUserSchema,
  paginationSchema,
} from './schemas.js';
import type { Logger } from '../../infrastructure/logging/logger.js';

export interface RouteDeps {
  logger: Logger;
  apiKey: string;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  createUserUseCase: CreateUserUseCase;
  getUserUseCase: GetUserUseCase;
  listUsersUseCase: ListUsersUseCase;
  updateUserUseCase: UpdateUserUseCase;
  deleteUserUseCase: DeleteUserUseCase;
}

export async function registerRoutes(app: FastifyInstance, deps: RouteDeps): Promise<void> {
  app.get('/api/v1/health', async (_request, reply) => {
    return reply.send({
      status: 'ok',
      service: process.env.SERVICE_NAME ?? 'node-fastify',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/v1/auth/login', {
    preHandler: requireApiKey(deps.apiKey),
  }, async (request, reply) => {
    try {
      const body = loginSchema.parse(request.body);
      const result = await deps.loginUseCase.execute(body);
      deps.logger.info('login_success', { traceId: request.traceId, userId: undefined });
      return reply.send(result);
    } catch (error) {
      return handleDomainError(error, reply);
    }
  });

  app.post('/api/v1/auth/refresh', async (request, reply) => {
    try {
      const body = refreshSchema.parse(request.body);
      const result = await deps.refreshTokenUseCase.execute(body.refreshToken);
      return reply.send(result);
    } catch (error) {
      return handleDomainError(error, reply);
    }
  });

  app.post('/api/v1/users', {
    preHandler: [requireAuth(), requireRole(Role.ADMIN)],
  }, async (request, reply) => {
    try {
      const body = createUserSchema.parse(request.body);
      const user = await deps.createUserUseCase.execute(body);
      deps.logger.info('user_created', { traceId: request.traceId, userId: user.id });
      return reply.status(201).send(user.toJSON());
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Dados inválidos', details: error });
      }
      return handleDomainError(error, reply);
    }
  });

  app.get('/api/v1/users', {
    preHandler: [requireAuth(), requireRole(Role.ADMIN, Role.OPERATOR)],
  }, async (request, reply) => {
    try {
      const { page, limit } = paginationSchema.parse(request.query);
      const result = await deps.listUsersUseCase.execute(page, limit);
      return reply.send({
        data: result.data.map((u) => u.toJSON()),
        pagination: result.pagination,
      });
    } catch (error) {
      return handleDomainError(error, reply);
    }
  });

  app.get('/api/v1/users/:id', {
    preHandler: requireAuth(),
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const user = await deps.getUserUseCase.execute(
        id,
        request.authUser!.sub,
        request.authUser!.role,
      );
      return reply.send(user.toJSON());
    } catch (error) {
      return handleDomainError(error, reply);
    }
  });

  app.put('/api/v1/users/:id', {
    preHandler: requireAuth(),
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateUserSchema.parse(request.body);
      const user = await deps.updateUserUseCase.execute(
        id,
        body,
        request.authUser!.sub,
        request.authUser!.role,
      );
      deps.logger.info('user_updated', { traceId: request.traceId, userId: id });
      return reply.send(user.toJSON());
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Dados inválidos' });
      }
      return handleDomainError(error, reply);
    }
  });

  app.delete('/api/v1/users/:id', {
    preHandler: [requireAuth(), requireRole(Role.ADMIN)],
  }, async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deps.deleteUserUseCase.execute(id);
      deps.logger.info('user_deleted', { traceId: request.traceId, userId: id });
      return reply.status(204).send();
    } catch (error) {
      return handleDomainError(error, reply);
    }
  });
}
