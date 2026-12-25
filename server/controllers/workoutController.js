const mongoose = require('mongoose');
const WorkoutLog = require('../models/WorkoutLog');

const formatDateYYYYMMDD = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createWorkoutLog = async (req, res, next) => {
  try {
    const { date, splitId, splitDayLabel, completedAt, exercises } = req.body;

    const workoutLog = await WorkoutLog.create({
      userId: null,
      date: date || formatDateYYYYMMDD(new Date()),
      splitId: splitId || null,
      splitDayLabel,
      completedAt: completedAt || new Date(),
      exercises: Array.isArray(exercises) ? exercises : [],
    });

    res.status(201).json({ success: true, data: workoutLog });
  } catch (error) {
    next(error);
  }
};

const getWorkoutLogs = async (req, res, next) => {
  try {
    const { date, from, to, days } = req.query;
    const filter = {};

    if (date) {
      filter.date = date;
    } else if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    } else {
      const lookbackDays = Number(days) > 0 ? Number(days) : 14;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - (lookbackDays - 1));
      filter.date = { $gte: formatDateYYYYMMDD(startDate) };
    }

    const workouts = await WorkoutLog.find(filter).sort({ date: -1, completedAt: -1 });
    res.json({ success: true, data: workouts });
  } catch (error) {
    next(error);
  }
};

const getWorkoutLogById = async (req, res, next) => {
  try {
    const workout = await WorkoutLog.findById(req.params.id);
    if (!workout) {
      const error = new Error('Workout log not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, data: workout });
  } catch (error) {
    next(error);
  }
};

const getLastExerciseSession = async (req, res, next) => {
  try {
    const { exerciseId, name } = req.query;

    if (!exerciseId && !name) {
      const error = new Error('Provide either exerciseId or name query parameter');
      error.statusCode = 400;
      return next(error);
    }

    const orConditions = [];

    if (exerciseId && mongoose.Types.ObjectId.isValid(exerciseId)) {
      orConditions.push({ 'exercises.exerciseId': new mongoose.Types.ObjectId(exerciseId) });
    }

    if (name && name.trim()) {
      orConditions.push({
        'exercises.name': { $regex: `^${escapeRegex(name.trim())}$`, $options: 'i' },
      });
    }

    if (orConditions.length === 0) {
      return res.json({ success: true, data: null });
    }

    const latestWorkout = await WorkoutLog.findOne({ $or: orConditions }).sort({
      date: -1,
      completedAt: -1,
    });

    if (!latestWorkout) {
      return res.json({ success: true, data: null });
    }

    const matchedExercise = latestWorkout.exercises.find((ex) => {
      const idMatch =
        exerciseId && ex.exerciseId && ex.exerciseId.toString() === exerciseId.toString();
      const nameMatch =
        name && ex.name && ex.name.toLowerCase() === name.trim().toLowerCase();
      return idMatch || nameMatch;
    });

    if (!matchedExercise) {
      return res.json({ success: true, data: null });
    }

    res.json({
      success: true,
      data: {
        workoutLogId: latestWorkout._id,
        date: latestWorkout.date,
        splitDayLabel: latestWorkout.splitDayLabel,
        completedAt: latestWorkout.completedAt,
        exercise: matchedExercise,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateWorkoutLog = async (req, res, next) => {
  try {
    const { date, splitId, splitDayLabel, completedAt, exercises } = req.body;
    const workout = await WorkoutLog.findById(req.params.id);

    if (!workout) {
      const error = new Error('Workout log not found');
      error.statusCode = 404;
      return next(error);
    }

    if (date !== undefined) workout.date = date;
    if (splitId !== undefined) workout.splitId = splitId;
    if (splitDayLabel !== undefined) workout.splitDayLabel = splitDayLabel;
    if (completedAt !== undefined) workout.completedAt = completedAt;
    if (exercises !== undefined) workout.exercises = exercises;

    await workout.save();
    res.json({ success: true, data: workout });
  } catch (error) {
    next(error);
  }
};

const deleteWorkoutLog = async (req, res, next) => {
  try {
    const workout = await WorkoutLog.findByIdAndDelete(req.params.id);
    if (!workout) {
      const error = new Error('Workout log not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, message: 'Workout log deleted', data: { _id: workout._id } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createWorkoutLog,
  getWorkoutLogs,
  getWorkoutLogById,
  getLastExerciseSession,
  updateWorkoutLog,
  deleteWorkoutLog,
};
