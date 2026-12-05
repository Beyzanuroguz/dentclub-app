import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, RequirePermission } from '../auth/decorators';
import { clinicToday } from '../common/clinic-time';
import { ZodPipe } from '../common/zod.pipe';
import {
  AppointmentsService,
  createAppointmentSchema,
  statusChangeSchema,
  type CreateAppointmentInput,
  type StatusChangeInput,
} from './appointments.service';

@Controller()
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @RequirePermission('randevu:oku')
  @Get('appointments')
  list(@Query('date') date: string | undefined, @CurrentUser() user: AuthUser) {
    return this.appointments.listDay(date ?? clinicToday(), user.id);
  }

  @RequirePermission('randevu:yaz')
  @Post('appointments')
  create(@Body(new ZodPipe(createAppointmentSchema)) body: CreateAppointmentInput, @CurrentUser() user: AuthUser) {
    return this.appointments.create(body, user.id);
  }

  @RequirePermission('randevu:yaz')
  @Patch('appointments/:id/status')
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(statusChangeSchema)) body: StatusChangeInput,
    @CurrentUser() user: AuthUser,
  ) {
    return this.appointments.changeStatus(id, body, user.id);
  }

  /** G-02 günlük pano. */
  @RequirePermission('randevu:oku')
  @Get('dashboard/today')
  today(@CurrentUser() user: AuthUser) {
    return this.appointments.today(user.id);
  }
}
