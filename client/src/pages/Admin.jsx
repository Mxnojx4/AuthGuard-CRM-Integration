import { useEffect, useState, useCallback } from 'react';
import api, { errorMessage } from '../api/client.js';
import AuditTimeline from '../components/AuditTimeline.jsx';
import ActivityChart from '../components/ActivityChart.jsx';
import { clock } from '../lib/format.js';
import { TZ } from '../lib/tz.js';

export default function Admin() {
  const [locked, setLocked] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [overview, setOverview] = useState(null);
  const [notice, setNotice] = useState(null); // { ok, text }
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [l, b, g, o] = await Promise.all([api.get('/admin/locked'), api.get('/admin/blocked-ips'), api.get('/admin/logs'), api.get('/admin/overview', { params: { tz: TZ } })]);
      setOverview(o.data);
      setLocked(l.data.accounts);
      setBlocks(b.data.blocks);
      setLogs(g.data.logs);
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const unlock = async (id) => {
    setBusyId(id);
    try {
      const { data } = await api.post(`/admin/unlock/${id}`);
      setNotice({ ok: true, text: data.message });
      await load();
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold">Threat monitor</h1>
      <p className="mt-1 text-ink-500">Locked accounts, blocked networks and recent activity across all users.</p>

      {notice && (
        <p role="status" className={`mt-5 rounded-lg px-4 py-3 text-sm font-semibold ${notice.ok ? 'bg-safe-soft text-safe' : 'bg-danger-soft text-danger'}`}>
          {notice.text}
        </p>
      )}

      {overview && (
        <>
          <section className="panel mt-7 grid grid-cols-2 divide-x divide-y divide-line overflow-hidden sm:grid-cols-5 sm:divide-y-0">
            {[
              ['Users', overview.totals.users, 'text-ink'],
              ['Locked now', overview.totals.lockedNow, overview.totals.lockedNow ? 'text-watch' : 'text-ink'],
              ['Blocked IPs', overview.totals.blockedNow, overview.totals.blockedNow ? 'text-danger' : 'text-ink'],
              ['Failed in 24 h', overview.totals.failed24h, overview.totals.failed24h ? 'text-danger' : 'text-ink'],
              ['High risk in 24 h', overview.totals.highRisk24h, overview.totals.highRisk24h ? 'text-danger' : 'text-ink'],
            ].map(([label, value, tone]) => (
              <div key={label} className="px-5 py-5">
                <p className="text-sm text-ink-500">{label}</p>
                <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${tone}`}>{value}</p>
              </div>
            ))}
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
            <section className="panel p-6">
              <h2 className="mb-4 text-lg font-bold">Sign-ins across all users, 7 days</h2>
              <ActivityChart activity={overview.activity} />
            </section>
            <section className="panel p-6">
              <h2 className="mb-4 text-lg font-bold">Most failures in 24 h</h2>
              {overview.topIps.length === 0 ? (
                <p className="text-sm text-ink-500">No failed sign-ins in the last day.</p>
              ) : (
                <ul className="space-y-3">
                  {overview.topIps.map((t) => (
                    <li key={t.ip} className="flex items-center justify-between text-sm">
                      <span className="rounded bg-mist px-2 py-0.5 font-bold">{t.ip}</span>
                      <span className="text-ink-500"><b className="text-danger">{t.failures}</b> failures on {t.accounts} account{t.accounts !== 1 ? 's' : ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Locked accounts <span className="text-ink-300">{locked.length}</span></h2>
          {locked.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">No accounts are locked right now.</p>
          ) : (
            <ul className="divide-y divide-line">
              {locked.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{u.email}</p>
                    <p className="text-sm text-ink-500">{u.failedLoginAttempts} failed attempts, unlocks in <span className="font-semibold tabular-nums">{clock(u.remainingSeconds)}</span></p>
                  </div>
                  <button className="btn-primary py-2" onClick={() => unlock(u.id)} disabled={busyId === u.id}>
                    {busyId === u.id ? 'Unlocking…' : 'Unlock'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Blocked networks <span className="text-ink-300">{blocks.length}</span></h2>
          {blocks.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">No IP addresses are blocked right now.</p>
          ) : (
            <ul className="divide-y divide-line">
              {blocks.map((b) => (
                <li key={b.ip} className="px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-mist px-2 py-0.5 text-sm font-bold">{b.ip}</span>
                    <span className="text-sm font-semibold tabular-nums text-danger">{clock(b.remainingSeconds)} left</span>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-500">{b.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel mt-5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">Recent events, all users</h2>
          <button className="btn-ghost py-2" onClick={load}>Refresh</button>
        </div>
        <AuditTimeline logs={logs} showEmail />
      </section>
    </div>
  );
}
