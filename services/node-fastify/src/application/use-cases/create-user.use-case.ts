import { User, Role } from '../../domain/entities/user.entity.js';
import { DomainError } from '../../domain/errors/domain.error.js';
import { Cpf } from '../../domain/value-objects/cpf.vo.js';
import type { CreateUserData, UserRepository } from '../../domain/repositories/user.repository.js';

export interface CreateUserInput {
  name: string;
  cpf: string;
  birthDate: string;
  gender: string;
  maritalStatus: string;
  email: string;
  phone?: string;
  password: string;
  role?: string;
}

export class CreateUserUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordHasher: { hash: (p: string) => Promise<string> },
  ) {}

  async execute(input: CreateUserInput): Promise<User> {
    const cpf = Cpf.create(input.cpf);
    this.validateAge(input.birthDate);

    const existingCpf = await this.userRepo.findByCpf(cpf.getValue());
    if (existingCpf) {
      throw new DomainError('CONFLICT', 'CPF já cadastrado');
    }

    const existingEmail = await this.userRepo.findByEmail(input.email);
    if (existingEmail) {
      throw new DomainError('CONFLICT', 'Email já cadastrado');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    const data: CreateUserData = {
      name: input.name,
      cpf: cpf.getValue(),
      birthDate: new Date(input.birthDate),
      gender: input.gender as CreateUserData['gender'],
      maritalStatus: input.maritalStatus as CreateUserData['maritalStatus'],
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: (input.role as Role) ?? Role.USER,
    };

    return this.userRepo.create(data);
  }

  private validateAge(birthDate: string): void {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    if (age < 18) {
      throw new DomainError('VALIDATION_ERROR', 'Usuário deve ter pelo menos 18 anos');
    }
  }
}
