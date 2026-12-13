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

let mongod;
const user = { name: 'Test User', email: 'test@example.com', password: 'Passw0rdOK' };
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), AuditLog.deleteMany({})]);
});

describe('registration', () => {
  test('creates an account and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(user.email);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  test('rejects a weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...user, password: 'short' });
    expect(res.status).toBe(400);
  });

  test('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });
});

describe('login and lockout', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(user));

  test('valid login returns a token and writes LOGIN_SUCCESS', async () => {
    const res = await login(user.email, user.password);
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(await AuditLog.countDocuments({ type: 'LOGIN_SUCCESS' })).toBe(1);
  });

  test('wrong password returns 401 with attemptsLeft', async () => {
    const res = await login(user.email, 'wrong-pass1');
    expect(res.status).toBe(401);
    expect(res.body.attemptsLeft).toBe(4);
  });

  test('5 failures lock the account (423) and a correct password is then refused', async () => {
    let last;
    for (let i = 0; i < 5; i++) last = await login(user.email, 'wrong-pass1');
    expect(last.status).toBe(423);
    expect(last.body.remainingSeconds).toBeGreaterThan(14 * 60);
    expect(await AuditLog.countDocuments({ type: 'ACCOUNT_LOCKED' })).toBe(1);

    const correct = await login(user.email, user.password);
    expect(correct.status).toBe(423);
  });

  test('successful login resets the failure counter', async () => {
    await login(user.email, 'wrong-pass1');
    await login(user.email, user.password);
    const u = await User.findOne({ email: user.email });
    expect(u.failedLoginAttempts).toBe(0);
  });
});

describe('admin', () => {
  test('normal user gets 403 on admin routes', async () => {
    await request(app).post('/api/auth/register').send(user);
    const { body } = await login(user.email, user.password);
    const res = await request(app).get('/api/admin/locked').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(403);
  });

  test('admin unlocks a locked account and ACCOUNT_UNLOCKED is logged', async () => {
    await request(app).post('/api/auth/register').send(user);
    for (let i = 0; i < 5; i++) await login(user.email, 'wrong-pass1');

    await User.create({
      name: 'Admin', email: 'admin@example.com', role: 'admin',
      passwordHash: await bcrypt.hash('Admin@12345', 10),
    });
    const { body } = await login('admin@example.com', 'Admin@12345');
    const auth = { Authorization: `Bearer ${body.token}` };

    const locked = await request(app).get('/api/admin/locked').set(auth);
    expect(locked.body.accounts).toHaveLength(1);

    const res = await request(app).post(`/api/admin/unlock/${locked.body.accounts[0].id}`).set(auth);
    expect(res.status).toBe(200);
    expect(await AuditLog.countDocuments({ type: 'ACCOUNT_UNLOCKED' })).toBe(1);
    expect((await login(user.email, user.password)).status).toBe(200);
  });
});

describe('credential stuffing', () => {
  test('one IP failing on 3 different accounts gets blocked', async () => {
    for (const e of ['a@x.com', 'b@x.com', 'c@x.com']) await login(e, 'Password1');
    const res = await login('d@x.com', 'Password1');
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('IP_BLOCKED');
  });
});
