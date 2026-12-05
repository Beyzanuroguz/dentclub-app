import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, RequirePermission } from '../auth/decorators';
import { ZodPipe } from '../common/zod.pipe';
import { PatientsService, quickPatientSchema, type QuickPatientInput } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @RequirePermission('hasta:oku')
  @Get()
  search(@Query('q') q: string = '', @CurrentUser() user: AuthUser) {
    return this.patients.search(q, user.id);
  }

  @RequirePermission('hasta:yaz')
  @Post('quick')
  quickCreate(@Body(new ZodPipe(quickPatientSchema)) body: QuickPatientInput, @CurrentUser() user: AuthUser) {
    return this.patients.quickCreate(body, user.id);
  }
}
