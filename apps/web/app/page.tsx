import { ROLES } from '@dentclub/shared';

export default function Home() {
  return (
    <main style={{ padding: 32 }}>
      <h1>Dentclub Klinik Paneli</h1>
      <p>İskelet hazır. Ekranlar Jira DENT görevleriyle eklenecek.</p>
      <p>Tanımlı roller: {ROLES.join(', ')}</p>
    </main>
  );
}
