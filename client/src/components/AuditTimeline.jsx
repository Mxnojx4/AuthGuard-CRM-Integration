import { EVENT, timeAgo, fullTime } from '../lib/format.js';
import RiskBadge from './RiskBadge.jsx';

export default function AuditTimeline({ logs, showEmail = false, emptyText = 'No events match this filter yet.' }) {
  if (!logs.length) return <p className="px-5 py-10 text-center text-sm text-ink-500">{emptyText}</p>;

  return (
    <ul className="divide-y divide-line">
      {logs.map((log) => {
        const meta = EVENT[log.type];
        const showRisk = log.type === 'LOGIN_SUCCESS' || log.type === 'LOGIN_FAILED';
        return (
          <li key={log._id} className="relative flex gap-4 px-5 py-4">
            <span className={`absolute inset-y-3 left-0 w-1 rounded-r ${meta.bar}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-bold ${meta.text}`}>{meta.label}</span>
                {showRisk && <RiskBadge level={log.riskLevel} score={log.riskScore} />}
                {log.newDevice && (
                  <span className="rounded-full bg-watch-soft px-2.5 py-0.5 text-xs font-bold text-watch">New device</span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-500">
                {showEmail && log.email && <span className="font-semibold text-ink">{log.email}&nbsp; </span>}
                {log.browser ? `${log.browser} on ${log.os}` : 'No device info'}
                {log.ip && <span className="ml-3 rounded bg-mist px-1.5 py-0.5 text-xs font-semibold text-ink-700">{log.ip}</span>}
              </p>
              {log.note && <p className="mt-1 text-sm text-ink-500">{log.note}</p>}
              {log.riskReasons?.length > 0 && log.riskLevel !== 'LOW' && (
                <p className="mt-1 text-xs text-ink-500">{log.riskReasons.join('. ')}.</p>
              )}
            </div>
            <time dateTime={log.createdAt} title={fullTime(log.createdAt)} className="shrink-0 text-xs font-semibold text-ink-300">
              {timeAgo(log.createdAt)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
