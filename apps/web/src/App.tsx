import type { MetaView } from '@dentclub/shared';
import { useEffect, useState } from 'react';
import { api } from './api';
import { NewAppointmentDialog } from './components/NewAppointmentDialog';
import { Shell, Soon } from './components/Shell';
import { clinicDate } from './format';
import { Calendar } from './pages/Calendar';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { useRoute, useSession } from './session';

interface Draft { date: string; doctorId?: string; time?: string }

export function App() {
  const { user, ready } = useSession();
  const [route, go] = useRoute('pano');
  const [meta, setMeta] = useState<MetaView | null>(null);
  const [date, setDate] = useState(clinicDate);
  const [version, setVersion] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (user) api.meta().then(setMeta, () => setMeta(null));
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!ready) return null;
  if (!user) return <Login />;

  return (
    <Shell route={route}>
      {route === 'pano' && <Dashboard key={version} onNew={() => setDraft({ date: clinicDate() })} />}
      {route === 'takvim' && (
        <Calendar
          date={date}
          onDate={setDate}
          meta={meta}
          version={version}
          onSlot={(doctorId, time) => setDraft({ date, doctorId, time })}
          onNew={() => setDraft({ date })}
        />
      )}
      {route !== 'pano' && route !== 'takvim' && <Soon item={route} />}

      {draft && meta && (
        <NewAppointmentDialog
          meta={meta}
          initial={draft}
          onClose={() => setDraft(null)}
          onCreated={(a) => {
            setDraft(null);
            setVersion((v) => v + 1);
            setToast(`${a.patient.name} için randevu kaydedildi.`);
            const d = clinicDate(new Date(a.startsAt));
            if (route === 'takvim') setDate(d);
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </Shell>
  );
}
