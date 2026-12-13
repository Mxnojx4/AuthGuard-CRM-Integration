const AuditLog = require('../models/AuditLog');
const BlockedIP = require('../models/BlockedIP');
const { minutesAgo } = require('../utils/time');

const WINDOW_MIN = 10;
const BLOCK_MIN = 30;
const STUFFING_THRESHOLD = 3; // distinct accounts failed from one IP

// Scores one login attempt from 0-100 using simple, explainable signals.
//   +25 IP never used by this user      +20 browser/OS never used by this user
//   +25 3+ failures in last 10 minutes  +30 same IP failing on other accounts
// Level: <30 LOW, <60 MEDIUM, otherwise HIGH.
async function assessRisk({ user, email, ip, browser, os }) {
  const since = minutesAgo(WINDOW_MIN);
  const reasons = [];
  let score = 0;
  let newDevice = false;

  if (user) {
    const past = await AuditLog.find({ user: user._id, type: 'LOGIN_SUCCESS' })
      .select('ip browser os')
      .limit(200)
      .lean();

    // A first-ever login has no baseline, so nothing counts as "new".
    if (past.length) {
      if (!past.some((l) => l.ip === ip)) {
        score += 25;
        newDevice = true;
        reasons.push('Sign-in from a new IP address');
      }
      if (!past.some((l) => l.browser === browser && l.os === os)) {
        score += 20;
        newDevice = true;
        reasons.push('Sign-in from a new browser or device');
      }
    }

    const recentFails = await AuditLog.countDocuments({
      user: user._id,
      type: 'LOGIN_FAILED',
      createdAt: { $gte: since },
    });
    if (recentFails >= 3) {
      score += 25;
      reasons.push(`${recentFails} failed attempts in the last ${WINDOW_MIN} minutes`);
    }
  }

  const otherAccounts = await AuditLog.distinct('email', {
    ip,
    type: 'LOGIN_FAILED',
    createdAt: { $gte: since },
    email: { $ne: email },
  });
  if (otherAccounts.length >= 2) {
    score += 30;
    reasons.push('This IP has also failed on other accounts');
  }

  score = Math.min(score, 100);
  const riskLevel = score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';
  return { riskScore: score, riskLevel, riskReasons: reasons, newDevice };
}

// Credential stuffing: one IP failing against 3+ different accounts in 10 minutes gets blocked.
async function evaluateCredentialStuffing(ip) {
  const emails = await AuditLog.distinct('email', {
    ip,
    type: 'LOGIN_FAILED',
    createdAt: { $gte: minutesAgo(WINDOW_MIN) },
  });
  if (emails.length < STUFFING_THRESHOLD) return false;

  const existing = await BlockedIP.findOne({ ip, blockedUntil: { $gt: new Date() } });
  if (existing) return true;

  await BlockedIP.findOneAndUpdate(
    { ip },
    {
      ip,
      reason: `Failed logins on ${emails.length} different accounts within ${WINDOW_MIN} minutes`,
      blockedUntil: new Date(Date.now() + BLOCK_MIN * 60 * 1000),
    },
    { upsert: true, new: true }
  );
  await AuditLog.create({
    type: 'IP_BLOCKED',
    ip,
    riskScore: 100,
    riskLevel: 'HIGH',
    note: `Blocked for ${BLOCK_MIN} minutes (credential stuffing)`,
  });
  return true;
}

module.exports = { assessRisk, evaluateCredentialStuffing };
