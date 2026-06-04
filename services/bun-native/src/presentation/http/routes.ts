import { ZodError } from 'zod';
import { Role } from '../../domain/entities/user.entity';
import {
  LoginUseCase,
  RefreshTokenUseCase,
  GetUserUseCase,
  ListUsersUseCase,
  UpdateUserUseCase,
  DeleteUserUseCase,
} from '../../application/use-cases/auth.use-case';
import { CreateUserUseCase } from '../../application/use-cases/create-user.use-case';
import type { Logger } from '../../infrastructure/logging/logger';
import type { TokenService } from '../../domain/repositories/user.repository';
import type { HttpContext } from './context';
import {
  handleDomainError,
  requireApiKey,
  requireAuth,
  requireRole,
} from './middleware/auth';
import {
  loginSchema,
  refreshSchema,
  createUserSchema,
  updateUserSchema,
  paginationSchema,
} from './schemas';
import { jsonResponse } from './response';

export interface RouteDeps {
  logger: Logger;
  apiKey: string;
  tokenService: TokenService;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  createUserUseCase: CreateUserUseCase;
  getUserUseCase: GetUserUseCase;
  listUsersUseCase: ListUsersUseCase;
  updateUserUseCase: UpdateUserUseCase;
  deleteUserUseCase: DeleteUserUseCase;
}

type Middleware = (ctx: HttpContext) => Response | null | Promise<Response | null>;
type RouteHandler = (ctx: HttpContext) => Promise<Response> | Response;

interface Route {
  method: string;
  pattern: RegExp;
  middlewares: Middleware[];
  handler: RouteHandler;
}

function formatZodError(error: ZodError) {
  return {
    error: 'VALIDATION_ERROR',
    message: 'Dados inválidos',
    details: error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    })),
  };
}

async function parseJsonBody<T>(ctx: HttpContext): Promise<T> {
  try {
    return (await ctx.request.json()) as T;
  } catch {
    throw new ZodError([]);
  }
}

export function createRoutes(deps: RouteDeps): Route[] {
  const auth = requireAuth(deps.tokenService);

  return [
    {
      method: 'GET',
      pattern: /^\/api\/v1\/health$/,
      middlewares: [],
      handler: (ctx) =>
        jsonResponse(200, {
          status: 'ok',
          service: ctx.serviceName,
          timestamp: new Date().toISOString(),
        }),
    },
    {
      method: 'POST',
      pattern: /^\/api\/v1\/auth\/login$/,
      middlewares: [requireApiKey(deps.apiKey)],
      handler: async (ctx) => {
        try {
          const body = loginSchema.parse(await parseJsonBody(ctx));
          const result = await deps.loginUseCase.execute(body);
          deps.logger.info('login_success', { traceId: ctx.traceId });
          return jsonResponse(200, result);
        } catch (error) {
          if (error instanceof ZodError) {
            return jsonResponse(400, formatZodError(error));
          }
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/v1\/auth\/refresh$/,
      middlewares: [],
      handler: async (ctx) => {
        try {
          const body = refreshSchema.parse(await parseJsonBody(ctx));
          const result = await deps.refreshTokenUseCase.execute(body.refreshToken);
          return jsonResponse(200, result);
        } catch (error) {
          if (error instanceof ZodError) {
            return jsonResponse(400, formatZodError(error));
          }
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/v1\/users$/,
      middlewares: [auth, requireRole(Role.ADMIN)],
      handler: async (ctx) => {
        try {
          const body = createUserSchema.parse(await parseJsonBody(ctx));
          const user = await deps.createUserUseCase.execute(body);
          deps.logger.info('user_created', { traceId: ctx.traceId, userId: user.id });
          return jsonResponse(201, user.toJSON());
        } catch (error) {
          if (error instanceof ZodError) {
            return jsonResponse(400, formatZodError(error));
          }
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'GET',
      pattern: /^\/api\/v1\/users$/,
      middlewares: [auth, requireRole(Role.ADMIN, Role.OPERATOR)],
      handler: async (ctx) => {
        try {
          const query = Object.fromEntries(ctx.url.searchParams);
          const { page, limit } = paginationSchema.parse(query);
          const result = await deps.listUsersUseCase.execute(page, limit);
          return jsonResponse(200, {
            data: result.data.map((u) => u.toJSON()),
            pagination: result.pagination,
          });
        } catch (error) {
          if (error instanceof ZodError) {
            return jsonResponse(400, formatZodError(error));
          }
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'GET',
      pattern: /^\/api\/v1\/users\/([^/]+)$/,
      middlewares: [auth],
      handler: async (ctx) => {
        try {
          const user = await deps.getUserUseCase.execute(
            ctx.params.id,
            ctx.authUser!.sub,
            ctx.authUser!.role,
          );
          return jsonResponse(200, user.toJSON());
        } catch (error) {
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'PUT',
      pattern: /^\/api\/v1\/users\/([^/]+)$/,
      middlewares: [auth],
      handler: async (ctx) => {
        try {
          const body = updateUserSchema.parse(await parseJsonBody(ctx));
          const user = await deps.updateUserUseCase.execute(
            ctx.params.id,
            body,
            ctx.authUser!.sub,
            ctx.authUser!.role,
          );
          deps.logger.info('user_updated', { traceId: ctx.traceId, userId: ctx.params.id });
          return jsonResponse(200, user.toJSON());
        } catch (error) {
          if (error instanceof ZodError) {
            return jsonResponse(400, formatZodError(error));
          }
          return handleDomainError(error);
        }
      },
    },
    {
      method: 'DELETE',
      pattern: /^\/api\/v1\/users\/([^/]+)$/,
      middlewares: [auth, requireRole(Role.ADMIN)],
      handler: async (ctx) => {
        try {
          await deps.deleteUserUseCase.execute(ctx.params.id);
          deps.logger.info('user_deleted', { traceId: ctx.traceId, userId: ctx.params.id });
          return jsonResponse(204, null);
        } catch (error) {
          return handleDomainError(error);
        }
      },
    },
  ];
}

export function matchRoute(routes: Route[], method: string, pathname: string): { route: Route; params: Record<string, string> } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = pathname.match(route.pattern);
    if (!match) continue;
    const params: Record<string, string> = {};
    if (match[1]) params.id = match[1];
    return { route, params };
  }
  return null;
}
