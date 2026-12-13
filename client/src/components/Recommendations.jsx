const STYLE = {
  alert: { bar: 'bg-danger', title: 'text-danger' },
  warn: { bar: 'bg-watch', title: 'text-watch' },
  good: { bar: 'bg-safe', title: 'text-safe' },
  info: { bar: 'bg-teal', title: 'text-teal' },
};

export default function Recommendations({ items }) {
  return (
    <ul className="space-y-4">
      {items.map((t) => (
        <li key={t.title} className="flex gap-3">
          <span className={`mt-0.5 w-1 shrink-0 self-stretch rounded ${STYLE[t.level].bar}`} aria-hidden="true" />
          <div>
            <p className={`text-sm font-bold ${STYLE[t.level].title}`}>{t.title}</p>
            <p className="mt-0.5 text-sm text-ink-500">{t.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
