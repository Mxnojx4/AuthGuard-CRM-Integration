import { useEffect, useState } from 'react';
import { clock } from '../lib/format.js';

// Ring that drains while the lock runs. Uses an end timestamp so it stays accurate if the tab sleeps.
export default function LockCountdown({ seconds, total = 900, title, hint, onDone }) {
  const [end] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const tick = () => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) onDone?.();
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [end, onDone]);

  const r = 34;
  const c = 2 * Math.PI * r;
  const progress = Math.min(1, left / Math.max(total, seconds));

  return (
    <div role="alert" className="flex items-center gap-4 rounded-xl border border-danger/25 bg-danger-soft p-4">
      <div className="relative h-20 w-20 shrink-0">
        <svg viewBox="0 0 80 80" className="-rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="#D1453B" strokeOpacity=".18" strokeWidth="6" />
          <circle cx="40" cy="40" r={r} fill="none" stroke="#D1453B" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-lg font-bold tabular-nums text-danger">
          {clock(left)}
        </span>
      </div>
      <div>
        <p className="font-display text-lg font-bold text-danger">{title}</p>
        <p className="text-sm text-ink-500">{hint}</p>
      </div>
    </div>
  );
}
