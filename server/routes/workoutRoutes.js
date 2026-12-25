const express = require('express');
const router = express.Router();
const {
  createWorkoutLog,
  getWorkoutLogs,
  getWorkoutLogById,
  getLastExerciseSession,
  updateWorkoutLog,
  deleteWorkoutLog,
} = require('../controllers/workoutController');

router.get('/', getWorkoutLogs);
router.get('/last-exercise', getLastExerciseSession);
router.get('/:id', getWorkoutLogById);
router.post('/', createWorkoutLog);
router.put('/:id', updateWorkoutLog);
router.delete('/:id', deleteWorkoutLog);

module.exports = router;
