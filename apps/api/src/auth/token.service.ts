import { Injectable } from '@nestjs/common';
import type { Role } from '@dentclub/shared';
import { jwtVerify, SignJWT } from 'jose';
import type { AuthUser } from './decorators';

const ISSUER = 'dentclub';
const TTL = '12h'; // bir mesai günü

@Injectable()
export class TokenService {
  private readonly key: Uint8Array;

  constructor() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error('JWT_SECRET en az 32 karakter olmalı (.env dosyasına bakın).');
    }
    this.key = new TextEncoder().encode(secret);
  }

  sign(user: AuthUser): Promise<string> {
    return new SignJWT({ role: user.role, name: user.fullName })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuer(ISSUER)
      .setIssuedAt()
      .setExpirationTime(TTL)
      .sign(this.key);
  }

  async verify(token: string): Promise<AuthUser> {
    const { payload } = await jwtVerify(token, this.key, { issuer: ISSUER });
    return { id: payload.sub!, role: payload.role as Role, fullName: payload.name as string };
  }
}
