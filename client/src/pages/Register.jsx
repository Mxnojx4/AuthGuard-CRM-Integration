import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ShieldMark from '../components/ShieldMark.jsx';

const rules = [
  { label: 'At least 8 characters', ok: (p) => p.length >= 8 },
  { label: 'Contains a letter', ok: (p) => /[A-Za-z]/.test(p) },
  { label: 'Contains a number', ok: (p) => /\d/.test(p) },
];

export default function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const valid = form.name.trim().length >= 2 && /\S+@\S+\.\S{2,}/.test(form.email) && rules.every((r) => r.ok(form.password));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/register', form);
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-6 py-12">
      <form onSubmit={submit} className="panel w-full max-w-md p-8" noValidate>
        <div className="flex items-center gap-2.5">
          <ShieldMark className="h-7 w-7 text-teal" />
          <span className="font-display text-xl font-bold">AuthGuard</span>
        </div>
        <h1 className="mt-6 text-3xl font-bold">Create your account</h1>
        <p className="mt-1.5 text-sm text-ink-500">Your sign-ins will be monitored from the first one.</p>

        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Full name</span>
            <input className="field" name="name" autoComplete="name" value={form.name} onChange={onChange} required />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Email</span>
            <input className="field" type="email" name="email" autoComplete="email" value={form.email} onChange={onChange} required />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Password</span>
            <input className="field" type="password" name="password" autoComplete="new-password" value={form.password} onChange={onChange} required />
          </label>
        </div>

        <ul className="mt-3 space-y-1">
          {rules.map((r) => (
            <li key={r.label} className={`flex items-center gap-2 text-xs font-semibold ${r.ok(form.password) ? 'text-safe' : 'text-ink-300'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${r.ok(form.password) ? 'bg-safe' : 'bg-line'}`} />{r.label}
            </li>
          ))}
        </ul>

        {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm font-semibold text-danger">{error}</p>}

        <button className="btn-primary mt-6 w-full py-3" disabled={busy || !valid}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="mt-5 text-center text-sm text-ink-500">
          Already registered? <Link to="/login" className="font-semibold text-teal hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
