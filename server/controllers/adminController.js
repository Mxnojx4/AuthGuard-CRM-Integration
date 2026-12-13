const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const BlockedIP = require('../models/BlockedIP');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const getClientInfo = require('../utils/clientInfo');
const { secondsLeft, daysAgo } = require('../utils/time');
const { safeTz, getActivity } = require('../services/insightService');
const crm = require('../services/crm');

exports.lockedAccounts = catchAsync(async (req, res) => {
  const users = await User.find({ lockUntil: { $gt: new Date() } }).sort({ lockUntil: -1 }).lean();
  res.json({
    success: true,
    accounts: users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      failedLoginAttempts: u.failedLoginAttempts,
      lockUntil: u.lockUntil,
      remainingSeconds: secondsLeft(u.lockUntil),
    })),
  });
});

exports.unlock = catchAsync(async (req, res) => {
  const target = await User.findById(req.params.userId);
  if (!target) throw new AppError('User not found', 404);
  if (!target.isLocked()) throw new AppError('This account is not locked', 409);

  target.lockUntil = null;
  target.failedLoginAttempts = 0;
  await target.save();

  await AuditLog.create({
    user: target._id,
    email: target.email,
    type: 'ACCOUNT_UNLOCKED',
    ...getClientInfo(req),
    note: `Unlocked by ${req.user.email}`,
  });
  await crm.onAccountUnlocked(target, req.user);
  res.json({ success: true, message: `${target.email} has been unlocked` });
});

exports.blockedIps = catchAsync(async (req, res) => {
  const blocks = await BlockedIP.find({ blockedUntil: { $gt: new Date() } }).sort({ blockedUntil: -1 }).lean();
  res.json({
    success: true,
    blocks: blocks.map((b) => ({ ip: b.ip, reason: b.reason, remainingSeconds: secondsLeft(b.blockedUntil) })),
  });
});

exports.logs = catchAsync(async (req, res) => {
  const filter = {};
  if (AuditLog.TYPES.includes(req.query.type)) filter.type = req.query.type;
  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(40).lean();
  res.json({ success: true, logs });
});

exports.overview = catchAsync(async (req, res) => {
  const tz = safeTz(req.query.tz);
  const since = daysAgo(1);
  const [users, lockedNow, blockedNow, failed24h, highRisk24h, activity, topIps] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ lockUntil: { $gt: new Date() } }),
    BlockedIP.countDocuments({ blockedUntil: { $gt: new Date() } }),
    AuditLog.countDocuments({ type: 'LOGIN_FAILED', createdAt: { $gte: since } }),
    AuditLog.countDocuments({ type: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED'] }, riskLevel: 'HIGH', createdAt: { $gte: since } }),
    getActivity({}, tz),
    AuditLog.aggregate([
      { $match: { type: 'LOGIN_FAILED', createdAt: { $gte: since } } },
      { $group: { _id: '$ip', failures: { $sum: 1 }, accounts: { $addToSet: '$email' } } },
      { $sort: { failures: -1 } },
      { $limit: 5 },
    ]),
  ]);
  res.json({
    success: true,
    totals: { users, lockedNow, blockedNow, failed24h, highRisk24h },
    activity,
    topIps: topIps.map((t) => ({ ip: t._id, failures: t.failures, accounts: t.accounts.length })),
  });
});
