import { timeAgo, fullTime } from '../lib/format.js';

const icon = (os = '') => (/android|ios/i.test(os) ? 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm5 17.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' : 'M3 5h18v11H3zM8 20h8v-2H8z');

export default function DevicesList({ devices }) {
  if (!devices.length) return <p className="px-5 py-8 text-center text-sm text-ink-500">No devices recorded yet.</p>;
  return (
    <ul className="grid gap-px bg-line sm:grid-cols-2">
      {devices.map((d) => (
        <li key={`${d.browser}${d.os}${d.ip}`} className="flex gap-3 bg-white px-5 py-4">
          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-ink-300" fill="currentColor" aria-hidden="true"><path d={icon(d.os)} /></svg>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
              {d.browser} on {d.os}
              {d.current && <span className="rounded-full bg-teal-soft px-2 py-0.5 text-xs font-bold text-teal">This device</span>}
            </p>
            <p className="mt-0.5 text-sm text-ink-500">
              <span className="rounded bg-mist px-1.5 py-0.5 text-xs font-semibold text-ink-700">{d.ip}</span>
              <span className="ml-2" title={fullTime(d.lastSeen)}>last seen {timeAgo(d.lastSeen)}</span>
            </p>
            <p className="mt-0.5 text-xs text-ink-300">{d.count} sign-in{d.count > 1 ? 's' : ''}, first on {fullTime(d.firstSeen)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
