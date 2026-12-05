import { BadRequestException, Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ROLE_PERMISSIONS } from '@dentclub/shared';
import { AuthService } from './auth.service';
import { AuthUser, CurrentUser, Public } from './decorators';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() body: { email?: unknown; password?: unknown }) {
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string') {
      throw new BadRequestException('E-posta ve şifre gerekli.');
    }
    return this.auth.login(body.email, body.password);
  }

  /** Oturumdaki kullanıcı ve yetkileri: arayüz menüyü buna göre açar. */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return { ...user, permissions: ROLE_PERMISSIONS[user.role] };
  }
}
