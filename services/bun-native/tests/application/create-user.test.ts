import { describe, it, expect, mock, beforeEach } from 'bun:test';
import { CreateUserUseCase } from '../../src/application/use-cases/create-user.use-case';
import { User, Role, Gender, MaritalStatus } from '../../src/domain/entities/user.entity';
import type { UserRepository } from '../../src/domain/repositories/user.repository';
import { DomainError } from '../../src/domain/errors/domain.error';

describe('CreateUserUseCase', () => {
  let userRepo: UserRepository;
  let useCase: CreateUserUseCase;

  beforeEach(() => {
    userRepo = {
      create: mock(() => Promise.resolve(null as unknown as User)),
      findById: mock(() => Promise.resolve(null)),
      findByEmail: mock(() => Promise.resolve(null)),
      findByCpf: mock(() => Promise.resolve(null)),
      findAll: mock(() => Promise.resolve({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } })),
      update: mock(() => Promise.resolve(null as unknown as User)),
      delete: mock(() => Promise.resolve()),
      incrementFailedLogins: mock(() => Promise.resolve(null as unknown as User)),
      resetFailedLogins: mock(() => Promise.resolve()),
      lockAccount: mock(() => Promise.resolve()),
    };
    useCase = new CreateUserUseCase(userRepo, {
      hash: mock(() => Promise.resolve('hashed')),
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
    userRepo.create = mock(() => Promise.resolve(created));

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
    expect(userRepo.create).toHaveBeenCalledTimes(1);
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
    userRepo.findByCpf = mock(() =>
      Promise.resolve(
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
      ),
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
