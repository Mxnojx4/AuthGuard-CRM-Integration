// Five pips that fill as failed attempts are used up.
export default function AttemptPips({ left, max = 5 }) {
  const used = left === null ? 0 : max - left;
  return (
    <div className="flex items-center gap-3" aria-label={`${max - used} of ${max} attempts left`}>
      <div className="flex gap-1.5">
        {Array.from({ length: max }).map((_, i) => (
          <span key={i} className={`h-2.5 w-7 rounded-full transition-colors ${i < used ? 'bg-danger' : 'bg-line'}`} />
        ))}
      </div>
      <span className={`text-sm font-semibold ${used ? 'text-danger' : 'text-ink-500'}`}>
        {left === null ? `${max} attempts before a lock` : left > 0 ? `${left} left` : 'Locked'}
      </span>
    </div>
  );
}
