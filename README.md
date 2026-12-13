# AuthGuard Lite

Account security for web apps: it blocks password guessing, scores every sign-in for risk, and shows users exactly what has been happening on their account.

## Problem

Most apps check a password and stop there. They allow unlimited guesses, and users cannot see whether someone tried to break in. AuthGuard Lite blocks brute-force and credential-stuffing patterns and gives users visibility into their own sign-in activity.

## Features

- **Auth:** register and login with validation, bcryptjs hashing, JWT access token.
- **Brute-force lockout:** 5 failed passwords lock the account for 15 minutes. The API returns `423` with `remainingSeconds` and the login page shows a live countdown. A per-IP rate limiter is a second layer.
- **Risk scoring:** every sign-in gets a 0-100 score (LOW / MEDIUM / HIGH) with the reasons stored.
- **Credential-stuffing block:** one IP failing on 3 or more different accounts within 10 minutes is blocked for 30 minutes.
- **Audit log:** `LOGIN_SUCCESS`, `LOGIN_FAILED`, `ACCOUNT_LOCKED`, `ACCOUNT_UNLOCKED`, `IP_BLOCKED`, each with IP, browser and OS.
- **Dashboard:** security health score, stat cards, previous sign-in, 7-day activity chart, rule-based "what to do" tips, list of devices you've signed in from (with a "This device" badge), filterable timeline with risk and "new device" badges, CSV export.
- **Admin tab:** overview counts, 7-day activity chart for all users, top failing IPs, locked accounts with an Unlock button, blocked IPs, global recent events.
- **CRM module (admin):** customer accounts (company, notes, activate/deactivate), subscription tracking (plan, status, renewal date), support tickets with replies, and a per-customer view of security activity, health score and devices.
- **Support (customers):** users raise requests and read admin replies. A lockout opens a high-priority ticket automatically; unlocking the account resolves it.
- **Attack simulator:** `npm run simulate-attack` triggers a lockout and an IP block for demos.

### Risk score

| Signal | Points |
|---|---|
| IP never used by this user | +25 |
| Browser/OS never used by this user | +20 |
| 3+ failed attempts in the last 10 minutes | +25 |
| Same IP also failed on other accounts | +30 |

LOW below 30, MEDIUM below 60, HIGH otherwise. A user's first sign-in has no history, so it is never "new".

### Health score

`100 - 5 x failed sign-ins - 20 x lockouts - 10 x high-risk sign-ins`, over the last 7 days, minimum 0. GOOD is 80+, FAIR is 50-79, POOR is below 50.

## Tech stack

MongoDB, Express, React (Vite), Node.js, Tailwind CSS, Mongoose, bcryptjs, jsonwebtoken, express-rate-limit, helmet, ua-parser-js, Jest + Supertest.

## Project structure

```
server/
  models/        User, AuditLog, BlockedIP, Customer, Subscription, Ticket
  controllers/   auth, audit, admin, crm, support
  routes/        thin route files
  middleware/    auth (protect, restrictTo), validate, rateLimiter, errorHandler
  services/      riskService, scoreService, insightService, crm/ (index + localProvider)
  utils/         AppError, catchAsync, clientInfo, csv, time
  scripts/       seedAdmin, simulateAttack
  tests/         auth.test.js
client/src/
  pages/         Login, Register, Dashboard, Admin, Customers, CustomerDetail, Tickets, Support
  components/    Layout, LockCountdown, AttemptPips, HealthRing, RiskBadge, AuditTimeline
  context/       AuthContext
  api/           axios instance
```

## Setup

Requires Node 18+ and a running MongoDB (local or Atlas).

```bash
# backend
cd server
cp .env.example .env        # set MONGO_URI and JWT_SECRET
npm install
npm run seed:admin          # creates the admin user from .env
npm run dev                 # http://localhost:5000

# frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Demo: with the API running, run `npm run simulate-attack` in `server/`, then sign in as the admin to see the locked account and blocked IP.

## API

All responses are JSON. Errors look like `{ "success": false, "message": "..." }` plus extra fields where useful.

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | none | Create account. 400 invalid input, 409 duplicate email |
| POST | `/api/auth/login` | none | 200 token + risk, 401 wrong credentials (`attemptsLeft`), 423 locked (`remainingSeconds`), 403 IP blocked, 429 rate limited |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/audit?type=&page=&limit=` | user | Own events, newest first |
| GET | `/api/audit/stats?tz=` | user | Totals, previous sign-in, health score, 7-day activity, devices, recommendations |
| GET | `/api/audit/export?type=` | user | Own events as CSV (admins can add `scope=all`) |
| GET | `/api/admin/overview?tz=` | admin | Counts, 7-day activity, top failing IPs |
| GET | `/api/admin/locked` | admin | Locked accounts |
| POST | `/api/admin/unlock/:userId` | admin | Unlock and log `ACCOUNT_UNLOCKED` |
| GET | `/api/admin/blocked-ips` | admin | Active IP blocks |
| GET | `/api/admin/logs?type=` | admin | Latest 40 events, all users |
| GET | `/api/support` | user | Own support requests |
| POST | `/api/support` | user | Create a request (`subject`, `description`, `priority`) |
| GET | `/api/crm/summary` | admin | Customer, subscription and ticket counts |
| GET | `/api/crm/customers?search=&status=&page=` | admin | Customers with plan, subscription status, open tickets |
| GET | `/api/crm/customers/:id` | admin | Customer, subscription, tickets, activity, devices, health |
| PATCH | `/api/crm/customers/:id` | admin | Update company, notes, status (`inactive` blocks sign-in) |
| PATCH | `/api/crm/customers/:id/subscription` | admin | Update plan, status, renewal date |
| POST | `/api/crm/customers/:id/tickets` | admin | Create a ticket for a customer |
| GET | `/api/crm/tickets?status=&priority=` | admin | All tickets |
| PATCH | `/api/crm/tickets/:id` | admin | Change status or priority |
| POST | `/api/crm/tickets/:id/replies` | admin | Reply to a ticket |

