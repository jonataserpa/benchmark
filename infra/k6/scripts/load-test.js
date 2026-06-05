import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { setupAuth, authHeaders, BASE_URL } from './lib/auth.js';
import { generateValidCpf } from './lib/cpf.js';

const errorRate = new Rate('errors');
const createDuration = new Trend('create_user_duration');

export const options = {
  stages: [
    { duration: '30s', target: __ENV.VUS ? parseInt(__ENV.VUS) : 20 },
    { duration: __ENV.DURATION || '2m', target: __ENV.VUS ? parseInt(__ENV.VUS) : 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    errors: ['rate<0.05'],
    http_req_failed: ['rate<0.05'],
  },
};

export function setup() {
  return setupAuth();
}

export default function (data) {
  const headers = authHeaders(data.token);

  const healthRes = http.get(`${BASE_URL}/api/v1/health`);
  const healthOk = check(healthRes, { 'health 200': (r) => r.status === 200 });
  errorRate.add(!healthOk);

  const cpf = generateValidCpf(__VU, __ITER, data.runSalt);
  const email = `k6-${data.runSalt}-${__VU}-${__ITER}-${randomString(6)}@benchmark.test`;

  const createRes = http.post(
    `${BASE_URL}/api/v1/users`,
    JSON.stringify({
      name: `Load User ${randomString(8)}`,
      cpf,
      birthDate: '1990-06-15',
      gender: 'MALE',
      maritalStatus: 'SINGLE',
      email,
      password: 'Password123!',
      role: 'USER',
    }),
    { headers },
  );

  createDuration.add(createRes.timings.duration);

  const created = check(createRes, {
    'create 201': (r) => r.status === 201,
    'not rate limited': (r) => r.status !== 429,
  });
  errorRate.add(!created);

  if (createRes.status === 201) {
    const userId = createRes.json('id');
    const getRes = http.get(`${BASE_URL}/api/v1/users/${userId}`, { headers });
    const getOk = check(getRes, { 'get 200': (r) => r.status === 200 });
    errorRate.add(!getOk);
  } else if (createRes.status !== 201) {
    console.warn(`create failed vu=${__VU} iter=${__ITER} status=${createRes.status} body=${createRes.body?.substring(0, 120)}`);
  }

  sleep(0.1);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'] ?? 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] ?? 0;
  const rps = data.metrics.http_reqs?.values?.rate ?? 0;
  const errRate = data.metrics.errors?.values?.rate ?? 0;
  const httpFailed = data.metrics.http_req_failed?.values?.rate ?? 0;
  const creates = data.metrics.http_reqs?.values?.count ?? 0;

  return {
    stdout: [
      '',
      '=== Load Test Summary (create users) ===',
      `P95 latency: ${p95.toFixed(2)} ms`,
      `P99 latency: ${p99.toFixed(2)} ms`,
      `Requests/s:  ${rps.toFixed(2)}`,
      `Error rate:  ${(errRate * 100).toFixed(2)}%`,
      `HTTP failed: ${(httpFailed * 100).toFixed(2)}%`,
      `Total reqs:  ${creates}`,
      '========================================',
      '',
    ].join('\n'),
  };
}
