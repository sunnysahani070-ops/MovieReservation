'use strict';

const pool = require('../config/db');

// GET /api/movies
async function listMovies(req, res, next) {
  try {
    const { search, genre, actor, date, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];

    let sql = `
      SELECT DISTINCT m.id, m.title, m.description, m.duration_min,
             m.poster_url, m.trailer_url, m.rating, m.language, m.release_date
      FROM movies m
      LEFT JOIN movie_genres mg ON mg.movie_id = m.id
      LEFT JOIN genres        g  ON g.id = mg.genre_id
      LEFT JOIN movie_actors  ma ON ma.movie_id = m.id
      LEFT JOIN actors        a  ON a.id = ma.actor_id
      WHERE 1=1
    `;

    if (search) { sql += ' AND m.title LIKE ?'; params.push(`%${search}%`); }
    if (genre)  { sql += ' AND g.name = ?';    params.push(genre); }
    if (actor)  { sql += ' AND a.name LIKE ?'; params.push(`%${actor}%`); }
    if (date)   {
      sql += ` AND m.id IN (
        SELECT DISTINCT movie_id FROM schedules
        WHERE DATE(start_time) = ? AND is_active = 1
      )`;
      params.push(date);
    }

    // Count total
    const countSql = `SELECT COUNT(*) AS total FROM (${sql}) t`;
    const [countRows] = await pool.query(countSql, params);
    const total = countRows[0].total;

    // Final list query with pagination
    const finalSql = sql + ' ORDER BY m.id DESC LIMIT ? OFFSET ?';
    const finalParams = [...params, parseInt(limit), offset];

    const [movies] = await pool.query(finalSql, finalParams);

    // Attach genres + actors for each movie
    for (const m of movies) {
      const [genres]  = await pool.query(
        'SELECT g.name FROM genres g JOIN movie_genres mg ON mg.genre_id = g.id WHERE mg.movie_id = ?', [m.id]);
      const [actors]  = await pool.query(
        'SELECT a.name FROM actors a JOIN movie_actors ma ON ma.actor_id = a.id WHERE ma.movie_id = ?', [m.id]);
      m.genres = genres.map(r => r.name);
      m.actors = actors.map(r => r.name);
    }

    res.json({ success: true, total, page: parseInt(page), limit: parseInt(limit), movies });
  } catch (err) { next(err); }
}

// GET /api/movies/:id
async function getMovie(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM movies WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Movie not found' });

    const movie = rows[0];
    const [genres] = await pool.execute(
      'SELECT g.id, g.name FROM genres g JOIN movie_genres mg ON mg.genre_id = g.id WHERE mg.movie_id = ?', [movie.id]);
    const [actors] = await pool.execute(
      'SELECT a.id, a.name, a.photo_url FROM actors a JOIN movie_actors ma ON ma.actor_id = a.id WHERE ma.movie_id = ?', [movie.id]);

    movie.genres = genres;
    movie.actors = actors;
    res.json({ success: true, movie });
  } catch (err) { next(err); }
}

// POST /api/movies  (admin)
async function createMovie(req, res, next) {
  try {
    const { title, description, duration_min, poster_url, trailer_url, rating, language, release_date, genre_ids, actor_ids } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO movies (title, description, duration_min, poster_url, trailer_url, rating, language, release_date) VALUES (?,?,?,?,?,?,?,?)',
      [title, description, duration_min, poster_url, trailer_url, rating, language, release_date]
    );
    const movieId = result.insertId;

    if (genre_ids?.length) {
      const vals = genre_ids.map(() => '(?,?)').join(',');
      await pool.execute(`INSERT IGNORE INTO movie_genres (movie_id, genre_id) VALUES ${vals}`,
        genre_ids.flatMap(gid => [movieId, gid]));
    }
    if (actor_ids?.length) {
      const vals = actor_ids.map(() => '(?,?)').join(',');
      await pool.execute(`INSERT IGNORE INTO movie_actors (movie_id, actor_id) VALUES ${vals}`,
        actor_ids.flatMap(aid => [movieId, aid]));
    }

    res.status(201).json({ success: true, movieId });
  } catch (err) { next(err); }
}

// PUT /api/movies/:id  (admin)
async function updateMovie(req, res, next) {
  try {
    const { title, description, duration_min, poster_url, trailer_url, rating, language, release_date } = req.body;
    await pool.execute(
      'UPDATE movies SET title=?, description=?, duration_min=?, poster_url=?, trailer_url=?, rating=?, language=?, release_date=? WHERE id=?',
      [title, description, duration_min, poster_url, trailer_url, rating, language, release_date, req.params.id]
    );
    res.json({ success: true });
  } catch (err) { next(err); }
}

// DELETE /api/movies/:id  (admin — soft: deactivate schedules)
async function deleteMovie(req, res, next) {
  try {
    await pool.execute('UPDATE schedules SET is_active = 0 WHERE movie_id = ?', [req.params.id]);
    res.json({ success: true, message: 'Movie schedules deactivated' });
  } catch (err) { next(err); }
}

// GET /api/genres
async function listGenres(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM genres ORDER BY name');
    res.json({ success: true, genres: rows });
  } catch (err) { next(err); }
}

// GET /api/actors
async function listActors(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM actors ORDER BY name');
    res.json({ success: true, actors: rows });
  } catch (err) { next(err); }
}

module.exports = { listMovies, getMovie, createMovie, updateMovie, deleteMovie, listGenres, listActors };
