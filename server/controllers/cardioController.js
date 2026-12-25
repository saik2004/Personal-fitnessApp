const CardioLog = require('../models/CardioLog');

const formatDateYYYYMMDD = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getCardioLogs = async (req, res, next) => {
  try {
    const { from, to, activityType } = req.query;
    const filter = {};

    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    if (activityType) {
      filter.activityType = activityType;
    }

    const logs = await CardioLog.find(filter).sort({ date: -1, createdAt: -1 });
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

const getCardioLogById = async (req, res, next) => {
  try {
    const log = await CardioLog.findById(req.params.id);
    if (!log) {
      const error = new Error('Cardio log not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

const createCardioLog = async (req, res, next) => {
  try {
    const { date, activityType, durationMin, distanceKm, steps, note } = req.body;

    const log = await CardioLog.create({
      userId: null,
      date: date || formatDateYYYYMMDD(new Date()),
      activityType,
      durationMin: Number(durationMin),
      distanceKm:
        distanceKm === '' || distanceKm === null || distanceKm === undefined
          ? null
          : Number(distanceKm),
      steps:
        steps === '' || steps === null || steps === undefined ? null : Number(steps),
      note: note || '',
    });

    res.status(201).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

const updateCardioLog = async (req, res, next) => {
  try {
    const log = await CardioLog.findById(req.params.id);
    if (!log) {
      const error = new Error('Cardio log not found');
      error.statusCode = 404;
      return next(error);
    }

    const { date, activityType, durationMin, distanceKm, steps, note } = req.body;

    if (date !== undefined) log.date = date;
    if (activityType !== undefined) log.activityType = activityType;
    if (durationMin !== undefined) log.durationMin = Number(durationMin);
    if (distanceKm !== undefined) {
      log.distanceKm =
        distanceKm === '' || distanceKm === null ? null : Number(distanceKm);
    }
    if (steps !== undefined) {
      log.steps = steps === '' || steps === null ? null : Number(steps);
    }
    if (note !== undefined) log.note = note;

    await log.save();
    res.json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

const deleteCardioLog = async (req, res, next) => {
  try {
    const log = await CardioLog.findByIdAndDelete(req.params.id);
    if (!log) {
      const error = new Error('Cardio log not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, message: 'Cardio log deleted', data: { _id: log._id } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCardioLogs,
  getCardioLogById,
  createCardioLog,
  updateCardioLog,
  deleteCardioLog,
};
