import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateUserUseCase } from '../../src/application/use-cases/create-user.use-case.ts';
import { User, Role, Gender, MaritalStatus } from '../../src/domain/entities/user.entity.ts';
import type { UserRepository } from '../../src/domain/repositories/user.repository.ts';
import { DomainError } from '../../src/domain/errors/domain.error.ts';

describe('CreateUserUseCase', () => {
  let userRepo: UserRepository;
  let useCase: CreateUserUseCase;

  beforeEach(() => {
    userRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByEmail: vi.fn().mockResolvedValue(null),
      findByCpf: vi.fn().mockResolvedValue(null),
      findAll: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      incrementFailedLogins: vi.fn(),
      resetFailedLogins: vi.fn(),
      lockAccount: vi.fn(),
    };
    useCase = new CreateUserUseCase(userRepo, {
      hash: vi.fn().mockResolvedValue('hashed'),
    });
  });

  it('should create user with valid data', async () => {
    const created = User.create({
      name: 'Maria',
      cpf: '52998224725',
      birthDate: new Date('1990-01-01'),
      gender: Gender.FEMALE,
      maritalStatus: MaritalStatus.SINGLE,
      email: 'maria@test.com',
      passwordHash: 'hashed',
      role: Role.USER,
    });
    vi.mocked(userRepo.create).mockResolvedValue(created);

    const result = await useCase.execute({
      name: 'Maria',
      cpf: '52998224725',
      birthDate: '1990-01-01',
      gender: 'FEMALE',
      maritalStatus: 'SINGLE',
      email: 'maria@test.com',
      password: 'password123',
    });

    expect(result.email).toBe('maria@test.com');
    expect(userRepo.create).toHaveBeenCalledOnce();
  });

  it('should reject underage user', async () => {
    await expect(
      useCase.execute({
        name: 'Minor',
        cpf: '52998224725',
        birthDate: '2010-01-01',
        gender: 'MALE',
        maritalStatus: 'SINGLE',
        email: 'minor@test.com',
        password: 'password123',
      }),
    ).rejects.toThrow(DomainError);
  });

  it('should reject duplicate CPF', async () => {
    vi.mocked(userRepo.findByCpf).mockResolvedValue(
      User.create({
        name: 'Existing',
        cpf: '52998224725',
        birthDate: new Date('1990-01-01'),
        gender: Gender.MALE,
        maritalStatus: MaritalStatus.SINGLE,
        email: 'existing@test.com',
        passwordHash: 'hash',
        role: Role.USER,
      }),
    );

    await expect(
      useCase.execute({
        name: 'New',
        cpf: '52998224725',
        birthDate: '1990-01-01',
        gender: 'MALE',
        maritalStatus: 'SINGLE',
        email: 'new@test.com',
        password: 'password123',
      }),
    ).rejects.toThrow('CPF já cadastrado');
  });
});
