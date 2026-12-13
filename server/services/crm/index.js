// Single entry point to the CRM. The rest of the app imports only this file.
const provider = process.env.CRM_PROVIDER || 'local';
if (provider !== 'local') console.warn(`Unknown CRM_PROVIDER "${provider}", falling back to "local"`);
const crm = require('./localProvider');

// Hooks run on security events. A CRM problem must never block sign-up, login or unlock,
// so each hook catches its own errors and only logs them.
const safe = (name, fn, fallback) => async (...args) => {
  try {
    return await fn(...args);
  } catch (err) {
    console.error(`CRM hook ${name} failed:`, err.message);
    return fallback;
  }
};

const LOCK_MINUTES = () => Number(process.env.LOCK_MINUTES || 15);

module.exports = {
  ...crm,

  onUserRegistered: safe('onUserRegistered', async (user) => {
    if (user.role === 'user') await crm.ensureCustomer(user);
  }),

  // Returns false only when the customer has been deactivated by an admin.
  // Fails open: if the CRM is down, users can still sign in.
  checkAccess: safe('checkAccess', async (user) => {
    if (user.role !== 'user') return true;
    const customer = await crm.ensureCustomer(user);
    return customer.status === 'active';
  }, true),

  // A lockout opens one high-priority ticket (no duplicates while one is still open).
  onAccountLocked: safe('onAccountLocked', async (user) => {
    if (user.role !== 'user') return;
    const customer = await crm.ensureCustomer(user);
    if ((await crm.findOpenLockoutTickets(customer._id)).length) return;
    await crm.createTicket({
      customer: customer._id,
      user: user._id,
      subject: 'Account locked after failed sign-ins',
      description: `${user.email} was locked for ${LOCK_MINUTES()} minutes after repeated wrong passwords. The customer may need help getting back in.`,
      priority: 'high',
      source: 'lockout',
    });
  }),

  // Unlocking resolves the matching ticket and records who did it.
  onAccountUnlocked: safe('onAccountUnlocked', async (user, admin) => {
    const customer = await crm.getCustomerByUser(user._id);
    if (!customer) return;
    const tickets = await crm.findOpenLockoutTickets(customer._id);
    for (const t of tickets) {
      await crm.addReply(t._id, { author: 'AuthGuard', role: 'system', text: `Account unlocked by ${admin.email}.` });
      await crm.updateTicket(t._id, { status: 'resolved' });
    }
  }),
};
