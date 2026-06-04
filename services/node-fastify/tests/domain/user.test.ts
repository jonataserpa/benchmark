import { describe, it, expect } from 'vitest';
import { User, Role, Gender, MaritalStatus } from '../../src/domain/entities/user.entity.ts';

describe('User Entity', () => {
  const baseProps = {
    name: 'João Silva',
    cpf: '52998224725',
    birthDate: new Date('1990-05-15'),
    gender: Gender.MALE,
    maritalStatus: MaritalStatus.SINGLE,
    email: 'joao@example.com',
    passwordHash: 'hash',
    role: Role.USER,
  };

  it('should create user with defaults', () => {
    const user = User.create(baseProps);
    expect(user.id).toBeDefined();
    expect(user.name).toBe('João Silva');
    expect(user.failedLogins).toBe(0);
  });

  it('should allow admin to access any user', () => {
    const user = User.create(baseProps);
    expect(user.canBeAccessedBy('other-id', Role.ADMIN)).toBe(true);
  });

  it('should allow owner to access own record', () => {
    const user = User.create(baseProps);
    expect(user.canBeAccessedBy(user.id, Role.USER)).toBe(true);
  });

  it('should deny other users access', () => {
    const user = User.create(baseProps);
    expect(user.canBeAccessedBy('other-id', Role.USER)).toBe(false);
  });

  it('should allow admin to modify any user', () => {
    const user = User.create(baseProps);
    expect(user.canBeModifiedBy('other-id', Role.ADMIN)).toBe(true);
  });

  it('should not be locked by default', () => {
    const user = User.create(baseProps);
    expect(user.isLocked()).toBe(false);
  });
});
