process.env.JWT_SECRET = 'test-secret';
process.env.MAX_FAILED_ATTEMPTS = '5';
process.env.LOCK_MINUTES = '15';
process.env.LOGIN_RATE_LIMIT = '1000';

const mongoose = require('mongoose');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Customer = require('../models/Customer');
const Subscription = require('../models/Subscription');
const Ticket = require('../models/Ticket');

let mongod;
const alice = { name: 'Alice Doe', email: 'alice@example.com', password: 'Passw0rdOK' };
const bob = { name: 'Bob Roe', email: 'bob@example.com', password: 'Passw0rdOK' };
const register = (u) => request(app).post('/api/auth/register').send(u);
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });
const tokenFor = async (u) => (await login(u.email, u.password)).body.token;

async function adminToken() {
  await User.create({ name: 'Admin', email: 'admin@example.com', role: 'admin', passwordHash: await bcrypt.hash('Admin@12345', 10) });
  return tokenFor({ email: 'admin@example.com', password: 'Admin@12345' });
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
beforeEach(async () => {
  await Promise.all([User, AuditLog, Customer, Subscription, Ticket].map((m) => m.deleteMany({})));
});

test('registering creates a customer with a free active subscription', async () => {
  await register(alice);
  const customer = await Customer.findOne();
  expect(customer.status).toBe('active');
  const sub = await Subscription.findOne({ customer: customer._id });
  expect(sub.plan).toBe('free');
  expect(sub.status).toBe('active');
});

test('a lockout opens exactly one high-priority ticket, and admin unlock resolves it', async () => {
  await register(alice);
  for (let i = 0; i < 5; i++) await login(alice.email, 'wrong-pass1');
  for (let i = 0; i < 2; i++) await login(alice.email, 'wrong-pass1'); // locked: must not add tickets

  const tickets = await Ticket.find({ source: 'lockout' });
  expect(tickets).toHaveLength(1);
  expect(tickets[0].priority).toBe('high');
  expect(tickets[0].status).toBe('open');

  const auth = { Authorization: `Bearer ${await adminToken()}` };
  const locked = await request(app).get('/api/admin/locked').set(auth);
  await request(app).post(`/api/admin/unlock/${locked.body.accounts[0].id}`).set(auth).expect(200);

  const after = await Ticket.findOne({ source: 'lockout' });
  expect(after.status).toBe('resolved');
  expect(after.replies[0].text).toMatch(/unlocked by admin@example.com/i);
});

test('CRM routes are admin only', async () => {
  await register(alice);
  const res = await request(app).get('/api/crm/customers').set('Authorization', `Bearer ${await tokenFor(alice)}`);
  expect(res.status).toBe(403);
  expect((await request(app).get('/api/crm/customers')).status).toBe(401);
});

test('admin lists customers, updates a subscription, and rejects an invalid plan', async () => {
  await register(alice);
  const auth = { Authorization: `Bearer ${await adminToken()}` };
  const list = await request(app).get('/api/crm/customers?search=alice').set(auth);
  expect(list.body.total).toBe(1);
  const id = list.body.customers[0]._id;

  const ok = await request(app).patch(`/api/crm/customers/${id}/subscription`).set(auth).send({ plan: 'pro', status: 'past_due' });
  expect(ok.status).toBe(200);
  expect(ok.body.subscription.plan).toBe('pro');

  const bad = await request(app).patch(`/api/crm/customers/${id}/subscription`).set(auth).send({ plan: 'gold' });
  expect(bad.status).toBe(400);
});

test('customer detail includes that customer\'s activity', async () => {
  await register(alice);
  await login(alice.email, alice.password);
  const auth = { Authorization: `Bearer ${await adminToken()}` };
  const list = await request(app).get('/api/crm/customers').set(auth);
  const detail = await request(app).get(`/api/crm/customers/${list.body.customers[0]._id}`).set(auth);
  expect(detail.status).toBe(200);
  expect(detail.body.activity.some((a) => a.type === 'LOGIN_SUCCESS')).toBe(true);
  expect(detail.body.customer.user.email).toBe(alice.email);
});

test('a deactivated customer cannot sign in', async () => {
  await register(alice);
  const auth = { Authorization: `Bearer ${await adminToken()}` };
  const list = await request(app).get('/api/crm/customers').set(auth);
  await request(app).patch(`/api/crm/customers/${list.body.customers[0]._id}`).set(auth).send({ status: 'inactive' }).expect(200);

  const res = await login(alice.email, alice.password);
  expect(res.status).toBe(403);
  expect(res.body.code).toBe('ACCOUNT_DEACTIVATED');
});

test('users create support requests and only see their own', async () => {
  await register(alice);
  await register(bob);
  const a = { Authorization: `Bearer ${await tokenFor(alice)}` };
  const b = { Authorization: `Bearer ${await tokenFor(bob)}` };

  const created = await request(app).post('/api/support').set(a).send({ subject: 'Cannot see my history', description: 'The history table is empty for me.' });
  expect(created.status).toBe(201);
  expect(created.body.ticket.source).toBe('user');

  expect((await request(app).get('/api/support').set(a)).body.tickets).toHaveLength(1);
  expect((await request(app).get('/api/support').set(b)).body.tickets).toHaveLength(0);
  expect((await request(app).post('/api/support').set(a).send({ subject: 'x', description: 'short' })).status).toBe(400);
});
