import { Shell, Soon } from './components/Shell';
import { Login } from './pages/Login';
import { useRoute, useSession } from './session';

export function App() {
  const { user, ready } = useSession();
  const [route] = useRoute('pano');

  if (!ready) return null;
  if (!user) return <Login />;

  return (
    <Shell route={route}>
      <Soon item={route} />
    </Shell>
  );
}
