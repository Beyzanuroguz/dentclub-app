import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { PATIENT_SOURCES, type PatientSummary } from '@dentclub/shared';
import { and, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { AccessLogService } from '../common/access-log.service';
import { Database, DB } from '../db/db.module';
import { appointments, patients } from '../db/schema';

export const quickPatientSchema = z.object({
  firstName: z.string().trim().min(1, 'Ad gerekli'),
  lastName: z.string().trim().min(1, 'Soyad gerekli'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, ''))
    .pipe(z.string().length(10, 'Telefon 10 haneli olmalı (5XX XXX XX XX)')),
  nationalId: z
    .string()
    .trim()
    .regex(/^\d{11}$/, 'TC kimlik no 11 haneli olmalı')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  source: z.enum(PATIENT_SOURCES, { message: 'Hastanın kliniği nereden duyduğu seçilmeli' }),
  referredBy: z.string().trim().optional(),
});
export type QuickPatientInput = z.infer<typeof quickPatientSchema>;

const noShowCount = sql<number>`(
  select count(*)::int from ${appointments}
  where ${appointments.patientId} = ${patients.id} and ${appointments.status} = 'GELMEDI'
)`;

@Injectable()
export class PatientsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly accessLog: AccessLogService,
  ) {}

  /** Ad, soyad, telefon ya da TC ile arama. En fazla 10 sonuç. */
  async search(q: string, userId: string): Promise<PatientSummary[]> {
    const term = q.trim();
    if (term.length < 2) return [];
    const digits = term.replace(/\D/g, '');
    const words = term.split(/\s+/).filter(Boolean);
    const nameMatch = and(
      ...words.map((w) => or(ilike(patients.firstName, `%${w}%`), ilike(patients.lastName, `%${w}%`))),
    );
    const rows = await this.db
      .select({
        id: patients.id,
        firstName: patients.firstName,
        lastName: patients.lastName,
        phone: patients.phone,
        nationalId: patients.nationalId,
        noShowCount,
      })
      .from(patients)
      .where(
        digits.length >= 3
          ? or(ilike(patients.phone, `%${digits}%`), ilike(patients.nationalId, `${digits}%`))
          : nameMatch,
      )
      .limit(10);
    await this.accessLog.log({ userId, action: 'hasta:ara', detail: `${rows.length} sonuç` });
    return rows;
  }

  /** Randevu ekranından hızlı kayıt. Aynı TC ya da telefonla kayıt varsa 409 ile mevcut kaydı döner. */
  async quickCreate(input: QuickPatientInput, userId: string): Promise<PatientSummary> {
    const dupes = await this.db
      .select({ id: patients.id, firstName: patients.firstName, lastName: patients.lastName, phone: patients.phone, nationalId: patients.nationalId, noShowCount })
      .from(patients)
      .where(
        or(
          input.nationalId ? eq(patients.nationalId, input.nationalId) : undefined,
          and(eq(patients.phone, input.phone), ilike(patients.lastName, input.lastName)),
        ),
      )
      .limit(1);
    if (dupes.length) {
      throw new ConflictException({ message: 'Bu hasta zaten kayıtlı.', existing: dupes[0] });
    }
    const [p] = await this.db
      .insert(patients)
      .values({
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        nationalId: input.nationalId ?? null,
        source: input.source,
        referredBy: input.referredBy || null,
      })
      .returning();
    await this.accessLog.log({ userId, patientId: p.id, action: 'hasta:olustur' });
    return { id: p.id, firstName: p.firstName, lastName: p.lastName, phone: p.phone, nationalId: p.nationalId, noShowCount: 0 };
  }
}
