import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { Database, DB } from '../db/db.module';
import { users } from '../db/schema';
import type { AuthUser } from './decorators';
import { verifyPassword } from './password';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly tokens: TokenService,
  ) {}

  async login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
    const ok = user?.active && (await verifyPassword(password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException('E-posta ya da şifre hatalı.');

    const authUser: AuthUser = { id: user.id, role: user.role, fullName: user.fullName };
    return { token: await this.tokens.sign(authUser), user: authUser };
  }
}
