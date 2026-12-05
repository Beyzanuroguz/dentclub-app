/** API ile arayüz arasında paylaşılan tipler ve etiketler. */

export const APPOINTMENT_STATUSES = [
  'PLANLANDI',
  'ONAYLANDI',
  'GELDI',
  'ODADA',
  'TAMAMLANDI',
  'GELMEDI',
  'IPTAL',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  PLANLANDI: 'Planlandı',
  ONAYLANDI: 'Onaylandı',
  GELDI: 'Geldi',
  ODADA: 'Odada',
  TAMAMLANDI: 'Tamamlandı',
  GELMEDI: 'Gelmedi',
  IPTAL: 'İptal',
};

/** Bir durumdan geçilebilecek durumlar. */
export const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  PLANLANDI: ['ONAYLANDI', 'GELDI', 'GELMEDI', 'IPTAL'],
  ONAYLANDI: ['GELDI', 'GELMEDI', 'IPTAL'],
  GELDI: ['ODADA', 'IPTAL'],
  ODADA: ['TAMAMLANDI'],
  TAMAMLANDI: [],
  GELMEDI: ['PLANLANDI'],
  IPTAL: [],
};

export const PATIENT_SOURCES = [
  'KAPIDAN',
  'TAVSIYE',
  'TELEFON',
  'WHATSAPP',
  'INSTAGRAM',
  'WEB',
  'KURUM',
  'DIGER',
] as const;
export type PatientSource = (typeof PATIENT_SOURCES)[number];

export const PATIENT_SOURCE_LABELS: Record<PatientSource, string> = {
  KAPIDAN: 'Kapıdan',
  TAVSIYE: 'Tavsiye',
  TELEFON: 'Telefon',
  WHATSAPP: 'WhatsApp',
  INSTAGRAM: 'Instagram',
  WEB: 'Web sitesi',
  KURUM: 'Anlaşmalı kurum',
  DIGER: 'Diğer',
};

export interface Named {
  id: string;
  name: string;
}

export interface ShiftView {
  /** 1 = Pazartesi … 7 = Pazar */
  weekday: number;
  /** 'HH:MM' */
  startsAt: string;
  /** 'HH:MM'; '00:00' gece yarısı demektir */
  endsAt: string;
}

export interface MetaView {
  units: Named[];
  doctors: (Named & { role: 'YONETICI' | 'HEKIM' | 'GECE_HEKIMI'; shifts: ShiftView[] })[];
  procedureTypes: (Named & { defaultDurationMin: number })[];
}

export interface PatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  nationalId: string | null;
  noShowCount: number;
}

export interface AppointmentView {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  isEmergency: boolean;
  note: string | null;
  patient: { id: string; name: string; phone: string; noShowCount: number };
  doctor: Named;
  unit: Named | null;
  procedure: Named | null;
}

export interface DashboardToday {
  date: string;
  counts: Record<AppointmentStatus, number> & { total: number };
  /** Şu an devam eden randevuya göre ünit durumu. */
  units: { id: string; name: string; busyWith: string | null; until: string | null }[];
  /** Gelmesi beklenen sıradaki randevular. */
  upcoming: AppointmentView[];
  /** Bekleme salonundakiler (GELDI). */
  waiting: AppointmentView[];
}

export const REPORT_PERIODS = ['week', 'month', 'quarter'] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export interface ReportSummary {
  period: ReportPeriod;
  from: string;
  to: string;
  /** Dönemdeki randevular (iptaller hariç); hafta/ay için gün, çeyrek için hafta dilimleri. */
  buckets: { start: string; label: string; count: number; isCurrent: boolean }[];
  total: number;
  previousTotal: number;
  /** Dönemde kaydı açılan hastaların kaynağı, çoktan aza. */
  sources: { source: PatientSource; count: number }[];
  newPatients: number;
  /** Son 8 haftanın gelmeme oranı (%), eskiden yeniye. */
  noShow: { weekStart: string; rate: number | null }[];
  /** Hekim başına randevu ve vardiya doluluğu (%). */
  doctors: { id: string; name: string; appointments: number; occupancy: number | null }[];
}
