'use strict';

const pool = require('../config/db');

// GET /api/schedules   ?movie_id=&date=YYYY-MM-DD&theater_id=
async function listSchedules(req, res, next) {
  try {
    const { movie_id, date, theater_id } = req.query;
    const params = [];

    let sql = `
      SELECT s.id, s.start_time, s.end_time, s.price, s.is_active,
             m.id AS movie_id, m.title AS movie_title, m.duration_min, m.poster_url,
             t.id AS theater_id, t.name AS theater_name
      FROM schedules s
      JOIN movies   m ON m.id = s.movie_id
      JOIN theaters t ON t.id = s.theater_id
      WHERE s.is_active = 1 AND s.start_time >= NOW()
    `;

    if (movie_id)   { sql += ' AND s.movie_id = ?';    params.push(movie_id); }
    if (date)       { sql += ' AND DATE(s.start_time) = ?'; params.push(date); }
    if (theater_id) { sql += ' AND s.theater_id = ?';  params.push(theater_id); }

    sql += ' ORDER BY s.start_time ASC';
    const [schedules] = await pool.execute(sql, params);
    res.json({ success: true, schedules });
  } catch (err) { next(err); }
}

// GET /api/schedules/:id/availability
async function getAvailability(req, res, next) {
  try {
    const { id } = req.params;
    const [sched] = await pool.execute(
      'SELECT s.*, t.id AS theater_id FROM schedules s JOIN theaters t ON t.id=s.theater_id WHERE s.id=?', [id]);
    if (!sched.length) return res.status(404).json({ success: false, message: 'Schedule not found' });

    const { theater_id } = sched[0];

    // All seats in this theater
    const [seats] = await pool.execute(
      'SELECT id, row_label, seat_number, seat_type FROM seats WHERE theater_id = ? ORDER BY row_label, seat_number',
      [theater_id]
    );

    // Booked seat ids for this schedule
    const [booked] = await pool.execute(
      'SELECT seat_id FROM reservation_seats WHERE schedule_id = ?', [id]);
    const bookedSet = new Set(booked.map(r => r.seat_id));

    const seatMap = seats.map(s => ({
      ...s,
      is_booked: bookedSet.has(s.id),
    }));

    res.json({ success: true, schedule: sched[0], seatMap });
  } catch (err) { next(err); }
}

// POST /api/schedules  (admin)
async function createSchedule(req, res, next) {
  try {
    const { movie_id, theater_id, start_time, end_time, price } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO schedules (movie_id, theater_id, start_time, end_time, price) VALUES (?,?,?,?,?)',
      [movie_id, theater_id, start_time, end_time, price]
    );
    res.status(201).json({ success: true, scheduleId: result.insertId });
  } catch (err) { next(err); }
}

// DELETE /api/schedules/:id  (admin — soft delete)
async function deleteSchedule(req, res, next) {
  try {
    await pool.execute('UPDATE schedules SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) { next(err); }
}

// GET /api/theaters
async function listTheaters(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM theaters ORDER BY name');
    res.json({ success: true, theaters: rows });
  } catch (err) { next(err); }
}

module.exports = { listSchedules, getAvailability, createSchedule, deleteSchedule, listTheaters };
