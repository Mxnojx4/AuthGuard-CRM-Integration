import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import Badge, { PLAN_TONE, SUB_TONE, label } from '../components/Badge.jsx';
import HealthRing from '../components/HealthRing.jsx';
import DevicesList from '../components/DevicesList.jsx';
import AuditTimeline from '../components/AuditTimeline.jsx';
import TicketBody, { TicketBadges } from '../components/TicketCard.jsx';
import { timeAgo, fullTime, clock } from '../lib/format.js';

const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function CustomerDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [account, setAccount] = useState({ company: '', notes: '', status: 'active' });
  const [sub, setSub] = useState({ plan: 'free', status: 'active', renewsAt: '' });
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const { data: d } = await api.get(`/crm/customers/${id}`);
      setData(d);
      setAccount({ company: d.customer.company, notes: d.customer.notes, status: d.customer.status });
      setSub({ plan: d.subscription.plan, status: d.subscription.status, renewsAt: dateInput(d.subscription.renewsAt) });
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) });
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (key, fn, okText) => {
    setBusy(key);
    setNotice(null);
    try { await fn(); setNotice({ ok: true, text: okText }); await load(); }
    catch (e) { setNotice({ ok: false, text: errorMessage(e) }); }
    finally { setBusy(''); }
  };

  if (!data) return <p className="text-ink-500">{notice ? notice.text : 'Loading…'}</p>;
  const { customer, tickets, activity, devices, health, locked } = data;
  const user = customer.user;
  const remaining = locked ? Math.max(0, Math.ceil((new Date(user.lockUntil) - Date.now()) / 1000)) : 0;

  return (
    <div>
      <Link to="/admin/customers" className="text-sm font-semibold text-teal hover:underline">Back to customers</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{user.name}</h1>
          <p className="mt-1 text-ink-500">{user.email}, customer since {fullTime(user.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={SUB_TONE[sub.status]}>{label(sub.plan)}, {label(sub.status)}</Badge>
          {customer.status === 'inactive' && <Badge tone="ink">Deactivated</Badge>}
          {locked && <Badge tone="danger">Locked, {clock(remaining)} left</Badge>}
        </div>
      </div>

      {notice && (
        <p role="status" className={`mt-5 rounded-lg px-4 py-3 text-sm font-semibold ${notice.ok ? 'bg-safe-soft text-safe' : 'bg-danger-soft text-danger'}`}>{notice.text}</p>
      )}

      {locked && (
        <section className="panel mt-5 flex flex-wrap items-center justify-between gap-3 border-danger/30 bg-danger-soft px-5 py-4">
          <p className="text-sm font-semibold text-danger">This account is locked after {user.failedLoginAttempts} failed attempts.</p>
          <button className="btn-primary" disabled={busy === 'unlock'}
            onClick={() => run('unlock', () => api.post(`/admin/unlock/${user._id}`), 'Account unlocked. The lockout ticket was resolved.')}>
            {busy === 'unlock' ? 'Unlocking…' : 'Unlock account'}
          </button>
        </section>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <form className="panel p-6" onSubmit={(e) => { e.preventDefault(); run('account', () => api.patch(`/crm/customers/${id}`, account), 'Customer saved.'); }}>
          <h2 className="text-lg font-bold">Account</h2>
          <div className="mt-4 space-y-4">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Company</span>
              <input className="field" value={account.company} maxLength={100} onChange={(e) => setAccount({ ...account, company: e.target.value })} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Internal notes</span>
              <textarea className="field min-h-[80px]" value={account.notes} maxLength={1000} onChange={(e) => setAccount({ ...account, notes: e.target.value })} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Status</span>
              <select className="field" value={account.status} onChange={(e) => setAccount({ ...account, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Deactivated (cannot sign in)</option>
              </select></label>
          </div>
          <button className="btn-primary mt-5" disabled={busy === 'account'}>{busy === 'account' ? 'Saving…' : 'Save account'}</button>
        </form>

        <form className="panel p-6" onSubmit={(e) => { e.preventDefault(); run('sub', () => api.patch(`/crm/customers/${id}/subscription`, { ...sub, renewsAt: sub.renewsAt || null }), 'Subscription saved.'); }}>
          <h2 className="text-lg font-bold">Subscription</h2>
          <div className="mt-4 space-y-4">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Plan</span>
              <select className="field" value={sub.plan} onChange={(e) => setSub({ ...sub, plan: e.target.value })}>
                <option value="free">Free</option><option value="pro">Pro</option><option value="enterprise">Enterprise</option>
              </select></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Status</span>
              <select className="field" value={sub.status} onChange={(e) => setSub({ ...sub, status: e.target.value })}>
                <option value="active">Active</option><option value="past_due">Past due</option><option value="cancelled">Cancelled</option>
              </select></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Renews on</span>
              <input type="date" className="field" value={sub.renewsAt} onChange={(e) => setSub({ ...sub, renewsAt: e.target.value })} /></label>
          </div>
          <button className="btn-primary mt-5" disabled={busy === 'sub'}>{busy === 'sub' ? 'Saving…' : 'Save subscription'}</button>
        </form>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[300px_1fr]">
        <section className="panel p-6">
          <h2 className="mb-5 text-lg font-bold">Security health</h2>
          <HealthRing health={health} />
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Support tickets <span className="text-ink-300">{tickets.length}</span></h2>
          {tickets.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">This customer has not raised any tickets.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto">
              {tickets.map((t) => (
                <li key={t._id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">{t.subject}</p>
                    <span className="text-xs font-semibold text-ink-300">{timeAgo(t.createdAt)}</span>
                  </div>
                  <div className="mt-2"><TicketBadges ticket={t} /></div>
                  <div className="mt-2"><TicketBody ticket={t} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel mt-5 overflow-hidden">
        <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Devices</h2>
        <DevicesList devices={devices.map((d) => ({ ...d, current: false }))} />
      </section>

      <section className="panel mt-5 overflow-hidden">
        <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Recent activity</h2>
        <AuditTimeline logs={activity} emptyText="No activity recorded for this customer yet." />
      </section>
    </div>
  );
}
