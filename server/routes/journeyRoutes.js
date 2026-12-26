const express = require('express');
const router = express.Router();
const { getJourney, updateJourney } = require('../controllers/journeyController');

router.get('/', getJourney);
router.put('/', updateJourney);

module.exports = router;
