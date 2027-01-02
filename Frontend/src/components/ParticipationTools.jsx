import { useMemo, useState } from 'react';
import { CheckSquare, History, Users } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { api } from '../services/api';
import { showField } from './config';
import { LoadingPanel, LoadError } from './Loading';

const statusesFor = (attendance) => attendance
  ? [['Present', 'Jooga'], ['Absent', 'Maqan'], ['Excused', 'Cudur-daar']]
  : [['Participated', 'Ka qaybgalay'], ['Missed', 'Maqnaa'], ['Registered', 'Diiwaangashan']];
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export function ParticipationToolbar({ mode, setMode }) {
  return <div className="flex flex-wrap gap-2 print:hidden">
    <button type="button" className="refresh-button" onClick={() => setMode(mode === 'bulk' ? null : 'bulk')}>
      <CheckSquare size={17} />{mode === 'bulk' ? 'Xir xulashada' : 'Xulashada badan'}
    </button>
    <button type="button" className="refresh-button" onClick={() => setMode(mode === 'history' ? null : 'history')}>
      <History size={17} />{mode === 'history' ? 'Ku noqo liiska' : 'Taariikhda'}
    </button>
  </div>;
}

export function BulkParticipation({ attendance, onSaved }) {
  const members = useFetch('/members');
  const activities = useFetch('/activities');
  const statuses = statusesFor(attendance);
  const [activity, setActivity] = useState('');
  const [status, setStatus] = useState(statuses[0][0]);
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [markAbsent, setMarkAbsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const all = members.data || [];
  const visible = all.filter((m) => `${m.fullName} ${m.memberId} ${m.phone}`.toLowerCase().includes(search.toLowerCase()));
  const toggle = (id) => setSelected((previous) => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const save = async (event) => {
    event.preventDefault();
    if (!activity || !selected.size || saving) return;
    const ids = all.filter((m) => selected.has(m._id)).map((m) => m._id);
    const absent = markAbsent ? all.filter((m) => !selected.has(m._id)).map((m) => m._id) : [];
    if (markAbsent && !window.confirm(`Ma calaamadaynaysaa ${absent.length} xubnood oo aan la dooran inay maqan yihiin? Xaaladaha hore ee hawshan waa la beddeli karaa.`)) return;
    setSaving(true); setError('');
    let saved = 0;
    try {
      const entries = [...ids.map((id) => ({ id, absent: false })), ...absent.map((id) => ({ id, absent: true }))];
      for (let offset = 0; offset < entries.length; offset += 500) {
        const batch = entries.slice(offset, offset + 500);
        await api(`${attendance ? '/attendance' : '/participants'}/bulk`, 'POST', {
          activity, status, members: batch.filter((e) => !e.absent).map((e) => e.id),
          absentMembers: batch.filter((e) => e.absent).map((e) => e.id),
        });
        saved += batch.length;
      }
      setSelected(new Set()); setMarkAbsent(false);
      onSaved();
    } catch (e) { setError(`${saved ? `${saved} waa la kaydiyey. ` : ''}${e.message}`); }
    finally { setSaving(false); }
  };
  return <form onSubmit={save} className="card space-y-4 print:hidden">
    <div><h2 className="text-lg font-bold text-blue-950">Xulashada xubnaha</h2>
      <p className="text-sm text-slate-600">Dooro hawsha, xulo dhammaan xubnaha, kadib ka saar qofkii loo baahdo.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Hawsha<select required value={activity} onChange={(e) => setActivity(e.target.value)}>
        <option value="">Dooro hawsha</option>{(activities.data || []).map((a) => <option key={a._id} value={a._id}>{a.title} · {formatDate(a.date)}</option>)}
      </select></label>
      <label className="text-sm font-semibold">Xaaladda<select value={status} onChange={(e) => { setStatus(e.target.value); setMarkAbsent(false); }}>
        {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
    {(members.loading && !members.data || activities.loading && !activities.data) && <LoadingPanel />}
    {members.error && <LoadError message={members.error} onRetry={members.load} />}
    {activities.error && <LoadError message={activities.error} onRetry={activities.load} />}
    <input placeholder="Raadi magac, ID ama telefoon" value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="refresh-button" onClick={() => setSelected(new Set(all.map((m) => m._id)))} disabled={!all.length}><Users size={16} />Dooro dhammaan</button>
      <button type="button" className="refresh-button" onClick={() => setSelected(new Set())}>Ka saar dhammaan</button>
      <span className="text-sm font-semibold text-blue-900">{selected.size} / {all.length} la doortay</span>
    </div>
    <div className="max-h-72 overflow-y-auto rounded-xl border border-sky-100">
      {visible.map((m) => <label key={m._id} className="flex cursor-pointer items-center gap-3 border-b border-sky-50 px-3 py-2 hover:bg-sky-50">
        <input type="checkbox" className="h-4 w-4 accent-blue-700" checked={selected.has(m._id)} onChange={() => toggle(m._id)} />
        <span>{m.fullName} <small className="text-slate-500">{m.memberId}</small></span>
      </label>)}
      {!visible.length && !members.loading && <p className="p-3 text-sm text-slate-500">Xubno lama helin.</p>}
    </div>
    {status !== (attendance ? 'Absent' : 'Missed') && <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-blue-700" checked={markAbsent} onChange={(e) => setMarkAbsent(e.target.checked)} />
      <span>Kuwa aan la dooran u calaamadee maqan ({all.length - selected.size}). Xaaladihii hore ee hawshan waa la beddeli karaa.</span>
    </label>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <button className="btn" disabled={!activity || !selected.size || saving}>{saving ? 'Waa la kaydinayaa…' : 'Kaydi xulashada'}</button>
  </form>;
}

export function ParticipationHistory({ attendance, data = [] }) {
  const [activity, setActivity] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const activities = useMemo(() => [...new Map(data.filter((r) => r.activity?._id).map((r) => [r.activity._id, r.activity])).values()]
    .sort((a, b) => new Date(b.date) - new Date(a.date)), [data]);
  const rows = data.filter((r) => (!activity || r.activity?._id === activity) && (!status || r.status === status)
    && `${r.member?.fullName || ''} ${r.member?.memberId || ''} ${r.activity?.title || ''}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.activity?.date || b.createdAt) - new Date(a.activity?.date || a.createdAt));
  return <section className="space-y-3">
    <div className="card space-y-3"><h2 className="text-lg font-bold text-blue-950">Taariikhda {attendance ? 'xaadirinta' : 'ka qaybgalka'}</h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <input placeholder="Raadi xubin ama hawl" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={activity} onChange={(e) => setActivity(e.target.value)} aria-label="Hawsha"><option value="">Dhammaan hawlaha</option>
          {activities.map((a) => <option key={a._id} value={a._id}>{a.title} · {formatDate(a.date)}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Xaaladda"><option value="">Dhammaan xaaladaha</option>
          {statusesFor(attendance).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">{statusesFor(attendance).map(([value, label]) => <span key={value} className="rounded-full bg-sky-100 px-3 py-1 text-sm text-blue-950">
        {label} · {rows.filter((r) => r.status === value).length}
      </span>)}</div>
    </div>
    <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>
      {['Taariikhda', 'Hawsha', 'Xubin', 'Xaaladda'].map((label) => <th key={label} className="p-2">{label}</th>)}
    </tr></thead><tbody>{rows.map((r) => <tr key={r._id} className="border-t border-sky-100">
      <td className="p-2">{formatDate(r.activity?.date || r.createdAt)}</td><td className="p-2">{r.activity?.title || '—'}</td>
      <td className="p-2">{r.member?.fullName || '—'} <small>{r.member?.memberId}</small></td><td className="p-2">{showField('status', r.status)}</td>
    </tr>)}</tbody></table>{!rows.length && <p className="p-3 text-slate-500">Taariikh lama helin.</p>}</div>
  </section>;
}
