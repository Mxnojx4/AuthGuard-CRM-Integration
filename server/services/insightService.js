const AuditLog = require('../models/AuditLog');
const { daysAgo } = require('../utils/time');

// Falls back to UTC if the browser sends a timezone MongoDB doesn't know.
const safeTz = (tz) => {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
};

const dayKey = (date, tz) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

// Per-day counts of successful, failed and locked events for the last `days` days (zero-filled).
async function getActivity(match, tz, days = 7) {
  const rows = await AuditLog.aggregate([
    { $match: { ...match, createdAt: { $gte: daysAgo(days) }, type: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'ACCOUNT_LOCKED'] } } },
    { $group: { _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, type: '$type' }, n: { $sum: 1 } } },
  ]);

  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push({ date: dayKey(new Date(Date.now() - i * 86400000), tz), success: 0, failed: 0, locked: 0 });
  }
  const byDate = Object.fromEntries(out.map((d) => [d.date, d]));
  rows.forEach((r) => {
    const d = byDate[r._id.day];
    if (!d) return;
    if (r._id.type === 'LOGIN_SUCCESS') d.success = r.n;
    if (r._id.type === 'LOGIN_FAILED') d.failed = r.n;
    if (r._id.type === 'ACCOUNT_LOCKED') d.locked = r.n;
  });
  return out;
}

// Distinct browser + OS + IP combinations the user has signed in from.
async function getDevices(userId, client) {
  const rows = await AuditLog.aggregate([
    { $match: { user: userId, type: 'LOGIN_SUCCESS' } },
    { $group: { _id: { browser: '$browser', os: '$os', ip: '$ip' }, count: { $sum: 1 }, firstSeen: { $min: '$createdAt' }, lastSeen: { $max: '$createdAt' } } },
    { $sort: { lastSeen: -1 } },
    { $limit: 6 },
  ]);
  return rows.map((r) => ({
    browser: r._id.browser,
    os: r._id.os,
    ip: r._id.ip,
    count: r.count,
    firstSeen: r.firstSeen,
    lastSeen: r.lastSeen,
    current: r._id.browser === client.browser && r._id.os === client.os && r._id.ip === client.ip,
  }));
}

// Rule-based tips. Each rule reads one number the user can verify on the dashboard.
function buildRecommendations({ health, devices, previousLogin }) {
  const count = (key) => health.breakdown.find((b) => b.key === key).count;
  const failed = count('failed');
  const locked = count('locked');
  const highRisk = count('highRisk');
  const tips = [];

  if (locked > 0) {
    tips.push({ level: 'alert', title: 'Your account was locked this week', text: 'Someone may be guessing your password. Review the failed attempts below and change your password if any look unfamiliar.' });
  }
  if (highRisk > 0) {
    tips.push({ level: 'alert', title: `${highRisk} high-risk sign-in${highRisk > 1 ? 's' : ''}`, text: 'Check the history for sign-ins from a new IP or device that you do not recognise.' });
  }
  if (failed >= 3 && locked === 0) {
    tips.push({ level: 'warn', title: `${failed} failed sign-ins this week`, text: 'A few typos are normal. If these were not you, use a longer, unique password.' });
  }
  if (devices.length >= 4) {
    tips.push({ level: 'warn', title: `Signed in from ${devices.length} devices`, text: 'Look through the device list and make sure you recognise every entry.' });
  }
  if (!previousLogin) {
    tips.push({ level: 'info', title: 'Baseline recorded', text: 'This is your first sign-in. Future sign-ins are compared with it to spot new devices and locations.' });
  }
  if (!tips.some((t) => t.level === 'alert' || t.level === 'warn')) {
    tips.unshift({ level: 'good', title: 'No suspicious activity', text: 'No lockouts, high-risk sign-ins or repeated failures in the last 7 days.' });
  }
  return tips;
}

module.exports = { safeTz, getActivity, getDevices, buildRecommendations };
