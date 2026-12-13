const UAParser = require('ua-parser-js');

// Extracts IP, browser and OS from a request.
module.exports = function getClientInfo(req) {
  const ua = req.headers['user-agent'] || 'Unknown';
  const parsed = new UAParser(ua).getResult();
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').replace('::ffff:', '');
  return {
    ip: ip === '::1' ? '127.0.0.1' : ip,
    browser: parsed.browser.name || 'Unknown browser',
    os: parsed.os.name || 'Unknown OS',
    userAgent: ua.slice(0, 300),
  };
};
