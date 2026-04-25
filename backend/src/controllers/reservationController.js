'use strict';

const pool   = require('../config/db');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

/**
 * POST /api/reservations
 * Body: { schedule_id, seat_ids: [id,...] }
 *
 * Uses a DB transaction + SELECT FOR UPDATE to prevent double-booking.
 */
async function createReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { schedule_id, seat_ids } = req.body;
    if (!seat_ids?.length) return res.status(400).json({ success: false, message: 'No seats selected' });

    await conn.beginTransaction();

    // Lock the schedule row while we work
    const [sched] = await conn.execute(
      'SELECT * FROM schedules WHERE id = ? AND is_active = 1 FOR UPDATE', [schedule_id]);
    if (!sched.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Schedule not found or inactive' });
    }

    // Check for conflicts — any of these seats already booked for this schedule?
    const placeholders = seat_ids.map(() => '?').join(',');
    const [conflicts] = await conn.execute(
      `SELECT seat_id FROM reservation_seats WHERE schedule_id = ? AND seat_id IN (${placeholders})`,
      [schedule_id, ...seat_ids]
    );
    if (conflicts.length) {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: 'One or more seats already booked',
        conflictingSeats: conflicts.map(r => r.seat_id),
      });
    }

    // Validate seats belong to the schedule's theater
    const [seats] = await conn.execute(
      `SELECT id, seat_type FROM seats WHERE id IN (${placeholders}) AND theater_id = ?`,
      [...seat_ids, sched[0].theater_id]
    );
    if (seats.length !== seat_ids.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Invalid seat selection' });
    }

    // Calculate price (vip +50%, premium +25%)
    const basePrice = parseFloat(sched[0].price);
    const totalPrice = seats.reduce((sum, s) => {
      const mult = s.seat_type === 'vip' ? 1.5 : s.seat_type === 'premium' ? 1.25 : 1;
      return sum + basePrice * mult;
    }, 0);

    // Create reservation
    const [resResult] = await conn.execute(
      'INSERT INTO reservations (user_id, schedule_id, total_price, status) VALUES (?,?,?,?)',
      [req.user.id, schedule_id, totalPrice.toFixed(2), 'pending']
    );
    const reservationId = resResult.insertId;

    // Insert reservation_seats
    const seatVals = seat_ids.map(() => '(?,?,?)').join(',');
    await conn.execute(
      `INSERT INTO reservation_seats (reservation_id, seat_id, schedule_id) VALUES ${seatVals}`,
      seat_ids.flatMap(sid => [reservationId, sid, schedule_id])
    );

    // Create Stripe Payment Intent
    let clientSecret = null;
    if (process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.startsWith('sk_test_your')) {
      const intent = await stripe.paymentIntents.create({
        amount:   Math.round(totalPrice * 100),
        currency: 'usd',
        metadata: { reservationId: String(reservationId), userId: String(req.user.id) },
      });
      await conn.execute(
        'UPDATE reservations SET stripe_payment_id = ? WHERE id = ?',
        [intent.id, reservationId]
      );
      clientSecret = intent.client_secret;
    }

    await conn.commit();
    res.status(201).json({
      success: true,
      reservation: { id: reservationId, total_price: totalPrice.toFixed(2), status: 'pending' },
      clientSecret,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

// GET /api/reservations/my
async function myReservations(req, res, next) {
  try {
    const [reservations] = await pool.execute(
      `SELECT r.id, r.total_price, r.status, r.created_at,
              s.start_time, s.end_time,
              m.title AS movie_title, m.poster_url,
              t.name  AS theater_name
       FROM reservations r
       JOIN schedules s ON s.id = r.schedule_id
       JOIN movies    m ON m.id = s.movie_id
       JOIN theaters  t ON t.id = s.theater_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    for (const rv of reservations) {
      const [seats] = await pool.execute(
        `SELECT s.row_label, s.seat_number, s.seat_type
         FROM seats s JOIN reservation_seats rs ON rs.seat_id = s.id
         WHERE rs.reservation_id = ?`, [rv.id]);
      rv.seats = seats;
    }

    res.json({ success: true, reservations });
  } catch (err) { next(err); }
}

// GET /api/reservations/:id
async function getReservation(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.*, s.start_time, s.end_time, m.title AS movie_title,
              m.poster_url, t.name AS theater_name
       FROM reservations r
       JOIN schedules s ON s.id = r.schedule_id
       JOIN movies    m ON m.id = s.movie_id
       JOIN theaters  t ON t.id = s.theater_id
       WHERE r.id = ? AND r.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Reservation not found' });

    const reservation = rows[0];
    const [seats] = await pool.execute(
      `SELECT s.row_label, s.seat_number, s.seat_type
       FROM seats s JOIN reservation_seats rs ON rs.seat_id = s.id
       WHERE rs.reservation_id = ?`, [reservation.id]);
    reservation.seats = seats;

    res.json({ success: true, reservation });
  } catch (err) { next(err); }
}

// POST /api/reservations/:id/cancel
async function cancelReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      'SELECT * FROM reservations WHERE id = ? AND user_id = ? FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }
    if (rows[0].status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Already cancelled' });
    }

    await conn.execute('UPDATE reservations SET status = ? WHERE id = ?', ['cancelled', req.params.id]);
    await conn.execute('DELETE FROM reservation_seats WHERE reservation_id = ?', [req.params.id]);

    // Stripe refund (best-effort)
    if (rows[0].stripe_payment_id && process.env.STRIPE_SECRET_KEY) {
      try {
        await stripe.refunds.create({ payment_intent: rows[0].stripe_payment_id });
      } catch { /* log but don't fail */ }
    }

    await conn.commit();
    res.json({ success: true, message: 'Reservation cancelled' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

module.exports = { createReservation, myReservations, getReservation, cancelReservation };
