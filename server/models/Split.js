const mongoose = require('mongoose');

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const splitExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Exercise name is required'],
      trim: true,
    },
    muscleGroup: {
      type: String,
      required: [true, 'Muscle group is required'],
      enum: MUSCLE_GROUPS,
    },
    targetSets: {
      type: Number,
      default: null,
      min: 0,
    },
    repRange: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { _id: true }
);

const splitDaySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: String,
      required: true,
      enum: DAYS_OF_WEEK,
    },
    label: {
      type: String,
      default: 'Rest',
      trim: true,
    },
    isRest: {
      type: Boolean,
      default: false,
    },
    exercises: {
      type: [splitExerciseSchema],
      default: [],
    },
  },
  { _id: true }
);

const mesocycleWeekSchema = new mongoose.Schema(
  {
    weekNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    type: {
      type: String,
      enum: ['accumulation', 'deload'],
      default: 'accumulation',
    },
    targetRir: {
      type: Number,
      default: null,
      min: 0,
    },
    label: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const mesocycleSchema = new mongoose.Schema(
  {
    enabled: {
      type: Boolean,
      default: false,
    },
    cycleNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    name: {
      type: String,
      default: 'Mesocycle 1',
      trim: true,
    },
    startRir: {
      type: Number,
      default: 3,
      min: 0,
    },
    includeDeload: {
      type: Boolean,
      default: true,
    },
    currentWeekIndex: {
      type: Number,
      default: 0,
      min: 0,
    },
    weekStartedAt: {
      type: String,
      default: null,
    },
    weeks: {
      type: [mesocycleWeekSchema],
      default: [],
    },
  },
  { _id: false }
);

const splitSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Split name is required'],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    days: {
      type: [splitDaySchema],
      default: () =>
        DAYS_OF_WEEK.map((day) => ({
          dayOfWeek: day,
          label: day === 'Sun' ? 'Rest' : '',
          isRest: day === 'Sun',
          exercises: [],
        })),
    },
    mesocycle: {
      type: mesocycleSchema,
      default: () => ({
        enabled: false,
        cycleNumber: 1,
        name: 'Mesocycle 1',
        startRir: 3,
        includeDeload: true,
        currentWeekIndex: 0,
        weekStartedAt: null,
        weeks: [],
      }),
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Split', splitSchema);
