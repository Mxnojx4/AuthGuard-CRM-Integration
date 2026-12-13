// Forwards rejected promises from async controllers to the error middleware.
module.exports = (fn) => (req, res, next) => fn(req, res, next).catch(next);
