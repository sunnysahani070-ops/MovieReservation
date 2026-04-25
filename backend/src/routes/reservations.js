'use strict';

const router = require('express').Router();
const { createReservation, myReservations, getReservation, cancelReservation } = require('../controllers/reservationController');
const { protect } = require('../middleware/auth');

router.use(protect);   // all reservation routes require login

router.post('/',           createReservation);
router.get('/my',          myReservations);
router.get('/:id',         getReservation);
router.post('/:id/cancel', cancelReservation);

module.exports = router;
