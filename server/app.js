const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const AppError = require('./utils/AppError');
const errorHandler = require('./middleware/errorHandler');

const app = express();

if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', true);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/audit', require('./routes/auditRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/crm', require('./routes/crmRoutes'));
app.use('/api/support', require('./routes/supportRoutes'));

app.use((req, res, next) => next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404)));
app.use(errorHandler);

module.exports = app;
