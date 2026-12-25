const mongoose = require('mongoose');

const weightGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    targetWeightKg: {
      type: Number,
      required: [true, 'Target weight in kg is required'],
      min: [0, 'Target weight must be a positive number'],
    },
    startWeightKg: {
      type: Number,
      required: [true, 'Start weight in kg is required'],
      min: [0, 'Start weight must be a positive number'],
    },
    isLocked: {
      type: Boolean,
      default: true,
    },
    achievedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('WeightGoal', weightGoalSchema);
