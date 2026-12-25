const mongoose = require('mongoose');

const cardioLogSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    date: {
      type: String,
      required: [true, 'Date (YYYY-MM-DD) is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    activityType: {
      type: String,
      required: [true, 'Activity type is required'],
      trim: true,
    },
    durationMin: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
      min: [0, 'Duration cannot be negative'],
    },
    distanceKm: {
      type: Number,
      default: null,
      min: [0, 'Distance cannot be negative'],
    },
    steps: {
      type: Number,
      default: null,
      min: [0, 'Steps cannot be negative'],
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

cardioLogSchema.index({ date: -1, createdAt: -1 });

module.exports = mongoose.model('CardioLog', cardioLogSchema);
