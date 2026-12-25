const express = require('express');
const router = express.Router();
const {
  getCardioLogs,
  getCardioLogById,
  createCardioLog,
  updateCardioLog,
  deleteCardioLog,
} = require('../controllers/cardioController');

router.get('/', getCardioLogs);
router.get('/:id', getCardioLogById);
router.post('/', createCardioLog);
router.put('/:id', updateCardioLog);
router.delete('/:id', deleteCardioLog);

module.exports = router;
