import { AlertCircle, RefreshCw } from 'lucide-react';

export function RefreshButton({ loading, onRefresh }) {
  return <button type="button" className="refresh-button print:hidden" disabled={loading} onClick={onRefresh}>
    <RefreshCw size={17} className={loading ? 'loading-spin' : ''} aria-hidden="true" />
    {loading ? 'Soo cusboonaysiinaya…' : 'Cusboonaysii'}
  </button>;
}

export function LoadingPanel({ label = 'Xogta waa la soo rarayaa…' }) {
  return <div className="loading-panel" role="status" aria-live="polite">
    <div className="loading-indicator"><span className="loading-spin" /></div>
    <div><strong>{label}</strong><p>Fadlan wax yar sug.</p></div>
    <div className="loading-lines" aria-hidden="true"><i /><i /><i /></div>
  </div>;
}

export function LoadError({ message, onRetry }) {
  return <div className="load-error" role="alert">
    <AlertCircle size={20} aria-hidden="true" />
    <div><strong>Xogta lama soo rari karin</strong><p>{message}</p></div>
    <button type="button" onClick={onRetry}>Mar kale isku day</button>
  </div>;
}
