import { type FormEvent, useState } from 'react';
import { IS_DEMO } from '../api';
import { DEMO_USERS } from '../api/demo';
import { useSession } from '../session';
import './login.css';

export function Login() {
  const { login } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent, as?: string) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(as ?? email, as ? 'demo' : password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login-art" aria-hidden="true">
        <svg viewBox="0 0 400 400">
          <defs>
            <linearGradient id="tooth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#d6ebef" />
            </linearGradient>
          </defs>
          <circle cx="200" cy="200" r="170" fill="rgb(255 255 255 / 0.08)" />
          <circle cx="200" cy="200" r="120" fill="rgb(255 255 255 / 0.08)" />
          <ellipse cx="200" cy="318" rx="86" ry="12" fill="rgb(0 0 0 / 0.18)" />
          <path
            d="M200 112c-22-16-54-22-74-6-26 20-22 62-10 96 10 28 14 52 20 82 4 22 12 34 24 34 14 0 16-22 20-46 4-22 10-34 20-34s16 12 20 34c4 24 6 46 20 46 12 0 20-12 24-34 6-30 10-54 20-82 12-34 16-76-10-96-20-16-52-10-74 6z"
            fill="url(#tooth)"
          />
          <path d="M148 128c-12 8-16 26-12 44" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.9" />
        </svg>
        <div>
          <h1>Dentclub</h1>
          <p>Randevudan tedavi kapanışına, kliniğin tüm günü tek ekranda.</p>
        </div>
      </section>

      <section className="login-form">
        <form onSubmit={(e) => submit(e)}>
          <h2>Giriş yap</h2>
          {error && <div className="alert" role="alert">{error}</div>}
          <div className="field">
            <label htmlFor="email">E-posta</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Şifre</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn primary" disabled={busy}>{busy ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
        </form>

        {IS_DEMO && (
          <div className="demo-users">
            <p><strong>Önizleme:</strong> şifre gerekmez, bir rol seçin. Veriler örnektir.</p>
            {DEMO_USERS.map((u) => (
              <button key={u.email} className="btn" disabled={busy} onClick={(e) => submit(e, u.email)}>
                {u.label}<small>{u.fullName}</small>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
