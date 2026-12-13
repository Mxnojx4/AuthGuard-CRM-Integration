const mongoose = require('mongoose');

const blockedIPSchema = new mongoose.Schema(
  {
    ip: { type: String, required: true, unique: true },
    reason: String,
    blockedUntil: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BlockedIP', blockedIPSchema);
