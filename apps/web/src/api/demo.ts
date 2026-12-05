/**
 * Önizleme modu (VITE_DEMO=1): API olmadan, tarayıcıda örnek verilerle çalışır.
 * İş kuralları gerçek API ile aynıdır (vardiya, çakışma, durum akışı, mükerrer hasta).
 * Bütün isimler ve kayıtlar örnektir.
 */
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TRANSITIONS,
  ROLE_PERMISSIONS,
  type AppointmentStatus,
  type AppointmentView,
  type DashboardToday,
  type MetaView,
  type PatientSummary,
  type ReportSummary,
  type Role,
} from '@dentclub/shared';
import { addDays, at, clinicDate, minutesOfDay, toMin, weekday } from '../format';

const WD = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
import { type Api, ApiError, type NewAppointment, type SessionUser } from './types';

export const DEMO_USERS: { email: string; fullName: string; role: Role; label: string }[] = [
  { email: 'bersu@demo', fullName: 'Dt. Bersu Leylek', role: 'YONETICI', label: 'Yönetici hekim' },
  { email: 'nazli@demo', fullName: 'Dt. Nazlı Alpdoğan', role: 'HEKIM', label: 'Hekim' },
  { email: 'gece@demo', fullName: 'Dt. Gece', role: 'GECE_HEKIMI', label: 'Gece hekimi' },
  { email: 'asistan@demo', fullName: 'Selin Koç', role: 'ASISTAN', label: 'Asistan' },
];

const uid = () => Math.random().toString(36).slice(2, 10);
const sleep = (ms = 150) => new Promise((r) => setTimeout(r, ms));

const units = ['Ünit 1', 'Ünit 2', 'Ünit 3'].map((name, i) => ({ id: `u${i + 1}`, name }));
const procs = [
  ['Muayene', 20], ['Dolgu', 45], ['Kanal tedavisi', 60], ['Diş taşı temizliği', 30], ['Çekim', 30],
  ['İmplant', 90], ['İmplant kontrol / dikiş alma', 20], ['Ortodonti kontrol', 20], ['Protez prova', 30], ['Acil', 30],
].map(([name, d], i) => ({ id: `p${i}`, name: name as string, defaultDurationMin: d as number }));
const P = (name: string) => procs.find((p) => p.name === name)!;

const day = (from: number, to: number, s: string, e: string) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ weekday: from + i, startsAt: s, endsAt: e }));
const doctors: MetaView['doctors'] = [
  { id: 'd1', name: 'Dt. Bersu Leylek', role: 'YONETICI', shifts: day(1, 6, '09:00', '18:00') },
  { id: 'd2', name: 'Dt. Nazlı Alpdoğan', role: 'HEKIM', shifts: day(1, 6, '09:00', '18:00') },
  { id: 'd3', name: 'Dt. Gece', role: 'GECE_HEKIMI', shifts: day(1, 7, '18:00', '00:00') },
];

interface DemoPatient extends PatientSummary { source: string }
const names = [
  'Ayşe Yılmaz', 'Mehmet Kaya', 'Zeynep Çelik', 'Ahmet Şahin', 'Elif Arslan', 'Mustafa Doğan', 'Fatma Kılıç',
  'Emre Aslan', 'Hatice Öztürk', 'Burak Yıldız', 'Merve Aydın', 'Can Polat', 'Derya Kurt', 'Oğuz Erdem',
  'Selin Güneş', 'Deniz Acar', 'Kübra Tekin', 'Serkan Uysal',
];
const patients: DemoPatient[] = names.map((n, i) => {
  const [firstName, lastName] = n.split(' ');
  return {
    id: `h${i}`, firstName, lastName, phone: `53${String(21000000 + i * 137731).padStart(8, '0')}`,
    nationalId: null, noShowCount: i === 5 ? 2 : 0, source: 'KAPIDAN',
  };
});

interface Row { id: string; patientId: string; doctorId: string; unitId: string | null; procedureId: string | null; startsAt: string; endsAt: string; status: AppointmentStatus; isEmergency: boolean; note: string | null }
let rows: Row[] = [];

