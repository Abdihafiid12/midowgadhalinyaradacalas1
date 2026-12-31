import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { LoadingPanel, LoadError, RefreshButton } from '../components/Loading';
import config, { show } from '../components/config';
import { downloadXlsx as downloadXlsxFile } from '../utils/downloadXlsx';

const reports = {
  'All members': ['Members'],
  'Male members': ['Members', 'Male'],
  'Female members': ['Members', 'Female'],
  Activities: ['Activities'],
  Participants: ['Participants'],
  Attendance: ['Attendance'],
};
const reportTitles = {
  'All members': 'Dhammaan xubnaha',
  'Male members': 'Xubnaha ragga',
  'Female members': 'Xubnaha dumarka',
  Activities: 'Hawlaha',
  Participants: 'Ka qaybgalayaasha',
  Attendance: 'Xaadirinta',
};
const memberFields = ['memberId', 'fullName', 'gender', 'dateOfBirth', 'phone', 'email', 'address', 'district', 'education', 'skills', 'registrationDate', 'status', 'photo'];
const reportFields = {
  Activities: ['title', 'type', 'date', 'location', 'description'],
  Participants: ['activity', 'activityDate', 'activityLocation', 'member', 'memberPhone', 'status'],
  Attendance: ['activity', 'activityDate', 'activityLocation', 'member', 'memberPhone', 'status'],
};
const columnLabel = (key) => ({
  memberId: 'Aqoonsiga xubinta', fullName: 'Magaca oo buuxa', gender: 'Jinsiga',
  dateOfBirth: 'Taariikhda dhalashada', phone: 'Telefoon', email: 'Iimayl',
  address: 'Cinwaanka', district: 'Degmada', education: 'Heerka waxbarashada',
  skills: 'Xirfadaha iyo xiisaha', registrationDate: 'Taariikhda diiwaangelinta',
  activityDate: 'Taariikhda hawsha', activityLocation: 'Goobta',
  memberPhone: 'Telefoonka xubinta', photo: 'Sawir (Haa/Maya)', status: 'Xaaladda',
  activity: 'Hawsha', member: 'Xubin', title: 'Magaca hawsha',
  type: 'Nooca', description: 'Faahfaahinta',
}[key] || key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase()));
function Table({ name }) {
  const [source, gender] = reports[name];
  const cfg = config[source];
  const { data, error, loading, load } = useFetch(cfg.path);
  const { data: activities, error: activitiesError } = useFetch(source === 'Attendance' || source === 'Participants' ? '/activities' : null);
  const [XLSX, setXLSX] = useState(null);
  const [xlsxError, setXlsxError] = useState('');
  const [downloadMessage, setDownloadMessage] = useState('');
  const [selectedActivity, setSelectedActivity] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(source === 'Attendance' ? 'Present' : source === 'Participants' ? 'Participated' : '');
  useEffect(() => {
    let active = true;
    import('@e965/xlsx')
      .then((module) => { if (active) setXLSX(module); })
      .catch((loadError) => { if (active) setXlsxError(loadError.message); });
    return () => { active = false; };
  }, []);
  const keys = reportFields[source] || (source === 'Members' ? memberFields : cfg.cols);
  const records = (data || []).filter((record) =>
    (!gender || record.gender === gender)
    && (!selectedActivity || String(record.activity?._id || record.activity) === selectedActivity)
    && (!selectedStatus || record.status === selectedStatus));
  const valueFor = (record, key) => {
    if (key === 'activityDate') return record.activity?.date;
    if (key === 'activityLocation') return record.activity?.location;
    if (key === 'memberPhone') return record.member?.phone;
    return record[key];
  };
  const rows = records.map((record) => keys.map((key) => {
    if (key === 'photo') return record.photo ? 'Haa' : 'Maya';
    return String(show(valueFor(record, key)));
  }));
  const chosenActivity = (activities || []).find((activity) => activity._id === selectedActivity);
  const reportDetails = [
    chosenActivity?.title,
    selectedStatus && `Status: ${selectedStatus}`,
  ].filter(Boolean).join(' · ');
  const downloadXlsx = () => {
    if (!XLSX) return;
    setXlsxError('');
    setDownloadMessage('');
    try {
      downloadXlsxFile(XLSX, { fileName: `${name}.xlsx`, headers: keys.map(columnLabel), keys, rows });
      setDownloadMessage('Faylka Excel waa la soo dejinayaa.');
    } catch (exportError) {
      console.error('Excel report export failed', exportError);
      setXlsxError(exportError.message);
    }
  };
  const download = () => {
    // Prefix formula characters so spreadsheet programs treat cells as text
    const cell = (v) => `"${v.replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + [keys.map(columnLabel), ...rows].map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = `${name}.csv`;
    a.click();
  };
  return <>
    <header className="report-print-heading">
      <p className="report-print-brand"><img src="/calas-logo.png" alt="" /><span><strong>Midowga Dhalinyarada Calas</strong><small>Diiwaangelinta iyo Maareynta Dhalinyarada</small></span></p>
      <div className="report-print-meta"><h2>{reportTitles[name]}</h2><p>{rows.length} diiwaan {reportDetails && <span>{reportDetails}</span>}<span>La diyaariyey {new Date().toLocaleString()}</span></p></div>
    </header>
    <div className="report-actions print:hidden">
      <RefreshButton loading={loading} onRefresh={load} />
      <button className="btn report-excel-btn" disabled={!data || !XLSX} onClick={downloadXlsx}><FileSpreadsheet size={18} />{XLSX ? 'Soo dejiso Excel' : 'Diyaarinaya Excel…'}</button>
      <button className="report-secondary-btn" disabled={!data} onClick={download}><Download size={17} />CSV</button>
      <button className="report-secondary-btn" onClick={() => print()}><Printer size={17} />Daabac / PDF</button>
    </div>
    {!data && loading && <LoadingPanel />}
    {error && <LoadError message={error} onRetry={load} />}
    {xlsxError && <p role="alert" className="report-export-error">Excel lama diyaarin karin: {xlsxError}</p>}
    {downloadMessage && <p role="status" className="report-export-success">{downloadMessage}</p>}
    {(source === 'Attendance' || source === 'Participants') && <div className="flex flex-wrap gap-2 print:hidden">
      <select aria-label="Filter by activity" value={selectedActivity} onChange={(event) => setSelectedActivity(event.target.value)}>
        <option value="">Dhammaan hawlaha</option>{(activities || []).map((activity) => <option key={activity._id} value={activity._id}>{activity.title}</option>)}
      </select>
      <select aria-label="Filter by status" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
        <option value="">Dhammaan xaaladaha</option>
        {(source === 'Attendance' ? ['Present', 'Absent', 'Excused'] : ['Registered', 'Participated', 'Missed'])
          .map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
    </div>}
    {activitiesError && (source === 'Attendance' || source === 'Participants') && <p role="alert">{activitiesError}</p>}
    <p className="report-count">{error || `${reportTitles[name]}: ${rows.length} diiwaan`}</p>
    <div className={`report-table-wrap card overflow-x-auto ${source === 'Members' ? 'member-report-table' : ''}`}><table className="report-table w-full text-left text-sm"><thead><tr>{keys.map((k) => <th key={k}>{columnLabel(k)}</th>)}</tr></thead>
      <tbody>{records.map((record, i) => <tr key={record._id || i}>{keys.map((k, j) => <td key={k} className="py-1">{k === 'photo' && record.photo
        ? <img src={record.photo} alt={`${record.fullName} profile`} className="h-12 w-12 rounded-full object-cover" />
        : rows[i][j]}</td>)}</tr>)}</tbody></table></div>
    {source === 'Members' && <div className="member-print-list">
      {records.map((record, i) => <article className="member-print-card" key={record._id || i}>
        <header className="member-print-card-heading">
          <div><h3>{show(record.fullName)}</h3><p>{columnLabel('memberId')}: {show(record.memberId)}</p></div>
          {record.photo && <img src={record.photo} alt="" />}
        </header>
        <dl>{keys.filter((key) => !['memberId', 'fullName', 'photo'].includes(key)).map((key) => (
          <div className="member-print-field" key={key}>
            <dt>{columnLabel(key)}</dt><dd>{String(show(record[key])) || '—'}</dd>
          </div>
        ))}</dl>
      </article>)}
    </div>}
  </>;
}
export default function Reports() {
  const [name, setName] = useState('All members');
  return <section className="report-page space-y-3">
    <header className="report-screen-heading print:hidden">
      <div className="report-screen-brandline">
        <img src="/calas-logo.png" alt="" />
        <div><p>Midowga Dhalinyarada Calas · Warbixinnada</p><h1>{reportTitles[name]}</h1><span>Dooro warbixin, kadibna soo dejiso ama daabac.</span></div>
      </div>
      <label>Dooro warbixin
        <select value={name} onChange={(e) => setName(e.target.value)}>{Object.keys(reports).map((n) => <option key={n} value={n}>{reportTitles[n]}</option>)}</select>
      </label>
    </header>
    <Table key={name} name={name} /></section>;
}
