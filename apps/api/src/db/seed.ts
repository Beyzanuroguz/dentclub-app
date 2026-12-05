/**
 * Geliştirme verisi: 3 ünit, örnek işlem süreleri, örnek personel.
 * Çalıştırma: pnpm --filter @dentclub/api db:seed
 * Örnek kullanıcıların şifresi DENT-28 ile hash'lenerek eklenir; burada yer tutucu tutulur.
 */
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export const SEED_UNITS = ['Ünit 1', 'Ünit 2', 'Ünit 3'];

// 1.3'te yalnız "ortalama 1 saat" verildi; liste DENT-2'de klinikle netleşecek.
export const SEED_PROCEDURES: { name: string; defaultDurationMin: number }[] = [
  { name: 'Muayene', defaultDurationMin: 20 },
  { name: 'Dolgu', defaultDurationMin: 45 },
  { name: 'Kanal tedavisi', defaultDurationMin: 60 },
  { name: 'Diş taşı temizliği', defaultDurationMin: 30 },
  { name: 'Çekim', defaultDurationMin: 30 },
  { name: 'İmplant', defaultDurationMin: 90 },
  { name: 'İmplant kontrol / dikiş alma', defaultDurationMin: 20 },
  { name: 'Ortodonti kontrol', defaultDurationMin: 20 },
  { name: 'Protez prova', defaultDurationMin: 30 },
  { name: 'Acil', defaultDurationMin: 30 },
];

export async function seed(db: ReturnType<typeof drizzle<typeof schema>>): Promise<void> {
  await db
    .insert(schema.units)
    .values(SEED_UNITS.map((name) => ({ name })))
    .onConflictDoNothing();
  await db.insert(schema.procedureTypes).values(SEED_PROCEDURES).onConflictDoNothing();
}

if (typeof require !== 'undefined' && require.main === module) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  seed(drizzle(pool, { schema }))
    .then(() => console.log('Seed tamam.'))
    .finally(() => pool.end());
}
