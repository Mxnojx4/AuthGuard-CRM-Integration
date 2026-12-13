import { useEffect, useState, useCallback } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import HealthRing from '../components/HealthRing.jsx';
import AuditTimeline from '../components/AuditTimeline.jsx';
import RiskBadge from '../components/RiskBadge.jsx';
import ActivityChart from '../components/ActivityChart.jsx';
import Recommendations from '../components/Recommendations.jsx';
import DevicesList from '../components/DevicesList.jsx';
import { TZ } from '../lib/tz.js';
import { FILTERS, fullTime } from '../lib/format.js';

const Stat = ({ label, value, tone = 'text-ink' }) => (
  <div className="px-5 py-5">
    <p className="text-sm text-ink-500">{label}</p>
    <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${tone}`}>{value}</p>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.get('/audit/stats', { params: { tz: TZ } }).then((r) => setStats(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  const loadLogs = useCallback(() => {
    api.get('/audit', { params: { type, page, limit: 8 } })
      .then((r) => { setLogs(r.data.logs); setPages(r.data.pages); })
      .catch((e) => setError(errorMessage(e)));
  }, [type, page]);
  useEffect(loadLogs, [loadLogs]);

  const pick = (value) => { setType(value); setPage(1); };

  // Plain links can't send the Authorization header, so fetch the file as a blob and download it.
  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/audit/export', { params: { type }, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'login-history.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const prev = stats?.previousLogin;

  return (
    <div>
      <h1 className="text-3xl font-bold">Hi, {user.name.split(' ')[0]}</h1>
      <p className="mt-1 text-ink-500">Here is what has been happening on your account.</p>

      {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">{error}</p>}

      {stats && (
        <div className="mt-7 grid gap-5 lg:grid-cols-[300px_1fr]">
          <section className="panel p-6">
            <h2 className="mb-5 text-lg font-bold">Security health</h2>
            <HealthRing health={stats.health} />
          </section>

          <div className="space-y-5">
            <section className="panel flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              {prev ? (
                <>
                  <div>
                    <p className="text-sm text-ink-500">Previous sign-in</p>
                    <p className="font-semibold">{prev.browser} on {prev.os} from {prev.ip}</p>
                    <p className="text-sm text-ink-500">{fullTime(prev.createdAt)}</p>
                  </div>
                  <RiskBadge level={prev.riskLevel} score={prev.riskScore} />
                </>
              ) : (
                <p className="text-sm text-ink-500">This is your first sign-in. Future sign-ins are compared against it to spot new devices.</p>
              )}
            </section>

            <section className="panel grid grid-cols-2 divide-x divide-y divide-line overflow-hidden sm:grid-cols-4 sm:divide-y-0">
              <Stat label="Successful sign-ins" value={stats.totals.logins} tone="text-safe" />
              <Stat label="Failed attempts" value={stats.totals.failed} tone={stats.totals.failed ? 'text-danger' : 'text-ink'} />
              <Stat label="Times locked" value={stats.totals.locked} tone={stats.totals.locked ? 'text-watch' : 'text-ink'} />
              <Stat label="High-risk sign-ins" value={stats.totals.highRisk} tone={stats.totals.highRisk ? 'text-danger' : 'text-ink'} />
            </section>
          </div>
        </div>
      )}

      {stats && (
        <>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
            <section className="panel p-6">
              <h2 className="mb-4 text-lg font-bold">Last 7 days</h2>
              <ActivityChart activity={stats.activity} />
            </section>
            <section className="panel p-6">
              <h2 className="mb-4 text-lg font-bold">What to do</h2>
              <Recommendations items={stats.recommendations} />
            </section>
          </div>

          <section className="panel mt-5 overflow-hidden">
            <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Where you have signed in from</h2>
            <DevicesList devices={stats.devices} />
          </section>
        </>
      )}

      <section className="panel mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">Sign-in history</h2>
          <button onClick={exportCsv} disabled={exporting} className="btn-ghost py-2">{exporting ? 'Exporting…' : 'Export CSV'}</button>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3" role="group" aria-label="Filter events">
          {FILTERS.map((f) => (
            <button key={f.value} onClick={() => pick(f.value)} aria-pressed={type === f.value}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                type === f.value ? 'bg-ink text-white' : 'bg-mist text-ink-500 hover:bg-line'
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        <AuditTimeline logs={logs} />

        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <button className="btn-ghost py-1.5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-sm text-ink-500">Page {page} of {pages}</span>
            <button className="btn-ghost py-1.5" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
