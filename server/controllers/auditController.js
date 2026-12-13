const AuditLog = require('../models/AuditLog');
const catchAsync = require('../utils/catchAsync');
const { toCsv } = require('../utils/csv');
const { computeHealth } = require('../services/scoreService');
const getClientInfo = require('../utils/clientInfo');
const { safeTz, getActivity, getDevices, buildRecommendations } = require('../services/insightService');

const buildFilter = (req) => {
  const filter = {};
  // Admins may export everything with ?scope=all; everyone else only sees their own events.
  if (!(req.user.role === 'admin' && req.query.scope === 'all')) filter.user = req.user._id;
  if (AuditLog.TYPES.includes(req.query.type)) filter.type = req.query.type;
  return filter;
};

exports.list = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = { user: req.user._id };
  if (AuditLog.TYPES.includes(req.query.type)) filter.type = req.query.type;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ success: true, logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

exports.stats = catchAsync(async (req, res) => {
  const user = req.user._id;
  const tz = safeTz(req.query.tz);
  const [logins, failed, locked, highRisk, recentLogins, health, activity, devices] = await Promise.all([
    AuditLog.countDocuments({ user, type: 'LOGIN_SUCCESS' }),
    AuditLog.countDocuments({ user, type: 'LOGIN_FAILED' }),
    AuditLog.countDocuments({ user, type: 'ACCOUNT_LOCKED' }),
    AuditLog.countDocuments({ user, type: 'LOGIN_SUCCESS', riskLevel: 'HIGH' }),
    AuditLog.find({ user, type: 'LOGIN_SUCCESS' }).sort({ createdAt: -1 }).limit(2).lean(),
    computeHealth(user),
    getActivity({ user }, tz),
    getDevices(user, getClientInfo(req)),
  ]);

  // recentLogins[0] is the sign-in happening now; [1] is the one before it.
  const previousLogin = recentLogins[1] || null;
  res.json({
    success: true,
    totals: { logins, failed, locked, highRisk },
    previousLogin,
    health,
    activity,
    devices,
    recommendations: buildRecommendations({ health, devices, previousLogin }),
  });
});

exports.exportCsv = catchAsync(async (req, res) => {
  const logs = await AuditLog.find(buildFilter(req)).sort({ createdAt: -1 }).limit(5000).lean();
  const csv = toCsv(
    ['Time (UTC)', 'Event', 'Email', 'IP', 'Browser', 'OS', 'Risk score', 'Risk level', 'New device', 'Note'],
    logs.map((l) => [
      new Date(l.createdAt).toISOString(), l.type, l.email, l.ip, l.browser, l.os,
      l.riskScore, l.riskLevel, l.newDevice ? 'yes' : 'no', l.note,
    ])
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=login-history.csv');
  res.send(csv);
});
