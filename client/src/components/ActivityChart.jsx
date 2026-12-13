const dayName = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });

// Paired bars per day: successful sign-ins (green) and failed attempts (red).
export default function ActivityChart({ activity }) {
  const max = Math.max(1, ...activity.flatMap((d) => [d.success, d.failed]));
  const totalOk = activity.reduce((n, d) => n + d.success, 0);
  const totalBad = activity.reduce((n, d) => n + d.failed, 0);

  if (totalOk + totalBad === 0) {
    return <p className="grid h-44 place-items-center text-center text-sm text-ink-500">No sign-in activity in the last 7 days.</p>;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-safe" />{totalOk} successful</span>
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-danger" />{totalBad} failed</span>
      </div>
      <div className="flex h-40 items-end gap-2 border-b border-line">
        {activity.map((d) => (
          <div key={d.date} className="flex h-full flex-1 items-end justify-center gap-1" title={`${d.date}: ${d.success} successful, ${d.failed} failed`}>
            <div className="w-full max-w-[18px] rounded-t bg-safe" style={{ height: `${(d.success / max) * 100}%`, minHeight: d.success ? 4 : 0 }} />
            <div className="w-full max-w-[18px] rounded-t bg-danger" style={{ height: `${(d.failed / max) * 100}%`, minHeight: d.failed ? 4 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {activity.map((d) => (
          <span key={d.date} className="flex-1 text-center text-xs font-semibold text-ink-300">{dayName(d.date)}</span>
        ))}
      </div>
    </div>
  );
}
