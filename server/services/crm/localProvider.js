// Local CRM provider: stores customers, subscriptions and tickets in MongoDB.
// To plug in an external CRM (HubSpot, Zoho...), write another provider that exports the same
// functions and select it with CRM_PROVIDER in services/crm/index.js. Nothing else changes.
const User = require('../../models/User');
const Customer = require('../../models/Customer');
const Subscription = require('../../models/Subscription');
const Ticket = require('../../models/Ticket');
const AuditLog = require('../../models/AuditLog');
const AppError = require('../../utils/AppError');
const { getDevices } = require('../insightService');
const { computeHealth } = require('../scoreService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- customers ----------
async function ensureCustomer(user) {
  let customer = await Customer.findOne({ user: user._id });
  if (customer) return customer;
  try {
    customer = await Customer.create({ user: user._id });
    await Subscription.create({ customer: customer._id });
  } catch (err) {
    if (err.code !== 11000) throw err; // another request created it first
    customer = await Customer.findOne({ user: user._id });
  }
  return customer;
}

// Creates records for users registered before the CRM existed. Admins are not customers.
async function backfillCustomers() {
  const have = await Customer.distinct('user');
  const missing = await User.find({ _id: { $nin: have }, role: 'user' });
  for (const u of missing) await ensureCustomer(u);
}

async function listCustomers({ search, status, page = 1, limit = 10 }) {
  await backfillCustomers();
  const filter = {};
  if (['active', 'inactive'].includes(status)) filter.status = status;
  if (search) {
    const re = new RegExp(escapeRegex(search.slice(0, 60)), 'i');
    const users = await User.find({ $or: [{ name: re }, { email: re }] }).select('_id').lean();
    filter.$or = [{ company: re }, { user: { $in: users.map((u) => u._id) } }];
  }

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('user', 'name email lockUntil failedLoginAttempts').lean(),
    Customer.countDocuments(filter),
  ]);

  const ids = customers.map((c) => c._id);
  const [subs, openCounts] = await Promise.all([
    Subscription.find({ customer: { $in: ids } }).lean(),
    Ticket.aggregate([
      { $match: { customer: { $in: ids }, status: { $ne: 'resolved' } } },
      { $group: { _id: '$customer', n: { $sum: 1 } } },
    ]),
  ]);
  const subBy = Object.fromEntries(subs.map((s) => [String(s.customer), s]));
  const openBy = Object.fromEntries(openCounts.map((o) => [String(o._id), o.n]));

  return {
    customers: customers.map((c) => ({
      ...c,
      subscription: subBy[String(c._id)] || null,
      openTickets: openBy[String(c._id)] || 0,
      locked: !!c.user?.lockUntil && new Date(c.user.lockUntil) > new Date(),
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

// Everything the admin needs about one customer, including their security activity.
async function getCustomerDetail(id) {
  const customer = await Customer.findById(id).populate('user', 'name email role failedLoginAttempts lockUntil createdAt').lean();
  if (!customer) throw new AppError('Customer not found', 404);

  const userId = customer.user._id;
  const [subscription, tickets, activity, devices, health] = await Promise.all([
    Subscription.findOne({ customer: customer._id }).lean(),
    Ticket.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(20).lean(),
    AuditLog.find({ user: userId }).sort({ createdAt: -1 }).limit(15).lean(),
    getDevices(userId, {}),
    computeHealth(userId),
  ]);
  const locked = !!customer.user.lockUntil && new Date(customer.user.lockUntil) > new Date();
  return { customer, subscription, tickets, activity, devices, health, locked };
}

async function updateCustomer(id, patch) {
  const customer = await Customer.findByIdAndUpdate(id, patch, { new: true, runValidators: true });
  if (!customer) throw new AppError('Customer not found', 404);
  return customer;
}

async function updateSubscription(customerId, patch) {
  const sub = await Subscription.findOneAndUpdate({ customer: customerId }, patch, { new: true, runValidators: true });
  if (!sub) throw new AppError('Subscription not found', 404);
  return sub;
}

// ---------- tickets ----------
async function createTicket({ customer, user, subject, description, priority, source }) {
  return Ticket.create({ customer, user, subject, description, priority, source });
}

async function listTickets({ status, priority }) {
  const filter = {};
  if (Ticket.STATUSES.includes(status)) filter.status = status;
  if (Ticket.PRIORITIES.includes(priority)) filter.priority = priority;
  return Ticket.find(filter).sort({ createdAt: -1 }).limit(100).populate('user', 'name email').lean();
}

async function listUserTickets(userId) {
  return Ticket.find({ user: userId }).sort({ createdAt: -1 }).limit(50).lean();
}

async function updateTicket(id, patch) {
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new AppError('Ticket not found', 404);
  if (patch.status) {
    ticket.status = patch.status;
    ticket.resolvedAt = patch.status === 'resolved' ? new Date() : null;
  }
  if (patch.priority) ticket.priority = patch.priority;
  await ticket.save();
  return ticket;
}

async function addReply(id, reply) {
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new AppError('Ticket not found', 404);
  ticket.replies.push(reply);
  await ticket.save();
  return ticket;
}

async function summary() {
  const [customers, activeSubs, pastDue, openTickets] = await Promise.all([
    Customer.countDocuments(),
    Subscription.countDocuments({ status: 'active' }),
    Subscription.countDocuments({ status: 'past_due' }),
    Ticket.countDocuments({ status: { $ne: 'resolved' } }),
  ]);
  return { customers, activeSubs, pastDue, openTickets };
}

async function findOpenLockoutTickets(customerId) {
  return Ticket.find({ customer: customerId, source: 'lockout', status: { $ne: 'resolved' } });
}

module.exports = {
  ensureCustomer, listCustomers, getCustomerDetail, updateCustomer, updateSubscription,
  createTicket, listTickets, listUserTickets, updateTicket, addReply, summary, findOpenLockoutTickets,
  getCustomerByUser: (userId) => Customer.findOne({ user: userId }),
};
