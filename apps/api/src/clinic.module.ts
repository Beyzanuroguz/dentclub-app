import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments/appointments.controller';
import { AppointmentsService } from './appointments/appointments.service';
import { AccessLogService } from './common/access-log.service';
import { MetaController } from './meta/meta.controller';
import { PatientsController } from './patients/patients.controller';
import { PatientsService } from './patients/patients.service';

/** Klinik iş modülleri: meta listeler, hasta, randevu, pano. */
@Module({
  controllers: [MetaController, PatientsController, AppointmentsController],
  providers: [AccessLogService, PatientsService, AppointmentsService],
})
export class ClinicModule {}
