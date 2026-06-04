import {
  createPrivateKey,
  createPublicKey,
  createSign,
  createVerify,
  generateKeyPairSync,
  randomBytes,
} from 'node:crypto';
import type { Role } from '../../domain/entities/user.entity.js';
import type { TokenService } from '../../domain/repositories/user.repository.js';

export class JwtTokenService implements TokenService {
  private readonly privateKey: string;
  private readonly publicKey: string;

  constructor(
    privateKeyPem: string,
    publicKeyPem: string,
    private readonly accessExpiresIn: number,
  ) {
    if (!privateKeyPem || !publicKeyPem) {
      const { privateKey, publicKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });
      this.privateKey = privateKey;
      this.publicKey = publicKey;
    } else {
      this.privateKey = privateKeyPem.replace(/\\n/g, '\n');
      this.publicKey = publicKeyPem.replace(/\\n/g, '\n');
    }
    createPrivateKey(this.privateKey);
    createPublicKey(this.publicKey);
  }

  generateAccessToken(payload: { sub: string; email: string; role: Role }): string {
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const body = Buffer.from(
      JSON.stringify({
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
        iat: now,
        exp: now + this.accessExpiresIn,
      }),
    ).toString('base64url');

    const sign = createSign('RSA-SHA256');
    sign.update(`${header}.${body}`);
    const signature = sign.sign(this.privateKey, 'base64url');

    return `${header}.${body}.${signature}`;
  }

  generateRefreshToken(): string {
    return randomBytes(64).toString('hex');
  }

  verifyAccessToken(token: string): { sub: string; email: string; role: Role } {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid token');
    }

    const verify = createVerify('RSA-SHA256');
    verify.update(`${parts[0]}.${parts[1]}`);
    const valid = verify.verify(this.publicKey, parts[2], 'base64url');
    if (!valid) {
      throw new Error('Invalid token signature');
    }

    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }

    return { sub: payload.sub, email: payload.email, role: payload.role };
  }

  getPublicKey(): string {
    return this.publicKey;
  }

  getPrivateKeyPem(): string {
    return this.privateKey;
  }

  getPublicKeyPem(): string {
    return this.publicKey;
  }
}
