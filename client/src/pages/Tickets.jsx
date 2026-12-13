import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import TicketBody, { TicketBadges } from '../components/TicketCard.jsx';
import { timeAgo } from '../lib/format.js';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
];

function Ticket({ ticket, onChanged, onError }) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); await onChanged(); } catch (e) { onError(errorMessage(e)); } finally { setBusy(false); }
  };
  const patch = (body) => run(() => api.patch(`/crm/tickets/${ticket._id}`, body));
  const send = (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    run(async () => { await api.post(`/crm/tickets/${ticket._id}/replies`, { text: reply }); setReply(''); });
  };

  return (
    <li className="px-5 py-4">
      <button className="flex w-full flex-wrap items-start justify-between gap-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <span className="block font-bold">{ticket.subject}</span>
          <span className="text-sm text-ink-500">{ticket.user?.name} ({ticket.user?.email})</span>
        </span>
        <span className="flex flex-col items-end gap-2">
          <TicketBadges ticket={ticket} />
          <span className="text-xs font-semibold text-ink-300">{timeAgo(ticket.createdAt)}</span>
        </span>
      </button>

      {open && (
        <div className="mt-4 border-t border-line pt-4">
          <TicketBody ticket={ticket} />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select className="field w-auto py-2" value={ticket.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })} aria-label="Status">
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select className="field w-auto py-2" value={ticket.priority} disabled={busy} onChange={(e) => patch({ priority: e.target.value })} aria-label="Priority">
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <Link to={`/admin/customers/${ticket.customer}`} className="text-sm font-semibold text-teal hover:underline">Open customer</Link>
          </div>
          <form onSubmit={send} className="mt-4 flex gap-3">
            <input className="field" placeholder="Write a reply" value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} aria-label="Reply" />
            <button className="btn-primary" disabled={busy || !reply.trim()}>Reply</button>
          </form>
        </div>
      )}
    </li>
  );
}

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(
    () => api.get('/crm/tickets', { params: { status } }).then((r) => { setTickets(r.data.tickets); setError(''); }).catch((e) => setError(errorMessage(e))),
    [status]
  );
  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <h1 className="text-3xl font-bold">Support tickets</h1>
      <p className="mt-1 text-ink-500">Lockouts open a ticket automatically. Unlocking the account resolves it.</p>
      {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">{error}</p>}

      <section className="panel mt-7 overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3" role="group" aria-label="Filter tickets">
          {FILTERS.map((f) => (
            <button key={f.value} aria-pressed={status === f.value} onClick={() => setStatus(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${status === f.value ? 'bg-ink text-white' : 'bg-mist text-ink-500 hover:bg-line'}`}>
              {f.label}
            </button>
          ))}
        </div>
        {tickets.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-500">No tickets here. Customers can raise one from their Support page.</p>
        ) : (
          <ul className="divide-y divide-line">
            {tickets.map((t) => <Ticket key={t._id} ticket={t} onChanged={load} onError={setError} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
