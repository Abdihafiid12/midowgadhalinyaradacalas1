import { useState } from 'react';
import { Menu, LogOut } from 'lucide-react';
import config from './components/config';
import Resource from './components/Resource';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Login from './pages/Login';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.user || 'null'));
  const [page, setPage] = useState('Dashboard');
  const [open, setOpen] = useState(false);
  if (!user) return <Login onLogin={setUser} />;
  const admin = user.role === 'admin';
  const pages = ['Dashboard', ...Object.keys(config).filter((k) => admin || !config[k].admin), 'Reports'];
  return <div className="min-h-screen md:flex">
    <aside className="bg-blue-950 p-3 text-white md:w-64 print:hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <img src="/calas-logo.png" alt="" className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-0.5" />
          <b className="text-sm leading-tight">Midowga Dhalinyarada Calas</b>
        </div>
        <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}><Menu /></button>
      </div>
      <nav className={`${open ? 'block' : 'hidden'} mt-4 md:block`}>
        {pages.map((p) => <button key={p} onClick={() => { setPage(p); setOpen(false); }} className={`block w-full rounded px-3 py-2 text-left ${p === page ? 'bg-sky-200 text-blue-950' : ''}`}>{p}</button>)}
        <button className="mt-4 flex gap-2 px-3" onClick={() => { sessionStorage.clear(); setUser(null); }}><LogOut size={18} />Log out</button>
      </nav>
    </aside>
    <main className="min-w-0 flex-1 p-4">
      {page === 'Dashboard' ? <Dashboard /> : page === 'Reports' ? <Reports /> : <Resource key={page} title={page} cfg={config[page]} admin={admin} onNavigate={setPage} />}
    </main>
  </div>;
}
