import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const errorRate = new Rate('errors');
const durationTrend = new Trend('request_duration');

export const options = {
  stages: [
    { duration: '30s', target: __ENV.VUS ? parseInt(__ENV.VUS) : 20 },
    { duration: __ENV.DURATION || '2m', target: __ENV.VUS ? parseInt(__ENV.VUS) : 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
    errors: ['rate<0.05'],
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const API_KEY = __ENV.API_KEY || 'dev-api-key-change-in-production';
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@benchmark.local';
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || 'Admin@123456';

let cachedToken = __ENV.ADMIN_JWT || null;

function getToken() {
  if (cachedToken) return cachedToken;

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

  if (res.status === 200) {
    cachedToken = res.json('accessToken');
    return cachedToken;
  }
  return null;
}

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/v1/health`);
  durationTrend.add(healthRes.timings.duration);
  check(healthRes, { 'health 200': (r) => r.status === 200 });

  const token = getToken();
  if (!token) {
    errorRate.add(true);
    sleep(1);
    return;
  }

  const listRes = http.get(`${BASE_URL}/api/v1/users?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  durationTrend.add(listRes.timings.duration);
  const ok = check(listRes, { 'list 200': (r) => r.status === 200 });
  errorRate.add(!ok);

  sleep(0.2);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'] ?? 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] ?? 0;
  const rps = data.metrics.http_reqs?.values?.rate ?? 0;
  const errRate = data.metrics.errors?.values?.rate ?? 0;

  return {
    stdout: [
      '',
      '=== Load Test Summary ===',
      `P95 latency: ${p95.toFixed(2)} ms`,
      `P99 latency: ${p99.toFixed(2)} ms`,
      `Requests/s:  ${rps.toFixed(2)}`,
      `Error rate:  ${(errRate * 100).toFixed(2)}%`,
      '=========================',
      '',
    ].join('\n'),
  };
}
