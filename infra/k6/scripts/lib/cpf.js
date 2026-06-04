import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

/**
 * Gera CPF válido com alta entropia (evita colisão entre execuções e VUs).
 * Não depende só de vu/iter — usa random + runSalt para unicidade.
 */
export function generateValidCpf(vu = 1, iter = 0, runSalt = '') {
  let digits;
  let attempts = 0;

  do {
    digits = [];
    const entropy = randomIntBetween(0, 999999999);
    const mixed = Math.abs(
      (entropy ^ (vu * 7919) ^ (iter * 104729) ^ hashString(String(runSalt))) % 1000000000,
    );
    const base = String(mixed).padStart(9, '0').slice(-9);
    for (let i = 0; i < 9; i++) digits.push(parseInt(base[i], 10));
    attempts++;
  } while ((digits.every((d) => d === digits[0]) || digits.join('') === '000000000') && attempts < 10);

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

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h;
}
