'use strict';

const express = require('express');
const router  = express.Router();
const { stripeWebhook } = require('../controllers/paymentController');

// Stripe requires the raw body for signature verification
router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

module.exports = router;
