import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments/appointments.controller';
import { AppointmentsService } from './appointments/appointments.service';
import { AccessLogService } from './common/access-log.service';
import { MetaController } from './meta/meta.controller';
import { PatientsController } from './patients/patients.controller';
import { PatientsService } from './patients/patients.service';
import { ReportsController } from './reports/reports.controller';
import { ReportsService } from './reports/reports.service';

/** Klinik iş modülleri: meta listeler, hasta, randevu, pano, raporlar. */
@Module({
  controllers: [MetaController, PatientsController, AppointmentsController, ReportsController],
  providers: [AccessLogService, PatientsService, AppointmentsService, ReportsService],
})
export class ClinicModule {}
