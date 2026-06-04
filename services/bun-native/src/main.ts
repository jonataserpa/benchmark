import { loadConfig } from './infrastructure/config/config';
import { Logger } from './infrastructure/logging/logger';
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt.hasher';
import { JwtTokenService } from './infrastructure/auth/jwt.service';
import { createDbClient } from './infrastructure/database/client';
import {
  DrizzleUserRepository,
  DrizzleRefreshTokenRepository,
} from './infrastructure/database/drizzle-user.repository';
import { createServer } from './presentation/http/server';

export async function buildApp() {
  const config = loadConfig();
  const logger = new Logger(config.serviceName);
  const { db, sql } = createDbClient(config.databaseUrl);

  const passwordHasher = new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService = new JwtTokenService(
    config.jwtPrivateKey,
    config.jwtPublicKey,
    config.jwtAccessExpiresIn,
  );

  const userRepo = new DrizzleUserRepository(db);
  const refreshTokenRepo = new DrizzleRefreshTokenRepository(db);

  const server = createServer({
    config,
    logger,
    tokenService,
    userRepo,
    refreshTokenRepo,
    passwordHasher,
    onClose: async () => {
      await sql.end();
    },
  });

  return { server, config, logger, sql };
}

async function main() {
  const { server, config, logger } = await buildApp();
  logger.info('server_started', { port: config.port });
  console.log(`bun-native listening on http://0.0.0.0:${server.port}`);
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
