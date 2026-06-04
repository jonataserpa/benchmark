export interface AppConfig {
  port: number;
  serviceName: string;
  databaseUrl: string;
  apiKey: string;
  jwtPrivateKey: string;
  jwtPublicKey: string;
  jwtAccessExpiresIn: number;
  jwtRefreshExpiresIn: number;
  bcryptRounds: number;
  corsOrigin: string;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  adminEmail: string;
  adminPassword: string;
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  return {
    port: parseInt(process.env.PORT ?? '3001', 10),
    serviceName: process.env.SERVICE_NAME ?? 'node-fastify',
    databaseUrl: requireEnv('DATABASE_URL'),
    apiKey: requireEnv('API_KEY'),
    jwtPrivateKey: process.env.JWT_PRIVATE_KEY ?? '',
    jwtPublicKey: process.env.JWT_PUBLIC_KEY ?? '',
    jwtAccessExpiresIn: parseInt(process.env.JWT_ACCESS_EXPIRES_IN ?? '900', 10),
    jwtRefreshExpiresIn: parseInt(process.env.JWT_REFRESH_EXPIRES_IN ?? '604800', 10),
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX ?? '100', 10),
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '60000', 10),
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@benchmark.local',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123456',
  };
}
