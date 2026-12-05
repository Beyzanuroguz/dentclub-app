import type { AppointmentStatus, DashboardToday } from '@dentclub/shared';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { AppointmentRow } from '../components/AppointmentRow';
import { Reports } from '../components/Reports';
import { hm, longDay } from '../format';
import { useSession } from '../session';
import './dashboard.css';

const STATS: { key: AppointmentStatus | 'total'; label: string }[] = [
  { key: 'total', label: 'Randevu' },
  { key: 'GELDI', label: 'Bekliyor' },
  { key: 'ODADA', label: 'Odada' },
  { key: 'TAMAMLANDI', label: 'Tamamlandı' },
  { key: 'GELMEDI', label: 'Gelmedi' },
];

export function Dashboard({ onNew }: { onNew(): void }) {
  const { can } = useSession();
  const [data, setData] = useState<DashboardToday | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api.today().then(setData, (e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  async function move(id: string, status: AppointmentStatus) {
    setBusy(id);
    try {
      await api.changeStatus(id, status);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const write = can('randevu:yaz');

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Bugün</h1>
          <p className="muted">{data ? longDay(data.date) : ' '}</p>
        </div>
        {write && <button className="btn primary" onClick={onNew}>+ Yeni randevu</button>}
      </header>

      {error && <div className="alert" role="alert">{error}</div>}

      <div className="stats">
        {STATS.map((s) => (
          <div key={s.key} className={`stat ${s.key !== 'total' ? `st-${s.key}` : ''}`}>
            <b>{data ? data.counts[s.key] : '–'}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {can('rapor:oku') && <Reports />}

      <div className="dash">
        <div className="dash-main">
          <section className="card">
            <h2>Bekleme salonu</h2>
            {data && !data.waiting.length && <p className="empty">Bekleyen hasta yok.</p>}
            <ul className="appts">
              {data?.waiting.map((a) => (
                <AppointmentRow
                  key={a.id}
                  a={a}
                  actions={write && <button className="btn small primary" disabled={busy === a.id} onClick={() => move(a.id, 'ODADA')}>Odaya al</button>}
                />
              ))}
            </ul>
          </section>

          <section className="card">
            <h2>Sıradaki randevular</h2>
            {data && !data.upcoming.length && <p className="empty">Bugün için bekleyen randevu kalmadı.</p>}
            <ul className="appts">
              {data?.upcoming.map((a) => (
                <AppointmentRow
                  key={a.id}
                  a={a}
                  actions={
                    write && (
                      <>
                        <button className="btn small" disabled={busy === a.id} onClick={() => move(a.id, 'GELDI')}>Geldi</button>
                        <button className="btn small danger" disabled={busy === a.id} onClick={() => move(a.id, 'GELMEDI')}>Gelmedi</button>
                      </>
                    )
                  }
                />
              ))}
            </ul>
          </section>
        </div>

        <section className="card units">
          <h2>Ünitler</h2>
          {data?.units.map((u) => (
            <div key={u.id} className={`unit ${u.busyWith ? 'busy' : ''}`}>
              <div className="chair" aria-hidden="true">
                <svg viewBox="0 0 48 48"><path d="M10 30h22l6-10h4l-6 14H12zm4-18h8v14h-8zm-4 24h30v4H10z" fill="currentColor" /></svg>
              </div>
              <div>
                <strong>{u.name}</strong>
                <small>{u.busyWith ? `${u.busyWith} · ${hm(u.until!)}'e kadar` : 'Boş'}</small>
              </div>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}
