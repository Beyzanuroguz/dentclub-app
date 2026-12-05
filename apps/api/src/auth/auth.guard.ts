import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasPermission, type Permission } from '@dentclub/shared';
import { IS_PUBLIC, REQUIRED_PERMISSIONS } from './decorators';
import { TokenService } from './token.service';

/**
 * Global koruma: her uç nokta varsayılan olarak giriş ister.
 * @Public() ile açılır, @RequirePermission() ile rol yetkisi denetlenir.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Giriş yapmanız gerekiyor.');

    try {
      req.user = await this.tokens.verify(header.slice(7));
    } catch {
      throw new UnauthorizedException('Oturum geçersiz ya da süresi dolmuş.');
    }

    const required = this.reflector.getAllAndOverride<Permission[]>(REQUIRED_PERMISSIONS, targets) ?? [];
    const missing = required.filter((p) => !hasPermission(req.user.role, p));
    if (missing.length) throw new ForbiddenException('Bu işlem için yetkiniz yok.');
    return true;
  }
}
