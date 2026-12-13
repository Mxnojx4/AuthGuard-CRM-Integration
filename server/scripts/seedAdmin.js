require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const email = (process.env.ADMIN_EMAIL || 'admin@authguard.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const passwordHash = await bcrypt.hash(password, 10);

  await User.findOneAndUpdate(
    { email },
    { name: 'Admin', email, passwordHash, role: 'admin', failedLoginAttempts: 0, lockUntil: null },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Admin ready: ${email} / ${password}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
