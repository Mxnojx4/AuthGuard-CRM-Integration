const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const BlockedIP = require('../models/BlockedIP');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const getClientInfo = require('../utils/clientInfo');
const { secondsLeft } = require('../utils/time');
const { assessRisk, evaluateCredentialStuffing } = require('../services/riskService');
const crm = require('../services/crm');

const MAX_ATTEMPTS = () => Number(process.env.MAX_FAILED_ATTEMPTS || 5);
const LOCK_MS = () => Number(process.env.LOCK_MINUTES || 15) * 60 * 1000;

// Compared against when the email doesn't exist, so response time doesn't reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

exports.register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new AppError('An account with this email already exists', 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  await crm.onUserRegistered(user);
  res.status(201).json({ success: true, message: 'Account created. You can sign in now.', user: user.toSafeJSON() });
});

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const client = getClientInfo(req);

  // 1. IP block (credential-stuffing defence)
  const blocked = await BlockedIP.findOne({ ip: client.ip, blockedUntil: { $gt: new Date() } });
  if (blocked) {
    throw new AppError('Too many suspicious attempts from your network. Try again later.', 403, {
      code: 'IP_BLOCKED',
      remainingSeconds: secondsLeft(blocked.blockedUntil),
    });
  }

  // 2. Account lock: refuse before even checking the password
  const user = await User.findOne({ email }).select('+passwordHash');
  if (user && user.isLocked()) {
    throw new AppError('This account is temporarily locked after too many failed attempts.', 423, {
      code: 'ACCOUNT_LOCKED',
      remainingSeconds: secondsLeft(user.lockUntil),
    });
  }

  // 3. Lock expired: start fresh
  if (user && user.lockUntil) {
    user.lockUntil = null;
    user.failedLoginAttempts = 0;
  }

  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  const risk = await assessRisk({ user, email, ...client });

  // 4. Wrong password
  if (!user || !passwordOk) {
    await AuditLog.create({ user: user ? user._id : null, email, type: 'LOGIN_FAILED', ...client, ...risk });

    let locked = false;
    let attemptsLeft;
    if (user) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_ATTEMPTS()) {
        user.lockUntil = new Date(Date.now() + LOCK_MS());
        locked = true;
        await AuditLog.create({
          user: user._id,
          email,
          type: 'ACCOUNT_LOCKED',
          ...client,
          riskScore: 100,
          riskLevel: 'HIGH',
          note: `Locked after ${MAX_ATTEMPTS()} failed attempts`,
        });
      }
      await user.save();
      if (locked) await crm.onAccountLocked(user);
      attemptsLeft = Math.max(0, MAX_ATTEMPTS() - user.failedLoginAttempts);
    }

    await evaluateCredentialStuffing(client.ip);

    if (locked) {
      throw new AppError('Too many failed attempts. Your account is locked.', 423, {
        code: 'ACCOUNT_LOCKED',
        remainingSeconds: secondsLeft(user.lockUntil),
      });
    }
    throw new AppError('Incorrect email or password', 401, { code: 'INVALID_CREDENTIALS', attemptsLeft });
  }

  // 5. Deactivated customers cannot sign in (checked only after the password is right)
  if (!(await crm.checkAccess(user))) {
    throw new AppError('This account has been deactivated. Please contact support.', 403, { code: 'ACCOUNT_DEACTIVATED' });
  }

  // 6. Success
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();
  await AuditLog.create({ user: user._id, email, type: 'LOGIN_SUCCESS', ...client, ...risk });

  res.json({
    success: true,
    token: signToken(user._id),
    user: user.toSafeJSON(),
    risk: { score: risk.riskScore, level: risk.riskLevel, reasons: risk.riskReasons, newDevice: risk.newDevice },
  });
});

exports.me = (req, res) => res.json({ success: true, user: req.user.toSafeJSON() });
