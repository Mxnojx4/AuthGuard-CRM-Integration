// Operational error with an HTTP status and optional extra fields (e.g. remainingSeconds).
class AppError extends Error {
  constructor(message, statusCode = 500, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
    this.isOperational = true;
  }
}
module.exports = AppError;
