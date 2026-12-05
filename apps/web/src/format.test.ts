import { describe, expect, it } from 'vitest';
import { addDays, at, fromMin, hm, minutesOfDay, toMin, weekday } from './format';

describe('klinik saati yardımcıları', () => {
  it('saatler İstanbul saatiyle gösterilir', () => {
    expect(hm('2027-01-04T07:30:00Z')).toBe('10:30');
    expect(minutesOfDay(at('2027-01-04', '18:45'))).toBe(18 * 60 + 45);
  });

  it('gün ekleme ay ve yıl sınırını geçer', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('hafta günü: Pazartesi 1, Pazar 7', () => {
    expect(weekday('2027-01-04')).toBe(1);
    expect(weekday('2027-01-10')).toBe(7);
  });

  it("vardiya sonu '00:00' gece yarısı (24:00) sayılır", () => {
    expect(toMin('00:00')).toBe(24 * 60);
    expect(toMin('18:30')).toBe(1110);
    expect(fromMin(9 * 60 + 15)).toBe('09:15');
  });
});
