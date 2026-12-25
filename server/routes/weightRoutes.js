const express = require('express');
const router = express.Router();
const {
  getWeightLogs,
  createOrUpdateWeightLog,
  updateWeightLog,
  deleteWeightLog,
  getWeightGoal,
  setWeightGoal,
  unlockWeightGoal,
} = require('../controllers/weightController');

router.get('/goal', getWeightGoal);
router.post('/goal', setWeightGoal);
router.put('/goal', setWeightGoal);
router.patch('/goal/unlock', unlockWeightGoal);

router.get('/', getWeightLogs);
router.post('/', createOrUpdateWeightLog);
router.put('/:id', updateWeightLog);
router.delete('/:id', deleteWeightLog);

module.exports = router;
