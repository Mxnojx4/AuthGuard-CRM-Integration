const AppError = require('../utils/AppError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

exports.validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};
  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2) errors.push('Name must be at least 2 characters');
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.push('Enter a valid email address');
  if (typeof password !== 'string' || password.length < 8) errors.push('Password must be at least 8 characters');
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.push('Password must contain a letter and a number');
  if (errors.length) return next(new AppError(errors.join('. '), 400, { errors }));
  req.body.name = name.trim();
  req.body.email = email.trim().toLowerCase();
  next();
};

exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return next(new AppError('Email and password are required', 400));
  }
  req.body.email = email.trim().toLowerCase();
  next();
};
