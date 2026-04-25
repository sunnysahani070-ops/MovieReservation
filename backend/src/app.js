'use strict';

require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');
const path     = require('path');

const authRoutes        = require('./routes/auth');
const movieRoutes       = require('./routes/movies');
const scheduleRoutes    = require('./routes/schedules');
const reservationRoutes = require('./routes/reservations');
const paymentRoutes     = require('./routes/payments');
const errorHandler      = require('./middleware/error');

const app = express();

/* ─── Security & Logging ─────────────────────────────────── */
app.use(helmet({ contentSecurityPolicy: false }));  // CSP off for serving local HTML
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(morgan('dev'));

/* ─── Stripe webhook MUST come before json() middleware ─── */
app.use('/api/payments', paymentRoutes);

/* ─── Body parsers ─────────────────────────────────────────  */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ─── API Routes ────────────────────────────────────────────  */
app.use('/api/auth',         authRoutes);
app.use('/api/movies',       movieRoutes);
app.use('/api/schedules',    scheduleRoutes);
app.use('/api/reservations', reservationRoutes);

/* ─── Serve Frontend ────────────────────────────────────────  */
const frontendPath = path.join(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendPath));

// SPA fallback — any non-API GET returns index.html
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

/* ─── Error Handler ──────────────────────────────────────── */
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🎬  Movie Reservation API running on http://localhost:${PORT}`));

module.exports = app;
