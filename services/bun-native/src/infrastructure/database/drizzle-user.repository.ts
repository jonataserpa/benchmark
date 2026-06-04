import { eq, sql } from 'drizzle-orm';
import { User } from '../../domain/entities/user.entity';
import type {
  CreateUserData,
  UpdateUserData,
  PaginationParams,
  PaginatedResult,
  UserRepository,
  RefreshTokenRepository,
} from '../../domain/repositories/user.repository';
import type { Database } from './client';
import { users, refreshTokens, type UserRecord } from './schema';

function toDomain(record: UserRecord): User {
  return User.restore({
    id: record.id,
    name: record.name,
    cpf: record.cpf,
    birthDate: new Date(record.birthDate),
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

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async create(data: CreateUserData): Promise<User> {
    const [record] = await this.db
      .insert(users)
      .values({
        name: data.name,
        cpf: data.cpf,
        birthDate: data.birthDate.toISOString().split('T')[0],
        gender: data.gender,
        maritalStatus: data.maritalStatus,
        email: data.email.toLowerCase(),
        phone: data.phone ?? null,
        passwordHash: data.passwordHash,
        role: data.role ?? 'USER',
      })
      .returning();
    return toDomain(record);
  }

  async findById(id: string): Promise<User | null> {
    const [record] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return record ? toDomain(record) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const [record] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return record ? toDomain(record) : null;
  }

  async findByCpf(cpf: string): Promise<User | null> {
    const [record] = await this.db.select().from(users).where(eq(users.cpf, cpf)).limit(1);
    return record ? toDomain(record) : null;
  }

  async findAll(params: PaginationParams): Promise<PaginatedResult<User>> {
    const offset = (params.page - 1) * params.limit;
    const [records, countResult] = await Promise.all([
      this.db
        .select()
        .from(users)
        .orderBy(sql`${users.createdAt} desc`)
        .limit(params.limit)
        .offset(offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(users),
    ]);
    const total = countResult[0]?.count ?? 0;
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
    const [record] = await this.db
      .update(users)
      .set({
        name: data.name,
        birthDate: data.birthDate ? data.birthDate.toISOString().split('T')[0] : undefined,
        gender: data.gender,
        maritalStatus: data.maritalStatus,
        email: data.email?.toLowerCase(),
        phone: data.phone,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return toDomain(record);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id));
  }

  async incrementFailedLogins(id: string): Promise<User> {
    const [record] = await this.db
      .update(users)
      .set({ failedLogins: sql`${users.failedLogins} + 1`, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return toDomain(record);
  }

  async resetFailedLogins(id: string): Promise<void> {
    await this.db
      .update(users)
      .set({ failedLogins: 0, lockedUntil: null, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async lockAccount(id: string, until: Date): Promise<void> {
    await this.db
      .update(users)
      .set({ lockedUntil: until, updatedAt: new Date() })
      .where(eq(users.id, id));
  }
}

export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly db: Database) {}

  async create(userId: string, token: string, expiresAt: Date): Promise<void> {
    await this.db.insert(refreshTokens).values({ userId, token, expiresAt });
  }

  async findByToken(token: string): Promise<{ userId: string; expiresAt: Date } | null> {
    const [record] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.token, token))
      .limit(1);
    return record ? { userId: record.userId, expiresAt: record.expiresAt } : null;
  }

  async deleteByToken(token: string): Promise<void> {
    await this.db.delete(refreshTokens).where(eq(refreshTokens.token, token));
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.db.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
  }
}
