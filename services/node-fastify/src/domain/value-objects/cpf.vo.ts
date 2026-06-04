import { DomainError } from '../errors/domain.error.js';

export class Cpf {
  private constructor(private readonly value: string) {}

  static create(raw: string): Cpf {
    const digits = raw.replace(/\D/g, '');
    if (digits.length !== 11) {
      throw new DomainError('INVALID_CPF', 'CPF deve conter 11 dígitos');
    }
    if (/^(\d)\1{10}$/.test(digits)) {
      throw new DomainError('INVALID_CPF', 'CPF inválido');
    }
    if (!Cpf.validateCheckDigits(digits)) {
      throw new DomainError('INVALID_CPF', 'CPF inválido');
    }
    return new Cpf(digits);
  }

  private static validateCheckDigits(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
    let remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    if (remainder !== parseInt(digits[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
    remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    return remainder === parseInt(digits[10]);
  }

  getValue(): string {
    return this.value;
  }

  masked(): string {
    return `***.***.${this.value.slice(6, 9)}-**`;
  }
}
