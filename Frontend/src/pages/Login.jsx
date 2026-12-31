import { useState } from 'react';
import { api } from '../services/api';
export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const { token, user } = await api('/auth/login', 'POST', Object.fromEntries(new FormData(e.target)));
      sessionStorage.token = token;
      sessionStorage.user = JSON.stringify(user);
      onLogin(user);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };
  return <main className="grid min-h-screen place-items-center bg-blue-950 p-4">
    <form onSubmit={submit} className="card w-full max-w-sm space-y-3">
      <div className="flex flex-col items-center gap-2 text-center">
        <img src="/calas-logo.png" alt="Astaanta Midowga Dhalinyarada Calas" className="h-24 w-24 rounded-xl object-contain" />
        <h1 className="text-xl font-bold text-blue-950">Midowga Dhalinyarada Calas</h1>
        <p className="text-sm text-slate-600">Diiwaangelinta iyo maareynta xubnaha</p>
      </div>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? 'Soo gelaya…' : 'Sign in'}</button>
    </form></main>;
}
