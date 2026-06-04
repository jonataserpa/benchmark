import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const API_KEY = __ENV.API_KEY || 'dev-api-key-change-in-production';
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@benchmark.local';
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || 'Admin@123456';

/** Login único no setup — evita N VUs competindo no /auth/login. */
export function setupAuth() {
  if (__ENV.ADMIN_JWT) {
    return { token: __ENV.ADMIN_JWT, runSalt: Date.now() };
  }

  const res = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
    },
  );

  if (res.status !== 200) {
    throw new Error(
      `Login falhou (${res.status}): ${res.body?.substring(0, 200)}. ` +
        'Verifique API_KEY, admin seed e RATE_LIMIT_MAX (use >= 5000 para k6).',
    );
  }

  const token = res.json('accessToken');
  if (!token) {
    throw new Error('Login OK mas accessToken ausente na resposta');
  }

  return { token, runSalt: Date.now() };
}

export function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export { BASE_URL };