## CRM integration

All CRM data access goes through `services/crm/index.js`. The rest of the app never touches the CRM models directly, so the data can later live in an external CRM (HubSpot, Zoho) by writing another provider with the same functions and selecting it with `CRM_PROVIDER`. Only the `local` provider (MongoDB) exists today.

Security events drive the CRM through hooks: registration creates a customer with a free subscription, a lockout opens one ticket (no duplicates while it is open), an admin unlock resolves it, and a deactivated customer is refused at sign-in. Hooks catch their own errors, so a CRM failure never blocks login or registration.

## Design decisions

- **Lock check before password check:** a locked account never reveals whether the password was right.
- **Same error for unknown email and wrong password,** plus a dummy bcrypt compare so timing doesn't reveal which emails exist.
- **Admin enforced on the server** (`protect` then `restrictTo('admin')`). Hiding the tab in React is only cosmetic.
- **Risk computed before the current attempt is logged,** so it is compared against history, not itself.
- **CSV cells starting with `= + - @` are prefixed with `'`** to stop formula injection from user-controlled fields like User-Agent.
- **Services hold the business rules** (risk, score); controllers stay thin.

## Testing

Automated: `cd server && npm test` (Jest + Supertest + in-memory MongoDB; the first run downloads a MongoDB binary). It covers registration validation, duplicate email, login, wrong-password counter, the 5-attempt lock, locked-account refusal, counter reset, admin 403, admin unlock with audit entry, and the IP block. `tests/crm.test.js` covers customer creation, the lockout ticket and its auto-resolve, admin-only CRM routes, subscription updates and validation, customer activity, deactivation, and support request privacy.

Manual checklist (mark each after you run it):

| Workflow | Expected | Result |
|---|---|---|
| Register with weak password | Rejected with message | |
| Register twice with same email | 409 | |
| Login correct | Dashboard opens, `LOGIN_SUCCESS` logged | |
| 3 wrong passwords | Pips fill, "2 left" shown | |
| 5 wrong passwords | Countdown appears, button disabled | |
| Correct password while locked | Still refused | |
| Wait out the lock (or admin unlock) | Login works again | |
| Admin unlock | Row disappears, `ACCOUNT_UNLOCKED` in log | |
| Normal user opens `/admin` | Redirected to dashboard | |
| Export CSV with a filter | File contains only that type | |
| Simulator | Account locked, IP blocked | |
| Lock an account | One high-priority ticket appears under Tickets | |
| Admin unlocks it | Ticket becomes Resolved with a system reply | |
| Admin changes a plan and status | Shown on the customers list | |
| Admin deactivates a customer | That user can no longer sign in | |
| User sends a support request | Shows under Tickets, admin reply shows for the user | |

## Known limitations

- No password reset, email verification or 2FA.
- The JWT is kept in `localStorage`, so an XSS bug could steal it. There is no refresh token or server-side session revocation.
- The IP rate limiter is in-memory: it resets on restart and does not work across multiple servers (use a Redis store).
- `TRUST_PROXY=true` trusts the `X-Forwarded-For` header. Behind no proxy, clients can fake their IP; set it to `false` in that case.
- No IP geolocation, so "new IP" is a string comparison and can false-alarm on mobile networks.
- Showing "attempts left" confirms the email exists. This is a usability tradeoff.
- Admins are created only by `npm run seed:admin`.
- The CRM is built in (MongoDB) and not synced to an external CRM yet. Customers registered before the CRM existed are created the first time an admin opens the customer list or they sign in.
- No billing or payments: subscriptions are records an admin edits by hand. Lockout tickets stay open if the lock simply expires; an admin resolves them.
- Support replies are one-way (admin to customer); customers cannot reply on an existing ticket.
- Pagination is basic. The chart is plain HTML bars (no chart library), and "devices" are derived from sign-in logs, not real sessions, so they cannot be revoked.
