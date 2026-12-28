const express = require('express');
const router = express.Router();
const uploadVideo = require('../middleware/uploadVideo');
const {
  getCloudinarySignature,
  getExercises,
  getExerciseById,
  createExercise,
  uploadExerciseVideo,
  updateExercise,
  updateDefaultRestSeconds,
  deleteExercise,
} = require('../controllers/exerciseController');

router.get('/', getExercises);
router.get('/cloudinary-signature', getCloudinarySignature);
router.get('/:id', getExerciseById);
router.post('/', uploadVideo.single('video'), createExercise);
router.post('/:id/video', uploadVideo.single('video'), uploadExerciseVideo);
router.put('/:id', uploadVideo.single('video'), updateExercise);
router.patch('/:id/rest-timer', updateDefaultRestSeconds);
router.delete('/:id', deleteExercise);

module.exports = router;
