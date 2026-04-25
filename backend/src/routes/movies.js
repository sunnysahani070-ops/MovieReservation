'use strict';

const router = require('express').Router();
const {
  listMovies, getMovie, createMovie, updateMovie, deleteMovie,
  listGenres, listActors,
} = require('../controllers/movieController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/',         listMovies);
router.get('/genres',   listGenres);
router.get('/actors',   listActors);
router.get('/:id',      getMovie);
router.post('/',        protect, adminOnly, createMovie);
router.put('/:id',      protect, adminOnly, updateMovie);
router.delete('/:id',   protect, adminOnly, deleteMovie);

module.exports = router;
