/**
 * Klinik saati: Europe/Istanbul. Türkiye 2016'dan beri yaz saati uygulamıyor (sabit UTC+3).
 */
export const CLINIC_OFFSET = '+03:00';
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** 'YYYY-MM-DD' gününün klinik saatine göre başlangıç ve bitişi. */
export function clinicDayRange(date: string): { from: Date; to: Date } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Tarih YYYY-MM-DD biçiminde olmalı.');
  const from = new Date(`${date}T00:00:00${CLINIC_OFFSET}`);
  return { from, to: new Date(from.getTime() + 24 * 60 * 60 * 1000) };
}

/** Bir anın klinik saatine göre gün (1=Pzt…7=Paz) ve 'HH:MM:SS' karşılığı. */
export function toClinicLocal(at: Date): { weekday: number; time: string; date: string } {
  const local = new Date(at.getTime() + OFFSET_MS);
  const iso = local.toISOString();
  const day = local.getUTCDay();
  return { weekday: day === 0 ? 7 : day, time: iso.slice(11, 19), date: iso.slice(0, 10) };
}

/** Bugünün klinik tarihi ('YYYY-MM-DD'). */
export function clinicToday(now = new Date()): string {
  return toClinicLocal(now).date;
}
