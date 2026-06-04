import { User } from '../entities/user.entity.js';
import { Gender, MaritalStatus, Role } from '../entities/user.entity.js';

export interface CreateUserData {
  name: string;
  cpf: string;
  birthDate: Date;
  gender: Gender;
  maritalStatus: MaritalStatus;
  email: string;
  phone?: string;
  passwordHash: string;
  role?: Role;
}

export interface UpdateUserData {
  name?: string;
  birthDate?: Date;
  gender?: Gender;
  maritalStatus?: MaritalStatus;
  email?: string;
  phone?: string | null;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UserRepository {
  create(data: CreateUserData): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByCpf(cpf: string): Promise<User | null>;
  findAll(params: PaginationParams): Promise<PaginatedResult<User>>;
  update(id: string, data: UpdateUserData): Promise<User>;
  delete(id: string): Promise<void>;
  incrementFailedLogins(id: string): Promise<User>;
  resetFailedLogins(id: string): Promise<void>;
  lockAccount(id: string, until: Date): Promise<void>;
}

export interface RefreshTokenRepository {
  create(userId: string, token: string, expiresAt: Date): Promise<void>;
  findByToken(token: string): Promise<{ userId: string; expiresAt: Date } | null>;
  deleteByToken(token: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}

export interface TokenService {
  generateAccessToken(payload: { sub: string; email: string; role: Role }): string;
  generateRefreshToken(): string;
  verifyAccessToken(token: string): { sub: string; email: string; role: Role };
}
