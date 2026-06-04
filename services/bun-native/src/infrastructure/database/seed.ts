import { eq } from 'drizzle-orm';
import { Role } from '../../domain/entities/user.entity';
import { loadConfig } from '../config/config';
import { BcryptPasswordHasher } from '../auth/bcrypt.hasher';
import { JwtTokenService } from '../auth/jwt.service';
import { createDbClient } from './client';
import { users } from './schema';

async function seed() {
  const config = loadConfig();
  const { db, sql } = createDbClient(config.databaseUrl);
  const hasher = new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService = new JwtTokenService(
    config.jwtPrivateKey,
    config.jwtPublicKey,
    config.jwtAccessExpiresIn,
  );

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, config.adminEmail))
    .limit(1);

  if (existing) {
    console.log('Admin user already exists');
  } else {
    const passwordHash = await hasher.hash(config.adminPassword);
    await db.insert(users).values({
      name: 'Admin Benchmark',
      cpf: '52998224725',
      birthDate: '1990-01-01',
      gender: 'NOT_INFORMED',
      maritalStatus: 'SINGLE',
      email: config.adminEmail,
      passwordHash,
      role: 'ADMIN',
    });
    console.log('Admin user created');
  }

  const [admin] = await db
    .select()
    .from(users)
    .where(eq(users.email, config.adminEmail))
    .limit(1);

  if (admin) {
    const accessToken = tokenService.generateAccessToken({
      sub: admin.id,
      email: admin.email,
      role: admin.role as Role,
    });
    console.log('\n=== Admin JWT (use for k6/tests) ===');
    console.log(accessToken);
    console.log('=====================================\n');
  }

  await sql.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
