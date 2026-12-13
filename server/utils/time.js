exports.secondsLeft = (date) => Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / 1000));
exports.minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);
exports.daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);
