import 'reflect-metadata';
import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { hashPassword } from '../src/auth/password';
import { Database, DB } from '../src/db/db.module';
import { accessLogs, appointments, patients, shifts, units, users } from '../src/db/schema';
import { seed } from '../src/db/seed';

const stamp = Date.now();
const asistan = { email: `asistan-r-${stamp}@test.local`, password: 'Asistan-sifre-1' };
// 2027-01-04 Pazartesi
const at = (hm: string) => `2027-01-04T${hm}:00+03:00`;

describe('randevu API', () => {
  let app: INestApplication;
  let db: Database;
  let token: string;
  let doctorId: string;
  let unitId: string;
  let patientId: string;
  const userIds: string[] = [];

  const api = () => request(app.getHttpServer());
  const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    db = app.get(DB);
    await seed(db);

    const [a, d] = await db
      .insert(users)
      .values([
        { fullName: 'Asistan R', email: asistan.email, passwordHash: await hashPassword(asistan.password), role: 'ASISTAN' },
        { fullName: 'Dt. Test Randevu', email: `hekim-r-${stamp}@test.local`, passwordHash: 'x', role: 'HEKIM' },
      ])
      .returning();
    userIds.push(a.id, d.id);
    doctorId = d.id;
    await db.insert(shifts).values({ userId: doctorId, weekday: 1, startsAt: '09:00', endsAt: '18:00' });
    [{ id: unitId }] = await db.select({ id: units.id }).from(units).where(eq(units.name, 'Ünit 1'));
    token = (await api().post('/api/auth/login').send(asistan)).body.token;
  });

  afterAll(async () => {
    const pids = (await db.select({ id: patients.id }).from(patients).where(eq(patients.phone, '5321112233'))).map((p) => p.id);
    if (pids.length) {
      await db.delete(appointments).where(inArray(appointments.patientId, pids));
      await db.delete(accessLogs).where(inArray(accessLogs.patientId, pids));
      await db.delete(patients).where(inArray(patients.id, pids));
    }
    await db.delete(accessLogs).where(inArray(accessLogs.userId, userIds));
    await db.delete(shifts).where(eq(shifts.userId, doctorId));
    await db.delete(users).where(inArray(users.id, userIds));
    await app.close();
  });

  it('hızlı hasta kaydı: kaynak zorunlu, telefon normalize edilir', async () => {
    const bad = await auth(api().post('/api/patients/quick')).send({ firstName: 'Zeynep', lastName: 'Kaya', phone: '0532 111 22 33' });
    expect(bad.status).toBe(400);
    expect(bad.body.fields.map((f: { field: string }) => f.field)).toContain('source');

    const ok = await auth(api().post('/api/patients/quick'))
      .send({ firstName: 'Zeynep', lastName: 'Kaya', phone: '0532 111 22 33', source: 'TAVSIYE', referredBy: 'Ali Bey' })
      .expect(201);
    expect(ok.body.phone).toBe('5321112233');
    patientId = ok.body.id;
  });

  it('aynı hasta ikinci kez kaydedilmez, mevcut kayıt döner', async () => {
    const res = await auth(api().post('/api/patients/quick'))
      .send({ firstName: 'Zeynep', lastName: 'Kaya', phone: '5321112233', source: 'KAPIDAN' })
      .expect(409);
    expect(res.body.existing.id).toBe(patientId);
  });

  it('hasta arama telefon ve isimle bulur', async () => {
    const byPhone = await auth(api().get('/api/patients').query({ q: '532111' })).expect(200);
    expect(byPhone.body.map((p: { id: string }) => p.id)).toContain(patientId);
    const byName = await auth(api().get('/api/patients').query({ q: 'zeynep kay' })).expect(200);
    expect(byName.body.map((p: { id: string }) => p.id)).toContain(patientId);
  });

  it('randevu süresi işlem tipinden gelir', async () => {
    const meta = await auth(api().get('/api/meta')).expect(200);
    const muayene = meta.body.procedureTypes.find((p: { name: string }) => p.name === 'Muayene');
    const res = await auth(api().post('/api/appointments'))
      .send({ patientId, doctorId, unitId, procedureTypeId: muayene.id, startsAt: at('10:00') })
      .expect(201);
    expect(new Date(res.body.endsAt).getTime() - new Date(res.body.startsAt).getTime()).toBe(20 * 60_000);
    expect(res.body.status).toBe('PLANLANDI');
  });

  it('vardiya dışına randevu verilmez', async () => {
    const res = await auth(api().post('/api/appointments')).send({ patientId, doctorId, startsAt: at('19:00') });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('vardiya');
  });

  it('hekim ve ünit çakışması engellenir', async () => {
    const d = await auth(api().post('/api/appointments')).send({ patientId, doctorId, startsAt: at('10:10'), durationMin: 30 });
    expect(d.status).toBe(409);
    expect(d.body.message).toContain('Hekim');
  });

  it('acil hasta vardiya ve çakışmayı geçebilir', async () => {
    await auth(api().post('/api/appointments'))
      .send({ patientId, doctorId, unitId, startsAt: at('10:05'), durationMin: 15, isEmergency: true })
      .expect(201);
  });

  it('durum akışı: planlandı → geldi → odada → tamamlandı; geri dönüş yok', async () => {
    const list = await auth(api().get('/api/appointments').query({ date: '2027-01-04' })).expect(200);
    const id = list.body.find((a: { isEmergency: boolean }) => !a.isEmergency).id;
    for (const s of ['GELDI', 'ODADA', 'TAMAMLANDI']) {
      const r = await auth(api().patch(`/api/appointments/${id}/status`)).send({ status: s }).expect(200);
      expect(r.body.status).toBe(s);
    }
    await auth(api().patch(`/api/appointments/${id}/status`)).send({ status: 'PLANLANDI' }).expect(400);
  });

  it('iptal için neden zorunlu', async () => {
    const list = await auth(api().get('/api/appointments').query({ date: '2027-01-04' })).expect(200);
    const id = list.body.find((a: { isEmergency: boolean }) => a.isEmergency).id;
    await auth(api().patch(`/api/appointments/${id}/status`)).send({ status: 'IPTAL' }).expect(400);
    await auth(api().patch(`/api/appointments/${id}/status`)).send({ status: 'IPTAL', cancelReason: 'Hasta aradı' }).expect(200);
  });

  it('günlük liste hasta erişim loguna yazılır', async () => {
    const logs = await db.select().from(accessLogs).where(eq(accessLogs.userId, userIds[0]));
    expect(logs.some((l) => l.action === 'randevu:listele')).toBe(true);
  });

  it('pano bugünün özetini döner', async () => {
    const res = await auth(api().get('/api/dashboard/today')).expect(200);
    expect(res.body.counts).toHaveProperty('total');
    expect(res.body.units.length).toBeGreaterThanOrEqual(3);
  });
});
