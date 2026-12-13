const rateLimit = require('express-rate-limit');

// Layer 2 of brute-force protection: caps login requests per IP regardless of account.
// In-memory store, so it resets on restart (see README limitations).
exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT || 50),
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false, xForwardedForHeader: false },
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'Too many requests from this IP. Try again in a few minutes.' }),
});
