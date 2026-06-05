import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { loadConfig } from './infrastructure/config/config.js';
import { Logger } from './infrastructure/logging/logger.js';
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt.hasher.js';
import { JwtTokenService } from './infrastructure/auth/jwt.service.js';
import {
  PrismaUserRepository,
  PrismaRefreshTokenRepository,
} from './infrastructure/database/prisma-user.repository.js';
import {
  LoginUseCase,
  RefreshTokenUseCase,
  GetUserUseCase,
  ListUsersUseCase,
  UpdateUserUseCase,
  DeleteUserUseCase,
} from './application/use-cases/auth.use-case.js';
import { CreateUserUseCase } from './application/use-cases/create-user.use-case.js';
import { registerRoutes } from './presentation/http/routes.js';

export async function buildApp() {
  const config = loadConfig();
  const logger = new Logger(config.serviceName);
  const prisma = new PrismaClient();

  const passwordHasher = new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService = new JwtTokenService(
    config.jwtPrivateKey,
    config.jwtPublicKey,
    config.jwtAccessExpiresIn,
  );

  const userRepo = new PrismaUserRepository(prisma);
  const refreshTokenRepo = new PrismaRefreshTokenRepository(prisma);

  const app = Fastify({ logger: false });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
      },
    },
  });

  await app.register(cors, {
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  });

  await app.register(rateLimit, {
    max: config.rateLimitMax,
    timeWindow: config.rateLimitWindowMs,
    skip: (request) =>
      request.method === 'POST' &&
      request.url.split('?')[0] === '/api/v1/users',
  });

  await app.register(jwt, {
    secret: {
      private: tokenService.getPrivateKeyPem(),
      public: tokenService.getPublicKeyPem(),
    },
    sign: { algorithm: 'RS256', expiresIn: config.jwtAccessExpiresIn },
  });

  app.addHook('onRequest', async (request) => {
    request.traceId = (request.headers['x-trace-id'] as string) ?? randomUUID();
  });

  app.addHook('onResponse', async (request, reply) => {
    logger.info('request_completed', {
      traceId: request.traceId,
      method: request.method,
      path: request.url,
      statusCode: reply.statusCode,
      durationMs: reply.elapsedTime,
      userId: request.authUser?.sub,
    });
  });

  await registerRoutes(app, {
    logger,
    apiKey: config.apiKey,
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
  });

  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });

  return { app, config, logger, prisma, tokenService };
}

async function main() {
  const { app, config, logger } = await buildApp();
  await app.listen({ port: config.port, host: '0.0.0.0' });
  logger.info('server_started', { port: config.port });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
