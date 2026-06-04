import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const errorRate = new Rate('errors');

export const options = {
  vus: 3,
  duration: '60s',
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    errors: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const ADMIN_JWT = __ENV.ADMIN_JWT;

export function setup() {
  if (!ADMIN_JWT) {
    throw new Error('ADMIN_JWT env var required — run make seed-<service> first');
  }
  return { token: ADMIN_JWT };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${data.token}`,
  };

  const cpf = generateValidCpf();
  const createRes = http.post(
    `${BASE_URL}/api/v1/users`,
    JSON.stringify({
      name: `User ${randomString(6)}`,
      cpf,
      birthDate: '1990-06-15',
      gender: 'MALE',
      maritalStatus: 'SINGLE',
      email: `${randomString(8)}@benchmark.test`,
      password: 'Password123!',
      role: 'USER',
    }),
    { headers },
  );

  const created = check(createRes, {
    'create status 201': (r) => r.status === 201,
  });
  errorRate.add(!created);

  if (createRes.status === 201) {
    const userId = createRes.json('id');
    const getRes = http.get(`${BASE_URL}/api/v1/users/${userId}`, { headers });
    check(getRes, { 'get status 200': (r) => r.status === 200 });
  }

  sleep(1);
}

function generateValidCpf() {
  const digits = [];
  for (let i = 0; i < 9; i++) digits.push(Math.floor(Math.random() * 9));
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += digits[i] * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  digits.push(d1);
  sum = 0;
  for (let i = 0; i < 10; i++) sum += digits[i] * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  digits.push(d2);
  return digits.join('');
}
