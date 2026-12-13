const mongoose = require('mongoose');

const PLANS = ['free', 'pro', 'enterprise'];
const STATUSES = ['active', 'past_due', 'cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, unique: true },
    plan: { type: String, enum: PLANS, default: 'free' },
    status: { type: String, enum: STATUSES, default: 'active' },
    renewsAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
module.exports.PLANS = PLANS;
module.exports.STATUSES = STATUSES;
