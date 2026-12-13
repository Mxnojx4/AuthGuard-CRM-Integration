// Demo: fires fake attacks at a running API so lockout, risk scores and the IP block show up.
// Usage: npm run simulate-attack   (needs the API running with TRUST_PROXY=true)
const BASE = process.env.API_URL || 'http://localhost:5000/api';

async function post(path, body, ip) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, 'User-Agent': 'AttackSim/1.0' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

(async () => {
  const victim = { name: 'Demo Victim', email: 'victim@demo.test', password: 'Victim123' };
  await post('/auth/register', victim, '198.51.100.1');

  console.log('\n1) Brute force: 6 wrong passwords against victim@demo.test from 203.0.113.7');
  for (let i = 1; i <= 6; i++) {
    const r = await post('/auth/login', { email: victim.email, password: `wrong-${i}` }, '203.0.113.7');
    console.log(`   attempt ${i}: HTTP ${r.status} ${r.data.code || ''} ${r.data.remainingSeconds ? `(${r.data.remainingSeconds}s left)` : ''}`);
  }

  console.log('\n2) Credential stuffing: 4 different emails from 198.51.100.23');
  for (const email of ['a@demo.test', 'b@demo.test', 'c@demo.test', 'd@demo.test']) {
    const r = await post('/auth/login', { email, password: 'Password1' }, '198.51.100.23');
    console.log(`   ${email}: HTTP ${r.status} ${r.data.code || ''}`);
  }
  console.log('\nDone. Sign in as admin to see the locked account and blocked IP in the Admin tab.');
  console.log(`Victim login: ${victim.email} / ${victim.password} (locked for 15 min)\n`);
})().catch((e) => { console.error('Is the API running?', e.message); process.exit(1); });
