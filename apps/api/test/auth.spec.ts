import 'reflect-metadata';
import 'dotenv/config';
import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { RequirePermission } from '../src/auth/decorators';
import { hashPassword, verifyPassword } from '../src/auth/password';
import { Database, DB } from '../src/db/db.module';
import { users } from '../src/db/schema';

@Controller('test-hakedis')
class HakedisTestController {
  @RequirePermission('hakedis:oku')
  @Get()
  get() {
    return { ok: true };
  }
}

const stamp = Date.now();
const hekim = { email: `hekim-${stamp}@test.local`, password: 'Hekim-sifre-1' };
const asistan = { email: `asistan-${stamp}@test.local`, password: 'Asistan-sifre-1' };

describe('kimlik doğrulama ve yetki', () => {
  let app: INestApplication;
  let db: Database;

  const login = (u: { email: string; password: string }) =>
    request(app.getHttpServer()).post('/api/auth/login').send(u);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [HakedisTestController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    db = app.get(DB);
    await db.insert(users).values([
      { fullName: 'Test Hekim', email: hekim.email, passwordHash: await hashPassword(hekim.password), role: 'HEKIM' },
      { fullName: 'Test Asistan', email: asistan.email, passwordHash: await hashPassword(asistan.password), role: 'ASISTAN' },
    ]);
  });

  afterAll(async () => {
    await db.delete(users).where(inArray(users.email, [hekim.email, asistan.email]));
    await app.close();
  });

  it('şifre hash ve doğrulama', async () => {
    const h = await hashPassword('abc');
    expect(await verifyPassword('abc', h)).toBe(true);
    expect(await verifyPassword('abd', h)).toBe(false);
  });

  it('doğru bilgilerle giriş token döner', async () => {
    const res = await login(hekim).expect(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.role).toBe('HEKIM');
  });

  it('yanlış şifre 401 döner', async () => {
    await login({ ...hekim, password: 'yanlis' }).expect(401);
  });

  it('pasif kullanıcı giriş yapamaz', async () => {
    await db.update(users).set({ active: false }).where(eq(users.email, asistan.email));
    await login(asistan).expect(401);
    await db.update(users).set({ active: true }).where(eq(users.email, asistan.email));
  });

  it('token olmadan korumalı uç nokta 401 döner', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('/auth/me rol ve yetkileri döner', async () => {
    const { body } = await login(hekim);
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${body.token}`)
      .expect(200);
    expect(res.body.permissions).toContain('hakedis:oku');
  });

  it('hakediş: hekim görür, asistan 403 alır', async () => {
    const h = (await login(hekim)).body.token;
    const a = (await login(asistan)).body.token;
    await request(app.getHttpServer()).get('/api/test-hakedis').set('Authorization', `Bearer ${h}`).expect(200);
    await request(app.getHttpServer()).get('/api/test-hakedis').set('Authorization', `Bearer ${a}`).expect(403);
  });

  it('health giriş gerektirmez', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200);
  });
});
