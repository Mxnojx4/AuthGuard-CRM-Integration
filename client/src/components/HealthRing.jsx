const TONE = {
  GOOD: { color: '#1E9E6A', label: 'Good' },
  FAIR: { color: '#C98A00', label: 'Fair' },
  POOR: { color: '#D1453B', label: 'Needs attention' },
};

export default function HealthRing({ health }) {
  const tone = TONE[health.level];
  const r = 56;
  const c = 2 * Math.PI * r;

  return (
    <div>
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 140 140" className="-rotate-90" role="img" aria-label={`Security health score ${health.value} out of 100`}>
          <circle cx="70" cy="70" r={r} fill="none" stroke="#EEF2F5" strokeWidth="12" />
          <circle cx="70" cy="70" r={r} fill="none" stroke={tone.color} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - health.value / 100)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="font-display text-4xl font-bold leading-none">{health.value}</span>
          <span className="mt-1 text-xs font-semibold" style={{ color: tone.color }}>{tone.label}</span>
        </div>
      </div>

      <ul className="mt-5 space-y-2 text-sm">
        {health.breakdown.map((b) => (
          <li key={b.key} className="flex items-center justify-between">
            <span className="text-ink-500">{b.label} <span className="text-ink-300">x {b.count}</span></span>
            <span className={`font-semibold tabular-nums ${b.points ? 'text-danger' : 'text-ink-300'}`}>
              {b.points ? `-${b.points}` : '0'}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-300">Based on the last {health.windowDays} days.</p>
    </div>
  );
}
