const Exercise = require('../models/Exercise');
const {
  cloudinary,
  uploadVideoBuffer,
  deleteCloudinaryVideo,
} = require('../config/cloudinary');

const CLOUDINARY_VIDEO_FOLDER = 'fitness-pwa/exercises';

const getCloudinarySignature = async (req, res, next) => {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      const error = new Error('Cloudinary environment variables are not configured');
      error.statusCode = 500;
      return next(error);
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = {
      folder: CLOUDINARY_VIDEO_FOLDER,
      timestamp,
    };

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    res.json({
      success: true,
      data: {
        signature,
        timestamp,
        folder: CLOUDINARY_VIDEO_FOLDER,
        cloudName,
        apiKey,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getExercises = async (req, res, next) => {
  try {
    const { muscleGroup, search } = req.query;
    const filter = {};

    if (muscleGroup && muscleGroup !== 'All') {
      filter.muscleGroup = muscleGroup;
    }

    if (search && search.trim()) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    const exercises = await Exercise.find(filter).sort({ name: 1 });
    res.json({ success: true, data: exercises });
  } catch (error) {
    next(error);
  }
};

const getExerciseById = async (req, res, next) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) {
      const error = new Error('Exercise not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, data: exercise });
  } catch (error) {
    next(error);
  }
};

const createExercise = async (req, res, next) => {
  try {
    const { name, muscleGroup, defaultRestSeconds } = req.body;
    let videoType = req.body.videoType || 'none';
    let videoUrl = req.body.videoUrl || null;
    let videoPublicId = req.body.videoPublicId || null;

    if (req.file) {
      const uploaded = await uploadVideoBuffer(req.file.buffer, req.file.originalname);
      videoType = 'cloudinary';
      videoUrl = uploaded.videoUrl;
      videoPublicId = uploaded.videoPublicId;
    } else if (videoType === 'cloudinary' && videoUrl && String(videoUrl).trim()) {
      videoType = 'cloudinary';
      videoUrl = String(videoUrl).trim();
      videoPublicId = videoPublicId ? String(videoPublicId).trim() : null;
    } else if (videoType === 'youtube' && videoUrl && String(videoUrl).trim()) {
      videoType = 'youtube';
      videoUrl = String(videoUrl).trim();
      videoPublicId = null;
    } else {
      videoType = 'none';
      videoUrl = null;
      videoPublicId = null;
    }

    const parsedRest =
      defaultRestSeconds === '' || defaultRestSeconds === undefined || defaultRestSeconds === null
        ? null
        : Number(defaultRestSeconds);

    const exercise = await Exercise.create({
      userId: null,
      name,
      muscleGroup,
      videoType,
      videoUrl,
      videoPublicId,
      defaultRestSeconds: Number.isNaN(parsedRest) ? null : parsedRest,
    });

    res.status(201).json({ success: true, data: exercise });
  } catch (error) {
    next(error);
  }
};

const uploadExerciseVideo = async (req, res, next) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) {
      const error = new Error('Exercise not found');
      error.statusCode = 404;
      return next(error);
    }

    if (!req.file) {
      const error = new Error('Video file is required');
      error.statusCode = 400;
      return next(error);
    }

    if (exercise.videoPublicId) {
      await deleteCloudinaryVideo(exercise.videoPublicId);
    }

    const uploaded = await uploadVideoBuffer(req.file.buffer, req.file.originalname);
    exercise.videoType = 'cloudinary';
    exercise.videoUrl = uploaded.videoUrl;
    exercise.videoPublicId = uploaded.videoPublicId;

    await exercise.save();
    res.json({ success: true, data: exercise });
  } catch (error) {
    next(error);
  }
};

