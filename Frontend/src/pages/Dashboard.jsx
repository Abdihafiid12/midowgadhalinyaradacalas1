import useFetch from '../hooks/useFetch';
import { LoadingPanel, LoadError, RefreshButton } from '../components/Loading';

function Bars({ title, items }) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return <div className="card"><h2 className="mb-2 font-bold">{title}</h2>
    {items.map(([label, n]) => <div key={label} className="mb-2 text-sm">{label}: {n}<div className="h-2 rounded bg-sky-400" style={{ width: `${(n / max) * 100}%` }} /></div>)}
    {!items.length && <p className="text-sm text-slate-500">No data yet.</p>}</div>;
}

export default function Dashboard() {
  const { data: d, error, loading, load } = useFetch('/reports/summary');
  return <section className="space-y-4">
    <div className="page-heading"><h1 className="text-2xl font-bold text-blue-950">Dashboard</h1>
      <RefreshButton loading={loading} onRefresh={load} /></div>
    {error && <LoadError message={error} onRetry={load} />}
    {!d && loading && <LoadingPanel />}
    {d && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{['total', 'male', 'female', 'active', 'inactive'].map((k) =>
        <div key={k} className="card"><p className="text-3xl font-bold text-blue-900">{d[k]}</p><p className="capitalize">{k} members</p></div>)}</div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Bars title="Members by gender" items={[['Male', d.male], ['Female', d.female]]} />
        <Bars title="Members by district" items={d.districts.map((x) => [x._id, x.n])} />
        <Bars title="Attendance" items={d.attendance.map((x) => [x._id, x.n])} />
      </div>
      <div className="card recent-with-chairman">
        <div><h2 className="font-bold">Recent registrations</h2>{d.recent.map((m) => <p key={m._id}>{m.fullName}, {m.district} ({m.memberId})</p>)}</div>
        <figure className="chairman-card">
          <img src="/chairman.jpg" alt="Eng. Abdullahi Ali Yuusuf" width="396" height="512" />
          <figcaption><span>Gudoomiyaha Dhalinyarada Calas</span><strong>Eng. Abdullahi Ali Yuusuf</strong></figcaption>
        </figure>
      </div>
    </>}
  </section>;
}
