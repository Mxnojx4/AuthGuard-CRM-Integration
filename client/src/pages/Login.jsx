import { useState, useCallback } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ShieldMark from '../components/ShieldMark.jsx';
import LockCountdown from '../components/LockCountdown.jsx';
import AttemptPips from '../components/AttemptPips.jsx';

export default function Login() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(null);
  const [lock, setLock] = useState(null); // { seconds, kind }
  const clearLock = useCallback(() => { setLock(null); setAttemptsLeft(null); setError(''); }, []);

  if (user) return <Navigate to="/" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', form);
      signIn(data);
      navigate('/');
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 423 || d?.code === 'IP_BLOCKED') {
        setLock({ seconds: d.remainingSeconds, kind: d.code, key: Date.now() });
        setAttemptsLeft(d.code === 'ACCOUNT_LOCKED' ? 0 : attemptsLeft);
      } else {
        setError(errorMessage(err));
        if (typeof d?.attemptsLeft === 'number') setAttemptsLeft(d.attemptsLeft);
      }
    } finally {
      setBusy(false);
    }
  };

  const locked = !!lock;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_1.1fr]">
      <section className="bg-ink px-8 py-10 text-white lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-14">
        <div className="flex items-center gap-2.5">
          <ShieldMark className="h-8 w-8 text-teal" />
          <span className="font-display text-2xl font-bold">AuthGuard</span>
        </div>
        <div className="my-10 max-w-md lg:my-0">
          <h1 className="font-display text-4xl font-bold leading-tight lg:text-5xl">
            Five wrong guesses and the door locks for 15 minutes.
          </h1>
          <p className="mt-5 text-ink-300">
            Every sign-in is scored for risk, repeat offenders are blocked, and you see exactly who tried to get into your account.
          </p>
        </div>
        <ul className="hidden max-w-md space-y-3 text-sm text-ink-300 lg:block">
          <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" />Lockout after repeated failed passwords</li>
          <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" />Risk score on every sign-in, with the reasons</li>
          <li className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal" />Automatic block for one IP hitting many accounts</li>
        </ul>
      </section>

      <section className="grid place-items-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm" noValidate>
          <h2 className="text-3xl font-bold">Sign in</h2>
          <p className="mt-1.5 text-sm text-ink-500">Welcome back. Enter your details to continue.</p>

          {location.state?.registered && !error && !locked && (
            <p className="mt-5 rounded-lg bg-safe-soft px-3.5 py-2.5 text-sm font-semibold text-safe">Account created. Sign in to continue.</p>
          )}

          <div className="mt-7 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Email</span>
              <input className="field" type="email" name="email" autoComplete="email" required
                value={form.email} onChange={onChange} disabled={locked} placeholder="you@example.com" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Password</span>
              <div className="relative">
                <input className="field pr-16" type={show ? 'text' : 'password'} name="password" autoComplete="current-password" required
                  value={form.password} onChange={onChange} disabled={locked} />
                <button type="button" onClick={() => setShow(!show)} disabled={locked}
                  className="absolute inset-y-0 right-3 text-sm font-semibold text-teal disabled:text-ink-300">
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
          </div>

          <div className="mt-5"><AttemptPips left={attemptsLeft} /></div>

          {error && !locked && (
            <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm font-semibold text-danger">{error}</p>
          )}

          {locked && (
            <div className="mt-5">
              <LockCountdown key={lock.key} seconds={lock.seconds}
                total={lock.kind === 'IP_BLOCKED' ? 1800 : 900}
                title={lock.kind === 'IP_BLOCKED' ? 'Network blocked' : 'Account locked'}
                hint={lock.kind === 'IP_BLOCKED' ? 'Too many suspicious attempts from this network.' : 'Too many failed attempts. You can try again when this reaches zero.'}
                onDone={clearLock} />
            </div>
          )}

          <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={busy || locked}>
            {busy ? 'Signing in…' : locked ? 'Locked' : 'Sign in'}
          </button>

          <p className="mt-6 text-center text-sm text-ink-500">
            New here? <Link to="/register" className="font-semibold text-teal hover:underline">Create an account</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
