import type {
  AppointmentStatus,
  AppointmentView,
  DashboardToday,
  MetaView,
  PatientSource,
  PatientSummary,
  Permission,
  ReportPeriod,
  ReportSummary,
  Role,
} from '@dentclub/shared';

export interface SessionUser {
  id: string;
  fullName: string;
  role: Role;
  permissions: readonly Permission[];
}

export interface NewAppointment {
  patientId: string;
  doctorId: string;
  unitId?: string | null;
  procedureTypeId?: string | null;
  startsAt: string;
  durationMin?: number;
  isEmergency: boolean;
  note?: string;
}

export interface QuickPatient {
  firstName: string;
  lastName: string;
  phone: string;
  nationalId?: string;
  source: PatientSource;
  referredBy?: string;
}

/** API'nin döndürdüğü hata: mesaj, alan hataları ve (409'da) mevcut kayıt. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: { field: string; message: string }[] = [],
    public existing?: PatientSummary,
  ) {
    super(message);
  }
}

/** Gerçek API ile önizleme verisi aynı arayüzü uygular. */
export interface Api {
  login(email: string, password: string): Promise<SessionUser>;
  restore(): Promise<SessionUser | null>;
  logout(): void;
  meta(): Promise<MetaView>;
  today(): Promise<DashboardToday>;
  listDay(date: string): Promise<AppointmentView[]>;
  createAppointment(input: NewAppointment): Promise<AppointmentView>;
  changeStatus(id: string, status: AppointmentStatus, cancelReason?: string): Promise<AppointmentView>;
  searchPatients(q: string): Promise<PatientSummary[]>;
  quickPatient(input: QuickPatient): Promise<PatientSummary>;
  reports(period: ReportPeriod): Promise<ReportSummary>;
}
