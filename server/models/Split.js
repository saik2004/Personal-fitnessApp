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
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Split', splitSchema);