const updateExercise = async (req, res, next) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) {
      const error = new Error('Exercise not found');
      error.statusCode = 404;
      return next(error);
    }

    const {
      name,
      muscleGroup,
      videoType,
      videoUrl,
      videoPublicId,
      defaultRestSeconds,
    } = req.body;

    if (name !== undefined) exercise.name = name;
    if (muscleGroup !== undefined) exercise.muscleGroup = muscleGroup;

    if (defaultRestSeconds !== undefined) {
      if (defaultRestSeconds === '' || defaultRestSeconds === null) {
        exercise.defaultRestSeconds = null;
      } else {
        const parsedRest = Number(defaultRestSeconds);
        exercise.defaultRestSeconds = Number.isNaN(parsedRest) ? null : parsedRest;
      }
    }

    if (req.file) {
      if (exercise.videoPublicId) {
        await deleteCloudinaryVideo(exercise.videoPublicId);
      }
      const uploaded = await uploadVideoBuffer(req.file.buffer, req.file.originalname);
      exercise.videoType = 'cloudinary';
      exercise.videoUrl = uploaded.videoUrl;
      exercise.videoPublicId = uploaded.videoPublicId;
    } else if (videoType !== undefined) {
      if (videoType === 'cloudinary') {
        const trimmedUrl = videoUrl ? String(videoUrl).trim() : '';
        const trimmedPublicId = videoPublicId ? String(videoPublicId).trim() : null;

        if (trimmedUrl) {
          if (
            trimmedPublicId &&
            exercise.videoPublicId &&
            exercise.videoPublicId !== trimmedPublicId
          ) {
            await deleteCloudinaryVideo(exercise.videoPublicId);
          }
          exercise.videoType = 'cloudinary';
          exercise.videoUrl = trimmedUrl;
          if (videoPublicId !== undefined) {
            exercise.videoPublicId = trimmedPublicId;
          }
        }
      } else if (videoType === 'youtube') {
        if (exercise.videoPublicId) {
          await deleteCloudinaryVideo(exercise.videoPublicId);
          exercise.videoPublicId = null;
        }
        exercise.videoType = 'youtube';
        exercise.videoUrl = videoUrl ? String(videoUrl).trim() : null;
      } else if (videoType === 'none') {
        if (exercise.videoPublicId) {
          await deleteCloudinaryVideo(exercise.videoPublicId);
          exercise.videoPublicId = null;
        }
        exercise.videoType = 'none';
        exercise.videoUrl = null;
      }
    }

    await exercise.save();
    res.json({ success: true, data: exercise });
  } catch (error) {
    next(error);
  }
};

const updateDefaultRestSeconds = async (req, res, next) => {
  try {
    const { defaultRestSeconds } = req.body;

    const parsedRest =
      defaultRestSeconds === null || defaultRestSeconds === '' || defaultRestSeconds === undefined
        ? null
        : Number(defaultRestSeconds);

    if (parsedRest !== null && (Number.isNaN(parsedRest) || parsedRest < 0)) {
      const error = new Error('defaultRestSeconds must be a non-negative number or null');
      error.statusCode = 400;
      return next(error);
    }

    const exercise = await Exercise.findByIdAndUpdate(
      req.params.id,
      { defaultRestSeconds: parsedRest },
      { new: true, runValidators: true }
    );

    if (!exercise) {
      const error = new Error('Exercise not found');
      error.statusCode = 404;
      return next(error);
    }

    res.json({ success: true, data: exercise });
  } catch (error) {
    next(error);
  }
};

const deleteExercise = async (req, res, next) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) {
      const error = new Error('Exercise not found');
      error.statusCode = 404;
      return next(error);
    }

    if (exercise.videoPublicId) {
      await deleteCloudinaryVideo(exercise.videoPublicId);
    }

    await exercise.deleteOne();
    res.json({ success: true, message: 'Exercise deleted', data: { _id: exercise._id } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCloudinarySignature,
  getExercises,
  getExerciseById,
  createExercise,
  uploadExerciseVideo,
  updateExercise,
  updateDefaultRestSeconds,
  deleteExercise,
};
