<h1 align="center">🛡️ AuthGuard</h1>

<h3 align="center">
  Authentication Security · Risk Monitoring · Customer Management
</h3>

<p align="center">
  A security-focused web application designed to protect user accounts,
  detect suspicious login activity, and manage customer security operations.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black">
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white">
  <img src="https://img.shields.io/badge/Express.js-Framework-black?logo=express">
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white">
  <img src="https://img.shields.io/badge/Security-Authentication-red">
</p>
---

### An Authentication Security, Risk Monitoring & Customer Management Platform

AuthGuard Lite is a web-based account security application designed to protect user accounts from brute-force attacks and credential stuffing. It provides secure authentication, login risk scoring, account lockout, IP blocking and audit logging.

The application also includes an integrated CRM module that allows administrators to manage customers, track subscriptions, handle support tickets and monitor customer security activity.

## 1. Project Features and Functionality

### Authentication and Account Security
- User registration and login with input validation.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Account lockout after 5 consecutive failed login attempts for 15 minutes.
- Live lockout countdown displayed on the login page.
- IP-based rate limiting to restrict repeated login requests.
- Automatic IP blocking when credential-stuffing activity is detected.

### Login Risk Scoring
- Calculates a risk score between 0 and 100 for every successful sign-in.
- Identifies unfamiliar IP addresses and browser/OS combinations.
- Considers recent failed login attempts and suspicious activity across accounts.
- Classifies sign-ins as LOW, MEDIUM or HIGH risk.
- Stores risk scores and reasons in the audit logs.

### Security Dashboard
- Displays account security health score and statistics.
- Shows previous login activity and recent security events.
- Displays recognized devices and new-device indicators.
- Provides a filterable audit timeline.
- Includes security recommendations based on account activity.
- Supports CSV export of audit records.

### Admin Dashboard
- Displays overall security statistics and recent activity.
- Shows locked accounts and blocked IP addresses.
- Identifies IP addresses with repeated login failures.
- Allows administrators to unlock user accounts.
- Provides access to global security logs.

### Integrated CRM Module
- Automatically creates customer records when users register.
- Tracks customer company information, notes and account status.
- Supports subscription management with Free, Pro and Enterprise plans.
- Tracks subscription status and renewal dates.
- Allows administrators to manage customer support tickets.
- Provides customer activity details, including security health, devices and login history.
- Automatically creates a high-priority support ticket when an account is locked.
- Resolves the lockout ticket when an administrator unlocks the account.

### Attack Simulator
- Includes a script to simulate failed login attempts.
- Demonstrates account lockout and IP blocking.

## 2. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Security | Helmet, express-rate-limit |
| Device Information | ua-parser-js |
| API Testing | Jest, Supertest |
| Development | Git, GitHub, VS Code, Code0 |

## 3. Application Architecture

AuthGuard Lite follows a client-server architecture with separate frontend and backend applications.

### Frontend
- Built using React and Vite.
- React Router handles application navigation.
- AuthContext manages authentication state.
- Axios is used for communication with backend APIs.
- Protected routes restrict access based on authentication and user roles.

### Backend
- Built using Node.js and Express.js.
- Routes receive API requests and apply the required middleware.
- Controllers handle authentication, audit logging, administration and CRM operations.
- Middleware handles JWT verification, role-based authorization, validation, rate limiting and error handling.
- Services contain business logic for risk scoring, security health scores and CRM operations.

### Database
MongoDB stores application data using Mongoose models.

Main collections include:
- Users
- Audit Logs
- Blocked IPs
- Customers
- Subscriptions
- Support Tickets

### Architecture Flow

```
             React Frontend
                   |
                  API
                   |
             Express Server
                   |
        -----------------------
        |          |          |
    Middleware  Controllers  Services
        |          |          |
        -----------------------
                   |
                MongoDB
```

### CRM Architecture

CRM operations are handled through a separate service layer:

- `services/crm/index.js` provides the CRM interface.
- `services/crm/localProvider.js` handles CRM operations using MongoDB.

