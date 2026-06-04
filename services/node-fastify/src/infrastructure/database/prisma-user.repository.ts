import { PrismaClient, Gender, MaritalStatus, Role } from '@prisma/client';
import { User } from '../../domain/entities/user.entity.js';
import type {
  CreateUserData,
  UpdateUserData,
  PaginationParams,
  PaginatedResult,
  UserRepository,
  RefreshTokenRepository,
} from '../../domain/repositories/user.repository.js';

function toDomain(record: {
  id: string;
  name: string;
  cpf: string;
  birthDate: Date;
  gender: Gender;
  maritalStatus: MaritalStatus;
  email: string;
  phone: string | null;
  passwordHash: string;
  role: Role;
  failedLogins: number;
  lockedUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): User {
  return User.restore({
    id: record.id,
    name: record.name,
    cpf: record.cpf,
    birthDate: record.birthDate,
    gender: record.gender as User['gender'],
    maritalStatus: record.maritalStatus as User['maritalStatus'],
    email: record.email,
    phone: record.phone,
    passwordHash: record.passwordHash,
    role: record.role as User['role'],
    failedLogins: record.failedLogins,
    lockedUntil: record.lockedUntil,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateUserData): Promise<User> {
    const record = await this.prisma.user.create({
      data: {
        name: data.name,
        cpf: data.cpf,
        birthDate: data.birthDate,
        gender: data.gender as Gender,
        maritalStatus: data.maritalStatus as MaritalStatus,
        email: data.email.toLowerCase(),
        phone: data.phone ?? null,
        passwordHash: data.passwordHash,
        role: (data.role ?? 'USER') as Role,
      },
    });
    return toDomain(record);
  }

  async findById(id: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    return record ? toDomain(record) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    return record ? toDomain(record) : null;
  }

  async findByCpf(cpf: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { cpf } });
    return record ? toDomain(record) : null;
  }

  async findAll(params: PaginationParams): Promise<PaginatedResult<User>> {
    const skip = (params.page - 1) * params.limit;
    const [records, total] = await Promise.all([
      this.prisma.user.findMany({ skip, take: params.limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.user.count(),
    ]);
    return {
      data: records.map(toDomain),
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  }

  async update(id: string, data: UpdateUserData): Promise<User> {
    const record = await this.prisma.user.update({
      where: { id },
      data: {
        name: data.name,
        birthDate: data.birthDate,
        gender: data.gender as Gender | undefined,
        maritalStatus: data.maritalStatus as MaritalStatus | undefined,
        email: data.email?.toLowerCase(),
        phone: data.phone,
      },
    });
    return toDomain(record);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  async incrementFailedLogins(id: string): Promise<User> {
    const record = await this.prisma.user.update({
      where: { id },
      data: { failedLogins: { increment: 1 } },
    });
    return toDomain(record);
  }

  async resetFailedLogins(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { failedLogins: 0, lockedUntil: null },
    });
  }

  async lockAccount(id: string, until: Date): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { lockedUntil: until },
    });
  }
}

export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(userId: string, token: string, expiresAt: Date): Promise<void> {
    await this.prisma.refreshToken.create({
      data: { userId, token, expiresAt },
    });
  }

  async findByToken(token: string): Promise<{ userId: string; expiresAt: Date } | null> {
    const record = await this.prisma.refreshToken.findUnique({ where: { token } });
    return record ? { userId: record.userId, expiresAt: record.expiresAt } : null;
  }

  async deleteByToken(token: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { token } });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }
}
