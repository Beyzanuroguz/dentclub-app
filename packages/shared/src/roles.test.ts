import { describe, expect, it } from 'vitest';
import { hasPermission, PERMISSIONS, ROLE_PERMISSIONS } from './roles';

describe('rol yetkileri', () => {
  it('yönetici her yetkiye sahip', () => {
    for (const p of PERMISSIONS) expect(hasPermission('YONETICI', p)).toBe(true);
  });

  it('hakediş yalnız hekimlere ve yöneticiye görünür', () => {
    expect(hasPermission('HEKIM', 'hakedis:oku')).toBe(true);
    expect(hasPermission('ASISTAN', 'hakedis:oku')).toBe(false);
    expect(hasPermission('HASTA', 'hakedis:oku')).toBe(false);
  });

  it('memnuniyet notu yalnız hekimde', () => {
    expect(hasPermission('ASISTAN', 'memnuniyet:oku')).toBe(false);
  });

  it('hasta fiyat göremez', () => {
    expect(hasPermission('HASTA', 'fiyat:oku')).toBe(false);
  });

  it('gece hekimi diğer hekimlerin rakamlarını göremez', () => {
    expect(hasPermission('GECE_HEKIMI', 'rapor:tum-hekimler')).toBe(false);
  });

  it('kurum anlaşmaları yalnız yöneticide', () => {
    const sahipler = Object.entries(ROLE_PERMISSIONS)
      .filter(([, ps]) => ps.includes('kurum:oku'))
      .map(([r]) => r);
    expect(sahipler).toEqual(['YONETICI']);
  });
});
