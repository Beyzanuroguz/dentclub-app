import { useState } from 'react';
import { Shell, Soon } from './components/Shell';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { useRoute, useSession } from './session';

export function App() {
  const { user, ready } = useSession();
  const [route, go] = useRoute('pano');
  const [, setNewOpen] = useState(false);

  if (!ready) return null;
  if (!user) return <Login />;

  const openNew = () => {
    // Yeni randevu formu DENT-34 ile takvim ekranında açılır
    go('takvim');
    setNewOpen(true);
  };

  return (
    <Shell route={route}>
      {route === 'pano' ? <Dashboard onNew={openNew} /> : <Soon item={route} />}
    </Shell>
  );
}
