const mongoose = require('mongoose');

const weightLogSchema = new mongoose.Schema(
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
    timestamp: {
      type: Date,
      default: Date.now,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required'],
      min: [0, 'Weight must be a positive number'],
    },
  },
  {
    timestamps: true,
  }
);

weightLogSchema.index({ date: -1, timestamp: -1 });

module.exports = mongoose.model('WeightLog', weightLogSchema);