This separation allows the CRM implementation to be extended with another provider in the future. Currently, only the local MongoDB provider is implemented.

## 4. Installation and Setup

### Prerequisites

- Node.js 18 or later
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### Clone the Repository

```bash
git clone https://github.com/Mxnojx4/AuthGuard-CRM-Integration.git
cd AuthGuard-CRM-Integration
```

### Backend Setup

Open a terminal:

```bash
cd server
npm install
```

Create a `.env` file from the example:

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in `server/.env`:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_strong_admin_password
```

Use your own secure values. Do not commit the `.env` file to GitHub.

Create the administrator account:

```bash
npm run seed:admin
```

## 5. How to Run the Application

### Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### Start the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173`

Open the frontend URL in your browser to access AuthGuard Lite.

### Run the Attack Simulator

With the backend running, open another terminal:

```bash
cd server
npm run simulate-attack
```

The simulator triggers failed login attempts to demonstrate account lockout and IP blocking. Sign in as the administrator to inspect the resulting security events.

## 6. Screenshots and Demonstration

The following screenshots demonstrate the main application features.

### Login and Registration
![Login Page](docs/screenshots/login.png)

### User Security Dashboard
![Security Dashboard](docs/screenshots/dashboard.png)

### Account Lockout
![Account Lockout](docs/screenshots/lockout.png)

### Admin Dashboard
![Admin Dashboard](docs/screenshots/admin.png)

### CRM Customer Management
![CRM Customers](docs/screenshots/customers.png)

### Support Tickets
![Support Tickets](docs/screenshots/support.png)

**Demonstration workflow:**

1. Register a new user account.
2. Log in and explore the security dashboard.
3. Enter incorrect passwords to demonstrate account lockout.
4. Run the attack simulator to demonstrate IP blocking.
5. Sign in as an administrator.
6. View locked accounts and security events.
7. Explore CRM customer records, subscriptions and support tickets.
8. Unlock the account and verify that the lockout ticket is resolved.

## 7. AI Development Experience – Code0

Code0 was used as an AI development assistant during the development and analysis of AuthGuard Lite.

It helped me understand the existing project structure, trace authentication workflows, review security configurations and analyse backend test coverage.

I used Code0 to explore the codebase and obtain technical explanations and recommendations. Its findings were reviewed to improve my understanding of the implementation and identify areas for improvement.

### Tasks Performed Using Code0

The following are four specific tasks performed using Code0:

| No. | Task | Purpose |
|---|---|---|
| 1 | Project Architecture Analysis | Understood the frontend, backend, database and CRM architecture. |
| 2 | Authentication Flow Analysis | Traced registration and login workflows across frontend and backend files. |
| 3 | Application Security Review | Reviewed authentication security, administrator credential configuration, JWT handling, account lockout and potential security issues. |
| 4 | Backend Test Review | Identified missing test cases for authentication, risk scoring, health scores and CRM workflows. |

Detailed prompts, findings and outcomes of these activities are documented in [AI_USAGE.md](AI_USAGE.md).

## 8. Testing

Automated backend tests use Jest, Supertest and an in-memory MongoDB database.

Run the tests:

```bash
cd server
npm test
```

The existing test suites cover authentication and CRM functionality, including registration, login, account lockout, admin authorization, customer creation, subscription updates and support request privacy.

Additional edge cases and security scenarios were identified during the Code0 test review and are documented in `AI_USAGE.md`.

## Known Limitations

- Password reset, email verification and two-factor authentication are not implemented.
- JWT tokens are stored in localStorage and there is no server-side session revocation.
- The IP rate limiter uses in-memory storage and is not shared across multiple server instances.
- The CRM currently uses MongoDB and is not synchronized with external CRM platforms.
- Subscription records are managed manually; payment processing is not implemented.
- Support replies are currently one-way, from administrators to customers.
- Device information is derived from sign-in history rather than independently managed sessions.

---

**Repository:** https://github.com/Mxnojx4/AuthGuard-CRM-Integration
