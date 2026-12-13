const crm = require('../services/crm');
const Subscription = require('../models/Subscription');
const Ticket = require('../models/Ticket');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const oneOf = (value, list, name) => {
  if (!list.includes(value)) throw new AppError(`${name} must be one of: ${list.join(', ')}`, 400);
  return value;
};

exports.summary = catchAsync(async (req, res) => res.json({ success: true, summary: await crm.summary() }));

exports.listCustomers = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const data = await crm.listCustomers({ search: (req.query.search || '').trim(), status: req.query.status, page });
  res.json({ success: true, ...data });
});

exports.getCustomer = catchAsync(async (req, res) => {
  res.json({ success: true, ...(await crm.getCustomerDetail(req.params.id)) });
});

exports.updateCustomer = catchAsync(async (req, res) => {
  const patch = {};
  const { company, notes, status } = req.body || {};
  if (company !== undefined) patch.company = String(company).slice(0, 100);
  if (notes !== undefined) patch.notes = String(notes).slice(0, 1000);
  if (status !== undefined) patch.status = oneOf(status, ['active', 'inactive'], 'status');
  res.json({ success: true, customer: await crm.updateCustomer(req.params.id, patch) });
});

exports.updateSubscription = catchAsync(async (req, res) => {
  const patch = {};
  const { plan, status, renewsAt } = req.body || {};
  if (plan !== undefined) patch.plan = oneOf(plan, Subscription.PLANS, 'plan');
  if (status !== undefined) patch.status = oneOf(status, Subscription.STATUSES, 'status');
  if (renewsAt !== undefined) {
    if (renewsAt === null || renewsAt === '') patch.renewsAt = null;
    else if (Number.isNaN(new Date(renewsAt).getTime())) throw new AppError('renewsAt must be a valid date', 400);
    else patch.renewsAt = new Date(renewsAt);
  }
  res.json({ success: true, subscription: await crm.updateSubscription(req.params.id, patch) });
});

exports.listTickets = catchAsync(async (req, res) => {
  res.json({ success: true, tickets: await crm.listTickets(req.query) });
});

exports.updateTicket = catchAsync(async (req, res) => {
  const patch = {};
  if (req.body.status !== undefined) patch.status = oneOf(req.body.status, Ticket.STATUSES, 'status');
  if (req.body.priority !== undefined) patch.priority = oneOf(req.body.priority, Ticket.PRIORITIES, 'priority');
  res.json({ success: true, ticket: await crm.updateTicket(req.params.id, patch) });
});

exports.replyToTicket = catchAsync(async (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text) throw new AppError('Reply cannot be empty', 400);
  const ticket = await crm.addReply(req.params.id, { author: req.user.name, role: 'admin', text: text.slice(0, 2000) });
  res.json({ success: true, ticket });
});

exports.createCustomerTicket = catchAsync(async (req, res) => {
  const { customer } = await crm.getCustomerDetail(req.params.id);
  const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
  if (subject.length < 3) throw new AppError('Subject must be at least 3 characters', 400);
  const ticket = await crm.createTicket({
    customer: customer._id,
    user: customer.user._id,
    subject: subject.slice(0, 120),
    description: String(req.body.description || '').slice(0, 2000),
    priority: req.body.priority ? oneOf(req.body.priority, Ticket.PRIORITIES, 'priority') : 'medium',
    source: 'admin',
  });
  res.status(201).json({ success: true, ticket });
});
