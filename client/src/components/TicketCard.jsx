import Badge, { TICKET_TONE, PRIORITY_TONE, label } from './Badge.jsx';
import { timeAgo, fullTime } from '../lib/format.js';

// Read-only ticket body with its conversation. Used by both the customer and admin views.
export default function TicketBody({ ticket }) {
  return (
    <div>
      {ticket.description && <p className="whitespace-pre-wrap text-sm text-ink-700">{ticket.description}</p>}
      {ticket.replies?.length > 0 && (
        <ul className="mt-4 space-y-3 border-l-2 border-line pl-4">
          {ticket.replies.map((r) => (
            <li key={r._id}>
              <p className="text-xs font-semibold text-ink-300">
                {r.author} <span className="font-normal">({r.role})</span>, <time title={fullTime(r.createdAt)}>{timeAgo(r.createdAt)}</time>
              </p>
              <p className="mt-0.5 whitespace-pre-wrap text-sm">{r.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TicketBadges({ ticket }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge tone={TICKET_TONE[ticket.status]}>{label(ticket.status)}</Badge>
      <Badge tone={PRIORITY_TONE[ticket.priority]}>{label(ticket.priority)} priority</Badge>
      {ticket.source === 'lockout' && <Badge tone="ink">Auto-created</Badge>}
    </span>
  );
}
