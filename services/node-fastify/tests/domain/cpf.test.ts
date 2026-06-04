import { describe, it, expect } from 'vitest';
import { Cpf } from '../../src/domain/value-objects/cpf.vo.ts';
import { DomainError } from '../../src/domain/errors/domain.error.ts';

describe('Cpf Value Object', () => {
  it('should accept valid CPF', () => {
    const cpf = Cpf.create('52998224725');
    expect(cpf.getValue()).toBe('52998224725');
  });

  it('should accept CPF with formatting', () => {
    const cpf = Cpf.create('529.982.247-25');
    expect(cpf.getValue()).toBe('52998224725');
  });

  it('should reject invalid check digits', () => {
    expect(() => Cpf.create('12345678901')).toThrow(DomainError);
  });

  it('should reject repeated digits', () => {
    expect(() => Cpf.create('11111111111')).toThrow(DomainError);
  });

  it('should reject wrong length', () => {
    expect(() => Cpf.create('123456789')).toThrow(DomainError);
  });

  it('should mask CPF', () => {
    const cpf = Cpf.create('52998224725');
    expect(cpf.masked()).toBe('***.***.247-**');
  });
});
