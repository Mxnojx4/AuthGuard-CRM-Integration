const TONES = {
  safe: 'bg-safe-soft text-safe',
  watch: 'bg-watch-soft text-watch',
  danger: 'bg-danger-soft text-danger',
  teal: 'bg-teal-soft text-teal',
  ink: 'bg-mist text-ink-500',
};

export default function Badge({ tone = 'ink', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
}

export const PLAN_TONE = { free: 'ink', pro: 'teal', enterprise: 'teal' };
export const SUB_TONE = { active: 'safe', past_due: 'watch', cancelled: 'danger' };
export const TICKET_TONE = { open: 'watch', in_progress: 'teal', resolved: 'safe' };
export const PRIORITY_TONE = { low: 'ink', medium: 'watch', high: 'danger' };
export const label = (s) => s.replace('_', ' ').replace(/^./, (c) => c.toUpperCase());
