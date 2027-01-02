import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, FileSpreadsheet, Pencil, Printer, Trash2 } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { api } from '../services/api';
import { show, showField } from './config';
import { expandScientific } from '../utils/identifier';
import { downloadXlsx } from '../utils/downloadXlsx';
import { LoadingPanel, LoadError, RefreshButton } from './Loading';
import { ParticipationToolbar, BulkParticipation, ParticipationHistory } from './ParticipationTools';
import { gmailPattern } from '../../../shared/gmail.js';

function Field({ def: [key, label, type = 'text', optional], value, editing, set, onNavigate, localSomali, gmailOnly }) {
  const refs = useFetch(type.ref || null);
  const options = type.ref ? (refs.data || []).map?.((x) => [x._id, show(x)]) : Array.isArray(type) && type.map((x) => Array.isArray(x) ? x : [x, x]);
  const required = !optional && !(editing && type === 'password');
  const emptyOption = localSomali
    ? type.ref && refs.data === null && !refs.error ? 'Soo raraya…' : type.ref && options?.length === 0 ? 'Xog lama hayo' : 'Dooro'
    : type.ref && refs.data === null && !refs.error ? 'Loading…' : type.ref && options?.length === 0 ? 'No options available' : 'Choose';
  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1_400_000) { e.target.value = ''; return alert('Choose a photo under 1.4 MB'); }
    const reader = new FileReader();
    reader.onload = () => set(key, reader.result);
    reader.readAsDataURL(file);
  };
  return <label className="block text-sm font-medium">{label}
    {options ? <>
      <select required={required} value={value || ''} onChange={(e) => set(key, e.target.value)}>
        <option value="">{emptyOption}</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
      {type.ref && refs.error && <p role="alert" className="mt-1 text-sm text-red-700">{localSomali ? `Lama soo rari karin ${label.toLowerCase()}` : `Could not load ${label.toLowerCase()}`}: {refs.error}</p>}
      {type.ref && refs.data && options.length === 0 && <p className="mt-1 text-sm text-slate-600">
        {key === 'activity' ? localSomali ? 'Weli hawl lama gelin. Marka hore mid ku dar.' : 'No activities yet. Add one first.' : localSomali ? `${label} lama hayo.` : `No ${label.toLowerCase()} records available.`}
        {key === 'activity' && <button type="button" className="ml-2 underline" onClick={() => onNavigate?.('Activities')}>{localSomali ? 'Tag Hawlaha' : 'Go to Activities'}</button>}
      </p>}
    </>
      : type === 'file' ? <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
      : <input type={type} required={required} value={value || ''}
          pattern={gmailOnly ? gmailPattern : undefined}
          title={gmailOnly ? 'Geli Gmail sax ah oo ku dhammaada @gmail.com.' : undefined}
          onChange={(e) => set(key, e.target.value)} />}
  </label>;
}

