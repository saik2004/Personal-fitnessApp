const mongoose = require('mongoose');

const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const workoutSetSchema = new mongoose.Schema(
  {
    reps: {
      type: Number,
      required: true,
      min: 0,
    },
    weight: {
      type: Number,
      required: true,
      min: 0,
    },
    done: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const workoutExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    muscleGroup: {
      type: String,
      required: true,
      enum: MUSCLE_GROUPS,
    },
    wasSwapped: {
      type: Boolean,
      default: false,
    },
    swappedFromName: {
      type: String,
      default: null,
      trim: true,
    },
    sets: {
      type: [workoutSetSchema],
      default: [],
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: true }
);

const mesocycleSnapshotSchema = new mongoose.Schema(
  {
    cycleNumber: {
      type: Number,
      default: null,
    },
    mesocycleName: {
      type: String,
      default: null,
      trim: true,
    },
    weekNumber: {
      type: Number,
      default: null,
    },
    phaseType: {
      type: String,
      enum: ['accumulation', 'deload', null],
      default: null,
    },
    targetRir: {
      type: Number,
      default: null,
    },
    label: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { _id: false }
);

const workoutLogSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    date: {
      type: String,
      required: [true, 'Workout date (YYYY-MM-DD) is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    splitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Split',
      default: null,
    },
    splitDayLabel: {
      type: String,
      required: [true, 'Split day label is required'],
      trim: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
    exercises: {
      type: [workoutExerciseSchema],
      default: [],
    },
    mesocycleSnapshot: {
      type: mesocycleSnapshotSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

workoutLogSchema.index({ date: -1, completedAt: -1 });
workoutLogSchema.index({ 'exercises.exerciseId': 1, completedAt: -1 });
workoutLogSchema.index({ 'exercises.name': 1, completedAt: -1 });

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
