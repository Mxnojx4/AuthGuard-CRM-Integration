import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import Badge, { PLAN_TONE, SUB_TONE, label } from '../components/Badge.jsx';

const Stat = ({ label: l, value, tone = 'text-ink' }) => (
  <div className="px-5 py-5">
    <p className="text-sm text-ink-500">{l}</p>
    <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${tone}`}>{value}</p>
  </div>
);

export default function Customers() {
  const [summary, setSummary] = useState(null);
  const [data, setData] = useState({ customers: [], total: 0, pages: 1 });
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => { const id = setTimeout(() => { setSearch(input); setPage(1); }, 300); return () => clearTimeout(id); }, [input]);

  useEffect(() => {
    api.get('/crm/customers', { params: { search, status, page } })
      .then((r) => { setData(r.data); setError(''); })
      .then(() => api.get('/crm/summary'))
      .then((r) => setSummary(r.data.summary))
      .catch((e) => setError(errorMessage(e)));
  }, [search, status, page]);

  return (
    <div>
      <h1 className="text-3xl font-bold">Customers</h1>
      <p className="mt-1 text-ink-500">Accounts, subscriptions and support load in one place.</p>

      {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">{error}</p>}

      {summary && (
        <section className="panel mt-7 grid grid-cols-2 divide-x divide-y divide-line overflow-hidden sm:grid-cols-4 sm:divide-y-0">
          <Stat label="Customers" value={summary.customers} />
          <Stat label="Active subscriptions" value={summary.activeSubs} tone="text-safe" />
          <Stat label="Past due" value={summary.pastDue} tone={summary.pastDue ? 'text-watch' : 'text-ink'} />
          <Stat label="Open tickets" value={summary.openTickets} tone={summary.openTickets ? 'text-danger' : 'text-ink'} />
        </section>
      )}

      <section className="panel mt-5 overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line px-5 py-4">
          <input className="field max-w-xs" placeholder="Search name, email or company" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Search customers" />
          <select className="field w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {data.customers.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-500">No customers match. Registered users appear here automatically.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-mist text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Plan</th>
                  <th className="px-3 py-3 font-semibold">Subscription</th>
                  <th className="px-3 py-3 font-semibold">Account</th>
                  <th className="px-3 py-3 font-semibold">Open tickets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.customers.map((c) => (
                  <tr key={c._id} className="hover:bg-mist/60">
                    <td className="px-5 py-3.5">
                      <Link to={`/admin/customers/${c._id}`} className="font-bold text-teal hover:underline">{c.user.name}</Link>
                      <p className="text-ink-500">{c.user.email}{c.company && `, ${c.company}`}</p>
                    </td>
                    <td className="px-3 py-3.5">{c.subscription && <Badge tone={PLAN_TONE[c.subscription.plan]}>{label(c.subscription.plan)}</Badge>}</td>
                    <td className="px-3 py-3.5">{c.subscription && <Badge tone={SUB_TONE[c.subscription.status]}>{label(c.subscription.status)}</Badge>}</td>
                    <td className="px-3 py-3.5">
                      {c.status === 'inactive' ? <Badge tone="ink">Deactivated</Badge> : c.locked ? <Badge tone="danger">Locked</Badge> : <Badge tone="safe">Active</Badge>}
                    </td>
                    <td className="px-3 py-3.5 font-semibold tabular-nums">{c.openTickets || <span className="text-ink-300">0</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data.pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <button className="btn-ghost py-1.5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-sm text-ink-500">Page {page} of {data.pages}</span>
            <button className="btn-ghost py-1.5" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