const toInput = (v, type) => {
  if (!v) return '';
  if (type?.ref) return v._id || v;
  if (type === 'date') return v.slice(0, 10);
  if (type === 'datetime-local') { const d = new Date(v); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
  return v;
};

const attendanceExcelKeys = ['activityTitle', 'activityDate', 'activityLocation', 'fullName', 'memberId', 'memberPhone', 'status'];
const attendanceExcelHeaders = ['Hawsha', 'Taariikhda', 'Goobta', 'Magaca xubinta', 'Aqoonsiga xubinta', 'Telefoonka', 'Xaaladda'];

export default function Resource({ title, cfg, admin, onNavigate }) {
  const { data, error, loading, load } = useFetch(cfg.path);
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({});
  const [msg, setMsg] = useState('');
  const [importing, setImporting] = useState(false);
  const [XLSX, setXLSX] = useState(null);
  const [xlsxError, setXlsxError] = useState('');
  const [participationMode, setParticipationMode] = useState(null);
  const isAttendance = title === 'Attendance';
  const hasParticipationTools = isAttendance || title === 'Participants';
  const localSomali = isAttendance || title === 'Participants';
  const displayTitle = isAttendance ? 'Xaadirinta' : title === 'Participants' ? 'Ka qaybgalayaasha' : title;
  useEffect(() => {
    if (!isAttendance) return undefined;
    let active = true;
    import('@e965/xlsx')
      .then((module) => { if (active) setXLSX(module); })
      .catch((loadError) => { if (active) setXlsxError(loadError.message); });
    return () => { active = false; };
  }, [isAttendance]);
  const feedback = msg;
  const isSuccess = msg === 'Xogta waa la kaydiyey.' || msg === 'Xogta waa la tirtiray.' || msg === 'Faylka Excel waa la soo dejinayaa.' || /^[1-9]\d* xub(?:in|nood) ayaa la soo geliyey$/.test(msg);
  const all = data || [];
  const rows = all.filter((r) => cfg.cols.map((c) => show(r[c])).join(' ').toLowerCase().includes(q.toLowerCase())
    && Object.entries(filters).every(([k, v]) => !v || show(r[k]) === v));
  const act = async (fn, done) => {
    try { await fn(); setMsg(done); setForm(null); load(); } catch (e) { setMsg(e.message); }
  };
  const edit = (r) => { setMsg(''); setForm(Object.fromEntries([['_id', r._id], ...cfg.fields.map(([k, , t]) => [k, toInput(r[k], t)]).filter(([k]) => r[k] !== undefined)])); };
  const save = (e) => {
    e.preventDefault();
    const body = { ...form };
    if (body.date) body.date = new Date(body.date).toISOString();
    if (body.registrationDate === '') delete body.registrationDate;
    act(() => api(cfg.path + (form._id ? '/' + form._id : ''), form._id ? 'PUT' : 'POST', body), 'Xogta waa la kaydiyey.');
  };
  const attendanceExcelRows = rows.map((record) => [
    show(record.activity),
    show(record.activity?.date),
    show(record.activity?.location),
    record.member?.fullName || '',
    record.member?.memberId || '',
    record.member?.phone || '',
    showField('status', record.status),
  ].map(String));
  const downloadAttendanceExcel = () => {
    if (!XLSX) return;
    setXlsxError('');
    setMsg('');
    try {
      downloadXlsx(XLSX, {
        fileName: 'Xaadirinta.xlsx',
        sheetName: 'Xaadirinta',
        headers: attendanceExcelHeaders,
        keys: attendanceExcelKeys,
        rows: attendanceExcelRows,
      });
      setMsg('Faylka Excel waa la soo dejinayaa.');
    } catch (exportError) {
      console.error('Attendance Excel export failed', exportError);
      setXlsxError(exportError.message);
    }
  };
  const importMembers = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMsg('');
    setImporting(true);
    try {
      if (file.size > 10_000_000) throw new Error('Excel file must be smaller than 10 MB');
      const XLSX = await import('@e965/xlsx');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error('The workbook has no worksheets');
      const grid = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
      if (grid.length < 2) throw new Error('The first worksheet must have a header row and at least one member');
      const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
      const definitions = [['memberId', 'Member ID'], ...cfg.fields.map(([key, label]) => [key, label])];
      const headers = new Map(definitions.flatMap(([key, label]) => [[normalize(key), key], [normalize(label), key]]));
      for (const [alias, key] of [['id', 'memberId'], ['studentid', 'memberId'], ['studentnumber', 'memberId'], ['registrationnumber', 'memberId'], ['registrationno', 'memberId']]) headers.set(alias, key);
      const columns = (grid[0] || []).map((header) => headers.get(normalize(header)));
      if (!columns.includes('fullName')) throw new Error('The header row must contain Full name or fullName');
      const records = [];
      for (let r = 1; r < grid.length; r += 1) {
        if (!(grid[r] || []).some((value) => value !== '')) continue;
        const record = {};
        for (let c = 0; c < columns.length; c += 1) {
          const key = columns[c];
          if (!key || key === 'photo') continue;
          const cell = sheet[XLSX.utils.encode_cell({ r, c })];
          let value = cell?.v ?? grid[r][c];
          if (['phone', 'memberId', 'studentId', 'registrationNumber', 'accountNumber'].includes(key) && value !== '') {
            if (typeof value === 'number') {
              if (!Number.isInteger(value)) throw new Error(`Row ${r + 1}: ${key} must contain digits stored as text or a whole number`);
              if (String(Math.abs(value)).replace(/\D/g, '').length > 15) {
                throw new Error(`Row ${r + 1}: ${key} exceeds Excel's 15-digit numeric precision. Store it as Text in Excel and import again`);
              }
              const formatted = String(cell?.w || '').replace(/,/g, '').trim();
              value = /^\d+$/.test(formatted) ? formatted : expandScientific(value);
            } else {
              value = expandScientific(String(value).trim());
            }
          }
          if (value instanceof Date && key !== 'dateOfBirth' && key !== 'registrationDate') value = value.toISOString();
          record[key] = value;
        }
        records.push({ row: r + 1, record });
      }
      if (!records.length) throw new Error('No member rows found to import');
      if (records.length > 500) throw new Error('Import up to 500 members at a time');
      let imported = 0;
      const failures = [];
      for (const item of records) {
        try {
          await api('/members', 'POST', item.record);
          imported += 1;
        } catch (error) {
          failures.push(`Row ${item.row}: ${error.message}`);
        }
      }
      await load();
      const importedMessage = imported === 1 ? '1 xubin ayaa la soo geliyey' : `${imported} xubnood ayaa la soo geliyey`;
      setMsg(`${importedMessage}${failures.length ? `; ${failures.length} saf lama soo gelin: ${failures.slice(0, 5).join('; ')}` : ''}`);
    } catch (error) {
      setMsg(error.message);
    } finally {
      setImporting(false);
    }
  };
  const changeParticipationMode = (mode) => { setParticipationMode(mode); setForm(null); setView(null); };
  if (participationMode === 'history') return <section className="space-y-3">
    <div className="page-heading"><h1 className="text-2xl font-bold text-blue-950">{displayTitle}</h1>
      <RefreshButton loading={loading} onRefresh={load} /></div>
    <ParticipationToolbar mode={participationMode} setMode={changeParticipationMode} />
    {loading && !data && <LoadingPanel />}
    {error && <LoadError message={error} onRetry={load} />}
    {data && <ParticipationHistory attendance={isAttendance} data={data} />}
  </section>;
  return <section className={`space-y-3 ${isAttendance ? 'attendance-page' : ''}`}>
    <div className={`flex justify-between ${isAttendance ? 'attendance-actions' : ''}`}><h1 className="text-2xl font-bold text-blue-950">{displayTitle}</h1><div className="flex flex-wrap gap-2">
      <RefreshButton loading={loading} onRefresh={load} />
      {title === 'Members' && <label className="btn cursor-pointer">{importing ? 'Importing…' : 'Import Excel'}<input className="hidden" type="file" accept=".xlsx,.xls" disabled={importing} onChange={importMembers} /></label>}
      {isAttendance && <button className="btn attendance-export-btn" disabled={!data || !XLSX} onClick={downloadAttendanceExcel}><FileSpreadsheet size={17} />{XLSX ? 'Soo dejiso Excel' : 'Diyaarinaya Excel…'}</button>}
      {isAttendance && <button type="button" className="attendance-print-btn" onClick={() => window.print()}><Printer size={17} />Daabac</button>}
      <button className="btn" onClick={() => { setMsg(''); setForm({}); }}>{localSomali ? 'Ku dar' : 'Add'}</button>
    </div></div>
    {hasParticipationTools && <ParticipationToolbar mode={participationMode} setMode={changeParticipationMode} />}
    {participationMode === 'bulk' && <BulkParticipation attendance={isAttendance} onSaved={() => {
      setMsg('Xogta waa la kaydiyey.'); setParticipationMode(null); load();
    }} />}
    {!data && loading && <LoadingPanel />}
    {error && <LoadError message={error} onRetry={load} />}
    {isAttendance && xlsxError && <p role="alert" className="report-export-error">Excel lama diyaarin karin: {xlsxError}</p>}
    {isAttendance && <header className="attendance-print-heading">
      <h1>Warbixinta xaadirinta</h1>
      <p>{rows.length} qof · La diyaariyey {new Date().toLocaleString()}</p>
    </header>}
    {feedback && <div role={isSuccess ? 'status' : 'alert'} className={`flex items-start gap-3 rounded-xl border p-4 shadow-sm ${isSuccess ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-rose-200 bg-rose-50 text-rose-950'}`}>
      <span className={`mt-0.5 rounded-full p-1 ${isSuccess ? 'bg-emerald-100' : 'bg-rose-100'}`}>
        {isSuccess ? <CheckCircle2 size={20} aria-hidden="true" /> : <AlertCircle size={20} aria-hidden="true" />}
      </span>
      <div><p className="font-semibold">{isSuccess ? 'Waa lagu guuleystay' : 'Fadlan hubi xogta'}</p><p className="mt-1 text-sm">{feedback}</p></div>
    </div>}
    {form && <form onSubmit={save} className={`card grid gap-3 sm:grid-cols-2 ${isAttendance ? 'attendance-form' : ''}`}>
      {cfg.fields.map((f) => <Field key={f[0]} def={f} value={form[f[0]]} editing={!!form._id} set={(k, v) => setForm((old) => ({ ...old, [k]: v }))} onNavigate={onNavigate} localSomali={localSomali} gmailOnly={title === 'Users' && f[0] === 'email'} />)}
      <div className="flex gap-3 sm:col-span-2"><button className="btn">{localSomali ? 'Kaydi' : 'Save'}</button><button type="button" onClick={() => setForm(null)}>{localSomali ? 'Ka noqo' : 'Cancel'}</button></div>
    </form>}
    {view && <div className={`card ${isAttendance ? 'attendance-form' : ''}`}>
      {view.photo && <img src={view.photo} alt="" className="h-24 w-24 rounded-full object-cover" />}
      {cfg.fields.filter(([k]) => k !== 'photo' && k !== 'password').map(([k, l]) => <p key={k}><b>{l}:</b> {showField(k, view[k])}</p>)}
      <button className="btn mt-2" onClick={() => setView(null)}>{localSomali ? 'Xir' : 'Close'}</button></div>}
    <div className={`flex flex-wrap gap-2 ${isAttendance ? 'attendance-toolbar' : ''}`}>
      <input className="max-w-xs" placeholder={localSomali ? 'Raadi' : 'Search'} value={q} onChange={(e) => setQ(e.target.value)} />
      {cfg.filters?.map((k) => <select key={k} className="max-w-44" onChange={(e) => setFilters({ ...filters, [k]: e.target.value })}>
        <option value="">{localSomali ? `Dhammaan ${k === 'status' ? 'xaaladaha' : 'hawlaha'}` : `Any ${k}`}</option>{[...new Set(all.map((r) => show(r[k])))].map((v) => <option key={v} value={v}>{k === 'status' ? showField(k, v) : v}</option>)}</select>)}
    </div>
    {data && <div className={`card overflow-x-auto ${isAttendance ? 'attendance-screen-table' : ''}`}><table className="w-full text-left text-sm">
      <thead><tr>{cfg.cols.map((c) => <th key={c} className="p-2 capitalize">{localSomali ? ({ activity: 'Hawsha', member: 'Xubin', status: 'Xaaladda' }[c] || c) : c === 'memberId' ? 'Member ID' : c === 'fullName' ? 'Full name' : c}</th>)}<th className={isAttendance ? 'attendance-actions-column' : ''} /></tr></thead>
      <tbody>{rows.map((r) => <tr key={r._id} className="border-t border-sky-100">
        {cfg.cols.map((c) => <td key={c} className="p-2">{showField(c, r[c])}</td>)}
        <td className={`flex justify-end gap-3 p-2 ${isAttendance ? 'attendance-actions-column' : ''}`}>
          <button aria-label="View" onClick={() => setView(r)}><Eye size={16} /></button>
          <button aria-label="Edit" onClick={() => edit(r)}><Pencil size={16} /></button>
          {admin && <button aria-label="Delete" onClick={() => confirm('Delete this record?') && act(() => api(`${cfg.path}/${r._id}`, 'DELETE'), 'Xogta waa la tirtiray.')}><Trash2 size={16} /></button>}
        </td></tr>)}</tbody></table>
      {!rows.length && <p className="p-3 text-slate-500">{data ? localSomali ? 'Diiwaan lama helin.' : 'No records found.' : localSomali ? 'Soo raraya…' : 'Loading…'}</p>}
    </div>}
    {isAttendance && <div className="attendance-print-table">
      <table><thead><tr>{attendanceExcelHeaders.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{attendanceExcelRows.map((row, index) => <tr key={rows[index]._id || index}>{row.map((value, column) => <td key={attendanceExcelKeys[column]}>{value}</td>)}</tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
