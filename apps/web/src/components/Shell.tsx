import type { Permission, Role } from '@dentclub/shared';
import type { ReactNode } from 'react';
import { IS_DEMO } from '../api';
import { useSession } from '../session';
import './shell.css';

const ROLE_LABELS: Record<Role, string> = {
  YONETICI: 'Yönetici',
  HEKIM: 'Hekim',
  GECE_HEKIMI: 'Gece hekimi',
  ASISTAN: 'Asistan',
  HASTA: 'Hasta',
};

interface NavItem {
  route: string;
  label: string;
  icon: string;
  perm: Permission;
  /** Henüz yapılmamış ekranlar: Jira görevi */
  soon?: string;
}

const NAV: NavItem[] = [
  { route: 'pano', label: 'Bugün', icon: 'M4 13h6V4H4zm0 7h6v-5H4zm10 0h6v-9h-6zm0-16v5h6V4z', perm: 'randevu:oku' },
  { route: 'takvim', label: 'Takvim', icon: 'M7 2v2H4v18h16V4h-3V2h-2v2H9V2zm-1 8h12v10H6z', perm: 'randevu:oku' },
  { route: 'hastalar', label: 'Hastalar', icon: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10m0 2c-4 0-9 2-9 5v3h18v-3c0-3-5-5-9-5', perm: 'hasta:oku', soon: 'DENT-6' },
  { route: 'planlar', label: 'Tedavi planları', icon: 'M5 3h10l4 4v14H5zm2 6h10v2H7zm0 4h10v2H7zm0 4h6v2H7z', perm: 'plan:oku', soon: 'DENT-9' },
  { route: 'lab', label: 'Laboratuvar', icon: 'M9 2h6v2h-1v5l6 11v2H4v-2l6-11V4H9z', perm: 'lab:yaz', soon: 'DENT-15' },
  { route: 'odemeler', label: 'Ödemeler', icon: 'M2 6h20v12H2zm2 2v2h16V8zm0 6v2h6v-2z', perm: 'odeme:oku', soon: 'DENT-16' },
  { route: 'stok', label: 'Stok', icon: 'M3 7l9-5 9 5v10l-9 5-9-5zm9 2L6 6v9l6 3z', perm: 'stok:yaz', soon: 'DENT-18' },
  { route: 'raporlar', label: 'Raporlar', icon: 'M4 20V10h3v10zm6 0V4h3v16zm6 0v-7h3v7z', perm: 'rapor:oku', soon: 'DENT-19' },
  { route: 'ayarlar', label: 'Ayarlar', icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m9 5v-2l-2.4-.6-.7-1.7 1.3-2.1-1.4-1.4-2.1 1.3-1.7-.7L13 3h-2l-.6 2.4-1.7.7-2.1-1.3-1.4 1.4 1.3 2.1-.7 1.7L3 11v2l2.4.6.7 1.7-1.3 2.1 1.4 1.4 2.1-1.3 1.7.7L11 21h2l.6-2.4 1.7-.7 2.1 1.3 1.4-1.4-1.3-2.1.7-1.7z', perm: 'ayar:yonet', soon: 'DENT-12' },
];

export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const { user, logout, can } = useSession();
  if (!user) return null;
  const items = NAV.filter((n) => can(n.perm));

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c-1.6-1.2-4-1.6-5.5-.4-2 1.5-1.6 4.6-.7 7.1.7 2 1 3.9 1.5 6.1.3 1.6.9 2.5 1.8 2.5 1 0 1.2-1.6 1.5-3.4.3-1.6.7-2.5 1.4-2.5s1.1.9 1.4 2.5c.3 1.8.5 3.4 1.5 3.4.9 0 1.5-.9 1.8-2.5.5-2.2.8-4.1 1.5-6.1.9-2.5 1.3-5.6-.7-7.1C16 2.4 13.6 2.8 12 4z" fill="currentColor" /></svg>
          <span>Dentclub</span>
        </div>
        <nav>
          {items.map((n) => (
            <a key={n.route} href={`#${n.route}`} className={route === n.route ? 'on' : ''} aria-current={route === n.route ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.icon} fill="currentColor" /></svg>
              <span>{n.label}</span>
              {n.soon && <em title={`Jira ${n.soon}`}>yakında</em>}
            </a>
          ))}
        </nav>
        <div className="me">
          <div>
            <strong>{user.fullName}</strong>
            <small>{ROLE_LABELS[user.role]}</small>
          </div>
          <button className="btn small" onClick={logout}>Çıkış</button>
        </div>
      </aside>
      <div className="main">
        {IS_DEMO && <div className="demo-bar">Önizleme: örnek verilerle çalışıyor, yaptığınız değişiklikler sayfa yenilenince sıfırlanır.</div>}
        {children}
      </div>
    </div>
  );
}

export function Soon({ item }: { item: string }) {
  const n = NAV.find((x) => x.route === item);
  return (
    <section className="soon">
      <h1>{n?.label ?? 'Sayfa bulunamadı'}</h1>
      {n?.soon ? <p className="muted">Bu ekran Jira {n.soon} görevinde geliştirilecek.</p> : <a href="#pano">Bugün ekranına dön</a>}
    </section>
  );
}
