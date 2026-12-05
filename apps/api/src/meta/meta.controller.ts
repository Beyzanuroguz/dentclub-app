import { Controller, Get, Inject } from '@nestjs/common';
import type { MetaView } from '@dentclub/shared';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { RequirePermission } from '../auth/decorators';
import { Database, DB } from '../db/db.module';
import { procedureTypes, shifts, units, users } from '../db/schema';

/** Formlarda kullanılan sabit listeler: ünitler, hekimler, işlem tipleri. */
@Controller('meta')
export class MetaController {
  constructor(@Inject(DB) private readonly db: Database) {}

  @RequirePermission('randevu:oku')
  @Get()
  async get(): Promise<MetaView> {
    const [u, d, p, s] = await Promise.all([
      this.db.select({ id: units.id, name: units.name }).from(units).where(eq(units.active, true)).orderBy(asc(units.name)),
      this.db
        .select({ id: users.id, name: users.fullName, role: users.role })
        .from(users)
        .where(and(eq(users.active, true), inArray(users.role, ['HEKIM', 'GECE_HEKIMI'])))
        .orderBy(asc(users.fullName)),
      this.db
        .select({ id: procedureTypes.id, name: procedureTypes.name, defaultDurationMin: procedureTypes.defaultDurationMin })
        .from(procedureTypes)
        .where(eq(procedureTypes.active, true))
        .orderBy(asc(procedureTypes.name)),
      this.db.select().from(shifts).orderBy(asc(shifts.weekday), asc(shifts.startsAt)),
    ]);
    const doctors = d.map((doc) => ({
      ...doc,
      shifts: s
        .filter((x) => x.userId === doc.id)
        .map((x) => ({ weekday: x.weekday, startsAt: x.startsAt.slice(0, 5), endsAt: x.endsAt.slice(0, 5) })),
    }));
    return { units: u, doctors: doctors as MetaView['doctors'], procedureTypes: p };
  }
}
