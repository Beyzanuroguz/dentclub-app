import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { seed, SEED_UNITS } from '../src/db/seed';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const tc = `9${Date.now()}`.slice(0, 11);

describe('veri modeli v1', () => {
  let doctorId: string;
  let patientId: string;

  beforeAll(async () => {
    await seed(db);
    const [doctor] = await db
      .insert(schema.users)
      .values({
        fullName: 'Test Hekim',
        email: `hekim-${Date.now()}@test.local`,
        passwordHash: 'x',
        role: 'HEKIM',
      })
      .returning();
    doctorId = doctor.id;
  });

  afterAll(async () => {
    if (patientId) {
      await db.delete(schema.appointments).where(eq(schema.appointments.patientId, patientId));
      await db.delete(schema.patients).where(eq(schema.patients.id, patientId));
    }
    await db.delete(schema.users).where(eq(schema.users.id, doctorId));
    await pool.end();
  });

  it('seed 3 ünit ekler ve tekrar çalıştırılabilir', async () => {
    await seed(db);
    const units = await db.select().from(schema.units);
    expect(units.map((u) => u.name)).toEqual(expect.arrayContaining(SEED_UNITS));
    expect(units.filter((u) => SEED_UNITS.includes(u.name))).toHaveLength(3);
  });

  it('aynı TC ile ikinci hasta kaydı açılamaz', async () => {
    const [p] = await db
      .insert(schema.patients)
      .values({ firstName: 'Ayşe', lastName: 'Test', nationalId: tc, phone: '5550000000', source: 'KAPIDAN' })
      .returning();
    patientId = p.id;
    await expect(
      db
        .insert(schema.patients)
        .values({ firstName: 'Ayşe', lastName: 'Kopya', nationalId: tc, phone: '5550000001', source: 'KAPIDAN' }),
    ).rejects.toThrow();
  });

  it('bitişi başlangıçtan önce olan randevu reddedilir', async () => {
    const start = new Date('2027-01-04T10:00:00+03:00');
    await expect(
      db.insert(schema.appointments).values({
        patientId,
        doctorId,
        startsAt: start,
        endsAt: new Date(start.getTime() - 60_000),
      }),
    ).rejects.toThrow();
  });

  it('geçerli randevu varsayılan PLANLANDI durumuyla oluşur', async () => {
    const start = new Date('2027-01-04T10:00:00+03:00');
    const [a] = await db
      .insert(schema.appointments)
      .values({ patientId, doctorId, startsAt: start, endsAt: new Date(start.getTime() + 3_600_000) })
      .returning();
    expect(a.status).toBe('PLANLANDI');
  });
});
