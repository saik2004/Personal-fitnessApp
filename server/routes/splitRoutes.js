const express = require('express');
const router = express.Router();
const {
  getSplits,
  getActiveSplit,
  getSplitById,
  createSplit,
  updateSplit,
  setActiveSplit,
  reorderSplitDays,
  advanceMesocycle,
  deleteSplit,
} = require('../controllers/splitController');

router.get('/', getSplits);
router.get('/active', getActiveSplit);
router.get('/:id', getSplitById);
router.post('/', createSplit);
router.put('/:id', updateSplit);
router.patch('/:id/activate', setActiveSplit);
router.patch('/:id/reorder', reorderSplitDays);
router.patch('/:id/mesocycle/advance', advanceMesocycle);
router.delete('/:id', deleteSplit);

module.exports = router;
