import { useEffect, useState, useCallback } from 'react';
import api, { errorMessage } from '../api/client.js';
import TicketBody, { TicketBadges } from '../components/TicketCard.jsx';
import { timeAgo } from '../lib/format.js';

export default function Support() {
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState({ subject: '', description: '', priority: 'medium' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    api.get('/support').then((r) => setTickets(r.data.tickets)).catch((e) => setNotice({ ok: false, text: errorMessage(e) }));
  }, []);
  useEffect(load, [load]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.post('/support', form);
      setForm({ subject: '', description: '', priority: 'medium' });
      setNotice({ ok: true, text: 'Request sent. We will reply here.' });
      load();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold">Support</h1>
      <p className="mt-1 text-ink-500">Ask for help with your account. Replies from our team appear on your request.</p>

      <div className="mt-7 grid gap-5 lg:grid-cols-[380px_1fr]">
        <form onSubmit={submit} className="panel self-start p-6" noValidate>
          <h2 className="text-lg font-bold">New request</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Subject</span>
              <input className="field" name="subject" value={form.subject} onChange={onChange} maxLength={120} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">What happened?</span>
              <textarea className="field min-h-[110px]" name="description" value={form.description} onChange={onChange} maxLength={2000} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Priority</span>
              <select className="field" name="priority" value={form.priority} onChange={onChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          {notice && (
            <p role="status" className={`mt-4 rounded-lg px-3.5 py-2.5 text-sm font-semibold ${notice.ok ? 'bg-safe-soft text-safe' : 'bg-danger-soft text-danger'}`}>{notice.text}</p>
          )}
          <button className="btn-primary mt-5 w-full" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
        </form>

        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-lg font-bold">Your requests</h2>
          {tickets.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">No requests yet. Use the form to contact support.</p>
          ) : (
            <ul className="divide-y divide-line">
              {tickets.map((t) => (
                <li key={t._id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-bold">{t.subject}</p>
                    <span className="text-xs font-semibold text-ink-300">{timeAgo(t.createdAt)}</span>
                  </div>
                  <div className="mt-2"><TicketBadges ticket={t} /></div>
                  <div className="mt-3"><TicketBody ticket={t} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
