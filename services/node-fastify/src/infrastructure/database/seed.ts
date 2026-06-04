import { PrismaClient, Role } from '@prisma/client';
import { loadConfig } from '../config/config.js';
import { BcryptPasswordHasher } from '../auth/bcrypt.hasher.js';
import { JwtTokenService } from '../auth/jwt.service.js';
import { Role as DomainRole } from '../../domain/entities/user.entity.js';

async function seed() {
  const config = loadConfig();
  const prisma = new PrismaClient();
  const hasher = new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService = new JwtTokenService(
    config.jwtPrivateKey,
    config.jwtPublicKey,
    config.jwtAccessExpiresIn,
  );

  const existing = await prisma.user.findUnique({ where: { email: config.adminEmail } });
  if (existing) {
    console.log('Admin já existia (seed idempotente) — gerando novo JWT...');
  } else {
    const passwordHash = await hasher.hash(config.adminPassword);
    await prisma.user.create({
      data: {
        name: 'Admin Benchmark',
        cpf: '52998224725',
        birthDate: new Date('1990-01-01'),
        gender: 'NOT_INFORMED',
        maritalStatus: 'SINGLE',
        email: config.adminEmail,
        passwordHash,
        role: Role.ADMIN,
      },
    });
    console.log('Admin criado com sucesso');
  }

  const admin = await prisma.user.findUnique({ where: { email: config.adminEmail } });
  if (admin) {
    const accessToken = tokenService.generateAccessToken({
      sub: admin.id,
      email: admin.email,
      role: admin.role as DomainRole,
    });
    console.log('\n=== Admin JWT (use for k6/tests) ===');
    console.log(accessToken);
    console.log('=====================================\n');
  }

  await prisma.$disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
