const crm = require('../services/crm');
const Ticket = require('../models/Ticket');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// Customer-facing support: users see and create only their own requests.
exports.mine = catchAsync(async (req, res) => {
  res.json({ success: true, tickets: await crm.listUserTickets(req.user._id) });
});

exports.create = catchAsync(async (req, res) => {
  const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  if (subject.length < 3) throw new AppError('Subject must be at least 3 characters', 400);
  if (description.length < 10) throw new AppError('Please describe the problem in at least 10 characters', 400);
  const priority = Ticket.PRIORITIES.includes(req.body.priority) ? req.body.priority : 'medium';

  const customer = await crm.ensureCustomer(req.user);
  const ticket = await crm.createTicket({
    customer: customer._id,
    user: req.user._id,
    subject: subject.slice(0, 120),
    description: description.slice(0, 2000),
    priority,
    source: 'user',
  });
  res.status(201).json({ success: true, ticket });
});
