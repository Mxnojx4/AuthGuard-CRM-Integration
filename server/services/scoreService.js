const AuditLog = require('../models/AuditLog');
const { daysAgo } = require('../utils/time');

// Security Health Score = 100 - 5 per failed login - 20 per lockout - 10 per high-risk sign-in (last 7 days).
const PENALTIES = { failed: 5, locked: 20, highRisk: 10 };

async function computeHealth(userId) {
  const since = { $gte: daysAgo(7) };
  const [failed, locked, highRisk] = await Promise.all([
    AuditLog.countDocuments({ user: userId, type: 'LOGIN_FAILED', createdAt: since }),
    AuditLog.countDocuments({ user: userId, type: 'ACCOUNT_LOCKED', createdAt: since }),
    AuditLog.countDocuments({ user: userId, type: 'LOGIN_SUCCESS', riskLevel: 'HIGH', createdAt: since }),
  ]);

  const breakdown = [
    { key: 'failed', label: 'Failed sign-ins', count: failed, points: failed * PENALTIES.failed },
    { key: 'locked', label: 'Account lockouts', count: locked, points: locked * PENALTIES.locked },
    { key: 'highRisk', label: 'High-risk sign-ins', count: highRisk, points: highRisk * PENALTIES.highRisk },
  ];
  const value = Math.max(0, 100 - breakdown.reduce((sum, b) => sum + b.points, 0));
  const level = value >= 80 ? 'GOOD' : value >= 50 ? 'FAIR' : 'POOR';
  return { value, level, breakdown, windowDays: 7 };
}

module.exports = { computeHealth, PENALTIES };
