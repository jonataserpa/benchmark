import type { AppConfig } from '../../infrastructure/config/config';
import type { Logger } from '../../infrastructure/logging/logger';
import type { TokenService } from '../../domain/repositories/user.repository';
import {
  LoginUseCase,
  RefreshTokenUseCase,
  GetUserUseCase,
  ListUsersUseCase,
  UpdateUserUseCase,
  DeleteUserUseCase,
} from '../../application/use-cases/auth.use-case';
import { CreateUserUseCase } from '../../application/use-cases/create-user.use-case';
import type { UserRepository, RefreshTokenRepository } from '../../domain/repositories/user.repository';
import { createCorsMiddleware, withCors } from './middleware/cors';
import { createRateLimitMiddleware } from './middleware/rate-limit';
import { createRoutes, matchRoute } from './routes';
import type { HttpContext } from './context';
import { jsonResponse } from './response';

export interface ServerDeps {
  config: AppConfig;
  logger: Logger;
  tokenService: TokenService;
  userRepo: UserRepository;
  refreshTokenRepo: RefreshTokenRepository;
  passwordHasher: { hash: (p: string) => Promise<string>; compare: (p: string, hash: string) => Promise<boolean> };
  onClose?: () => Promise<void>;
}

export function createServer(deps: ServerDeps) {
  const { config, logger, tokenService, userRepo, refreshTokenRepo, passwordHasher } = deps;

  const routeDeps = {
    logger,
    apiKey: config.apiKey,
    tokenService,
    loginUseCase: new LoginUseCase(
      userRepo,
      refreshTokenRepo,
      passwordHasher,
      tokenService,
      config.jwtAccessExpiresIn,
      config.jwtRefreshExpiresIn,
    ),
    refreshTokenUseCase: new RefreshTokenUseCase(
      userRepo,
      refreshTokenRepo,
      tokenService,
      config.jwtAccessExpiresIn,
      config.jwtRefreshExpiresIn,
    ),
    createUserUseCase: new CreateUserUseCase(userRepo, passwordHasher),
    getUserUseCase: new GetUserUseCase(userRepo),
    listUsersUseCase: new ListUsersUseCase(userRepo),
    updateUserUseCase: new UpdateUserUseCase(userRepo),
    deleteUserUseCase: new DeleteUserUseCase(userRepo),
  };

  const routes = createRoutes(routeDeps);
  const corsMiddleware = createCorsMiddleware(config.corsOrigin);
  const rateLimitMiddleware = createRateLimitMiddleware(
    config.rateLimitMax,
    config.rateLimitWindowMs,
  );

  const server = Bun.serve({
    port: config.port,
    hostname: '0.0.0.0',
    async fetch(request) {
      const url = new URL(request.url);
      const ctx: HttpContext = {
        request,
        url,
        traceId: request.headers.get('x-trace-id') ?? crypto.randomUUID(),
        params: {},
        startTime: performance.now(),
        serviceName: config.serviceName,
      };

      const corsResult = corsMiddleware(ctx);
      if (corsResult) return corsResult;

      const rateLimitResult = rateLimitMiddleware(ctx);
      if (rateLimitResult) return withCors(rateLimitResult, ctx);

      const matched = matchRoute(routes, request.method, url.pathname);
      if (!matched) {
        const notFound = jsonResponse(404, { error: 'NOT_FOUND', message: 'Rota não encontrada' });
        return withCors(notFound, ctx);
      }

      ctx.params = matched.params;

      for (const middleware of matched.route.middlewares) {
        const result = await middleware(ctx);
        if (result) {
          const response = withCors(result, ctx);
          logRequest(logger, ctx, response.status);
          return response;
        }
      }

      try {
        const response = await matched.route.handler(ctx);
        const final = withCors(response, ctx);
        logRequest(logger, ctx, final.status);
        return final;
      } catch (error) {
        logger.error('unhandled_error', {
          traceId: ctx.traceId,
          method: request.method,
          path: url.pathname,
          error: error instanceof Error ? error.message : String(error),
        });
        const response = jsonResponse(500, { error: 'INTERNAL_ERROR', message: 'Erro interno' });
        const final = withCors(response, ctx);
        logRequest(logger, ctx, 500);
        return final;
      }
    },
  });

  return server;
}

function logRequest(logger: Logger, ctx: HttpContext, statusCode: number): void {
  logger.info('request_completed', {
    traceId: ctx.traceId,
    method: ctx.request.method,
    path: ctx.url.pathname,
    statusCode,
    durationMs: Math.round(performance.now() - ctx.startTime),
    userId: ctx.authUser?.sub,
  });
}