function seedDay(date: string, now: Date) {
  const plan: [string, string, string, string | null, number][] = [
    ['d1', '09:30', 'Muayene', 'u1', 0], ['d1', '10:00', 'Kanal tedavisi', 'u1', 1], ['d1', '11:15', 'Dolgu', 'u1', 2],
    ['d1', '13:30', 'İmplant', 'u1', 3], ['d1', '15:30', 'İmplant kontrol / dikiş alma', 'u1', 4], ['d1', '16:00', 'Muayene', 'u1', 5],
    ['d2', '09:00', 'Diş taşı temizliği', 'u2', 6], ['d2', '10:00', 'Ortodonti kontrol', 'u2', 7], ['d2', '10:30', 'Çekim', 'u2', 8],
    ['d2', '14:00', 'Protez prova', 'u2', 9], ['d2', '15:00', 'Dolgu', 'u2', 10], ['d2', '16:30', 'Muayene', 'u3', 11],
    ['d3', '18:30', 'Muayene', 'u3', 12], ['d3', '19:00', 'Dolgu', 'u3', 13], ['d3', '20:00', 'Kanal tedavisi', 'u3', 14],
    ['d3', '21:30', 'Diş taşı temizliği', 'u1', 15], ['d3', '22:30', 'Muayene', 'u1', 16],
  ];
  const wd = weekday(date);
  const nowMs = now.getTime();
  let gelmedi = false;
  let geldi = false;
  for (const [doctorId, time, proc, unitId, pi] of plan) {
    if (!doctors.find((d) => d.id === doctorId)!.shifts.some((s) => s.weekday === wd)) continue;
    // Örnek veride günler birbirinin aynısı olmasın
    if (date !== clinicDate() && (pi * 7 + wd * 3) % 5 === 0) continue;
    const startsAt = at(date, time);
    const endsAt = new Date(new Date(startsAt).getTime() + P(proc).defaultDurationMin * 60_000).toISOString();
    const s = new Date(startsAt).getTime();
    const e = new Date(endsAt).getTime();
    let status: AppointmentStatus = pi % 3 === 0 ? 'ONAYLANDI' : 'PLANLANDI';
    if (e <= nowMs) {
      status = !gelmedi && pi === 5 ? 'GELMEDI' : 'TAMAMLANDI';
      if (status === 'GELMEDI') gelmedi = true;
    } else if (s <= nowMs) status = 'ODADA';
    else if (!geldi && s - nowMs < 45 * 60_000) { status = 'GELDI'; geldi = true; }
    rows.push({ id: uid(), patientId: `h${pi}`, doctorId, unitId, procedureId: P(proc).id, startsAt: new Date(startsAt).toISOString(), endsAt, status, isEmergency: false, note: null });
  }
}

const seeded = new Set<string>();
function ensureDay(date: string) {
  if (seeded.has(date)) return;
  seeded.add(date);
  const today = clinicDate();
  if (date < today) return seedDay(date, new Date(at(date, '23:59')));
  if (date === today) return seedDay(date, new Date());
  if (date <= addDays(today, 7)) seedDay(date, new Date(at(date, '00:00')));
}

function view(r: Row): AppointmentView {
  const p = patients.find((x) => x.id === r.patientId)!;
  const d = doctors.find((x) => x.id === r.doctorId)!;
  const u = units.find((x) => x.id === r.unitId);
  const pr = procs.find((x) => x.id === r.procedureId);
  return {
    id: r.id, startsAt: r.startsAt, endsAt: r.endsAt, status: r.status, isEmergency: r.isEmergency, note: r.note,
    patient: { id: p.id, name: `${p.firstName} ${p.lastName}`, phone: p.phone, noShowCount: p.noShowCount },
    doctor: { id: d.id, name: d.name },
    unit: u ? { id: u.id, name: u.name } : null,
    procedure: pr ? { id: pr.id, name: pr.name } : null,
  };
}

let session: SessionUser | null = null;

