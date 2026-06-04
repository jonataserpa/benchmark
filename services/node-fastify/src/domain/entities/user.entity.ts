export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
  NOT_INFORMED = 'NOT_INFORMED',
}

export enum MaritalStatus {
  SINGLE = 'SINGLE',
  MARRIED = 'MARRIED',
  DIVORCED = 'DIVORCED',
  WIDOWED = 'WIDOWED',
  OTHER = 'OTHER',
}

export enum Role {
  ADMIN = 'ADMIN',
  OPERATOR = 'OPERATOR',
  USER = 'USER',
}

export interface UserProps {
  id: string;
  name: string;
  cpf: string;
  birthDate: Date;
  gender: Gender;
  maritalStatus: MaritalStatus;
  email: string;
  phone?: string | null;
  passwordHash: string;
  role: Role;
  failedLogins: number;
  lockedUntil?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(props: Omit<UserProps, 'id' | 'failedLogins' | 'lockedUntil' | 'createdAt' | 'updatedAt'> & { id?: string }): User {
    const now = new Date();
    return new User({
      id: props.id ?? crypto.randomUUID(),
      name: props.name.trim(),
      cpf: props.cpf,
      birthDate: props.birthDate,
      gender: props.gender,
      maritalStatus: props.maritalStatus,
      email: props.email.toLowerCase(),
      phone: props.phone ?? null,
      passwordHash: props.passwordHash,
      role: props.role,
      failedLogins: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(props: UserProps): User {
    return new User(props);
  }

  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get cpf(): string { return this.props.cpf; }
  get birthDate(): Date { return this.props.birthDate; }
  get gender(): Gender { return this.props.gender; }
  get maritalStatus(): MaritalStatus { return this.props.maritalStatus; }
  get email(): string { return this.props.email; }
  get phone(): string | null | undefined { return this.props.phone; }
  get passwordHash(): string { return this.props.passwordHash; }
  get role(): Role { return this.props.role; }
  get failedLogins(): number { return this.props.failedLogins; }
  get lockedUntil(): Date | null | undefined { return this.props.lockedUntil; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  isLocked(): boolean {
    if (!this.props.lockedUntil) return false;
    return this.props.lockedUntil > new Date();
  }

  canBeAccessedBy(requesterId: string, requesterRole: Role): boolean {
    if (requesterRole === Role.ADMIN || requesterRole === Role.OPERATOR) return true;
    return requesterId === this.props.id;
  }

  canBeModifiedBy(requesterId: string, requesterRole: Role): boolean {
    if (requesterRole === Role.ADMIN) return true;
    return requesterId === this.props.id;
  }

  toJSON() {
    return {
      id: this.props.id,
      name: this.props.name,
      cpf: this.props.cpf,
      birthDate: this.props.birthDate.toISOString().split('T')[0],
      gender: this.props.gender,
      maritalStatus: this.props.maritalStatus,
      email: this.props.email,
      phone: this.props.phone ?? undefined,
      role: this.props.role,
      createdAt: this.props.createdAt.toISOString(),
      updatedAt: this.props.updatedAt.toISOString(),
    };
  }
}
