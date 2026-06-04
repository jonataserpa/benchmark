import { User, Role } from '../../domain/entities/user.entity.js';
import { DomainError } from '../../domain/errors/domain.error.js';
import type { UserRepository, PasswordHasher, TokenService, RefreshTokenRepository } from '../../domain/repositories/user.repository.js';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginOutput {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class LoginUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly refreshTokenRepo: RefreshTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly accessExpiresIn: number,
    private readonly refreshExpiresIn: number,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepo.findByEmail(input.email.toLowerCase());
    if (!user) {
      throw new DomainError('UNAUTHORIZED', 'Credenciais inválidas');
    }

    if (user.isLocked()) {
      throw new DomainError('UNAUTHORIZED', 'Conta bloqueada temporariamente');
    }

    const valid = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!valid) {
      const updated = await this.userRepo.incrementFailedLogins(user.id);
      if (updated.failedLogins >= MAX_FAILED_LOGINS) {
        const until = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
        await this.userRepo.lockAccount(user.id, until);
      }
      throw new DomainError('UNAUTHORIZED', 'Credenciais inválidas');
    }

    await this.userRepo.resetFailedLogins(user.id);

    const accessToken = this.tokenService.generateAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = this.tokenService.generateRefreshToken();
    const expiresAt = new Date(Date.now() + this.refreshExpiresIn * 1000);
    await this.refreshTokenRepo.create(user.id, refreshToken, expiresAt);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessExpiresIn,
    };
  }
}

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly refreshTokenRepo: RefreshTokenRepository,
    private readonly tokenService: TokenService,
    private readonly accessExpiresIn: number,
    private readonly refreshExpiresIn: number,
  ) {}

  async execute(refreshToken: string): Promise<LoginOutput> {
    const stored = await this.refreshTokenRepo.findByToken(refreshToken);
    if (!stored || stored.expiresAt < new Date()) {
      throw new DomainError('UNAUTHORIZED', 'Refresh token inválido ou expirado');
    }

    const user = await this.userRepo.findById(stored.userId);
    if (!user) {
      throw new DomainError('UNAUTHORIZED', 'Usuário não encontrado');
    }

    await this.refreshTokenRepo.deleteByToken(refreshToken);

    const accessToken = this.tokenService.generateAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const newRefreshToken = this.tokenService.generateRefreshToken();
    const expiresAt = new Date(Date.now() + this.refreshExpiresIn * 1000);
    await this.refreshTokenRepo.create(user.id, newRefreshToken, expiresAt);

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: this.accessExpiresIn,
    };
  }
}

export class GetUserUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  async execute(id: string, requesterId: string, requesterRole: Role): Promise<User> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new DomainError('NOT_FOUND', 'Usuário não encontrado');
    }
    if (!user.canBeAccessedBy(requesterId, requesterRole)) {
      throw new DomainError('FORBIDDEN', 'Acesso negado');
    }
    return user;
  }
}

export class ListUsersUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  async execute(page: number, limit: number) {
    return this.userRepo.findAll({ page, limit });
  }
}

export class UpdateUserUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    id: string,
    data: { name?: string; birthDate?: string; gender?: string; maritalStatus?: string; email?: string; phone?: string | null },
    requesterId: string,
    requesterRole: Role,
  ): Promise<User> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new DomainError('NOT_FOUND', 'Usuário não encontrado');
    }
    if (!user.canBeModifiedBy(requesterId, requesterRole)) {
      throw new DomainError('FORBIDDEN', 'Acesso negado');
    }

    if (data.email && data.email !== user.email) {
      const existing = await this.userRepo.findByEmail(data.email);
      if (existing) {
        throw new DomainError('CONFLICT', 'Email já cadastrado');
      }
    }

    return this.userRepo.update(id, {
      name: data.name,
      birthDate: data.birthDate ? new Date(data.birthDate) : undefined,
      gender: data.gender as User['gender'] | undefined,
      maritalStatus: data.maritalStatus as User['maritalStatus'] | undefined,
      email: data.email,
      phone: data.phone,
    });
  }
}

export class DeleteUserUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  async execute(id: string): Promise<void> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new DomainError('NOT_FOUND', 'Usuário não encontrado');
    }
    await this.userRepo.delete(id);
  }
}
