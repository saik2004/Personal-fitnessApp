const mongoose = require('mongoose');

const journeyConfigSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    isConfigured: {
      type: Boolean,
      default: false,
    },
    baseEarnedWeeks: {
      type: Number,
      default: 60,
      min: 0,
    },
    baseCalendarWeek: {
      type: Number,
      default: 60,
      min: 0,
    },
    minSessionsPerWeek: {
      type: Number,
      default: 3,
      min: 1,
    },
    trackingStartMonday: {
      type: String,
      default: null,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'trackingStartMonday must be in YYYY-MM-DD format'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('JourneyConfig', journeyConfigSchema);
