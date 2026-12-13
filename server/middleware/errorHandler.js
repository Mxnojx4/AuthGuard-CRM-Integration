const AppError = require('../utils/AppError');

// Converts known library errors into AppErrors so the client always gets one JSON shape.
function normalize(err) {
  if (err instanceof AppError) return err;
  if (err.name === 'ValidationError') {
    return new AppError(Object.values(err.errors).map((e) => e.message).join(', '), 400);
  }
  if (err.code === 11000) return new AppError('That value is already in use', 409);
  if (err.name === 'CastError') return new AppError('Invalid id', 400);
  if (err.name === 'JsonWebTokenError') return new AppError('Invalid token. Please sign in again.', 401);
  if (err.name === 'TokenExpiredError') return new AppError('Session expired. Please sign in again.', 401);
  if (err.type === 'entity.parse.failed') return new AppError('Malformed JSON body', 400);
  return null;
}

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  const known = normalize(err);
  if (!known) console.error(err);
  const status = known ? known.statusCode : 500;
  res.status(status).json({
    success: false,
    message: known ? known.message : 'Something went wrong on our side',
    ...(known ? known.extra : {}),
  });
};
