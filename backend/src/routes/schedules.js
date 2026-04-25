'use strict';

const router = require('express').Router();
const { listSchedules, getAvailability, createSchedule, deleteSchedule, listTheaters } = require('../controllers/scheduleController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/theaters',          listTheaters);
router.get('/',                  listSchedules);
router.get('/:id/availability',  getAvailability);
router.post('/',                 protect, adminOnly, createSchedule);
router.delete('/:id',            protect, adminOnly, deleteSchedule);

module.exports = router;
