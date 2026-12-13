const STYLE = {
  LOW: 'bg-safe-soft text-safe',
  MEDIUM: 'bg-watch-soft text-watch',
  HIGH: 'bg-danger-soft text-danger',
};
const NAME = { LOW: 'Low risk', MEDIUM: 'Medium risk', HIGH: 'High risk' };

export default function RiskBadge({ level, score }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${STYLE[level] || STYLE.LOW}`}>
      {NAME[level] || NAME.LOW}{typeof score === 'number' ? ` ${score}` : ''}
    </span>
  );
}
