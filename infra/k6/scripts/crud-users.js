import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { setupAuth, authHeaders, BASE_URL } from './lib/auth.js';
import { generateValidCpf } from './lib/cpf.js';

const errorRate = new Rate('errors');
const createDuration = new Trend('create_user_duration');

export const options = {
  vus: __ENV.VUS ? parseInt(__ENV.VUS) : 3,
  duration: __ENV.DURATION || '60s',
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    errors: ['rate<0.05'],
    http_req_failed: ['rate<0.05'],
  },
};

export function setup() {
  return setupAuth();
}

export default function (data) {
  const headers = authHeaders(data.token);

  const cpf = generateValidCpf(__VU, __ITER, data.runSalt);
  const email = `crud-${data.runSalt}-${__VU}-${__ITER}-${randomString(6)}@benchmark.test`;

  const createRes = http.post(
    `${BASE_URL}/api/v1/users`,
    JSON.stringify({
      name: `User ${randomString(6)}`,
      cpf,
      birthDate: '1990-06-15',
      gender: 'MALE',
      maritalStatus: 'SINGLE',
      email,
      password: 'Password123!',
      role: 'USER',
    }),
    { headers, tags: { name: 'create_user' } },
  );

  createDuration.add(createRes.timings.duration);

  const created = check(createRes, {
    'create status 201': (r) => r.status === 201,
    'not conflict': (r) => r.status !== 409,
  });
  errorRate.add(!created);

  if (createRes.status === 201) {
    const userId = createRes.json('id');
    const getRes = http.get(`${BASE_URL}/api/v1/users/${userId}`, {
      headers,
      tags: { name: 'get_user' },
    });
    check(getRes, { 'get status 200': (r) => r.status === 200 });
  } else {
    console.warn(
      `create failed vu=${__VU} iter=${__ITER} status=${createRes.status} cpf=${cpf} body=${createRes.body?.substring(0, 150)}`,
    );
  }

  sleep(0.05);
}

export function handleSummary(data) {
  const errRate = data.metrics.errors?.values?.rate ?? 0;
  const rps = data.metrics.http_reqs?.values?.rate ?? 0;
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'] ?? 0;

  return {
    stdout: [
      '',
      '=== CRUD Users Summary ===',
      `P95 latency: ${p95.toFixed(2)} ms`,
      `Requests/s:  ${rps.toFixed(2)}`,
      `Error rate:  ${(errRate * 100).toFixed(2)}%`,
      '==========================',
      '',
    ].join('\n'),
  };
}
