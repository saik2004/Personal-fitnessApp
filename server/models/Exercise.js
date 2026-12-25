const mongoose = require('mongoose');

const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const exerciseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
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
    videoType: {
      type: String,
      enum: ['cloudinary', 'youtube', 'none'],
      default: 'none',
    },
    videoUrl: {
      type: String,
      default: null,
      trim: true,
    },
    videoPublicId: {
      type: String,
      default: null,
    },
    defaultRestSeconds: {
      type: Number,
      default: null,
      min: [0, 'Rest seconds cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

exerciseSchema.index({ muscleGroup: 1, name: 1 });

module.exports = mongoose.model('Exercise', exerciseSchema);