export const demoApi: Api = {
  async login(email) {
    await sleep();
    const u = DEMO_USERS.find((x) => x.email === email.trim().toLowerCase());
    if (!u) throw new ApiError(401, 'E-posta ya da şifre hatalı.');
    const doc = doctors.find((d) => d.name === u.fullName);
    session = { id: doc?.id ?? u.email, fullName: u.fullName, role: u.role, permissions: ROLE_PERMISSIONS[u.role] };
    return session;
  },
  async restore() {
    return session;
  },
  logout() {
    session = null;
  },
  async meta() {
    await sleep(60);
    return { units, doctors, procedureTypes: procs };
  },
  async listDay(date) {
    await sleep();
    ensureDay(date);
    return rows.filter((r) => clinicDate(new Date(r.startsAt)) === date).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(view);
  },
  async today() {
    const date = clinicDate();
    const list = await demoApi.listDay(date);
    const counts = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0])) as DashboardToday['counts'];
    for (const a of list) counts[a.status]++;
    counts.total = list.length;
    const nowIso = new Date().toISOString();
    return {
      date,
      counts,
      units: units.map((u) => {
        const a = list.find((x) => x.unit?.id === u.id && x.status === 'ODADA');
        return { id: u.id, name: u.name, busyWith: a?.patient.name ?? null, until: a?.endsAt ?? null };
      }),
      upcoming: list.filter((a) => (a.status === 'PLANLANDI' || a.status === 'ONAYLANDI') && a.endsAt > nowIso).slice(0, 8),
      waiting: list.filter((a) => a.status === 'GELDI'),
    };
  },
  async createAppointment(input: NewAppointment) {
    await sleep();
    const start = new Date(input.startsAt);
    const dur = input.durationMin ?? procs.find((p) => p.id === input.procedureTypeId)?.defaultDurationMin ?? 60;
    const end = new Date(start.getTime() + dur * 60_000);
    if (!input.isEmergency) {
      const date = clinicDate(start);
      const s = minutesOfDay(start.toISOString());
      const e = s + dur;
      const doc = doctors.find((d) => d.id === input.doctorId)!;
      const inShift = doc.shifts.some((x) => x.weekday === weekday(date) && toMin(x.startsAt) <= s && toMin(x.endsAt) >= e);
      if (!inShift) throw new ApiError(400, 'Seçilen saat hekimin vardiyası dışında.');
      const live = rows.filter((r) => r.status !== 'IPTAL' && r.status !== 'GELMEDI' && new Date(r.startsAt) < end && new Date(r.endsAt) > start);
      if (live.some((r) => r.doctorId === input.doctorId)) throw new ApiError(409, 'Hekimin bu saatte başka randevusu var.');
      if (input.unitId && live.some((r) => r.unitId === input.unitId)) throw new ApiError(409, 'Ünit bu saatte dolu.');
    }
    const r: Row = {
      id: uid(), patientId: input.patientId, doctorId: input.doctorId, unitId: input.unitId ?? null,
      procedureId: input.procedureTypeId ?? null, startsAt: start.toISOString(), endsAt: end.toISOString(),
      status: 'PLANLANDI', isEmergency: input.isEmergency, note: input.note || null,
    };
    rows.push(r);
    return view(r);
  },
  async changeStatus(id, status, cancelReason) {
    await sleep(80);
    const r = rows.find((x) => x.id === id);
    if (!r) throw new ApiError(404, 'Randevu bulunamadı.');
    if (!APPOINTMENT_TRANSITIONS[r.status].includes(status)) throw new ApiError(400, 'Bu durum değişikliği yapılamaz.');
    if (status === 'IPTAL' && !cancelReason) throw new ApiError(400, 'İptal nedeni yazılmalı.');
    r.status = status;
    if (status === 'GELMEDI') patients.find((p) => p.id === r.patientId)!.noShowCount++;
    return view(r);
  },
  async searchPatients(q) {
    await sleep(80);
    const t = q.trim().toLocaleLowerCase('tr');
    if (t.length < 2) return [];
    const digits = t.replace(/\D/g, '');
    return patients
      .filter((p) =>
        digits.length >= 3
          ? p.phone.includes(digits)
          : t.split(/\s+/).every((w) => `${p.firstName} ${p.lastName}`.toLocaleLowerCase('tr').includes(w)),
      )
      .slice(0, 10);
  },
  async quickPatient(input) {
    await sleep();
    const fields: { field: string; message: string }[] = [];
    const ph = input.phone.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '');
    if (!input.firstName.trim()) fields.push({ field: 'firstName', message: 'Ad gerekli' });
    if (!input.lastName.trim()) fields.push({ field: 'lastName', message: 'Soyad gerekli' });
    if (ph.length !== 10) fields.push({ field: 'phone', message: 'Telefon 10 haneli olmalı (5XX XXX XX XX)' });
    if (input.nationalId && !/^\d{11}$/.test(input.nationalId)) fields.push({ field: 'nationalId', message: 'TC kimlik no 11 haneli olmalı' });
    if (!input.source) fields.push({ field: 'source', message: 'Hastanın kliniği nereden duyduğu seçilmeli' });
    if (fields.length) throw new ApiError(400, 'Girilen bilgiler geçersiz.', fields);
    const dupe = patients.find(
      (p) => (input.nationalId && p.nationalId === input.nationalId) || (p.phone === ph && p.lastName.toLocaleLowerCase('tr') === input.lastName.trim().toLocaleLowerCase('tr')),
    );
    if (dupe) throw new ApiError(409, 'Bu hasta zaten kayıtlı.', [], dupe);
    const p: DemoPatient = { id: uid(), firstName: input.firstName.trim(), lastName: input.lastName.trim(), phone: ph, nationalId: input.nationalId || null, noShowCount: 0, source: input.source };
    patients.push(p);
    return p;
  },
  async reports(period) {
    await sleep(120);
    const today = clinicDate();
    const mon = addDays(today, 1 - weekday(today));
    let buckets: { start: string; end: string; label: string }[];
    if (period === 'week') buckets = WD.map((label, i) => ({ start: addDays(mon, i), end: addDays(mon, i + 1), label }));
    else if (period === 'month') {
      buckets = [];
      for (let d = `${today.slice(0, 8)}01`; d.slice(0, 7) === today.slice(0, 7); d = addDays(d, 1)) buckets.push({ start: d, end: addDays(d, 1), label: String(Number(d.slice(8))) });
    } else buckets = Array.from({ length: 13 }, (_, i) => { const st = addDays(mon, (i - 12) * 7); return { start: st, end: addDays(st, 7), label: `${Number(st.slice(8))}.${Number(st.slice(5, 7))}` }; });
    const days: string[] = [];
    for (let d = buckets[0].start; d < buckets[buckets.length - 1].end; d = addDays(d, 1)) { days.push(d); ensureDay(d); }
    const live = rows.filter((r) => r.status !== 'IPTAL' && days.includes(clinicDate(new Date(r.startsAt))));
    const scale = period === 'week' ? 1 : period === 'month' ? 4 : 12;
    const base: [ReportSummary['sources'][number]['source'], number][] = [['KAPIDAN', 6], ['TAVSIYE', 4], ['INSTAGRAM', 3], ['TELEFON', 2], ['WHATSAPP', 1], ['WEB', 1]];
    const sources = base.map(([source, n]) => ({ source, count: n * scale }));
    const rates = [22, 19, 24, 18, 20, 16, 15, 12];
    return {
      period,
      from: at(buckets[0].start, '00:00'),
      to: at(buckets[buckets.length - 1].end, '00:00'),
      buckets: buckets.map((b) => ({ start: b.start, label: b.label, count: live.filter((r) => { const d = clinicDate(new Date(r.startsAt)); return d >= b.start && d < b.end; }).length, isCurrent: today >= b.start && today < b.end })),
      total: live.length,
      previousTotal: Math.round(live.length * 0.93),
      sources,
      newPatients: sources.reduce((n, x) => n + x.count, 0),
      noShow: rates.map((rate, i) => ({ weekStart: addDays(mon, (i - 7) * 7), rate })),
      doctors: doctors.filter((d) => session?.role !== 'GECE_HEKIMI' || d.id === session.id).map((d) => {
        const mine = live.filter((r) => r.doctorId === d.id);
        const shiftMin = days.reduce((n, day) => n + d.shifts.filter((x) => x.weekday === weekday(day)).reduce((m, x) => m + toMin(x.endsAt) - toMin(x.startsAt), 0), 0);
        const booked = mine.reduce((n, r) => n + (new Date(r.endsAt).getTime() - new Date(r.startsAt).getTime()) / 60000, 0);
        return { id: d.id, name: d.name, appointments: mine.length, occupancy: shiftMin ? Math.min(100, Math.round((booked / shiftMin) * 100)) : null };
      }).sort((a, b) => b.appointments - a.appointments),
    };
  },
};
