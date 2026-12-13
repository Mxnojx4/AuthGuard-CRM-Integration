export const EVENT = {
  LOGIN_SUCCESS:    { label: 'Signed in',          tone: 'safe',   bar: 'bg-safe',   text: 'text-safe',   soft: 'bg-safe-soft' },
  LOGIN_FAILED:     { label: 'Wrong password',     tone: 'danger', bar: 'bg-danger', text: 'text-danger', soft: 'bg-danger-soft' },
  ACCOUNT_LOCKED:   { label: 'Account locked',     tone: 'watch',  bar: 'bg-watch',  text: 'text-watch',  soft: 'bg-watch-soft' },
  ACCOUNT_UNLOCKED: { label: 'Unlocked by admin',  tone: 'teal',   bar: 'bg-teal',   text: 'text-teal',   soft: 'bg-teal-soft' },
  IP_BLOCKED:       { label: 'Network blocked',    tone: 'ink',    bar: 'bg-ink',    text: 'text-ink',    soft: 'bg-mist' },
};

export const FILTERS = [
  { value: '', label: 'All' },
  { value: 'LOGIN_SUCCESS', label: 'Signed in' },
  { value: 'LOGIN_FAILED', label: 'Failed' },
  { value: 'ACCOUNT_LOCKED', label: 'Locked' },
  { value: 'ACCOUNT_UNLOCKED', label: 'Unlocked' },
  { value: 'IP_BLOCKED', label: 'Blocked' },
];

export function timeAgo(date) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export const fullTime = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function clock(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
