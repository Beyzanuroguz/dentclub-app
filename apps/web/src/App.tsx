import type { MetaView } from '@dentclub/shared';
import { useEffect, useState } from 'react';
import { api } from './api';
import { Shell, Soon } from './components/Shell';
import { clinicDate } from './format';
import { Calendar } from './pages/Calendar';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { useRoute, useSession } from './session';

export function App() {
  const { user, ready } = useSession();
  const [route, go] = useRoute('pano');
  const [meta, setMeta] = useState<MetaView | null>(null);
  const [date, setDate] = useState(clinicDate);
  const [version] = useState(0);

  useEffect(() => {
    if (user) api.meta().then(setMeta, () => setMeta(null));
  }, [user]);

  if (!ready) return null;
  if (!user) return <Login />;

  // Yeni randevu formu DENT-34 ile eklenecek
  const openNew = () => go('takvim');

  return (
    <Shell route={route}>
      {route === 'pano' && <Dashboard onNew={openNew} />}
      {route === 'takvim' && (
        <Calendar date={date} onDate={setDate} meta={meta} version={version} onSlot={() => undefined} onNew={openNew} />
      )}
      {route !== 'pano' && route !== 'takvim' && <Soon item={route} />}
    </Shell>
  );
}
